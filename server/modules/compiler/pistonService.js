import { compileRequest } from '../config/compiler.js';
import { AppError } from '../middlewares/errorHandler.js';

const LANGUAGE_CONFIG = {
  python:     { language: 'python',     version: '3.10.0', fileName: 'main.py' },
  javascript: { language: 'javascript', version: '18.15.0', fileName: 'index.js' },
  java:       { language: 'java',       version: '15.0.2', fileName: 'Main.java' },
  cpp:        { language: 'cpp',        version: '10.2.0', fileName: 'main.cpp' },
  c:          { language: 'c',          version: '10.2.0', fileName: 'main.c' },
};

const normalizeLanguage = (language) => {
  const normalized = language?.toLowerCase();
  if (normalized === 'js' || normalized === 'nodejs') return LANGUAGE_CONFIG.javascript;
  return LANGUAGE_CONFIG[normalized] || LANGUAGE_CONFIG.python;
};

const buildPayload = ({ code, language, stdin, timeLimit, memoryLimit }) => {
  const config = normalizeLanguage(language);
  return {
    language: config.language,
    version: config.version,
    files: [{ name: config.fileName, content: code }],
    stdin: stdin || '',
    args: [],
    compile_timeout: Math.max(1, Math.min(timeLimit, 30)) * 1000,
    run_timeout: Math.max(1, Math.min(timeLimit, 30)) * 1000,
    memory_limit: Math.max(32, Math.min(memoryLimit, 2048)) * 1024,
  };
};

const normalizeResult = (data) => {
  const compile = data.compile || {};
  const run = data.run || {};
  const stdout = (run.stdout || run.output || '').trim();
  const stderr = (run.stderr || '').trim();
  const compileOutput = (compile.stdout || compile.stderr || compile.output || '').trim();

  let status = 'accepted';
  let status_description = 'Accepted';

  if (compile.code !== undefined && compile.code !== 0 && compile.code !== null) {
    status = 'compile_error';
    status_description = 'Compilation Error';
  } else if (run.code !== undefined && run.code !== 0 && run.code !== null) {
    status = 'runtime_error';
    status_description = 'Runtime Error';
  } else if (run.signal === 'SIGTERM' || run.signal === 'SIGKILL') {
    status = 'time_limit_exceeded';
    status_description = 'Time Limit Exceeded';
  } else if (data.message && !run.code && !compile.code) {
    // Handle Piston-level error messages (e.g. language not found)
    status = 'error';
    status_description = data.message;
  }

  const time = run.time != null ? Number(run.time).toFixed(3) : '0';
  const memory = run.rusage?.memory_kb ? String(Math.ceil(run.rusage.memory_kb / 1024)) : '0';

  return {
    status,
    stdout,
    stderr,
    compile_output: compileOutput,
    time,
    memory,
    token: null,
    status_description,
    _raw: data,
  };
};

export const executeCode = async ({ code, language, stdin = '', timeLimit = 5, memoryLimit = 256 }) => {
  if (!code || !language) {
    throw new AppError('Code and language are required for execution', 400);
  }

  try {
    const payload = buildPayload({ code, language, stdin, timeLimit, memoryLimit });
    const response = await compileRequest({ path: 'execute', method: 'post', payload });
    return normalizeResult(response.data);
  } catch (err) {
    const message = err.response?.data?.message || err.message || 'Piston execution failed';
    // If Piston is unreachable or returns 404/500, we still want to return a status that the frontend can show
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
      return {
        status: 'error',
        status_description: 'Execution service unreachable',
        error: 'The code execution service (Piston) is currently offline. Please ensure it is running.',
        stdout: '',
        stderr: message,
      };
    }
    throw new AppError(message, err.response?.status || 500);
  }
};

export const runAgainstTestCases = async ({ code, language, testCases = [] }) => {
  const results = [];
  let passed = 0;

  for (let index = 0; index < testCases.length; index += 1) {
    const testCase = testCases[index] || {};
    const expected = String(testCase.expected_output ?? testCase.expected ?? '').trim();
    const labeled = testCase.label || `Test Case ${index + 1}`;

    const result = await executeCode({
      code,
      language,
      stdin: testCase.input || '',
      timeLimit: testCase.time_limit_ms || 5,
      memoryLimit: testCase.memory_limit_mb || 256,
    });

    const actual = (result.stdout || '').trim();
    const passedCase = result.status === 'accepted' && actual === expected;
    if (passedCase) passed += 1;

    results.push({
      label: labeled,
      test_case_index: index,
      expected_output: expected,
      actual_output: actual,
      passed: passedCase,
      status: result.status,
      time_ms: Math.round(Number(result.time || 0) * 1000),
      memory_kb: Number(result.memory || 0) * 1024,
      error_message: result.status !== 'accepted' ? (result.stderr || result.compile_output || 'Failed') : '',
      is_hidden: testCase.is_hidden ? 1 : 0,
    });
  }

  return { passed, total: testCases.length, results };
};

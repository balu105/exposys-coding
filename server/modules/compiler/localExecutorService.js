import { spawn } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const wrapJsCode = (code) => `const __input = require('fs').readFileSync(0, 'utf8');
const __lines = __input.replace(/\\r\\n/g, '\\n').split('\\n');
let __lineIndex = 0;
globalThis.readLine = () => __lines[__lineIndex++] || '';
globalThis.readLines = () => __lines;
globalThis.readInput = () => __input;
globalThis.readInts = () => __input.trim().split(/\\s+/).filter(Boolean).map(Number);
globalThis.print = (...args) => console.log(...args);
globalThis.println = (...args) => console.log(...args);

${code}`;

const LANGUAGE_CONFIG = {
  python: { ext: 'py', run: (f) => ({ cmd: 'python', args: [f] }) },
  javascript: { ext: 'js', run: (f) => ({ cmd: process.execPath || 'node', args: [f] }) },
  c: {
    ext: 'c',
    compile: (f, base) => ({ cmd: 'gcc', args: ['-O2', f, '-o', base] }),
    run: (_f, base) => ({ cmd: os.platform() === 'win32' ? `${base}.exe` : base, args: [] }),
  },
  cpp: {
    ext: 'cpp',
    compile: (f, base) => ({ cmd: 'g++', args: ['-O2', f, '-o', base] }),
    run: (_f, base) => ({ cmd: os.platform() === 'win32' ? `${base}.exe` : base, args: [] }),
  },
  java: {
    ext: 'java',
    compile: (f) => ({ cmd: 'javac', args: [f] }),
    run: (_f, _base, baseDir) => ({ cmd: 'java', args: ['-cp', baseDir, 'Main'] }),
  },
};

const toResult = ({
  status = 'accepted',
  stdout = '',
  stderr = '',
  timeMs = 0,
  memoryMb = 0,
  exitCode = 0,
}) => ({
  status,
  status_description: status.replace(/_/g, ' ').toUpperCase(),
  stdout: stdout.trim(),
  stderr: stderr.trim(),
  compile_output: stderr.trim(),
  time: (timeMs / 1000).toFixed(3),
  memory: String(memoryMb),
  exitCode,
});

const execWithTimeout = ({ cmd, args, stdin, timeoutMs }) => new Promise((resolve, reject) => {
  const child = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '';
  let stderr = '';
  let settled = false;
  const startedAt = Date.now();

  const timer = setTimeout(() => {
    if (settled) return;
    settled = true;
    child.kill('SIGKILL');
    reject(new Error('Execution timeout'));
  }, timeoutMs);

  child.stdout.on('data', (d) => { stdout += d.toString(); });
  child.stderr.on('data', (d) => { stderr += d.toString(); });
  child.on('error', (err) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    reject(err);
  });
  child.on('close', (code) => {
    if (settled) return;
    settled = true;
    clearTimeout(timer);
    resolve({ stdout, stderr, code, timeMs: Date.now() - startedAt });
  });

  if (stdin) child.stdin.write(stdin);
  child.stdin.end();
});

const normalizeLanguage = (language) => {
  const normalized = language?.toLowerCase();
  if (normalized === 'js' || normalized === 'nodejs') return 'javascript';
  return normalized;
};

export const executeCodeLocally = async ({
  code,
  language = 'python',
  stdin = '',
  timeLimit = 5,
}) => {
  const langKey = normalizeLanguage(language);
  const lang = LANGUAGE_CONFIG[langKey];
  if (!lang) {
    return toResult({ status: 'compile_error', stderr: `Unsupported language: ${language}` });
  }

  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const safeTmpDir = path.join(__dirname, '..', '..', '..', 'temp');
  const dir = await fs.mkdtemp(path.join(safeTmpDir, 'exposys-local-'));
  const fileName = language === 'java' ? 'Main.java' : `main.${lang.ext}`;
  const filePath = path.join(dir, fileName);
  const binPath = path.join(dir, 'main_bin');

  try {
    const fileContent = langKey === 'javascript' ? wrapJsCode(code ?? '') : (code ?? '');
    await fs.writeFile(filePath, fileContent, 'utf8');

    if (lang.compile) {
      const compile = lang.compile(filePath, binPath, dir);
      const compileOut = await execWithTimeout({
        cmd: compile.cmd,
        args: compile.args,
        stdin: '',
        timeoutMs: Math.max(1000, Number(timeLimit || 5) * 1000),
      });

      if (compileOut.code !== 0) {
        return toResult({
          status: 'compile_error',
          stdout: compileOut.stdout,
          stderr: compileOut.stderr || `Compiler exited with code ${compileOut.code}`,
          timeMs: compileOut.timeMs,
          exitCode: compileOut.code,
        });
      }
    }

    const { cmd, args } = lang.run(filePath, binPath, dir);
    const out = await execWithTimeout({
      cmd,
      args,
      stdin,
      timeoutMs: Math.max(1000, Number(timeLimit || 5) * 1000),
    });

    if (out.code !== 0) {
      return toResult({
        status: out.stderr ? 'compile_error' : 'runtime_error',
        stdout: out.stdout,
        stderr: out.stderr || `Process exited with code ${out.code}`,
        timeMs: out.timeMs,
        exitCode: out.code,
      });
    }

    return toResult({
      status: 'accepted',
      stdout: out.stdout,
      stderr: out.stderr,
      timeMs: out.timeMs,
      memoryMb: 0,
      exitCode: out.code,
    });
  } catch (err) {
    const isTimeout = String(err.message || '').toLowerCase().includes('timeout');
    const isMissingTool = err.code === 'ENOENT' || String(err.message || '').includes('ENOENT');
    return toResult({
      status: isTimeout ? 'time_limit_exceeded' : isMissingTool ? 'compile_error' : 'runtime_error',
      stderr: isMissingTool
        ? `Required local compiler/runtime not found for ${language}. Install it locally or run with Docker enabled.`
        : err.message || 'Local execution failed',
      timeMs: 0,
      exitCode: 1,
    });
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
};

export const runAgainstTestCasesLocally = async ({
  code,
  language,
  testCases = [],
  onProgress = () => {},
}) => {
  const results = [];
  let passed = 0;
  const total = testCases.length;

  for (let i = 0; i < testCases.length; i += 1) {
    const tc = testCases[i];
    const result = await executeCodeLocally({
      code,
      language,
      stdin: tc.input || '',
      timeLimit: 5,
    });
    const actual = (result.stdout || '').trim();
    const expected = (tc.expected_output || tc.expected || '').trim();
    const ok = result.status === 'accepted' && actual === expected;
    if (ok) passed += 1;

    results.push({
      test_case_index: i,
      input: tc.input,
      expected_output: expected,
      actual_output: actual,
      passed: ok,
      time_ms: Math.ceil(parseFloat(result.time || '0') * 1000),
      memory_kb: parseInt(result.memory || '0', 10) * 1024,
      error_message: result.stderr || null,
      is_hidden: !!tc.is_hidden,
      status: ok ? 'accepted' : (result.status === 'accepted' ? 'wrong_answer' : result.status),
      label: tc.label,
    });

    onProgress({ caseIndex: i + 1, total, passed });
  }

  return {
    passed,
    total,
    results,
    status: passed === total ? 'accepted' : 'wrong_answer',
  };
};

export default {
  executeCodeLocally,
  runAgainstTestCasesLocally,
};

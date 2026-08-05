/**
 * OneCompiler API Integration Service
 * Handles secure code execution via OneCompiler API
 * API Key is stored only in backend .env file
 */

import axios from 'axios';
import { AppError } from '../../middlewares/errorHandler.js';
import { getLanguageId, isLanguageSupported } from './languages.js';

const ONECOMPILER_API_URL = process.env.ONECOMPILER_API_URL || 'https://api.onecompiler.com/v1';
const API_KEY = process.env.ONECOMPILER_API_KEY;

// Validate API key exists
if (!API_KEY) {
  console.warn('⚠️  WARNING: ONECOMPILER_API_KEY not set in .env. Code execution will fail.');
}

/**
 * Create OneCompiler API client with proper configuration
 */
const createCompilerClient = () => {
  return axios.create({
    baseURL: ONECOMPILER_API_URL,
    timeout: parseInt(process.env.ONECOMPILER_TIMEOUT || '30000', 10),
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY,
    },
  });
};

/**
 * Validate execution request
 * @throws {AppError}
 */
const validateRequest = ({ code, language, input }) => {
  if (!code || typeof code !== 'string') {
    throw new AppError('Code is required and must be a string', 400);
  }

  if (!language || typeof language !== 'string') {
    throw new AppError('Language is required and must be a string', 400);
  }

  if (!isLanguageSupported(language)) {
    throw new AppError(
      `Language "${language}" is not supported. Supported: python, javascript, java, cpp, c`,
      400
    );
  }

  if (input && typeof input !== 'string') {
    throw new AppError('Input must be a string', 400);
  }

  if (code.length > 64000) {
    throw new AppError('Code exceeds maximum length (64KB)', 400);
  }
};

/**
 * Build OneCompiler API request payload
 */
const getLanguageFileName = (language) => {
  const extMap = {
    python: 'py',
    javascript: 'js',
    java: 'java',
    cpp: 'cpp',
    c: 'c',
  };
  const normalized = language?.toLowerCase();
  if (normalized === 'java') {
    return 'Main.java';
  }
  return `main.${extMap[normalized] || 'txt'}`;
};

const buildPayload = ({ code, language, input }) => {
  return {
    language: getLanguageId(language),
    stdin: input ? input.trim() : '',
    files: [
      {
        name: getLanguageFileName(language),
        content: code.trim(),
      },
    ],
  };
};

/**
 * Normalize API response into standard execution result format
 */
const normalizeResponse = (response) => {
  const data = response.data || {};

  // Check for compilation errors
  if (data.compilationError) {
    return {
      status: 'compilation_error',
      status_description: 'Compilation Error',
      stdout: '',
      stderr: data.compilationError.message || data.compilationError,
      compile_output: data.compilationError.message || data.compilationError,
      time: '0',
      memory: '0',
      token: data.token || null,
    };
  }

  // Check for runtime errors
  if (data.runtimeError) {
    return {
      status: 'runtime_error',
      status_description: 'Runtime Error',
      stdout: data.output || '',
      stderr: data.runtimeError.message || data.runtimeError,
      compile_output: '',
      time: data.executionTime ? String((data.executionTime / 1000).toFixed(3)) : '0',
      memory: data.memoryUsed ? String(data.memoryUsed) : '0',
      token: data.token || null,
    };
  }

  // Check for timeout or API execution failures
  if (data.status === 'failed') {
    return {
      status: 'runtime_error',
      status_description: 'Execution Failed',
      stdout: data.stdout || '',
      stderr: data.error || data.exception || '',
      compile_output: '',
      time: data.executionTime ? String((data.executionTime / 1000).toFixed(3)) : '0',
      memory: data.memoryUsed ? String(data.memoryUsed) : '0',
      token: data.token || null,
    };
  }

  // Successful execution
  return {
    status: 'accepted',
    status_description: 'Accepted',
    stdout: data.stdout || '',
    stderr: data.stderr || '',
    compile_output: '',
    time: data.executionTime ? String((data.executionTime / 1000).toFixed(3)) : '0',
    memory: data.memoryUsed ? String(data.memoryUsed) : '0',
    token: data.token || null,
  };
};

/**
 * Execute code via OneCompiler API
 * @param {Object} params - Execution parameters
 * @param {string} params.code - Source code to execute
 * @param {string} params.language - Programming language
 * @param {string} [params.input] - Standard input (stdin)
 * @param {number} [params.timeLimit] - Execution timeout in seconds (1-10)
 * @param {number} [params.memoryLimit] - Memory limit in MB (unused for OneCompiler, kept for compatibility)
 * @returns {Promise<Object>} Execution result
 * @throws {AppError}
 */
export const executeCode = async ({
  code,
  language,
  input = '',
  stdin = '',
  timeLimit = 5,
  memoryLimit = 256,
}) => {
  const actualInput = input || stdin;
  // Validate inputs
  validateRequest({ code, language, input: actualInput });

  if (!API_KEY) {
    throw new AppError(
      'OneCompiler API key not configured. Set ONECOMPILER_API_KEY in server/.env',
      503
    );
  }

  try {
    const client = createCompilerClient();
    const payload = buildPayload({ code, language, input: actualInput });

    // Add rate limiting info to logs
    console.log(`[OneCompiler] Executing ${language} code...`);

    const response = await client.post('/run', payload);
    const normalizedResult = normalizeResponse(response);

    // Log execution for debugging
    console.log(
      `[OneCompiler] Execution completed: ${normalizedResult.status} (${normalizedResult.time}s)`
    );

    return normalizedResult;
  } catch (error) {
    // Handle API authentication errors
    if (error.response?.status === 401 || error.response?.status === 403) {
      console.error('[OneCompiler] Authentication failed - check ONECOMPILER_API_KEY');
      throw new AppError(
        'OneCompiler API authentication failed. Check your API key in server/.env',
        401
      );
    }

    // Handle API rate limiting
    if (error.response?.status === 429) {
      throw new AppError(
        'API rate limit exceeded. Please try again in a few moments.',
        429
      );
    }

    // Handle network errors
    if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
      throw new AppError(
        'Unable to connect to OneCompiler API. Please check your internet connection.',
        503
      );
    }

    // Handle timeout
    if (error.code === 'ECONNABORTED') {
      throw new AppError(
        'OneCompiler API request timeout. The code took too long to execute or compile.',
        504
      );
    }

    // Generic error handling
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'Code execution failed';

    console.error('[OneCompiler] Error:', message);
    throw new AppError(message, error.response?.status || 500);
  }
};

/**
 * Run code against multiple test cases
 * @param {Object} params
 * @param {string} params.code - Source code
 * @param {string} params.language - Programming language
 * @param {Array} params.testCases - Array of test case objects
 * @returns {Promise<Object>} Results object with passed count and detailed results
 */
export const runAgainstTestCases = async ({
  code,
  language,
  testCases = [],
}) => {
  if (!Array.isArray(testCases)) {
    throw new AppError('testCases must be an array', 400);
  }

  if (testCases.length === 0) {
    return {
      passed: 0,
      total: 0,
      results: [],
    };
  }

  const results = [];
  let passed = 0;

  for (let index = 0; index < testCases.length; index += 1) {
    const testCase = testCases[index] || {};
    const expectedOutput = String(testCase.expected_output ?? testCase.expected ?? '').trim();
    const testCaseLabel = testCase.label || `Test Case ${index + 1}`;
    const testInput = testCase.input || '';

    try {
      // Execute code with test input
      const result = await executeCode({
        code,
        language,
        input: testInput,
        timeLimit: testCase.time_limit_ms ? Math.ceil(testCase.time_limit_ms / 1000) : 5,
        memoryLimit: testCase.memory_limit_mb || 256,
      });

      const actualOutput = (result.stdout || '').trim();
      const testPassed = result.status === 'accepted' && actualOutput === expectedOutput;

      if (testPassed) {
        passed += 1;
      }

      results.push({
        label: testCaseLabel,
        test_case_index: index,
        expected_output: expectedOutput,
        actual_output: actualOutput,
        passed: testPassed,
        status: result.status,
        time_ms: Math.round(Number(result.time || 0) * 1000),
        memory_kb: Number(result.memory || 0) * 1024,
        error_message: result.status !== 'accepted' ? (result.stderr || result.compile_output || 'Failed') : '',
        is_hidden: testCase.is_hidden ? 1 : 0,
      });
    } catch (err) {
      // If test case execution fails, mark it as failed
      results.push({
        label: testCaseLabel,
        test_case_index: index,
        expected_output: expectedOutput,
        actual_output: '',
        passed: false,
        status: 'error',
        time_ms: 0,
        memory_kb: 0,
        error_message: err.message || 'Test case execution failed',
        is_hidden: testCase.is_hidden ? 1 : 0,
      });
    }
  }

  return {
    passed,
    total: testCases.length,
    results,
  };
};

/**
 * Check OneCompiler API health
 * @returns {Promise<Object>}
 */
export const checkHealth = async () => {
  if (!API_KEY) {
    return {
      status: 'error',
      message: 'ONECOMPILER_API_KEY not configured',
    };
  }

  try {
    const client = createCompilerClient();
    const response = await client.get('/languages');
    const languages = Array.isArray(response.data) ? response.data : [];
    return {
      status: 'ok',
      message: 'OneCompiler API is healthy',
      data: { languages: languages.length },
    };
  } catch (error) {
    return {
      status: 'error',
      message: error.response?.data?.error || error.message,
    };
  }
};

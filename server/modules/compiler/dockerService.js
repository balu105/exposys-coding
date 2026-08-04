import Docker from 'dockerode';
import { AppError } from '../../middlewares/errorHandler.js';
import { promisify } from 'util';

/**
 * Enterprise-grade Docker-based code execution service
 * Provides secure, isolated code execution with resource limits
 */

const docker = new Docker();

const LANGUAGE_CONFIG = {
  python:     { image: 'python:3.11-slim', cmd: 'python', fileName: 'main.py', timeout: 5000 },
  javascript: { image: 'node:18-alpine', cmd: 'node', fileName: 'index.js', timeout: 5000 },
  java:       { image: 'openjdk:17-slim', cmd: 'java', fileName: 'Main.java', timeout: 10000 },
  cpp:        { image: 'gcc:11-bullseye', cmd: 'g++', fileName: 'main.cpp', timeout: 5000 },
  c:          { image: 'gcc:11-bullseye', cmd: 'gcc', fileName: 'main.c', timeout: 5000 },
  go:         { image: 'golang:1.21-alpine', cmd: 'go', fileName: 'main.go', timeout: 5000 },
  rust:       { image: 'rust:latest', cmd: 'rustc', fileName: 'main.rs', timeout: 10000 },
};

const DOCKER_VERSION_TIMEOUT_MS = 5000;
const SHELL = 'sh';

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

const withTimeout = async (promise, timeoutMs) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error('Docker verification timeout')), timeoutMs)),
]);

/**
 * Normalize language to supported format
 */
const normalizeLanguage = (language) => {
  const normalized = language?.toLowerCase();
  if (normalized === 'js' || normalized === 'nodejs') return LANGUAGE_CONFIG.javascript;
  return LANGUAGE_CONFIG[normalized] || LANGUAGE_CONFIG.python;
};

/**
 * Build execution command based on language
 */
const buildExecutionCommand = (language, fileName) => {
  const normalized = language?.toLowerCase();
  const commands = {
    python: `python ${fileName}`,
    javascript: `node ${fileName}`,
    js: `node ${fileName}`,
    nodejs: `node ${fileName}`,
    java: 'javac Main.java && java Main',
    cpp: `g++ -O2 -o main ${fileName} && ./main`,
    c: `gcc -O2 -o main ${fileName} && ./main`,
    go: `go run ${fileName}`,
    rust: `rustc -O ${fileName} && ./main`,
  };
  return commands[normalized] || `python ${fileName}`;
};

/**
 * Execute code in isolated Docker container with resource limits
 * 
 * @param {Object} options
 * @param {string} options.code - Source code to execute
 * @param {string} options.language - Programming language
 * @param {string} options.stdin - Input for the program
 * @param {number} options.timeLimit - Time limit in seconds (default: 5)
 * @param {number} options.memoryLimit - Memory limit in MB (default: 256)
 * @returns {Promise<Object>} Execution result
 */
export const executeCodeInDocker = async ({
  code,
  language = 'python',
  stdin = '',
  timeLimit = 5,
  memoryLimit = 256,
}) => {
  if (!code) throw new AppError('Code is required', 400);

  const lang = normalizeLanguage(language);
  const fileName = lang.fileName;
  const executionCmd = buildExecutionCommand(language, fileName);

  let container = null;
  const startTime = Date.now();

  const fileContent = language?.toLowerCase() === 'javascript' || language?.toLowerCase() === 'js' || language?.toLowerCase() === 'nodejs'
    ? wrapJsCode(code)
    : code;

  try {
    // Create container with resource limits
    const fileMarker = `EOF_CODE_${Date.now()}`;
    const commandScript = `cat <<'${fileMarker}' > ${fileName}\n${code}\n${fileMarker}\n${executionCmd}`;

    container = await docker.createContainer({
      Image: lang.image,
      Cmd: [SHELL, '-c', commandScript],
      HostConfig: {
        // Resource limits for security and stability
        Memory: memoryLimit * 1024 * 1024, // Convert MB to bytes
        MemorySwap: memoryLimit * 1024 * 1024,
        CpuShares: 1024, // CPU allocation (1024 = 1 core)
        CpuPeriod: 100000,
        CpuQuota: 50000, // 50% CPU
        PidsLimit: 10, // Max 10 processes
        NetworkMode: 'none', // Disable network access
        ReadonlyRootfs: false,
        CapDrop: ['ALL'], // Drop all capabilities
        SecurityOpt: ['no-new-privileges:true'],
      },
      OpenStdin: true,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      Tty: false,
    });

    // Start container
    await container.start();

    // Attach streams for stdin/stdout/stderr
    const stream = await container.attach({
      stream: true,
      stdout: true,
      stderr: true,
      stdin: true,
    });

    // Write stdin to container
    if (stdin) {
      stream.write(stdin);
    }
    stream.end();

    // Collect output with timeout
    let stdout = '';
    let stderr = '';

    const outputPromise = new Promise((resolve, reject) => {
      stream.on('data', (chunk) => {
        // Parse Docker multiplexed stream format
        const header = chunk.slice(0, 8);
        const data = chunk.slice(8);
        
        // Check stream type: 1=stdout, 2=stderr
        if (header[0] === 1) stdout += data.toString();
        else if (header[0] === 2) stderr += data.toString();
      });

      stream.on('end', () => resolve());
      stream.on('error', (err) => reject(err));
    });

    // Wait for output with timeout
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error('Execution timeout')),
        timeLimit * 1000
      )
    );

    await Promise.race([outputPromise, timeoutPromise]);

    // Get container stats
    const inspectData = await container.inspect();
    const executionTime = (Date.now() - startTime) / 1000;

    // Determine status
    let status = 'accepted';
    let statusDescription = 'Accepted';

    if (stderr.includes('SyntaxError') || stderr.includes('error:')) {
      status = 'compile_error';
      statusDescription = 'Compilation Error';
    } else if (inspectData.State.ExitCode !== 0 && inspectData.State.ExitCode !== null) {
      status = 'runtime_error';
      statusDescription = `Runtime Error (Exit code: ${inspectData.State.ExitCode})`;
    }

    // Estimate memory usage (Docker doesn't provide exact measurements easily)
    const estimatedMemory = Math.min(Math.ceil(memoryLimit * 0.5), memoryLimit);

    return {
      status,
      status_description: statusDescription,
      stdout: stdout.trim(),
      stderr: stderr.trim(),
      compile_output: stderr.trim(),
      time: executionTime.toFixed(3),
      memory: estimatedMemory.toString(),
      exitCode: inspectData.State.ExitCode,
    };
  } catch (err) {
    let status = 'error';
    let stderr = err.message;

    if (err.message.includes('timeout')) {
      status = 'time_limit_exceeded';
      stderr = `Execution exceeded ${timeLimit} seconds`;
    } else if (err.message.includes('out of memory')) {
      status = 'memory_limit_exceeded';
      stderr = `Memory exceeded ${memoryLimit}MB`;
    } else if (err.code === 'ENOENT' || err.message.includes('not found')) {
      status = 'error';
      stderr = 'Docker execution service error';
    }

    return {
      status,
      status_description: status.replace(/_/g, ' ').toUpperCase(),
      stdout: '',
      stderr,
      compile_output: stderr,
      time: ((Date.now() - startTime) / 1000).toFixed(3),
      memory: '0',
    };
  } finally {
    // Clean up container
    if (container) {
      try {
        await container.stop({ t: 1 }).catch(() => {}); // 1 second timeout
        await container.remove({ force: true }).catch(() => {}); // Force remove if still running
      } catch (cleanupErr) {
        console.error('[Docker] Cleanup error:', cleanupErr.message);
      }
    }
  }
};

/**
 * Execute code against multiple test cases with streaming results
 * 
 * @param {Object} options
 * @param {string} options.code - Source code
 * @param {string} options.language - Programming language
 * @param {Array} options.testCases - Array of test cases {input, expected_output}
 * @param {Function} options.onProgress - Callback for streaming results
 * @returns {Promise<Object>} Overall results
 */
export const runAgainstTestCasesWithStreaming = async ({
  code,
  language,
  testCases = [],
  onProgress = () => {},
}) => {
  const results = [];
  let passed = 0;
  let total = testCases.length;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    
    try {
      // Stream progress
      onProgress({
        type: 'test_start',
        caseIndex: i,
        total,
      });

      const result = await executeCodeInDocker({
        code,
        language,
        stdin: testCase.input || '',
        timeLimit: 5,
        memoryLimit: 256,
      });

      const actual = (result.stdout || '').trim();
      const expected = (testCase.expected_output || '').trim();
      const testPassed = actual === expected;

      if (testPassed) passed++;

      results.push({
        test_case_index: i,
        input: testCase.input,
        expected_output: expected,
        actual_output: actual,
        passed: testPassed,
        time_ms: Math.ceil(parseFloat(result.time) * 1000),
        memory_kb: parseInt(result.memory) * 1024,
        error_message: result.stderr || null,
        is_hidden: testCase.is_hidden || false,
        status: result.status,
      });

      // Stream result
      onProgress({
        type: 'test_complete',
        caseIndex: i,
        passed: testPassed,
        result: results[i],
        total,
      });
    } catch (err) {
      results.push({
        test_case_index: i,
        input: testCase.input,
        expected_output: testCase.expected_output,
        actual_output: '',
        passed: false,
        error_message: err.message,
        is_hidden: testCase.is_hidden || false,
        status: 'error',
      });

      onProgress({
        type: 'test_error',
        caseIndex: i,
        error: err.message,
        total,
      });
    }
  }

  return {
    passed,
    total,
    results,
    status: passed === total ? 'accepted' : 'wrong_answer',
  };
};

/**
 * Verify Docker is available and working
 */
export const verifyDockerAvailability = async () => {
  try {
    const version = await withTimeout(docker.version(), DOCKER_VERSION_TIMEOUT_MS);
    console.log('[Docker] Service available:', version.Version);
    return true;
  } catch (err) {
    console.error('[Docker] Service unavailable:', err.message);
    return false;
  }
};

export default {
  executeCodeInDocker,
  runAgainstTestCasesWithStreaming,
  verifyDockerAvailability,
};

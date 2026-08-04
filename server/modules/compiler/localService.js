import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import path from 'path';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';
import { fileURLToPath } from 'url';

import { executeCodeLocally } from './localExecutorService.js';

/**
 * Local Process Execution Service
 * Runs code directly on the host using installed Python and Node.js
 */

import axios from 'axios';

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

export const executeCode = async ({ code, language, stdin = '', timeLimit = 5 }) => {
  const lang = language.toLowerCase();
  const isPython = lang === 'python';
  const isJs = lang === 'javascript' || lang === 'js' || lang === 'nodejs';
  const isJava = lang === 'java';
  const isC = lang === 'c';
  const isCpp = lang === 'cpp' || lang === 'c++';

  if (!isPython && !isJs && !isJava && !isC && !isCpp) {
    return {
      status: 'error',
      status_description: 'Unsupported Language',
      stdout: '',
      stderr: `Language ${language} is not supported.`,
      compile_output: '',
      time: '0',
      memory: '0'
    };
  }

  // --- C and C++ via local compiler if available, otherwise Paiza API fallback ---
  if (isC || isCpp) {
    const localResult = await executeCodeLocally({ code, language, stdin, timeLimit });
    if (localResult.status !== 'compile_error' || !localResult.stderr.includes('Required local compiler/runtime not found')) {
      return localResult;
    }

    try {
      const paizaLang = isC ? 'c' : 'cpp';
      const createRes = await axios.post('https://api.paiza.io/runners/create', {
        source_code: code,
        language: paizaLang,
        input: stdin,
        api_key: 'guest'
      });

      const id = createRes.data.id;
      let status = 'running';
      let details;

      const startTime = Date.now();
      while (status !== 'completed') {
        if (Date.now() - startTime > timeLimit * 1000 + 5000) {
          throw new Error('Timeout while polling Paiza API');
        }
        await new Promise(r => setTimeout(r, 1000));
        const statusRes = await axios.get(`https://api.paiza.io/runners/get_details?id=${id}&api_key=guest`);
        status = statusRes.data.status;
        details = statusRes.data;
      }

      let finalStatus = 'accepted';
      let finalDesc = 'Accepted';

      if (details.build_result === 'failure') {
        finalStatus = 'compile_error';
        finalDesc = 'Compilation Error';
      } else if (details.result !== 'success') {
        finalStatus = 'runtime_error';
        finalDesc = 'Runtime Error';
      }

      return {
        status: finalStatus,
        status_description: finalDesc,
        stdout: (details.stdout || '').trim(),
        stderr: (details.stderr || details.build_stderr || '').trim(),
        compile_output: (details.build_stderr || '').trim(),
        time: details.time || '0',
        memory: details.memory || '0'
      };
    } catch (err) {
      const apiError = err?.response?.data || err?.message || 'Unknown Paiza error';
      return {
        status: 'error',
        status_description: 'API Error',
        stdout: '',
        stderr: `Paiza API Error: ${typeof apiError === 'string' ? apiError : JSON.stringify(apiError)}`,
        compile_output: '',
        time: '0',
        memory: '0'
      };
    }
  }

  // --- Python, JS, Java via Local Process ---
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const tmpDir = path.join(__dirname, '..', '..', '..', 'temp');
  const fileId = uuidv4().replace(/-/g, '');
  let fileName, compileCmd, runCmd, runArgs;

  if (isPython) {
    fileName = path.join(tmpDir, `script_${fileId}.py`);
    runCmd = 'python';
    runArgs = [fileName];
  } else if (isJs) {
    fileName = path.join(tmpDir, `script_${fileId}.cjs`);
    runCmd = 'node';
    runArgs = [fileName];
  } else if (isJava) {
    fileName = path.join(tmpDir, `Main_${fileId}.java`);
    compileCmd = ['javac', [fileName]];
    runCmd = 'java';
    runArgs = ['-cp', tmpDir, `Main_${fileId}`];
    code = code.replace(/public\s+class\s+([a-zA-Z0-9_]+)/g, `public class Main_${fileId}`);
  }

  try {
    const fileContent = isJs ? wrapJsCode(code) : code;
    await fs.writeFile(fileName, fileContent);

    if (compileCmd) {
      try {
        await new Promise((resolve, reject) => {
          execFile(compileCmd[0], compileCmd[1], { timeout: 10000 }, (error, stdout, stderr) => {
            if (error) reject(new Error(stderr || stdout || error.message));
            else resolve();
          });
        });
      } catch (compileErr) {
        let msg = compileErr.message;
        if (msg.includes('ENOENT')) msg = `Compiler not found for ${language}.`;
        return {
          status: 'compile_error',
          status_description: 'Compilation Error',
          stdout: '',
          stderr: msg,
          compile_output: msg,
          time: '0',
          memory: '0'
        };
      }
    }

    return await new Promise((resolve) => {
      const startTime = Date.now();

      const child = execFile(runCmd, runArgs, { timeout: timeLimit * 1000 }, (error, stdout, stderr) => {
        const executionTime = ((Date.now() - startTime) / 1000).toFixed(3);

        if (error) {
          let status = 'runtime_error';
          let statusDesc = 'Runtime Error';
          if (error.killed) {
            status = 'time_limit_exceeded';
            statusDesc = 'Time Limit Exceeded';
          }
          resolve({
            status,
            status_description: statusDesc,
            stdout: stdout.trim(),
            stderr: stderr.trim() || error.message,
            compile_output: '',
            time: executionTime,
            memory: '0'
          });
        } else {
          resolve({
            status: 'accepted',
            status_description: 'Accepted',
            stdout: stdout.trim(),
            stderr: stderr.trim(),
            compile_output: '',
            time: executionTime,
            memory: '0'
          });
        }
      });

      if (stdin) {
        child.stdin.write(stdin);
        child.stdin.end();
      }
    });
  } catch (err) {
    return {
      status: 'error',
      status_description: 'Server Error',
      stdout: '',
      stderr: err.message,
      compile_output: '',
      time: '0',
      memory: '0'
    };
  } finally {
    try {
      await fs.unlink(fileName);
      if (isJava) await fs.unlink(path.join(tmpDir, `Main_${fileId}.class`));
    } catch (e) { }
  }
};

export const runAgainstTestCases = async ({ code, language, testCases = [] }) => {
  const results = [];
  let passed = 0;

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    const expected = String(testCase.expected_output || testCase.expected || '').trim();

    const result = await executeCode({
      code,
      language,
      stdin: testCase.input || '',
      timeLimit: testCase.time_limit_ms ? testCase.time_limit_ms / 1000 : 5
    });

    const actual = (result.stdout || '').trim();
    const testPassed = result.status === 'accepted' && actual === expected;
    if (testPassed) passed++;

    results.push({
      test_case_index: i,
      label: testCase.label || `Test Case ${i + 1}`,
      input: testCase.input,
      expected_output: expected,
      actual_output: actual,
      passed: testPassed,
      status: result.status,
      time_ms: Math.round(parseFloat(result.time) * 1000),
      memory_kb: 0,
      error_message: result.status !== 'accepted' ? result.stderr : '',
      is_hidden: testCase.is_hidden ? 1 : 0
    });
  }

  return { passed, total: testCases.length, results };
};

export default { executeCode, runAgainstTestCases };

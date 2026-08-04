import axios from 'axios';
import { AppError } from '../middlewares/errorHandler.js';

const JDOODLE_CLIENT_ID = process.env.JDOODLE_CLIENT_ID;
const JDOODLE_CLIENT_SECRET = process.env.JDOODLE_CLIENT_SECRET;

const LANGUAGE_MAP = {
  python: 'python3',
  javascript: 'nodejs',
  java: 'java',
  cpp: 'cpp17',
  c: 'c',
};

/**
 * JDoodle API Service
 */
export const executeCode = async ({ code, language, stdin = '', timeLimit = 5 }) => {
  if (!JDOODLE_CLIENT_ID || !JDOODLE_CLIENT_SECRET) {
    throw new AppError('JDoodle credentials not configured', 503);
  }

  try {
    const payload = {
      clientId: JDOODLE_CLIENT_ID,
      clientSecret: JDOODLE_CLIENT_SECRET,
      script: code,
      language: LANGUAGE_MAP[language?.toLowerCase()] || 'python3',
      versionIndex: '0',
      stdin: stdin,
    };

    const response = await axios.post('https://api.jdoodle.com/v1/execute', payload, {
      timeout: timeLimit * 1000 + 2000,
    });

    const { output, statusCode, memory, cpuTime } = response.data;

    return {
      status: statusCode === 200 ? 'accepted' : 'error',
      status_description: statusCode === 200 ? 'Accepted' : 'Runtime Error',
      stdout: output || '',
      stderr: statusCode !== 200 ? output : '',
      compile_output: '',
      time: cpuTime || '0',
      memory: memory || '0',
      _raw: response.data,
    };
  } catch (err) {
    console.error('[JDoodle] Error:', err.message);
    throw new AppError('JDoodle execution failed: ' + (err.response?.data?.error || err.message), err.response?.status || 500);
  }
};

export default { executeCode };

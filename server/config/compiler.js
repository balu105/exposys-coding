import axios from 'axios';

/**
 * Compiler configuration
 */
export const compilerConfig = {
  provider: process.env.CLOUD_COMPILER_PROVIDER || 'onecompiler',
  apiUrl: process.env.ONECOMPILER_API_URL || 'https://api.onecompiler.com/v1',
  timeout: parseInt(process.env.COMPILER_TIMEOUT || '30000', 10),
  maxCodeSize: 64000, // 64KB
  supportedLanguages: ['python', 'javascript', 'java', 'cpp', 'c'],
};

/**
 * Generic request helper for external compiler APIs
 */
export const compileRequest = async ({ path, method = 'post', payload }) => {
  const url = `${compilerConfig.apiUrl}/${path}`;
  return axios({
    url,
    method,
    data: payload,
    timeout: compilerConfig.timeout,
  });
};

export const getCompilerHealth = async () => {
  return checkHealth();
};

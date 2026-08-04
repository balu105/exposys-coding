/**
 * Compiler Execution Engine
 * Smart Router: Uses Docker Sandbox (Production) if available, falls back to Local Execution (Dev) if not.
 */
import dockerService from './dockerService.js';
import localService from './localService.js';

export const executeCode = async (params) => {
  const isDockerAvailable = await dockerService.verifyDockerAvailability();
  if (isDockerAvailable) {
    return await dockerService.executeCodeInDocker(params);
  }
  console.warn('[ExecutionEngine] Docker unavailable. Falling back to local host execution.');
  return await localService.executeCode(params);
};

export const runAgainstTestCases = async (params) => {
  const isDockerAvailable = await dockerService.verifyDockerAvailability();
  if (isDockerAvailable) {
    return await dockerService.runAgainstTestCasesWithStreaming(params);
  }
  console.warn('[ExecutionEngine] Docker unavailable. Falling back to local host execution.');
  return await localService.runAgainstTestCases(params);
};

export const checkHealth = async () => {
  const isDockerAvailable = await dockerService.verifyDockerAvailability();
  return {
    status: 'ok',
    message: isDockerAvailable ? 'Using isolated Docker Sandbox (Production Ready)' : 'Using Local Process Execution (Development Mode)'
  };
};

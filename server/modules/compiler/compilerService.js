import {
  executeCodeInDocker,
  runAgainstTestCasesWithStreaming as dockerRunAgainstTestCases,
  verifyDockerAvailability,
} from './dockerService.js';
import localService from './localService.js';
import {
  executeCode as executeOneCompiler,
  runAgainstTestCases as runOneCompiler,
  checkHealth as checkOneCompilerHealth,
} from './onecompiler.js';

const {
  executeCode: executeCodeLocally,
  runAgainstTestCases: runAgainstTestCasesLocally,
} = localService;

const EXECUTION_ENGINE = (process.env.EXECUTION_ENGINE || 'docker').toLowerCase();
const ENABLE_DOCKER_EXECUTION = process.env.ENABLE_DOCKER_EXECUTION !== 'false';
const ENABLE_LOCAL_EXECUTION_FALLBACK = process.env.ENABLE_LOCAL_EXECUTION_FALLBACK !== 'false';
const MAX_CONCURRENT_EXECUTIONS = Math.max(1, parseInt(process.env.MAX_CONCURRENT_EXECUTIONS || '4', 10));
const DOCKER_RECHECK_MS = Math.max(5000, parseInt(process.env.DOCKER_RECHECK_MS || '30000', 10));

let dockerAvailableCache = null;
let dockerLastCheckedAt = 0;
let activeExecutions = 0;
const waitingExecutions = [];

const runWithExecutionSlot = async (fn) => {
  if (activeExecutions >= MAX_CONCURRENT_EXECUTIONS) {
    await new Promise((resolve) => waitingExecutions.push(resolve));
  }

  activeExecutions += 1;
  try {
    return await fn();
  } finally {
    activeExecutions -= 1;
    const next = waitingExecutions.shift();
    if (next) next();
  }
};

const assertDockerMode = () => {
  if (EXECUTION_ENGINE !== 'docker') {
    throw new Error(
      `Unsupported EXECUTION_ENGINE=${EXECUTION_ENGINE}. This platform is configured for docker-only execution.`
    );
  }
  if (!ENABLE_DOCKER_EXECUTION) {
    throw new Error('Docker execution is disabled by ENABLE_DOCKER_EXECUTION=false.');
  }
};

const ensureDockerAvailable = async () => {
  if (dockerAvailableCache === true) return true;
  if (dockerAvailableCache === false && Date.now() - dockerLastCheckedAt < DOCKER_RECHECK_MS) {
    throw new Error('Docker engine is unavailable. Start Docker and retry.');
  }

  dockerLastCheckedAt = Date.now();
  const available = await verifyDockerAvailability();
  dockerAvailableCache = available;
  if (!available) {
    throw new Error('Docker engine is unavailable. Start Docker and retry.');
  }
  return true;
};

const withLocalFallback = async (fn) => {
  try {
    return await fn();
  } catch (err) {
    if (ENABLE_LOCAL_EXECUTION_FALLBACK) return null;
    throw err;
  }
};

export const checkDocker = async () => {
  if (EXECUTION_ENGINE === 'onecompiler') {
    const health = await checkOneCompilerHealth();
    if (health.status !== 'ok') {
      throw new Error(health.message || 'OneCompiler API health check failed');
    }
    return true;
  }
  assertDockerMode();
  return ensureDockerAvailable();
};

export const executeCode = async (options) => {
  if (EXECUTION_ENGINE === 'onecompiler') {
    return executeOneCompiler(options);
  }
  return runWithExecutionSlot(async () => {
    assertDockerMode();
    const dockerResult = await withLocalFallback(async () => {
      await ensureDockerAvailable();
      return executeCodeInDocker(options);
    });
    if (dockerResult) return dockerResult;
    return executeCodeLocally(options);
  });
};

export const runAgainstTestCases = async (options) => {
  if (EXECUTION_ENGINE === 'onecompiler') {
    return runOneCompiler(options);
  }
  return runWithExecutionSlot(async () => {
    assertDockerMode();
    const dockerResult = await withLocalFallback(async () => {
      await ensureDockerAvailable();
      return dockerRunAgainstTestCases(options);
    });
    if (dockerResult) return dockerResult;
    return runAgainstTestCasesLocally(options);
  });
};

export default {
  executeCode,
  runAgainstTestCases,
  checkDocker,
};

import compilerService from '../services/compilerService.js';
import { AppError } from '../middlewares/errorHandler.js';

export const getCompilerStatus = async (req, res, next) => {
  try {
    let health = 'healthy';
    let message = 'Self-hosted Docker execution is available.';
    try {
      await compilerService.checkDocker();
    } catch (err) {
      if (process.env.ENABLE_LOCAL_EXECUTION_FALLBACK !== 'false') {
        health = 'degraded';
        message = `Docker unavailable; local fallback enabled. ${err.message}`;
      } else {
        health = 'unavailable';
        message = err.message;
      }
    }

    res.json({
      success: true,
      provider: 'self-hosted-docker',
      executionEngine: process.env.EXECUTION_ENGINE || 'docker',
      localFallback: process.env.ENABLE_LOCAL_EXECUTION_FALLBACK !== 'false',
      health,
      supportedLanguages: ['python', 'javascript', 'java', 'cpp', 'c'],
      message,
    });
  } catch (err) {
    next(err);
  }
};

export const runCloudCode = async (req, res, next) => {
  try {
    const { code, language, stdin = '', timeLimit, memoryLimit } = req.body;
    if (!code || !language) {
      throw new AppError('code and language are required', 400);
    }

    const result = await compilerService.executeCode({
      code,
      language,
      stdin,
      timeLimit: timeLimit || parseInt(process.env.EXECUTION_TIMEOUT_SECONDS || '5', 10),
      memoryLimit: memoryLimit || parseInt(process.env.MEMORY_LIMIT_MB || '256', 10),
    });

    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

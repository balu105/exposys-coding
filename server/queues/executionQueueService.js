import Queue from 'bull';
import Redis from 'ioredis';
import compilerService from '../modules/compiler/compilerService.js';
import { query } from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Enterprise-grade job queue system using BullMQ
 * Handles concurrent code execution with scalability and reliability
 */

const redisEnabled = process.env.ENABLE_REDIS === 'true';

// Redis connection for queue
const redisHost = process.env.REDIS_HOST || '127.0.0.1';
const redisPort = parseInt(process.env.REDIS_PORT, 10) || 6379;

const redis = redisEnabled ? new Redis({
  host: redisHost,
  port: redisPort,
  maxRetriesPerRequest: 3,
  connectTimeout: 5000,
  enableReadyCheck: true,
  enableOfflineQueue: false,
  retryStrategy: () => null,
}) : null;

let redisErrorLogged = false;
let redisCloseLogged = false;

if (redis) {
  redis.on('error', (err) => {
    if (!redisErrorLogged) {
      console.error('[ExecutionQueue] Redis error:', err.message);
      redisErrorLogged = true;
    }
  });

  redis.on('connect', () => {
    if (redisErrorLogged) {
      console.log('[ExecutionQueue] Redis reconnected');
      redisErrorLogged = false;
    } else {
      console.log('[ExecutionQueue] Connected to Redis');
    }
    redisCloseLogged = false;
  });

  redis.on('close', () => {
    if (!redisCloseLogged) {
      console.warn('[ExecutionQueue] Redis connection closed. Queue operations disabled until Redis is available.');
      redisCloseLogged = true;
    }
  });
}

// Create job queues
const codeExecutionQueue = redis ? new Queue('code-execution', {
  redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
    },
    removeOnFail: false,
  },
}) : null;

const submissionQueue = redis ? new Queue('submissions', {
  redis,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
}) : null;

/**
 * Setup queue event listeners for monitoring
 */
export const setupQueueListeners = (io) => {
  if (!codeExecutionQueue || !submissionQueue) {
    console.log('[ExecutionQueue] Redis disabled. Queue listeners not initialized.');
    return;
  }
  // Code Execution Queue Events
  codeExecutionQueue.on('active', (job) => {
    console.log(`[CodeExecution] Job ${job.id} started`);
  });

  codeExecutionQueue.on('progress', (job, progress) => {
    console.log(`[CodeExecution] Job ${job.id} progress: ${progress}%`);
    if (io && job.data.userId) {
      io.to(`user_${job.data.userId}`).emit('execution-progress', {
        jobId: job.id,
        progress,
      });
    }
  });

  codeExecutionQueue.on('completed', (job, result) => {
    console.log(`[CodeExecution] Job ${job.id} completed`);
    if (io && job.data.userId) {
      io.to(`user_${job.data.userId}`).emit('execution-complete', {
        jobId: job.id,
        result,
      });
    }
  });

  codeExecutionQueue.on('failed', (job, err) => {
    console.error(`[CodeExecution] Job ${job.id} failed:`, err.message);
    if (io && job.data.userId) {
      io.to(`user_${job.data.userId}`).emit('execution-error', {
        jobId: job.id,
        error: err.message,
      });
    }
  });

  // Submission Queue Events
  submissionQueue.on('active', (job) => {
    console.log(`[Submission] Job ${job.id} started`);
  });

  submissionQueue.on('completed', (job, result) => {
    console.log(`[Submission] Job ${job.id} completed`);
  });

  submissionQueue.on('failed', (job, err) => {
    console.error(`[Submission] Job ${job.id} failed:`, err.message);
  });
};

/**
 * Enqueue a code execution job (Run button)
 * 
 * @param {Object} jobData - Job data with code, language, stdin
 * @param {string} jobData.userId - User ID for socket communication
 * @param {string} jobData.testId - Test ID
 * @param {string} jobData.questionId - Question ID
 * @param {string} jobData.code - Source code
 * @param {string} jobData.language - Programming language
 * @param {string} jobData.stdin - Input for the code
 * @param {Function} jobData.onProgress - Progress callback
 * @returns {Promise<Object>} Job result
 */
export const enqueueCodeExecution = async (jobData) => {
  if (!codeExecutionQueue) {
    return compilerService.executeCode({
      code: jobData.code,
      language: jobData.language,
      stdin: jobData.stdin || '',
      timeLimit: 5,
      memoryLimit: 256,
    });
  }
  return new Promise((resolve, reject) => {
    codeExecutionQueue
      .add(jobData, {
        jobId: `exec_${uuidv4()}`,
        priority: jobData.priority || 10,
      })
      .then((job) => {
        console.log(`[CodeExecution] Job queued: ${job.id}`);
        // Listen for job completion
        job.finished()
          .then((result) => resolve(result))
          .catch((err) => reject(err));
      })
      .catch((err) => reject(err));
  });
};

/**
 * Enqueue a code submission (Submit button)
 * Runs against all hidden test cases
 * 
 * @param {Object} jobData - Job data for submission
 * @returns {Promise<Object>} Submission result
 */
export const enqueueSubmission = async (jobData) => {
  if (!submissionQueue) {
    throw new Error('Submission queue is disabled. Enable Redis to use async submission queue.');
  }
  return new Promise((resolve, reject) => {
    submissionQueue
      .add(jobData, {
        jobId: `sub_${uuidv4()}`,
        priority: 20, // Higher priority than code execution
      })
      .then((job) => {
        console.log(`[Submission] Job queued: ${job.id}`);
        job.finished()
          .then((result) => resolve(result))
          .catch((err) => reject(err));
      })
      .catch((err) => reject(err));
  });
};

/**
 * Get queue statistics for monitoring
 * @returns {Promise<Object>} Queue stats
 */
export const getQueueStats = async () => {
  if (!codeExecutionQueue || !submissionQueue) {
    return {
      codeExecution: null,
      submissions: null,
      queueEnabled: false,
      timestamp: new Date().toISOString(),
    };
  }
  try {
    const codeStats = await codeExecutionQueue.getJobCounts();
    const submissionStats = await submissionQueue.getJobCounts();

    return {
      codeExecution: codeStats,
      submissions: submissionStats,
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    console.error('[Queue] Stats error:', err.message);
    return null;
  }
};

/**
 * Setup queue processors (workers)
 * These process jobs from the queue
 */
export const setupQueueProcessors = () => {
  if (!codeExecutionQueue || !submissionQueue) {
    console.log('[ExecutionQueue] Redis disabled. Processors not initialized.');
    return;
  }
  // Process code execution jobs
  codeExecutionQueue.process(5, async (job) => {
    const { code, language, stdin, userId, testId, questionId, onProgress } = job.data;

    try {
      // Update submission status to running
      if (testId && questionId) {
        await query(
          'UPDATE submissions SET status = ? WHERE test_id = ? AND question_id = ? AND user_id = ? ORDER BY submitted_at DESC LIMIT 1',
          ['running', testId, questionId, userId]
        );
      }

      // Execute code
      job.progress(10); // Compilation started
      
      const result = await compilerService.executeCode({
        code,
        language,
        stdin: stdin || '',
        timeLimit: 5,
        memoryLimit: 256,
      });

      job.progress(100);
      return result;
    } catch (err) {
      console.error(`[CodeExecution] Job ${job.id} error:`, err.message);
      throw err;
    }
  });

  // Process submission jobs
  submissionQueue.process(3, async (job) => {
    const { code, language, testId, questionId, userId, allCode, isFinal } = job.data;

    try {
      if (isFinal) {
        // Final submission - score all questions
        const qRes = await query(
          'SELECT tq.question_id, tq.marks, q.hidden_test_cases FROM test_questions tq JOIN questions q ON tq.question_id = q.id WHERE tq.test_id = ?',
          [testId]
        );

        let totalScore = 0;
        let maxScore = 0;

        for (const q of qRes) {
          const submittedCode = allCode?.[q.question_id];
          maxScore += q.marks;

          if (!submittedCode) continue;

          const testCases = Array.isArray(q.hidden_test_cases)
            ? q.hidden_test_cases
            : JSON.parse(q.hidden_test_cases || '[]');

          if (!testCases || testCases.length === 0) continue;

          const { passed, total } = await compilerService.runAgainstTestCases({
            code: submittedCode,
            language,
            testCases,
            onProgress: (progress) => {
              const baseProgress = Math.ceil((progress.caseIndex / total) * 100);
              job.progress(baseProgress);
            },
          });

          const qScore = Math.round((passed / total) * q.marks);
          totalScore += qScore;

          // Save submission record
          const submissionId = uuidv4();
          await query(
            `INSERT INTO submissions (id, test_id, user_id, question_id, code, language, status, score, test_cases_passed, total_test_cases, is_final)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [submissionId, testId, userId, q.question_id, submittedCode, language, 'accepted', qScore, passed, total, 1]
          );
        }

        const finalScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

        // Update test assignment
        await query(
          "UPDATE test_assignments SET status = ?, completed_at = NOW(), final_score = ? WHERE test_id = ? AND user_id = ?",
          ['completed', finalScore, testId, userId]
        );

        job.progress(100);
        return {
          success: true,
          final_score: finalScore,
          message: 'Test submitted successfully',
        };
      } else {
        // Single question submission
        const qRes = await query(
          'SELECT q.hidden_test_cases, tq.marks FROM test_questions tq JOIN questions q ON tq.question_id = q.id WHERE tq.test_id = ? AND tq.question_id = ?',
          [testId, questionId]
        );

        if (!qRes || qRes.length === 0) {
          throw new Error('Question not found in test');
        }

        const testCases = Array.isArray(qRes[0].hidden_test_cases)
          ? qRes[0].hidden_test_cases
          : JSON.parse(qRes[0].hidden_test_cases || '[]');

        if (!testCases || testCases.length === 0) {
          return {
            success: true,
            status: 'accepted',
            test_cases_passed: 0,
            total_test_cases: 0,
            score: qRes[0].marks,
          };
        }

        const { passed, total, results } = await compilerService.runAgainstTestCases({
          code,
          language,
          testCases,
          onProgress: (progress) => {
            const baseProgress = Math.ceil((progress.caseIndex / total) * 100);
            job.progress(baseProgress);
          },
        });

        const score = Math.round((passed / total) * qRes[0].marks);
        const status = passed === total ? 'accepted' : 'wrong_answer';

        const submissionId = uuidv4();
        await query(
          `INSERT INTO submissions (id, test_id, user_id, question_id, code, language, status, score, test_cases_passed, total_test_cases)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [submissionId, testId, userId, questionId, code, language, status, score, passed, total]
        );

        // Save execution results
        for (const r of results) {
          await query(
            `INSERT INTO execution_results (submission_id, test_case_index, expected_output, actual_output, passed, time_ms, memory_kb, error_message, is_hidden)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [submissionId, r.test_case_index, r.expected_output, r.actual_output, r.passed ? 1 : 0, r.time_ms, r.memory_kb, r.error_message, r.is_hidden ? 1 : 0]
          );
        }

        job.progress(100);
        return {
          success: true,
          status,
          score,
          test_cases_passed: passed,
          total_test_cases: total,
          results: results.filter((r) => !r.is_hidden),
        };
      }
    } catch (err) {
      console.error(`[Submission] Job ${job.id} error:`, err.message);
      throw err;
    }
  });

  console.log('[Queue] Processors initialized');
};

/**
 * Close queue connections
 */
export const closeQueues = async () => {
  if (!codeExecutionQueue || !submissionQueue || !redis) return;
  try {
    await codeExecutionQueue.close();
    await submissionQueue.close();
    await redis.quit();
    console.log('[Queue] Connections closed');
  } catch (err) {
    console.error('[Queue] Error closing:', err.message);
  }
};

export default {
  codeExecutionQueue,
  submissionQueue,
  setupQueueListeners,
  setupQueueProcessors,
  enqueueCodeExecution,
  enqueueSubmission,
  getQueueStats,
  closeQueues,
};

import { Queue, Worker, QueueScheduler } from 'bullmq';
import Redis from 'ioredis';

const queueName = 'submissionQueue';
const redisUrl = process.env.REDIS_URL;
const hasRedisConfig = process.env.ENABLE_REDIS === 'true' && Boolean(redisUrl);

let isQueueReady = false;
let redisConnection = null;
let submissionQueue = null;
let submissionScheduler = null;
let submissionWorker = null;

const ensureQueueInitialized = () => {
  if (!hasRedisConfig) {
    return;
  }

  if (redisConnection) {
    return;
  }

  redisConnection = new Redis(redisUrl, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
    connectTimeout: 5000,
    enableOfflineQueue: false,
    retryStrategy: () => null,
  });

  let redisErrorLogged = false;

  redisConnection.on('ready', () => {
    isQueueReady = true;
    console.log('[Redis] Connected. Submission queue is ready.');

    if (!submissionQueue) {
      submissionQueue = new Queue(queueName, {
        connection: redisConnection,
        defaultJobOptions: {
          attempts: 3,
          backoff: { type: 'exponential', delay: 3000 },
          removeOnComplete: true,
          removeOnFail: false,
        },
      });
    }

    if (!submissionScheduler) {
      submissionScheduler = new QueueScheduler(queueName, { connection: redisConnection });
    }

    if (!submissionWorker) {
      submissionWorker = new Worker(queueName, async (job) => {
        const { submissionId, payload } = job.data;
        console.log('[SubmissionQueue] Processing job', submissionId);
        return { processed: true, submissionId, payload };
      }, {
        connection: redisConnection,
        concurrency: 2,
      });

      submissionWorker.on('failed', (job, err) => {
        console.error('[SubmissionQueue] Job failed', job.id, err.message);
      });
    }
  });

  redisConnection.on('error', (err) => {
    isQueueReady = false;
    if (!redisErrorLogged) {
      console.error('[Redis] Connection error:', err.message);
      redisErrorLogged = true;
    }
  });

  redisConnection.on('close', () => {
    isQueueReady = false;
    console.warn('[Redis] Connection closed. Submission queue disabled.');
  });
};

export const initSubmissionQueue = () => {
  if (!hasRedisConfig) {
    console.log('[SubmissionQueue] Redis disabled. Running without submission queue.');
    return;
  }

  ensureQueueInitialized();

  if (!isQueueReady) {
    console.warn('[SubmissionQueue] Redis is unavailable. Skipping worker initialization.');
    return;
  }
};

export const enqueueSubmission = async (submissionPayload) => {
  if (!hasRedisConfig) {
    console.warn('[SubmissionQueue] REDIS_URL not configured. Skipping enqueue.');
    return null;
  }

  ensureQueueInitialized();

  if (!isQueueReady || !submissionQueue) {
    console.warn('[SubmissionQueue] Redis unavailable. Skipping enqueue.');
    return null;
  }

  try {
    const job = await submissionQueue.add('submission-job', {
      submissionId: submissionPayload.submissionId || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      payload: submissionPayload,
    });
    return job.id;
  } catch (err) {
    console.error('[SubmissionQueue] Failed to enqueue job:', err.message);
    return null;
  }
};

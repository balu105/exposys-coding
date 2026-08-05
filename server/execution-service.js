import 'dotenv/config';
import './config/patchRedis.js';
import express      from 'express';
import cors         from 'cors';
import helmet       from 'helmet';
import cookieParser from 'cookie-parser';
import morgan       from 'morgan';
import { createServer } from 'http';
import { Server as IO } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import logger from './utils/logger.js';
import { testPool } from './config/db.js';

import submissionRoutes from './api/v1/submissions.js';
import compilerRoutes   from './api/v1/compiler.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { generalLimiter } from './middlewares/rateLimiter.js';

import { initSubmissionQueue } from './queues/submissionQueueService.js';
import { setupQueueListeners, setupQueueProcessors } from './queues/executionQueueService.js';
import { verifyDockerAvailability } from './modules/compiler/dockerService.js';

const app = express();
const server = createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
].filter(Boolean);

// Dynamic check to support credentialed requests even when CLIENT_URL is '*'
const checkOrigin = (origin, callback) => {
  if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
    callback(null, origin || true);
  } else {
    callback(new Error('Not allowed by CORS'));
  }
};

const io = new IO(server, {
  cors: { origin: checkOrigin, credentials: true },
  transports: ['websocket', 'polling'],
});

const redisEnabled = process.env.ENABLE_REDIS === 'true';
if (redisEnabled) {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const pubClient = new Redis(redisUrl, { maxRetriesPerRequest: 1, retryStrategy: () => null });
  const subClient = pubClient.duplicate();

  pubClient.on('error', (err) => {
    logger.warn('Redis pub error: ' + err.message);
  });
  subClient.on('error', (err) => {
    logger.warn('Redis sub error: ' + err.message);
  });

  pubClient.once('ready', () => {
    logger.info('Redis connected, enabling Socket.io adapter on Execution Service');
    io.adapter(createAdapter(pubClient, subClient));
  });
}

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin:      checkOrigin,
  credentials: true,
  methods:     ['GET','POST','PUT','DELETE','OPTIONS'],
}));
app.use(generalLimiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Attach io to requests
app.use((req, _, next) => { req.io = io; next(); });

// Routes
app.use('/api/submissions', submissionRoutes);
app.use('/api/compiler',    compilerRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'execution-service', ts: new Date().toISOString() }));

app.use(errorHandler);

// Initialize Submission Queues & Processors
try {
  initSubmissionQueue();
  setupQueueListeners(io);
  setupQueueProcessors();
  if (redisEnabled) {
    console.log('[ExecutionQueue] Processors initialized on Execution Service');
  } else {
    console.log('[ExecutionQueue] Running Execution Service without Redis queue');
  }
} catch (err) {
  console.error('[SubmissionQueue] Initialization failed on Execution Service:', err.message);
}

// Verify Docker availability
const executionEngine = (process.env.EXECUTION_ENGINE || 'docker').toLowerCase();
if (executionEngine === 'docker' || executionEngine === 'auto') {
  try {
    const dockerAvailable = await verifyDockerAvailability();
    if (dockerAvailable) {
      console.log('[Docker] Container execution service ready on Execution Service');
    } else {
      const fallback = process.env.ENABLE_LOCAL_EXECUTION_FALLBACK !== 'false'
        ? 'local execution fallback is enabled'
        : 'execution will be unavailable until Docker starts';
      console.warn(`[Docker] Service not available on Execution Service, ${fallback}`);
    }
  } catch (err) {
    console.warn('[Docker] Verification skipped:', err.message);
  }
}

const PORT = process.env.PORT || 5003;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }
  logger.error('Server error: ' + err.message);
  process.exit(1);
});

server.listen(PORT, async () => {
  logger.info(`🚀 Execution Service running on port ${PORT}`);
  try {
    await testPool();
    logger.info('MySQL connected to Execution Service');
  } catch (e) {
    logger.error('DB connection failed: ' + e.message);
  }
});

export default app;

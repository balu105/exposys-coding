import 'dotenv/config';
import './config/patchRedis.js';

import express      from 'express';
import cors         from 'cors';
import helmet       from 'helmet';
import cookieParser from 'cookie-parser';
import morgan       from 'morgan';
import { createServer }  from 'http';
import { Server as IO }  from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import logger from './utils/logger.js';

import { testPool }  from './config/db.js';
import authRoutes    from './api/v1/auth.js';
import candidateRoutes from './api/v1/candidate.js';
import questionRoutes  from './api/v1/questions.js';
import testRoutes      from './api/v1/tests.js';
import submissionRoutes from './api/v1/submissions.js';
import proctorRoutes   from './api/v1/proctor.js';
import analyticsRoutes from './api/v1/analytics.js';
import aiRoutes        from './api/v1/ai.js';
import compilerRoutes  from './api/v1/compiler.js';
import demoRoutes      from './api/v1/demo.js';
import contestRoutes   from './api/v1/contests.js';
import adminRoutes     from './api/v1/admin.js';
import jobRoutes       from './api/v1/jobs.js';

// Redesign domain routers
import superAdminRoutes from './api/v1/super-admin.js';
import collegeRoutes    from './api/v1/college.js';
import placementRoutes  from './api/v1/placement.js';
import facultyRoutes    from './api/v1/faculty.js';
import companyRoutes    from './api/v1/company.js';
import recruiterRoutes  from './api/v1/recruiter.js';
import interviewerRoutes from './api/v1/interviewer.js';
import studentRoutes    from './api/v1/student.js';
import companyDrivesRoutes from './api/v1/company_drives.js';
import collegeWorkspaceRoutes from './api/v1/college_workspace.js';
import { initSubmissionQueue } from './queues/submissionQueueService.js';
import { setupQueueListeners, setupQueueProcessors } from './queues/executionQueueService.js';
import { verifyDockerAvailability } from './modules/compiler/dockerService.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { generalLimiter } from './middlewares/rateLimiter.js';
import { setupSocket } from './socket/proctorSocket.js';

const app    = express();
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

const io     = new IO(server, {
  cors: { origin: checkOrigin, credentials: true },
  transports: ['websocket', 'polling'],
});

// Redis Adapter for scaling Socket.io across PM2 instances
const redisEnabled = process.env.ENABLE_REDIS === 'true';
if (redisEnabled) {
  const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
  const pubClient = new Redis(redisUrl, { maxRetriesPerRequest: 1, retryStrategy: () => null });
  const subClient = pubClient.duplicate();

  pubClient.on('error', (err) => {
    logger.warn('Redis pub error (disabling adapter): ' + err.message);
  });
  subClient.on('error', (err) => {
    logger.warn('Redis sub error: ' + err.message);
  });

  pubClient.once('ready', () => {
    logger.info('Redis connected, enabling Socket.io adapter');
    io.adapter(createAdapter(pubClient, subClient));
  });
} else {
  logger.info('Redis adapter disabled (ENABLE_REDIS is not true)');
}

// ── Security middleware ─────────────────────────────────────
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

// Attach io to every request so controllers can emit
app.use((req, _, next) => { req.io = io; next(); });

// ── Routes ──────────────────────────────────────────────────
app.use('/api/auth',       authRoutes);
app.use('/api/candidate',  candidateRoutes);
app.use('/api/questions',  questionRoutes);
app.use('/api/tests',      testRoutes);
app.use('/api/submissions',submissionRoutes);
app.use('/api/proctor',    proctorRoutes);
app.use('/api/analytics',  analyticsRoutes);
app.use('/api/ai',         aiRoutes);
app.use('/api/compiler',   compilerRoutes);
app.use('/api/contests',   contestRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/jobs',       jobRoutes);
app.use('/api/demo',       demoRoutes);   // public — no auth needed

// Redesign domain context routes
app.use('/api/super-admin', superAdminRoutes);
app.use('/api/college',     collegeRoutes);
app.use('/api/placement',   placementRoutes);
app.use('/api/faculty',     facultyRoutes);
app.use('/api/company',     companyRoutes);
app.use('/api/recruiter',   recruiterRoutes);
app.use('/api/interviewer', interviewerRoutes);
app.use('/api/student',     studentRoutes);
app.use('/api/company-drives', companyDrivesRoutes);
app.use('/api/college-workspace', collegeWorkspaceRoutes);

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Error handler ───────────────────────────────────────────
app.use(errorHandler);

// ── Socket.io ───────────────────────────────────────────────
setupSocket(io);
try {
  initSubmissionQueue();
  setupQueueListeners(io);
  setupQueueProcessors();
  if (process.env.ENABLE_REDIS === 'true') {
    console.log('[ExecutionQueue] Processors initialized');
  } else {
    console.log('[ExecutionQueue] Running without Redis queue');
  }
} catch (err) {
  console.error('[SubmissionQueue] Initialization failed:', err.message);
}

// ── Verify Docker availability ───────────────────────────
const executionEngine = (process.env.EXECUTION_ENGINE || 'docker').toLowerCase();
if (executionEngine === 'docker' || executionEngine === 'auto') {
  try {
    const dockerAvailable = await verifyDockerAvailability();
    if (dockerAvailable) {
      console.log('[Docker] Container execution service ready');
    } else {
      const fallback = process.env.ENABLE_LOCAL_EXECUTION_FALLBACK !== 'false'
        ? 'local execution fallback is enabled'
        : 'execution will be unavailable until Docker starts';
      console.warn(`[Docker] Service not available, ${fallback}`);
    }
  } catch (err) {
    console.warn('[Docker] Verification skipped:', err.message);
  }
} else {
  console.log('[Docker] Verification skipped (EXECUTION_ENGINE is not docker/auto)');
}

// ── Start ───────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use. Please stop the process using it or set a different PORT.`);
    process.exit(1);
  }
  logger.error('Server error: ' + err.message);
  process.exit(1);
});

server.listen(PORT, async () => {
  logger.info(`Exposys SecureCode API running on port ${PORT}`);
  try {
    await testPool();
    logger.info('MySQL connected');
  } catch (e) {
    logger.error('DB connection failed: ' + e.message);
  }
});

export default app;

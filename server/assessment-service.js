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

import candidateRoutes from './routes/candidate.js';
import questionRoutes  from './routes/questions.js';
import testRoutes      from './routes/tests.js';
import proctorRoutes   from './routes/proctor.js';
import analyticsRoutes from './routes/analytics.js';
import aiRoutes        from './routes/ai.js';
import contestRoutes   from './routes/contests.js';
import demoRoutes      from './routes/demo.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { generalLimiter } from './middlewares/rateLimiter.js';
import { setupSocket } from './socket/proctorSocket.js';

const app = express();
const server = createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
].filter(Boolean);

const io = new IO(server, {
  cors: { origin: allowedOrigins, credentials: true },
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
    logger.info('Redis connected, enabling Socket.io adapter on Assessment Service');
    io.adapter(createAdapter(pubClient, subClient));
  });
}

app.use(helmet({ crossOriginEmbedderPolicy: false }));
app.use(cors({
  origin:      allowedOrigins,
  credentials: true,
  methods:     ['GET','POST','PUT','DELETE','OPTIONS'],
}));
app.use(generalLimiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser(process.env.COOKIE_SECRET));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

// Attach io to every request so controllers can emit proctor alerts
app.use((req, _, next) => { req.io = io; next(); });

// Routes
app.use('/api/candidate',  candidateRoutes);
app.use('/api/questions',  questionRoutes);
app.use('/api/tests',      testRoutes);
app.use('/api/proctor',    proctorRoutes);
app.use('/api/analytics',  analyticsRoutes);
app.use('/api/ai',         aiRoutes);
app.use('/api/contests',   contestRoutes);
app.use('/api/demo',       demoRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'assessment-service', ts: new Date().toISOString() }));

app.use(errorHandler);

// Setup WebSockets
setupSocket(io);

const PORT = process.env.PORT || 5002;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }
  logger.error('Server error: ' + err.message);
  process.exit(1);
});

server.listen(PORT, async () => {
  logger.info(`🚀 Assessment Service running on port ${PORT}`);
  try {
    await testPool();
    logger.info('MySQL connected to Assessment Service');
  } catch (e) {
    logger.error('DB connection failed: ' + e.message);
  }
});

export default app;

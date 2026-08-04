import 'dotenv/config';
import express      from 'express';
import cors         from 'cors';
import helmet       from 'helmet';
import cookieParser from 'cookie-parser';
import morgan       from 'morgan';
import { createServer } from 'http';
import logger from './utils/logger.js';
import { testPool } from './config/db.js';

import authRoutes    from './routes/auth.js';
import adminRoutes    from './routes/admin.js';
import demoRoutes     from './routes/demo.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { generalLimiter } from './middlewares/rateLimiter.js';

const app = express();
const server = createServer(app);

const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
].filter(Boolean);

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

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/demo', demoRoutes);

app.get('/health', (_, res) => res.json({ status: 'ok', service: 'auth-service', ts: new Date().toISOString() }));

app.use(errorHandler);

const PORT = process.env.PORT || 5001;
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    logger.error(`Port ${PORT} is already in use.`);
    process.exit(1);
  }
  logger.error('Server error: ' + err.message);
  process.exit(1);
});

server.listen(PORT, async () => {
  logger.info(`🚀 Auth Service running on port ${PORT}`);
  try {
    await testPool();
    logger.info('MySQL connected to Auth Service');
  } catch (e) {
    logger.error('DB connection failed: ' + e.message);
  }
});

export default app;

import { verifyAccessToken } from '../services/tokenService.js';
import { query } from '../config/db.js';

/**
 * Socket.io proctoring server:
 * - Admins join monitor rooms to receive live events
 * - Candidates join personal rooms (for terminate signals)
 * - Proctor events streamed from REST controller via req.io
 */
export const setupSocket = (io) => {
  // Auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyAccessToken(token);
      socket.user = decoded;
      next();
    } catch {
      // Allow connection without auth (for monitoring pages that use query param)
      socket.user = null;
      next();
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id} user=${socket.user?.id || 'anonymous'}`);

    // ── Admin joins a test monitor room ──────────────────
    socket.on('admin:join-monitor', ({ testId }) => {
      if (socket.user?.role !== 'admin') return;
      const targetRoom = testId === 'live' ? 'monitor:live' : `monitor:${testId}`;
      socket.join(targetRoom);
      console.log(`[Socket] Admin ${socket.user.id} joined ${targetRoom}`);
    });

    // ── Admin leaves monitor room ─────────────────────────
    socket.on('admin:leave-monitor', ({ testId }) => {
      const targetRoom = testId === 'live' ? 'monitor:live' : `monitor:${testId}`;
      socket.leave(targetRoom);
    });

    // ── Candidate joins personal room ─────────────────────
    socket.on('candidate:join', ({ testId }) => {
      if (!socket.user?.id) return;
      socket.join(`candidate:${socket.user.id}`);
      socket.join(`test:${testId}`);

      const eventPayload = {
        userId: socket.user.id,
        testId,
        timestamp: new Date().toISOString(),
      };
      io.to(`monitor:${testId}`).emit('candidate:online', eventPayload);
      io.to('monitor:live').emit('candidate:online', eventPayload);
    });

    // ── Candidate sends proctor event via socket ───────────
    socket.on('proctor:event', async ({ testId, type, details }) => {
      if (!socket.user?.id) return;
      const eventPayload = {
        userId: socket.user.id,
        testId,
        type,
        details,
        timestamp: new Date().toISOString(),
      };
      io.to(`monitor:${testId}`).emit('proctor:update', eventPayload);
      io.to('monitor:live').emit('proctor:update', eventPayload);
      // Persist to DB
      try {
        await query(
          `INSERT INTO proctor_logs (user_id, test_id, event_type, details)
           VALUES ($1,$2,$3,$4)`,
          [socket.user.id, testId, type, JSON.stringify(details || {})]
        );
      } catch {}
    });

    // ── Admin sends warning to candidate ──────────────────
    socket.on('admin:warn-candidate', ({ userId, message }) => {
      if (socket.user?.role !== 'admin') return;
      io.to(`candidate:${userId}`).emit('admin:warning', { message, timestamp: new Date().toISOString() });
    });

    // ── Disconnect ────────────────────────────────────────
    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
      // Could notify admin if candidate disconnects mid-test
      if (socket.user?.role === 'candidate') {
        const rooms = [...socket.rooms].filter(r => r.startsWith('test:'));
        rooms.forEach(room => {
          const testId = room.replace('test:', '');
          const offlinePayload = {
            userId: socket.user.id,
            testId,
            timestamp: new Date().toISOString(),
          };
          io.to(`monitor:${testId}`).emit('candidate:offline', offlinePayload);
          io.to('monitor:live').emit('candidate:offline', offlinePayload);
        });
      }
    });
  });
};

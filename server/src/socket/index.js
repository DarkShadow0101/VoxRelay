const { Server } = require('socket.io');
const env = require('../config/env');
const { isFirebaseReady, verifyIdToken } = require('../config/firebase');
const logger = require('../utils/logger');
const { registerSignalingHandlers } = require('./signaling');

function createSocketServer(httpServer, presence) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Optional Firebase token authentication on Socket.IO handshake
  io.use(async (socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      (socket.handshake.headers?.authorization?.startsWith('Bearer ')
        ? socket.handshake.headers.authorization.slice(7).trim()
        : null);

    if (!token) {
      if (env.requireAuth) {
        return next(new Error('Authentication required'));
      }
      return next();
    }

    if (!isFirebaseReady()) {
      if (env.requireAuth) {
        return next(new Error('Auth service not configured on server'));
      }
      return next();
    }

    try {
      const decoded = await verifyIdToken(token);
      socket.data.user = {
        uid: decoded.uid,
        email: decoded.email || null,
      };
      return next();
    } catch (err) {
      logger.warn('Socket handshake token verification failed', { error: err.message });
      return next(new Error('Invalid or expired auth token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info('Socket connected', {
      socketId: socket.id,
      uid: socket.data.user?.uid || null,
    });
    registerSignalingHandlers(io, socket, presence);
  });

  return io;
}

module.exports = { createSocketServer };

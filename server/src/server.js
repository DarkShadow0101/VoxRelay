const http = require('http');
const env = require('./config/env');
const { initFirebase } = require('./config/firebase');
const { createApp } = require('./app');
const { PresenceStore } = require('./socket/presence');
const { createSocketServer } = require('./socket');
const logger = require('./utils/logger');

function startServer(port = env.port) {
  initFirebase();

  const presence = new PresenceStore();
  const app = createApp({ presence });
  const httpServer = http.createServer(app);
  const io = createSocketServer(httpServer, presence);

  httpServer.listen(port, () => {
    logger.info(`VoxRelay server listening on http://localhost:${port}`, {
      env: env.nodeEnv,
      requireAuth: env.requireAuth,
    });
  });

  const shutdown = (signal) => {
    logger.info(`Received ${signal}, shutting down gracefully...`);
    io.close(() => {
      httpServer.close(() => {
        logger.info('Server closed.');
        process.exit(0);
      });
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));

  return { app, httpServer, io, presence };
}

if (require.main === module) {
  startServer();
}

module.exports = { startServer };

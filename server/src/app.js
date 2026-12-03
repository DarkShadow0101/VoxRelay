const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { createHealthRouter } = require('./routes/health.routes');
const { createApiRouter } = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp({ presence } = {}) {
  const app = express();

  // Security headers
  app.use(helmet());

  // Cross-origin configuration
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  );

  // Request logging (disabled during automated tests)
  if (!env.isTest) {
    app.use(morgan(env.isProd ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: '1mb' }));

  // Top-level health check (backward compatible with GET /health)
  app.use('/health', createHealthRouter({ presence }));

  // Versioned / structured API routes
  app.use('/api', createApiRouter({ presence }));

  // Serve React production build if present
  const clientBuild = path.resolve(__dirname, '../../client/build');
  if (fs.existsSync(clientBuild)) {
    app.use(express.static(clientBuild));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
        return next();
      }
      return res.sendFile(path.join(clientBuild, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

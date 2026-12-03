const env = require('../config/env');
const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal server error';

  if (statusCode >= 500) {
    logger.error('Unhandled server error', {
      method: req.method,
      path: req.originalUrl,
      statusCode,
      error: message,
    });
  }

  res.status(statusCode).json({
    ok: false,
    error: message,
    ...(err.details ? { details: err.details } : {}),
    ...(!env.isProd && err.stack ? { stack: err.stack } : {}),
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler,
};

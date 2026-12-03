const env = require('../config/env');

function format(level, message, meta) {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] [${level}] ${message}`;
  if (meta === undefined) return base;
  try {
    return `${base} ${typeof meta === 'string' ? meta : JSON.stringify(meta)}`;
  } catch {
    return base;
  }
}

const logger = {
  info(message, meta) {
    if (!env.isTest) console.log(format('INFO', message, meta));
  },
  warn(message, meta) {
    if (!env.isTest) console.warn(format('WARN', message, meta));
  },
  error(message, meta) {
    console.error(format('ERROR', message, meta));
  },
  debug(message, meta) {
    if (env.nodeEnv === 'development') {
      console.debug(format('DEBUG', message, meta));
    }
  },
};

module.exports = logger;

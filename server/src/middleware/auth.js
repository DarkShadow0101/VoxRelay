const env = require('../config/env');
const { isFirebaseReady, verifyIdToken } = require('../config/firebase');
const logger = require('../utils/logger');

/**
 * Extracts a Bearer token from the Authorization header.
 */
function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

/**
 * Express middleware that verifies Firebase ID tokens.
 * - When `REQUIRE_AUTH=true`, missing/invalid tokens return 401.
 * - When `REQUIRE_AUTH=false` (default local dev), valid tokens still populate
 *   `req.user`, while missing tokens are allowed through unless `strict=true`.
 */
function authenticate({ strict = env.requireAuth } = {}) {
  return async (req, res, next) => {
    const token = extractBearerToken(req);

    if (!token) {
      if (strict) {
        return res.status(401).json({ ok: false, error: 'Missing Authorization Bearer token' });
      }
      req.user = null;
      return next();
    }

    if (!isFirebaseReady()) {
      if (strict) {
        return res.status(503).json({ ok: false, error: 'Auth service not configured on server' });
      }
      req.user = null;
      return next();
    }

    try {
      const decoded = await verifyIdToken(token);
      req.user = {
        uid: decoded.uid,
        email: decoded.email || null,
        emailVerified: Boolean(decoded.email_verified),
      };
      return next();
    } catch (err) {
      logger.warn('HTTP token verification failed', { error: err.message });
      return res.status(401).json({ ok: false, error: 'Invalid or expired auth token' });
    }
  };
}

module.exports = {
  authenticate,
  extractBearerToken,
};

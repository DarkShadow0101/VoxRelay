const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');
const env = require('./env');
const logger = require('../utils/logger');

let initialized = false;

/**
 * Initializes Firebase Admin SDK if credentials are configured.
 * Fails gracefully in development when credentials are omitted so
 * local signaling can still run without a service account file.
 */
function initFirebase() {
  if (initialized || admin.apps.length > 0) {
    initialized = true;
    return admin;
  }

  try {
    let credential = null;

    if (env.firebase.serviceAccountJson) {
      const parsed = JSON.parse(env.firebase.serviceAccountJson);
      credential = admin.credential.cert(parsed);
    } else if (env.firebase.serviceAccountPath) {
      const resolvedPath = path.resolve(process.cwd(), env.firebase.serviceAccountPath);
      if (fs.existsSync(resolvedPath)) {
        const serviceAccount = JSON.parse(fs.readFileSync(resolvedPath, 'utf8'));
        credential = admin.credential.cert(serviceAccount);
      } else {
        logger.warn('FIREBASE_SERVICE_ACCOUNT_PATH does not exist', { resolvedPath });
      }
    }

    if (credential) {
      admin.initializeApp({
        credential,
        ...(env.firebase.projectId ? { projectId: env.firebase.projectId } : {}),
      });
      initialized = true;
      logger.info('Firebase Admin initialized with service account');
    } else if (env.firebase.projectId) {
      admin.initializeApp({ projectId: env.firebase.projectId });
      initialized = true;
      logger.info('Firebase Admin initialized with projectId', { projectId: env.firebase.projectId });
    } else {
      logger.warn('Firebase Admin not configured (no credentials/projectId). Auth verification is disabled.');
    }
  } catch (err) {
    logger.error('Failed to initialize Firebase Admin', { error: err.message });
  }

  return admin;
}

function isFirebaseReady() {
  return initialized && admin.apps.length > 0;
}

async function verifyIdToken(token) {
  if (!isFirebaseReady()) {
    throw new Error('Firebase Admin is not configured on this server');
  }
  return admin.auth().verifyIdToken(token);
}

module.exports = {
  initFirebase,
  isFirebaseReady,
  verifyIdToken,
};

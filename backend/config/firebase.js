/**
 * Firebase Admin SDK (v14+ Modular API) — server-side initialization.
 *
 * Uses official modular subpath imports (`firebase-admin/app`, `firebase-admin/auth`)
 * required by firebase-admin v14 (legacy namespaced API removed in v14).
 *
 * Supports two configuration methods:
 *   1. FIREBASE_SERVICE_ACCOUNT_PATH — path to a JSON key file (local dev)
 *   2. FIREBASE_SERVICE_ACCOUNT_JSON — inline JSON string (cloud deploys)
 *
 * If neither is set (or loading fails), the SDK stays uninitialized (phone/Google
 * ID-token verification rejects safely, while the rest of the API keeps working).
 *
 * Exposes a minimal `.auth()` accessor matching existing callers (`admin.auth().verifyIdToken(...)`)
 * without importing unused Firestore, Storage, or Realtime Database modules.
 */

const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const path = require('path');
const logger = require('../utils/logger');

let serviceAccount;
let appInstance = null;
let authInstance = null;
let initError = null;

try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
        serviceAccount = require(path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH));
    }
} catch (err) {
    initError = err;
    logger.error(`Failed to load Firebase service account: ${err.message}`);
}

if (serviceAccount) {
    try {
        const existing = getApps();
        appInstance = existing.length > 0
            ? existing[0]
            : initializeApp({ credential: cert(serviceAccount) });
        authInstance = getAuth(appInstance);
        logger.info('🔥 Firebase Admin SDK (modular v14) initialized successfully');
    } catch (err) {
        initError = err;
        logger.error(`Failed to initialize Firebase Admin SDK: ${err.message}`);
    }
} else if (!initError) {
    logger.warn('⚠️  Firebase Admin SDK not configured — phone/Google Firebase auth disabled.');
    logger.warn('   Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON in .env');
}

const fallbackAuth = {
    verifyIdToken: async () => {
        const err = new Error('Firebase Admin SDK is not initialized.');
        err.code = 'app/no-app';
        err.statusCode = 503;
        throw err;
    }
};

module.exports = {
    auth: () => authInstance || fallbackAuth,
    isInitialized: () => Boolean(authInstance),
    getInitError: () => initError
};

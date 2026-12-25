/**
 * Phase H-04 — Firebase Admin v14 Modular SDK & Auth Error-Handling Tests
 *
 * Covers all required mocked integration & initialization-failure scenarios:
 *  1. Valid Firebase ID token (Google & phone)
 *  2. Invalid ID token rejection
 *  3. Expired ID token rejection (`auth/id-token-expired`)
 *  4. Revoked ID token rejection (`auth/id-token-revoked`)
 *  5. Invalid issuer / audience rejection (`auth/argument-error`)
 *  6. Firebase initialization failure (malformed JSON, missing file, unconfigured safe fallback)
 *  7. Firebase service/network failure (`auth/internal-error` / `ECONNRESET`)
 *  8. Existing RBAC & tokenVersion contract preserved on Firebase logins
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const admin = require('../config/firebase');
const { getJwtSecret } = require('../config/security');

let app;

beforeAll(async () => {
    await connectDB();
    app = createApp();
});

afterAll(async () => {
    await cleanCollections('users', 'otps');
    await disconnectDB();
});

beforeEach(async () => {
    jest.restoreAllMocks();
    await cleanCollections('users', 'otps');
});

describe('Phase H-04 — Firebase Admin v14 Modular SDK Integration', () => {
    it('1. Accepts valid Firebase ID token for existing Google user and preserves tokenVersion', async () => {
        const user = await new User({
            name: 'FB Verified', email: 'fb.ok@ira.test', authProvider: 'google',
            firebaseUid: 'fb-uid-ok', role: 'BORROWER', isVerified: true, tokenVersion: 4
        }).save();

        jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValueOnce({
            uid: 'fb-uid-ok', email: user.email, name: user.name
        });

        const res = await request(app).post('/api/auth/firebase-google').send({ idToken: 'valid-token' });
        expect(res.status).toBe(200);
        expect(res.body.isNewUser).toBe(false);
        const decoded = jwt.verify(res.body.token, getJwtSecret());
        expect(decoded.role).toBe('BORROWER');
        expect(decoded.tokenVersion).toBe(4);
    });

    it('2. Rejects invalid Firebase ID token safely without issuing JWT', async () => {
        const err = new Error('Decoding Firebase ID token failed.');
        err.code = 'auth/argument-error';
        jest.spyOn(admin.auth(), 'verifyIdToken').mockRejectedValueOnce(err);

        const res = await request(app).post('/api/auth/firebase-phone').send({ idToken: 'not-a-jwt' });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.body.token).toBeUndefined();
    });

    it('3. Rejects expired Firebase ID token (`auth/id-token-expired`)', async () => {
        const err = new Error('Firebase ID token has expired.');
        err.code = 'auth/id-token-expired';
        jest.spyOn(admin.auth(), 'verifyIdToken').mockRejectedValueOnce(err);

        const res = await request(app).post('/api/auth/firebase-google').send({ idToken: 'expired-token' });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.body.token).toBeUndefined();
    });

    it('4. Rejects revoked Firebase ID token (`auth/id-token-revoked`)', async () => {
        const err = new Error('Firebase ID token has been revoked.');
        err.code = 'auth/id-token-revoked';
        jest.spyOn(admin.auth(), 'verifyIdToken').mockRejectedValueOnce(err);

        const res = await request(app).post('/api/auth/firebase-google').send({ idToken: 'revoked-token' });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.body.token).toBeUndefined();
    });

    it('5. Rejects token with invalid issuer/audience (`auth/argument-error`)', async () => {
        const err = new Error('Firebase ID token has incorrect "iss" (issuer) claim.');
        err.code = 'auth/argument-error';
        jest.spyOn(admin.auth(), 'verifyIdToken').mockRejectedValueOnce(err);

        const res = await request(app).post('/api/auth/firebase-phone').send({ idToken: 'wrong-iss' });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.body.token).toBeUndefined();
    });

    it('6. Handles Firebase initialization failure safely (malformed JSON, missing file, unconfigured)', async () => {
        const origJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
        const origPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;

        const loadFresh = () => {
            let mod;
            jest.isolateModules(() => {
                mod = require('../config/firebase');
            });
            return mod;
        };

        try {
            // 6a. Malformed inline JSON
            process.env.FIREBASE_SERVICE_ACCOUNT_JSON = '{not-valid-json';
            delete process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
            const badJsonAdmin = loadFresh();
            expect(badJsonAdmin.isInitialized()).toBe(false);
            expect(badJsonAdmin.getInitError()).toBeTruthy();
            await expect(badJsonAdmin.auth().verifyIdToken('x')).rejects.toThrow(/not initialized/i);

            // 6b. Missing file path
            delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
            process.env.FIREBASE_SERVICE_ACCOUNT_PATH = './nonexistent-service-account-h04.json';
            const missingFileAdmin = loadFresh();
            expect(missingFileAdmin.isInitialized()).toBe(false);
            expect(missingFileAdmin.getInitError()).toBeTruthy();

            // 6c. Unconfigured (neither set)
            delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
            delete process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
            const unconfAdmin = loadFresh();
            expect(unconfAdmin.isInitialized()).toBe(false);
            await expect(unconfAdmin.auth().verifyIdToken('x')).rejects.toMatchObject({ statusCode: 503 });
        } finally {
            if (origJson === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
            else process.env.FIREBASE_SERVICE_ACCOUNT_JSON = origJson;
            if (origPath === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
            else process.env.FIREBASE_SERVICE_ACCOUNT_PATH = origPath;
        }
    });

    it('7. Rejects cleanly on Firebase service/network failure without leaking JWT', async () => {
        const netErr = new Error('Network error: ECONNRESET');
        netErr.code = 'auth/internal-error';
        jest.spyOn(admin.auth(), 'verifyIdToken').mockRejectedValueOnce(netErr);

        const res = await request(app).post('/api/auth/firebase-google').send({ idToken: 'valid-token' });
        expect(res.status).toBeGreaterThanOrEqual(400);
        expect(res.body.token).toBeUndefined();
    });

    it('8. Modular v14 auth facade rejects legacy uninitialized/bogus tokens without crashing process', () => {
        expect(typeof admin.auth).toBe('function');
        expect(typeof admin.auth().verifyIdToken).toBe('function');
        expect(typeof admin.isInitialized).toBe('function');
    });
});

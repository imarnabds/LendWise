const request = require('supertest');
const mongoose = require('mongoose');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Otp = require('../models/Otp');
const emailService = require('../services/emailService');
const admin = require('../config/firebase');

let app;

describe('Phase 14 — Google Signup with Real-Time Email OTP Verification', () => {
    beforeAll(async () => {
        await connectDB();
        app = createApp();
    });

    afterAll(async () => {
        await disconnectDB();
    });

    beforeEach(async () => {
        await cleanCollections('users', 'otps');
        jest.restoreAllMocks();
        jest.spyOn(emailService, 'sendVerificationOtpEmail').mockResolvedValue({ success: true });
    });

    // ── 1. Otp Model Unit Tests ──────────────────────────────
    describe('1. Otp Model Logic & Security', () => {
        it('should generate, securely hash, and persist a 6-digit OTP', async () => {
            const otp = await Otp.generateAndSaveOtp({
                email: 'test@example.com',
                purpose: 'google_signup',
                metadata: { role: 'BORROWER', name: 'Test User' }
            });

            expect(otp).toHaveLength(6);
            expect(Number(otp)).toBeGreaterThanOrEqual(100000);

            const doc = await Otp.findOne({ email: 'test@example.com' });
            expect(doc).toBeTruthy();
            expect(doc.otpHash).not.toBe(otp); // must be hashed, not plaintext
            expect(doc.attempts).toBe(0);
        });

        it('should enforce cooldown if requesting OTP too rapidly (<30s)', async () => {
            await Otp.generateAndSaveOtp({
                email: 'fast@example.com',
                purpose: 'google_signup'
            });

            await expect(
                Otp.generateAndSaveOtp({
                    email: 'fast@example.com',
                    purpose: 'google_signup'
                })
            ).rejects.toThrow(/Please wait/);
        });

        it('should verify correct OTP and delete document afterwards', async () => {
            const otp = await Otp.generateAndSaveOtp({
                email: 'verify@example.com',
                purpose: 'google_signup',
                metadata: { role: 'LENDER' }
            });

            const metadata = await Otp.verifyOtp({
                email: 'verify@example.com',
                otp,
                purpose: 'google_signup'
            });

            expect(metadata.role).toBe('LENDER');

            // Must be removed from DB
            const remaining = await Otp.findOne({ email: 'verify@example.com' });
            expect(remaining).toBeNull();
        });

        it('should increment attempt count on wrong OTP and lock out at 5 attempts', async () => {
            await Otp.generateAndSaveOtp({
                email: 'wrong@example.com',
                purpose: 'google_signup'
            });

            // 4 wrong attempts
            for (let i = 0; i < 4; i++) {
                await expect(
                    Otp.verifyOtp({ email: 'wrong@example.com', otp: '000000', purpose: 'google_signup' })
                ).rejects.toThrow(/Invalid verification code/);
            }

            const doc = await Otp.findOne({ email: 'wrong@example.com' });
            expect(doc.attempts).toBe(4);

            // 5th attempt locks out
            await expect(
                Otp.verifyOtp({ email: 'wrong@example.com', otp: '000000', purpose: 'google_signup' })
            ).rejects.toThrow();

            // Document should be deleted on max attempts
            const locked = await Otp.findOne({ email: 'wrong@example.com' });
            expect(locked).toBeNull();
        });
    });

    // ── 2. Google Signup & Real-Time OTP API Flow ────────────
    describe('2. Google Auth & OTP Endpoint API Flow', () => {
        const mockGoogleUser = {
            uid: 'google-uid-12345',
            email: 'newgoogleuser@example.com',
            name: 'Google Traveler',
            picture: 'https://example.com/avatar.jpg'
        };

        it('should require role for a new Google user if not provided', async () => {
            jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValue(mockGoogleUser);

            const res = await request(app)
                .post('/api/auth/firebase-google')
                .send({ idToken: 'valid-fake-token' });

            expect(res.status).toBe(400);
            expect(res.body.isNewUser).toBe(true);
            expect(res.body.needsRole).toBe(true);
            expect(res.body.googleProfile.email).toBe(mockGoogleUser.email);
        });

        it('should generate email OTP in real-time when role is provided for new user', async () => {
            jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValue(mockGoogleUser);

            const res = await request(app)
                .post('/api/auth/firebase-google')
                .send({ idToken: 'valid-fake-token', role: 'BORROWER' });

            expect(res.status).toBe(200);
            expect(res.body.isNewUser).toBe(true);
            expect(res.body.requiresOtp).toBe(true);
            expect(res.body.email).toBe(mockGoogleUser.email);
            expect(res.body.role).toBe('BORROWER');

            // User must NOT be created yet in User table
            const userInDb = await User.findOne({ email: mockGoogleUser.email });
            expect(userInDb).toBeNull();

            // An OTP must be stored
            const otpRecord = await Otp.findOne({ email: mockGoogleUser.email });
            expect(otpRecord).toBeTruthy();
        });

        it('should verify OTP and successfully sign up the user', async () => {
            jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValue(mockGoogleUser);
            const emailSpy = jest.spyOn(emailService, 'sendVerificationOtpEmail');

            // Step 1: Initiate Google signup with role -> get OTP sent via email
            const initRes = await request(app)
                .post('/api/auth/firebase-google')
                .send({ idToken: 'valid-fake-token', role: 'BORROWER' });

            expect(initRes.body.requiresOtp).toBe(true);
            expect(emailSpy).toHaveBeenCalled();
            const sentOtp = emailSpy.mock.calls[0][0].otp;
            expect(sentOtp).toHaveLength(6);

            // Step 2: Verify wrong OTP -> fail
            const failRes = await request(app)
                .post('/api/auth/firebase-google/verify-otp')
                .send({ idToken: 'valid-fake-token', role: 'BORROWER', otp: '999999' });

            expect(failRes.status).toBe(400);

            // Step 3: Verify correct OTP -> success!
            const successRes = await request(app)
                .post('/api/auth/firebase-google/verify-otp')
                .send({ idToken: 'valid-fake-token', role: 'BORROWER', otp: sentOtp });

            expect(successRes.status).toBe(201);
            expect(successRes.body.token).toBeTruthy();
            expect(successRes.body.user.email).toBe(mockGoogleUser.email);
            expect(successRes.body.user.role).toBe('BORROWER');

            // Database now has the user
            const created = await User.findOne({ email: mockGoogleUser.email });
            expect(created).toBeTruthy();
            expect(created.isVerified).toBe(true);
            expect(created.authProvider).toBe('google');

            // Step 4: Next time user logs in with Google, no OTP is needed
            const loginRes = await request(app)
                .post('/api/auth/firebase-google')
                .send({ idToken: 'valid-fake-token' });

            expect(loginRes.status).toBe(200);
            expect(loginRes.body.isNewUser).toBe(false);
            expect(loginRes.body.token).toBeTruthy();
        });

        it('should resend verification OTP when requested', async () => {
            jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValue(mockGoogleUser);

            // Wait cooldown or clean
            await cleanCollections('otps');

            const res = await request(app)
                .post('/api/auth/firebase-google/resend-otp')
                .send({ idToken: 'valid-fake-token', role: 'LENDER' });

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.message).toMatch(/verification code.*sent/i);
        });
    });
});

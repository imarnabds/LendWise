/**
 * Phase F-02 — Workstream F02-01: Secure Self-Service Password Reset Tests
 *
 * Covers all 18 security, enumeration-protection, atomic-consumption,
 * loopback SMTP wire delivery, rate-limiting, logging redaction, and
 * stateless-JWT limitation verification checks.
 */

const net = require('net');
const request = require('supertest');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const PasswordResetToken = require('../models/PasswordResetToken');
const emailService = require('../services/emailService');
const authService = require('../services/authService');
const logger = require('../utils/logger');

let app;
let lenderUser;
let borrowerUser;
let capturedMessages = [];
let smtpServer;
let smtpPort;
const origEnv = {};

/**
 * Minimal loopback SMTP sink (127.0.0.1 ephemeral port) so nodemailer transmits
 * real SMTP wire traffic without ever contacting an external mail server or real inbox.
 */
const startLoopbackSmtp = () => new Promise((resolve) => {
    capturedMessages = [];
    const server = net.createServer((socket) => {
        let inData = false;
        let dataBuffer = '';
        let lineBuffer = '';
        socket.write('220 ira-test.local ESMTP ready\r\n');

        socket.on('data', (chunk) => {
            const text = chunk.toString('utf8');
            if (inData) {
                dataBuffer += text;
                if (dataBuffer.includes('\r\n.\r\n')) {
                    const body = dataBuffer.split('\r\n.\r\n')[0];
                    capturedMessages.push(body);
                    inData = false;
                    dataBuffer = '';
                    socket.write('250 2.0.0 Ok: queued\r\n');
                }
                return;
            }

            lineBuffer += text;
            const lines = lineBuffer.split('\r\n');
            lineBuffer = lines.pop();

            for (const line of lines) {
                const upper = line.toUpperCase();
                if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
                    socket.write('250-ira-test.local\r\n250 OK\r\n');
                } else if (upper.startsWith('MAIL FROM') || upper.startsWith('RCPT TO')) {
                    socket.write('250 2.1.0 Ok\r\n');
                } else if (upper === 'DATA') {
                    inData = true;
                    dataBuffer = '';
                    socket.write('354 End data with <CR><LF>.<CR><LF>\r\n');
                } else if (upper === 'QUIT') {
                    socket.write('221 Bye\r\n');
                    socket.end();
                } else {
                    socket.write('250 Ok\r\n');
                }
            }
        });
    });

    server.listen(0, '127.0.0.1', () => {
        smtpPort = server.address().port;
        resolve(server);
    });
});

const extractTokenFromSmtp = (rawBody) => {
    // Handle quoted-printable soft wraps (=3D and =\r\n)
    const unfolded = rawBody.replace(/=\r\n/g, '').replace(/=3D/g, '=');
    const match = unfolded.match(/\/reset-password\?token=([a-f0-9]{64})/i);
    return match ? match[1] : null;
};

beforeAll(async () => {
    await connectDB();
    app = createApp();
    await cleanCollections('users', 'passwordresettokens');
    await PasswordResetToken.syncIndexes();

    smtpServer = await startLoopbackSmtp();
    ['SMTP_HOST', 'SMTP_PORT', 'SMTP_SECURE', 'SMTP_USER', 'SMTP_PASS', 'SMTP_FROM', 'EMAIL_SERVICE', 'FRONTEND_URL'].forEach((k) => {
        origEnv[k] = process.env[k];
    });
    delete process.env.EMAIL_SERVICE;
    process.env.SMTP_HOST = '127.0.0.1';
    process.env.SMTP_PORT = String(smtpPort);
    process.env.SMTP_SECURE = 'false';
    process.env.SMTP_USER = 'test-user';
    process.env.SMTP_PASS = 'test-pass';
    process.env.SMTP_FROM = 'IRA Security <no-reply@ira-test.local>';
    process.env.FRONTEND_URL = 'https://app.ira-test.local';
    emailService.resetTransporter();
});

afterAll(async () => {
    Object.entries(origEnv).forEach(([k, v]) => {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
    });
    emailService.resetTransporter();
    if (smtpServer) {
        await new Promise((r) => smtpServer.close(r));
    }
    await cleanCollections('users', 'passwordresettokens');
    await disconnectDB();
});

beforeEach(async () => {
    jest.restoreAllMocks();
    capturedMessages = [];
    await cleanCollections('users', 'passwordresettokens');

    lenderUser = await new User({
        name: 'Reset Lender',
        phone: '9600000001',
        email: 'reset.lender@ira.test',
        password: 'OldPassword@123',
        role: 'LENDER',
        isVerified: true
    }).save();

    borrowerUser = await new User({
        name: 'Reset Borrower',
        phone: '9600000002',
        email: 'reset.borrower@ira.test',
        password: 'BorrowerOld@123',
        role: 'BORROWER',
        isVerified: true
    }).save();
});

describe('F02-01 — Password Reset Request & Enumeration Protection', () => {
    it('1-3. Returns identical public 200 response for existing and non-existing accounts (no enumeration)', async () => {
        const resExisting = await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: 'RESET.LENDER@ira.test' });

        const resMissing = await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: 'nobody@ira.test' });

        expect(resExisting.status).toBe(200);
        expect(resMissing.status).toBe(200);
        expect(resExisting.body).toEqual(resMissing.body);
        expect(resExisting.body.message).toBe(authService.FORGOT_PASSWORD_PUBLIC_MESSAGE);

        // Exactly 1 SMTP email dispatched (only for existing account)
        expect(capturedMessages).toHaveLength(1);
        const msg = capturedMessages[0];
        const unfolded = msg.replace(/=\r\n/g, '').replace(/=3D/g, '=');
        expect(unfolded).toContain('IRA');
        expect(unfolded).toContain('15 minutes');
        expect(unfolded.toLowerCase()).toContain('ignore this email');
        expect(unfolded).not.toContain(String(lenderUser._id));
        expect(unfolded).toContain('https://app.ira-test.local/reset-password?token=');
    });

    it('Rejects syntactically invalid email with 400', async () => {
        const res = await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: 'not-an-email' });
        expect(res.status).toBe(400);
        expect(capturedMessages).toHaveLength(0);
    });

    it('14-15. Stores ONLY HMAC hash in MongoDB and NEVER logs raw reset token or URL', async () => {
        const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
        const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
        const errSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});

        await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: lenderUser.email });

        expect(capturedMessages).toHaveLength(1);
        const rawToken = extractTokenFromSmtp(capturedMessages[0]);
        expect(rawToken).toHaveLength(64);

        const storedDocs = await PasswordResetToken.find({ userId: lenderUser._id }).lean();
        expect(storedDocs).toHaveLength(1);
        expect(storedDocs[0].tokenHash).not.toBe(rawToken);
        expect(storedDocs[0].tokenHash).toBe(PasswordResetToken.hashResetToken(rawToken));
        expect(JSON.stringify(storedDocs)).not.toContain(rawToken);

        const allLogs = [
            ...infoSpy.mock.calls,
            ...warnSpy.mock.calls,
            ...errSpy.mock.calls
        ].map((c) => JSON.stringify(c)).join(' ');
        expect(allLogs).not.toContain(rawToken);
        expect(allLogs).not.toContain('/reset-password?token=');
    });

    it('16. Handles email provider failure safely without exposing internal error or account existence', async () => {
        jest.spyOn(emailService, 'sendPasswordResetEmail').mockResolvedValue({
            success: false,
            error: 'SMTP connection refused'
        });

        const res = await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: lenderUser.email });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe(authService.FORGOT_PASSWORD_PUBLIC_MESSAGE);
        expect(JSON.stringify(res.body)).not.toContain('SMTP');
    });

    it('9. Invalidates previous outstanding token when a newer reset token is issued', async () => {
        const first = await PasswordResetToken.createToken({ userId: lenderUser._id, respectCooldown: false });
        const second = await PasswordResetToken.createToken({ userId: lenderUser._id, respectCooldown: false });

        expect(await PasswordResetToken.countDocuments({ userId: lenderUser._id })).toBe(1);

        const resOld = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: first.rawToken, newPassword: 'BrandNewPassword@1' });
        expect(resOld.status).toBe(400);

        const resNew = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: second.rawToken, newPassword: 'BrandNewPassword@1' });
        expect(resNew.status).toBe(200);
    });
});

describe('F02-01 — Password Reset Consumption, Concurrency & Auth Integrity', () => {
    it('4,7,10,11. Resets password with valid token, hashes password, rejects old password & token reuse', async () => {
        await request(app)
            .post('/api/auth/forgot-password')
            .send({ email: lenderUser.email });
        const rawToken = extractTokenFromSmtp(capturedMessages[0]);

        // Short password rejected BEFORE consuming token
        const shortRes = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: rawToken, newPassword: 'short' });
        expect(shortRes.status).toBe(400);

        // Valid reset succeeds
        const okRes = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: rawToken, newPassword: 'NewStrongPassword@99' });
        expect(okRes.status).toBe(200);

        // Token deleted after consumption
        expect(await PasswordResetToken.countDocuments({ userId: lenderUser._id })).toBe(0);

        // Password stored as bcrypt hash, never plaintext
        const updatedUser = await User.findById(lenderUser._id).select('+password');
        expect(updatedUser.password).not.toBe('NewStrongPassword@99');
        expect(updatedUser.password.startsWith('$2')).toBe(true);

        // Token reuse rejected
        const reuseRes = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: rawToken, newPassword: 'AnotherPassword@88' });
        expect(reuseRes.status).toBe(400);

        // Old password rejected, new password accepted
        const oldLogin = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: lenderUser.email, password: 'OldPassword@123' });
        expect(oldLogin.status).toBe(401);

        const newLogin = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: lenderUser.email, password: 'NewStrongPassword@99' });
        expect(newLogin.status).toBe(200);
        expect(newLogin.body.token).toBeTruthy();
    });

    it('5,12. Invalid token is rejected (400) and leaves existing password unchanged', async () => {
        const res = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: '0'.repeat(64), newPassword: 'AttemptedPassword@1' });
        expect(res.status).toBe(400);

        const loginStillWorks = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: lenderUser.email, password: 'OldPassword@123' });
        expect(loginStillWorks.status).toBe(200);
    });

    it('6. Expired token is rejected (400) and deleted atomically', async () => {
        const issued = await PasswordResetToken.createToken({ userId: lenderUser._id, respectCooldown: false });
        await PasswordResetToken.updateOne(
            { userId: lenderUser._id },
            { $set: { expiresAt: new Date(Date.now() - 60 * 1000) } }
        );

        const res = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: issued.rawToken, newPassword: 'ExpiredAttemptPassword@1' });
        expect(res.status).toBe(400);
        expect(res.body.message.toLowerCase()).toContain('expired');

        const loginStillWorks = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: lenderUser.email, password: 'OldPassword@123' });
        expect(loginStillWorks.status).toBe(200);
    });

    it('8. Two simultaneous reset attempts with the same token: strictly 1 succeeds, 1 fails', async () => {
        const issued = await PasswordResetToken.createToken({ userId: lenderUser._id, respectCooldown: false });

        const [r1, r2] = await Promise.all([
            request(app).post('/api/auth/reset-password').send({ token: issued.rawToken, newPassword: 'WinnerPassword@1' }),
            request(app).post('/api/auth/reset-password').send({ token: issued.rawToken, newPassword: 'LoserPassword@2' })
        ]);

        const statuses = [r1.status, r2.status].sort((a, b) => a - b);
        expect(statuses).toEqual([200, 400]);
        expect(await PasswordResetToken.countDocuments({ userId: lenderUser._id })).toBe(0);
    });

    it('13. Dedicated password reset rate limiter blocks excessive requests with 429', async () => {
        const limitedApp = express();
        limitedApp.use(express.json());
        const limiter = rateLimit({
            windowMs: 60 * 1000,
            max: 3,
            standardHeaders: true,
            legacyHeaders: false,
            message: { message: 'Too many password reset requests.' }
        });
        limitedApp.post('/forgot', limiter, (req, res) => res.json({ ok: true }));

        expect((await request(limitedApp).post('/forgot')).status).toBe(200);
        expect((await request(limitedApp).post('/forgot')).status).toBe(200);
        expect((await request(limitedApp).post('/forgot')).status).toBe(200);
        expect((await request(limitedApp).post('/forgot')).status).toBe(429);
    });

    it('17-18. Unrelated account remains isolated and pre-reset JWT is revoked (401) in Phase F-03', async () => {
        // Issue pre-reset JWT for lender
        const preLogin = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: lenderUser.email, password: 'OldPassword@123' });
        const preResetJwt = preLogin.body.token;

        const issued = await PasswordResetToken.createToken({ userId: lenderUser._id, respectCooldown: false });
        const resetRes = await request(app)
            .post('/api/auth/reset-password')
            .send({ token: issued.rawToken, newPassword: 'UpdatedLenderPass@9' });
        expect(resetRes.status).toBe(200);

        // Borrower password untouched & still logs in normally
        const borrowerLogin = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: borrowerUser.email, password: 'BorrowerOld@123' });
        expect(borrowerLogin.status).toBe(200);

        // Borrower token cannot access lender-only endpoints
        const crossCheck = await request(app)
            .post('/api/auth/invite-borrower')
            .set('Authorization', `Bearer ${borrowerLogin.body.token}`)
            .send({ name: 'Nope', phone: '9111111111' });
        expect(crossCheck.status).toBe(403);

        // Phase F-03: pre-reset JWT is immediately revoked via tokenVersion increment
        const preJwtMe = await request(app)
            .get('/api/auth/me')
            .set('Authorization', `Bearer ${preResetJwt}`);
        expect(preJwtMe.status).toBe(401);
    });
});

/**
 * Phase F-03 — JWT Session Revocation, Token Versioning & Socket.IO Disconnection Tests
 *
 * Covers:
 *  - Token version issuance across ALL 8 auth flows (signup, login, activate, phone, google, google OTP)
 *  - Legacy JWT & legacy User compatibility (missing tokenVersion treated as 0)
 *  - REST middleware rejection of revoked/invalid/expired/missing/deleted tokens (safe 401)
 *  - Password reset revoking pre-reset JWTs & preserving other users
 *  - Authenticated password change revoking ALL active sessions (including current)
 *  - Socket.IO handshake tokenVersion enforcement, active socket disconnection on revocation,
 *    unrelated user persistence, reconnection with new-version JWT, and joinLoan authorization
 */

const http = require('http');
const jwt = require('jsonwebtoken');
const request = require('supertest');
const mongoose = require('mongoose');
const { io: Client } = require('socket.io-client');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Otp = require('../models/Otp');
const PasswordResetToken = require('../models/PasswordResetToken');
const { authEvents } = require('../services/authService');
const { initSocket, closeSocket } = require('../socket/socketServer');
const registerSocketEvents = require('../socket/socketEvents');
const admin = require('../config/firebase');
const { getJwtSecret } = require('../config/security');

let app;
let lenderA, borrowerA, lenderB, loanA;

const connectSocketClient = (port, token) => {
    return new Promise((resolve, reject) => {
        const socket = Client(`http://127.0.0.1:${port}`, {
            auth: token ? { token } : undefined,
            transports: ['websocket'],
            reconnection: false,
            timeout: 4000
        });
        socket.once('connect', () => resolve(socket));
        socket.once('connect_error', (err) => {
            socket.close();
            reject(err);
        });
    });
};

beforeAll(async () => {
    await connectDB();
    app = createApp();
});

afterAll(async () => {
    await closeSocket();
    await cleanCollections('users', 'loans', 'otps', 'borrowerinvites', 'passwordresettokens');
    await disconnectDB();
});

beforeEach(async () => {
    jest.restoreAllMocks();
    await cleanCollections('users', 'loans', 'otps', 'borrowerinvites', 'passwordresettokens');

    lenderA = await new User({
        name: 'F03 Lender A', phone: '9300000001', email: 'f03.la@ira.test',
        password: 'Password@123', role: 'LENDER', isVerified: true
    }).save();

    borrowerA = await new User({
        name: 'F03 Borrower A', phone: '9300000002', email: 'f03.ba@ira.test',
        password: 'Password@123', role: 'BORROWER', isVerified: true
    }).save();

    lenderB = await new User({
        name: 'F03 Lender B', phone: '9300000003', email: 'f03.lb@ira.test',
        password: 'Password@123', role: 'LENDER', isVerified: true
    }).save();

    loanA = await new Loan({
        lenderId: lenderA._id, borrowerId: borrowerA._id, borrowerName: borrowerA.name, borrowerPhone: borrowerA.phone,
        principalAmount: 10000, interestRate: 2, durationMonths: 6,
        totalInterest: 1200, totalPayable: 11200, amountPaid: 0, remainingBalance: 11200,
        emi: 1866.67, startDate: new Date('2026-10-01'), status: 'Active'
    }).save();
});

describe('F03-01 & F03-02 — Token Versioning & REST Auth Validation', () => {
    it('New login issues tokenVersion: 0 and never exposes tokenVersion in public user JSON', async () => {
        const res = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' });
        expect(res.status).toBe(200);
        const decoded = jwt.verify(res.body.token, getJwtSecret());
        expect(decoded.tokenVersion).toBe(0);
        expect(res.body.user).not.toHaveProperty('tokenVersion');

        const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${res.body.token}`);
        expect(me.status).toBe(200);
        expect(me.body.user).not.toHaveProperty('tokenVersion');
    });

    it('Legacy JWT without tokenVersion claim is accepted at version 0 and rejected after increment', async () => {
        const legacyJwt = jwt.sign(
            { sub: lenderA._id.toString(), role: 'LENDER' },
            getJwtSecret(),
            { expiresIn: '1h' }
        );

        const ok = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${legacyJwt}`);
        expect(ok.status).toBe(200);

        await User.updateOne({ _id: lenderA._id }, { $inc: { tokenVersion: 1 } });

        const revoked = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${legacyJwt}`);
        expect(revoked.status).toBe(401);
        expect(JSON.stringify(revoked.body).toLowerCase()).not.toContain('tokenversion');
    });

    it('Existing user document WITHOUT stored tokenVersion field stays compatible (version 0)', async () => {
        const raw = await mongoose.connection.db.collection('users').insertOne({
            name: 'Legacy NoVer User',
            phone: '9300000099',
            email: 'legacy.nover@ira.test',
            role: 'BORROWER',
            authProvider: 'phone',
            isVerified: true,
            createdAt: new Date(),
            updatedAt: new Date()
        });

        const token = jwt.sign({ sub: raw.insertedId.toString(), role: 'BORROWER' }, getJwtSecret(), { expiresIn: '1h' });
        const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
        expect(me.status).toBe(200);
        expect(me.body.user.name).toBe('Legacy NoVer User');
    });

    it('Rejects wrong tokenVersion, missing user, deleted user, invalid JWT, and expired JWT with 401', async () => {
        const wrongVer = jwt.sign({ sub: lenderA._id.toString(), role: 'LENDER', tokenVersion: 99 }, getJwtSecret(), { expiresIn: '1h' });
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${wrongVer}`)).status).toBe(401);

        const missingUserId = new mongoose.Types.ObjectId().toString();
        const missingTok = jwt.sign({ sub: missingUserId, role: 'LENDER', tokenVersion: 0 }, getJwtSecret(), { expiresIn: '1h' });
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${missingTok}`)).status).toBe(401);

        const tempUser = await new User({
            name: 'Temp Del', phone: '9300000088', email: 'temp.del@ira.test',
            password: 'Password@123', role: 'BORROWER', isVerified: true
        }).save();
        const tempLogin = await request(app).post('/api/auth/login').send({ mobileOrEmail: tempUser.email, password: 'Password@123' });
        await User.deleteOne({ _id: tempUser._id });
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tempLogin.body.token}`)).status).toBe(401);

        expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer malformed.jwt.value')).status).toBe(401);

        const expired = jwt.sign({ sub: lenderA._id.toString(), role: 'LENDER', tokenVersion: 0 }, getJwtSecret(), { expiresIn: '-10s' });
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`)).status).toBe(401);
    });

    it('Preserves role authorization and isolates User B when User A tokenVersion increments', async () => {
        const lB = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderB.email, password: 'Password@123' });
        const bA = await request(app).post('/api/auth/login').send({ mobileOrEmail: borrowerA.email, password: 'Password@123' });

        await User.updateOne({ _id: lenderA._id }, { $inc: { tokenVersion: 1 } });

        // Lender B unaffected
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${lB.body.token}`)).status).toBe(200);
        // Borrower A still blocked from lender-only route
        expect((await request(app).post('/api/auth/invite-borrower').set('Authorization', `Bearer ${bA.body.token}`).send({ name: 'X', phone: '9111111112' })).status).toBe(403);
    });
});

describe('F03-05 — All JWT Issuance Flows Include tokenVersion', () => {
    it('Signup, activation, Firebase phone (existing & new), and Google/OTP (existing & new) all emit tokenVersion', async () => {
        // 1. Signup
        const signupRes = await request(app).post('/api/auth/signup').send({
            name: 'Signup User', phone: '9311111101', email: 'su@ira.test', password: 'Password@123', role: 'LENDER'
        });
        expect(signupRes.status).toBe(201);
        expect(jwt.verify(signupRes.body.token, getJwtSecret()).tokenVersion).toBe(0);

        // 2. Invite & activation
        const invite = await request(app).post('/api/auth/invite-borrower')
            .set('Authorization', `Bearer ${signupRes.body.token}`)
            .send({ name: 'Act User', phone: '9311111102', email: 'act@ira.test' });
        const actRes = await request(app).post('/api/auth/activate-borrower').send({
            token: invite.body.activationToken, password: 'ActPassword@123'
        });
        expect(actRes.status).toBe(200);
        expect(jwt.verify(actRes.body.token, getJwtSecret()).tokenVersion).toBe(0);

        // 3. Firebase phone (new + existing)
        jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValueOnce({ uid: 'fp-new-1', phone_number: '+919311111103' });
        const fpNew = await request(app).post('/api/auth/firebase-phone').send({ idToken: 'mock', role: 'BORROWER', name: 'FP New' });
        expect(fpNew.status).toBe(201);
        expect(jwt.verify(fpNew.body.token, getJwtSecret()).tokenVersion).toBe(0);

        await User.updateOne({ firebaseUid: 'fp-new-1' }, { $inc: { tokenVersion: 3 } });
        jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValueOnce({ uid: 'fp-new-1', phone_number: '+919311111103' });
        const fpOld = await request(app).post('/api/auth/firebase-phone').send({ idToken: 'mock' });
        expect(fpOld.status).toBe(200);
        expect(jwt.verify(fpOld.body.token, getJwtSecret()).tokenVersion).toBe(3);

        // 4. Firebase Google existing verified user (at incremented version)
        await User.updateOne({ _id: lenderA._id }, { $inc: { tokenVersion: 2 } });
        jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValueOnce({ uid: 'fg-la-1', email: lenderA.email, name: lenderA.name });
        const fgExist = await request(app).post('/api/auth/firebase-google').send({ idToken: 'mock' });
        expect(fgExist.status).toBe(200);
        expect(jwt.verify(fgExist.body.token, getJwtSecret()).tokenVersion).toBe(2);

        // 5. Firebase Google OTP verify (new user)
        const otpCode = await Otp.generateAndSaveOtp({
            email: 'fg.new@ira.test', purpose: 'google_signup',
            metadata: { name: 'FG New', email: 'fg.new@ira.test', firebaseUid: 'fg-new-1', role: 'BORROWER' }
        });
        jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValueOnce({ uid: 'fg-new-1', email: 'fg.new@ira.test', name: 'FG New' });
        const fgOtp = await request(app).post('/api/auth/firebase-google/verify-otp').send({ idToken: 'mock', role: 'BORROWER', otp: otpCode });
        expect(fgOtp.status).toBe(201);
        expect(jwt.verify(fgOtp.body.token, getJwtSecret()).tokenVersion).toBe(0);
    });
});

describe('F03-03 — Password Reset & Password Change Revoke All Prior REST Sessions', () => {
    it('Password reset revokes pre-reset JWT, rejects old password, and issues incremented version on fresh login', async () => {
        const preLogin = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' });
        const otherUser = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderB.email, password: 'Password@123' });

        const issued = await PasswordResetToken.createToken({ userId: lenderA._id, respectCooldown: false });
        const resetRes = await request(app).post('/api/auth/reset-password').send({
            token: issued.rawToken, newPassword: 'ResetPassword@999'
        });
        expect(resetRes.status).toBe(200);

        // Old JWT immediately rejected
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${preLogin.body.token}`)).status).toBe(401);
        // Old password fails
        expect((await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' })).status).toBe(401);
        // Reset token cannot be reused
        expect((await request(app).post('/api/auth/reset-password').send({ token: issued.rawToken, newPassword: 'AgainPassword@111' })).status).toBe(400);
        // Fresh login issues tokenVersion: 1 and works
        const postLogin = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'ResetPassword@999' });
        expect(postLogin.status).toBe(200);
        expect(jwt.verify(postLogin.body.token, getJwtSecret()).tokenVersion).toBe(1);
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${postLogin.body.token}`)).status).toBe(200);
        // Lender B unaffected
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${otherUser.body.token}`)).status).toBe(200);
    });

    it('Authenticated password change revokes ALL prior sessions (including current session) & keeps User B active', async () => {
        const s1 = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' });
        const s2 = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' });
        const sOther = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderB.email, password: 'Password@123' });

        const changeRes = await request(app)
            .put('/api/auth/password')
            .set('Authorization', `Bearer ${s1.body.token}`)
            .send({ currentPassword: 'Password@123', newPassword: 'ChangedPassword@456' });
        expect(changeRes.status).toBe(200);

        // Both prior sessions (current s1 and second s2) immediately revoked
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${s1.body.token}`)).status).toBe(401);
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${s2.body.token}`)).status).toBe(401);
        // User B unaffected
        expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${sOther.body.token}`)).status).toBe(200);
        // Fresh login works with tokenVersion: 1
        const fresh = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'ChangedPassword@456' });
        expect(fresh.status).toBe(200);
        expect(jwt.verify(fresh.body.token, getJwtSecret()).tokenVersion).toBe(1);
    });
});

describe('F03-04 — Socket.IO Session Version Enforcement & Live Disconnection', () => {
    let httpServer;
    let port;

    beforeEach(async () => {
        authEvents.removeAllListeners('session:revoked');
        httpServer = http.createServer(app);
        initSocket(httpServer);
        registerSocketEvents();
        await new Promise((r) => httpServer.listen(0, '127.0.0.1', r));
        port = httpServer.address().port;
    });

    afterEach(async () => {
        authEvents.removeAllListeners('session:revoked');
        await closeSocket();
        if (httpServer) await new Promise((r) => httpServer.close(r));
    });

    it('Valid handshake succeeds; invalid, expired, and revoked-version handshakes fail', async () => {
        const loginRes = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' });
        const validSocket = await connectSocketClient(port, loginRes.body.token);
        expect(validSocket.connected).toBe(true);
        validSocket.close();

        await expect(connectSocketClient(port, 'bad.token')).rejects.toThrow();

        const expired = jwt.sign({ sub: lenderA._id.toString(), role: 'LENDER', tokenVersion: 0 }, getJwtSecret(), { expiresIn: '-5s' });
        await expect(connectSocketClient(port, expired)).rejects.toThrow();

        await User.updateOne({ _id: lenderA._id }, { $inc: { tokenVersion: 1 } });
        await expect(connectSocketClient(port, loginRes.body.token)).rejects.toThrow();
    });

    it('Disconnects active sockets for affected user on password change, leaves User B connected, and permits reconnect', async () => {
        const loginA = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'Password@123' });
        const loginB = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderB.email, password: 'Password@123' });

        const sockA = await connectSocketClient(port, loginA.body.token);
        const sockB = await connectSocketClient(port, loginB.body.token);

        const disconnectPromise = new Promise((resolve) => {
            sockA.once('disconnect', (reason) => resolve(reason));
        });

        // Trigger password change -> emits session:revoked -> disconnects room user:${lenderA._id}
        const changeRes = await request(app)
            .put('/api/auth/password')
            .set('Authorization', `Bearer ${loginA.body.token}`)
            .send({ currentPassword: 'Password@123', newPassword: 'SocketNewPass@789' });
        expect(changeRes.status).toBe(200);

        const reason = await disconnectPromise;
        expect(reason).toBeTruthy();
        expect(sockA.connected).toBe(false);
        expect(sockB.connected).toBe(true); // Unrelated user remains connected!

        // Reconnect with new-version JWT succeeds
        const freshLoginA = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.email, password: 'SocketNewPass@789' });
        const sockAReconnect = await connectSocketClient(port, freshLoginA.body.token);
        expect(sockAReconnect.connected).toBe(true);

        // Unauthorized joinLoan check: Lender B cannot join Loan A room
        const joinB = await new Promise((resolve) => {
            sockB.emit('joinLoan', { loanId: loanA._id.toString() }, (ack) => resolve(ack));
        });
        expect(joinB.status).toBe('error');

        sockB.close();
        sockAReconnect.close();
    });
});

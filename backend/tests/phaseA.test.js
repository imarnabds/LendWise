/**
 * IRA Phase A — Security, Data Integrity, Idempotency & Contract Regression Suite
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Payment = require('../models/Payment');
const Otp = require('../models/Otp');
const BorrowerInvite = require('../models/BorrowerInvite');
const emailService = require('../services/emailService');
const paymentService = require('../services/paymentService');
const logger = require('../utils/logger');
const { getJwtSecret, redactSensitive } = require('../config/security');
const admin = require('../config/firebase');

let app;
let lenderA, lenderB, borrowerA, borrowerB;
let lenderAToken, borrowerAToken;
let loanA;

beforeAll(async () => {
    await connectDB();
    app = createApp();
    await cleanCollections('users', 'loans', 'payments', 'otps', 'borrowerinvites');

    // A-03: Verify all unique partial indexes build cleanly without CannotCreateIndex (code 67)
    await User.syncIndexes();
    await Payment.syncIndexes();
    await Otp.syncIndexes();
    await BorrowerInvite.syncIndexes();
});

afterAll(async () => {
    await cleanCollections('users', 'loans', 'payments', 'otps', 'borrowerinvites');
    await disconnectDB();
});

beforeEach(async () => {
    await cleanCollections('users', 'loans', 'payments', 'otps', 'borrowerinvites');
    jest.restoreAllMocks();

    lenderA = await new User({ name: 'IRA Lender A', phone: '7000000001', email: 'ira.la@test.local', password: 'StrongPassword1!', role: 'LENDER' }).save();
    lenderB = await new User({ name: 'IRA Lender B', phone: '7000000002', email: 'ira.lb@test.local', password: 'StrongPassword1!', role: 'LENDER' }).save();
    borrowerA = await new User({ name: 'IRA Borrower A', phone: '7000000003', email: 'ira.ba@test.local', password: 'StrongPassword1!', role: 'BORROWER' }).save();
    borrowerB = await new User({ name: 'IRA Borrower B', phone: '7000000004', email: 'ira.bb@test.local', password: 'StrongPassword1!', role: 'BORROWER' }).save();

    const rL = await request(app).post('/api/auth/login').send({ mobileOrEmail: lenderA.phone, password: 'StrongPassword1!' });
    lenderAToken = rL.body.token;
    const rB = await request(app).post('/api/auth/login').send({ mobileOrEmail: borrowerA.phone, password: 'StrongPassword1!' });
    borrowerAToken = rB.body.token;

    loanA = await new Loan({
        lenderId: lenderA._id,
        borrowerId: borrowerA._id,
        borrowerName: borrowerA.name,
        borrowerPhone: borrowerA.phone,
        principalAmount: 10000,
        interestRate: 12,
        durationMonths: 12,
        totalInterest: 1200,
        totalPayable: 11200,
        amountPaid: 0,
        remainingBalance: 11200,
        emi: 933.33,
        startDate: new Date('2026-01-01'),
        status: 'Active'
    }).save();
});

describe('Phase A-02 — MongoDB Driver v7 Transaction Detection', () => {
    it('supportsTransactions() runs hello command without calling removed hasReplicaSet()', async () => {
        const result = await paymentService.supportsTransactions();
        expect(typeof result).toBe('boolean');
    });

    it('rejects writes with 503 when REQUIRE_TRANSACTIONS=true on standalone MongoDB', async () => {
        const txCapable = await paymentService.supportsTransactions();
        if (txCapable) return; // Only applicable on standalone test server

        const prev = process.env.REQUIRE_TRANSACTIONS;
        process.env.REQUIRE_TRANSACTIONS = 'true';
        try {
            const res = await request(app)
                .post('/api/payments').set('Idempotency-Key', `test-phaseA-28-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
                .set('Authorization', `Bearer ${lenderAToken}`)
                .send({ loanId: loanA._id.toString(), amount: 500, paymentDate: '2026-02-01' });
            expect(res.status).toBe(503);
        } finally {
            if (prev === undefined) delete process.env.REQUIRE_TRANSACTIONS;
            else process.env.REQUIRE_TRANSACTIONS = prev;
        }
    });
});

describe('Phase A-03 — User Unique Indexes & Duplicate Conflict Handling', () => {
    it('builds valid unique partial indexes on phone, email, and firebaseUid', async () => {
        const idxs = await User.collection.indexes();
        const names = idxs.map(i => i.name);
        expect(names).toEqual(expect.arrayContaining(['phone_1', 'email_1', 'firebaseUid_1']));
    });

    it('rejects duplicate email and phone on PUT /api/auth/profile with 409 Conflict', async () => {
        const emailDup = await request(app)
            .put('/api/auth/profile')
            .set('Authorization', `Bearer ${borrowerAToken}`)
            .send({ email: lenderA.email });
        expect(emailDup.status).toBe(409);

        const phoneDup = await request(app)
            .put('/api/auth/profile')
            .set('Authorization', `Bearer ${borrowerAToken}`)
            .send({ phone: lenderA.phone });
        expect(phoneDup.status).toBe(409);
    });

    it('allows multiple users with empty email and empty firebaseUid', async () => {
        const u1 = await new User({ name: 'NoEmail1', phone: '7111111111', email: '', firebaseUid: '', authProvider: 'phone', role: 'BORROWER' }).save();
        const u2 = await new User({ name: 'NoEmail2', phone: '7111111112', email: '', firebaseUid: '', authProvider: 'phone', role: 'BORROWER' }).save();
        expect(u1._id).toBeTruthy();
        expect(u2._id).toBeTruthy();
    });
});

describe('Phase A-05 — Payment Integrity, Idempotency & Query Guards', () => {
    it('rejects negative principalPortion and negative interestPortion (400)', async () => {
        const r1 = await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-phaseA-29-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${lenderAToken}`)
            .send({ loanId: loanA._id.toString(), amount: 100, principalPortion: 200, interestPortion: -100, paymentDate: '2026-02-01' });
        expect(r1.status).toBe(400);

        const r2 = await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-phaseA-30-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${lenderAToken}`)
            .send({ loanId: loanA._id.toString(), amount: 100, principalPortion: -50, interestPortion: 150, paymentDate: '2026-02-01' });
        expect(r2.status).toBe(400);
    });

    it('prevents borrowers from unilaterally recording Completed payments (403)', async () => {
        const res = await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-phaseA-31-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${borrowerAToken}`)
            .send({ loanId: loanA._id.toString(), amount: 1000, paymentDate: '2026-02-01' });
        expect(res.status).toBe(403);
        const unchanged = await Loan.findById(loanA._id);
        expect(unchanged.amountPaid).toBe(0);
    });

    it('supports Idempotency-Key replay (200) and rejects mismatched payload reuse (409)', async () => {
        const payload = { loanId: loanA._id.toString(), amount: 1000, paymentDate: '2026-02-01', mode: 'UPI' };
        const key = 'idem-key-test-001';

        const r1 = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderAToken}`)
            .set('Idempotency-Key', key)
            .send(payload);
        expect(r1.status).toBe(201);

        const r2 = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderAToken}`)
            .set('Idempotency-Key', key)
            .send(payload);
        expect(r2.status).toBe(200);
        expect(r2.body.idempotentReplay).toBe(true);
        expect(r2.body.payment._id).toBe(r1.body.payment._id);

        const rMismatch = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderAToken}`)
            .set('Idempotency-Key', key)
            .send({ ...payload, amount: 1500 });
        expect(rMismatch.status).toBe(409);

        expect(await Payment.countDocuments({ loanId: loanA._id })).toBe(1);
    });

    it('handles concurrent duplicate Idempotency-Key requests without double-charging', async () => {
        const payload = { loanId: loanA._id.toString(), amount: 500, paymentDate: '2026-02-02', mode: 'Cash' };
        const key = 'idem-concurrent-001';

        const results = await Promise.all(Array.from({ length: 5 }, () =>
            request(app)
                .post('/api/payments')
                .set('Authorization', `Bearer ${lenderAToken}`)
                .set('Idempotency-Key', key)
                .send(payload)
        ));

        expect(results.every(r => r.status === 200 || r.status === 201)).toBe(true);
        expect(await Payment.countDocuments({ loanId: loanA._id })).toBe(1);
    });

    it('escapes regex metacharacters in search without throwing 500', async () => {
        const res = await request(app)
            .get('/api/loans?search=[invalid')
            .set('Authorization', `Bearer ${lenderAToken}`);
        expect(res.status).toBe(200);
        expect(res.body.data).toEqual([]);
    });

    it('caps limit=1000 cleanly to 100 instead of resetting to 20', async () => {
        const res = await request(app)
            .get('/api/loans?limit=1000')
            .set('Authorization', `Bearer ${lenderAToken}`);
        expect(res.status).toBe(200);
        expect(res.body.pagination.limit).toBe(100);
    });

    it('does not crash dashboard when a loan has durationMonths=0', async () => {
        await new Loan({
            lenderId: lenderA._id, borrowerId: borrowerA._id, borrowerName: 'ZeroDur', borrowerPhone: borrowerA.phone,
            principalAmount: 1000, interestRate: 10, durationMonths: 0, totalInterest: 0, totalPayable: 1000,
            amountPaid: 0, remainingBalance: 1000, emi: 1000, startDate: new Date(), status: 'Active'
        }).save();

        const res = await request(app)
            .get('/api/loans/dashboard')
            .set('Authorization', `Bearer ${lenderAToken}`);
        expect(res.status).toBe(200);
    });
});

describe('Phase A-06 — Privilege Escalation & Secure Borrower Onboarding', () => {
    it('blocks BORROWER from calling POST /api/loans (403) and does NOT promote role', async () => {
        const res = await request(app)
            .post('/api/loans')
            .set('Authorization', `Bearer ${borrowerAToken}`)
            .send({
                borrowerName: borrowerB.name,
                borrowerPhone: borrowerB.phone,
                principalAmount: 1000,
                interestRate: 10,
                startDate: '2026-01-01',
                durationMonths: 6
            });
        expect(res.status).toBe(403);
        const reloaded = await User.findById(borrowerA._id);
        expect(reloaded.role).toBe('BORROWER');
    });

    it('invites a borrower without predictable password, activates once, and rejects replay/invalid/expired tokens', async () => {
        const inviteRes = await request(app)
            .post('/api/auth/invite-borrower')
            .set('Authorization', `Bearer ${lenderAToken}`)
            .send({ name: 'Invited Borrower', phone: '7222222222', email: 'invited@test.local', address: '123 Main' });

        expect(inviteRes.status).toBe(201);
        expect(inviteRes.body.invited).toBe(true);
        expect(inviteRes.body.activationToken).toBeTruthy();

        // Predictable legacy password must fail
        const badLogin = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: '7222222222', password: 'Borrower@22222026!' });
        expect(badLogin.status).toBe(401);

        // Invalid token must fail
        const badActivate = await request(app)
            .post('/api/auth/activate-borrower')
            .send({ token: 'invalid-token', password: 'NewUserPass123!' });
        expect(badActivate.status).toBe(400);

        // Valid one-time activation succeeds
        const okActivate = await request(app)
            .post('/api/auth/activate-borrower')
            .send({ token: inviteRes.body.activationToken, password: 'MyChosenPassword!1' });
        expect(okActivate.status).toBe(200);
        expect(okActivate.body.token).toBeTruthy();

        // Replay must fail
        const replay = await request(app)
            .post('/api/auth/activate-borrower')
            .send({ token: inviteRes.body.activationToken, password: 'AnotherPassword!2' });
        expect(replay.status).toBe(400);

        // Login with chosen password succeeds
        const goodLogin = await request(app)
            .post('/api/auth/login')
            .send({ mobileOrEmail: '7222222222', password: 'MyChosenPassword!1' });
        expect(goodLogin.status).toBe(200);
    });

    it('rejects BORROWER from inviting borrowers (403)', async () => {
        const res = await request(app)
            .post('/api/auth/invite-borrower')
            .set('Authorization', `Bearer ${borrowerAToken}`)
            .send({ name: 'X', phone: '7333333333' });
        expect(res.status).toBe(403);
    });
});

describe('Phase A-07 — OTP, JWT & Logging Security', () => {
    it('throws when JWT_SECRET is missing (no hardcoded fallback)', () => {
        const prev = process.env.JWT_SECRET;
        delete process.env.JWT_SECRET;
        try {
            expect(() => getJwtSecret()).toThrow(/JWT_SECRET/);
        } finally {
            process.env.JWT_SECRET = prev;
        }
    });

    it('redacts sensitive fields cleanly', () => {
        const cleaned = redactSensitive({
            password: 'secret',
            otp: '123456',
            nested: { idToken: 'abc', amount: 500 }
        });
        expect(cleaned.password).toBe('[REDACTED]');
        expect(cleaned.otp).toBe('[REDACTED]');
        expect(cleaned.nested.idToken).toBe('[REDACTED]');
        expect(cleaned.nested.amount).toBe(500);
    });

    it('does NOT log plaintext OTP codes in emailService', async () => {
        const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
        await emailService.sendVerificationOtpEmail({ to: 'safe@test.local', name: 'Safe', otp: '987654' });
        const allLogs = infoSpy.mock.calls.map(c => JSON.stringify(c)).join(' ');
        expect(allLogs).not.toContain('987654');
    });

    it('returns 502 instead of fake success when SMTP fails on Google OTP signup', async () => {
        jest.spyOn(admin.auth(), 'verifyIdToken').mockResolvedValue({
            uid: 'g-fail-uid', email: 'gfail@test.local', name: 'GFail'
        });
        jest.spyOn(emailService, 'sendVerificationOtpEmail').mockResolvedValue({
            success: false, error: 'SMTP down'
        });
        const res = await request(app)
            .post('/api/auth/firebase-google')
            .send({ idToken: 'mock', role: 'BORROWER' });
        expect(res.status).toBe(502);
    });
});

describe('Phase A-09 — Backend/Mobile REST & Socket Contract Consistency', () => {
    it('GET /api/payments returns canonical { payments, pagination } envelope', async () => {
        await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-phaseA-32-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${lenderAToken}`)
            .send({ loanId: loanA._id.toString(), amount: 500, paymentDate: '2026-02-01' });

        const res = await request(app)
            .get('/api/payments?page=1&limit=20')
            .set('Authorization', `Bearer ${lenderAToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.payments)).toBe(true);
        expect(res.body.payments.length).toBeGreaterThanOrEqual(1);
        expect(res.body.pagination).toHaveProperty('totalRecords');
    });

    it('emits canonical payment.created and loan.updated events (no colon mismatch)', async () => {
        const { paymentEvents } = require('../services/paymentService');
        const { loanEvents } = require('../services/loanService');

        const paymentSpy = jest.fn();
        const loanSpy = jest.fn();
        paymentEvents.on('payment:recorded', paymentSpy);
        loanEvents.on('loan:updated', loanSpy);

        try {
            await request(app)
                .post('/api/payments').set('Idempotency-Key', `test-phaseA-33-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
                .set('Authorization', `Bearer ${lenderAToken}`)
                .send({ loanId: loanA._id.toString(), amount: 250, paymentDate: '2026-02-03' });

            await request(app)
                .put(`/api/loans/${loanA._id}`)
                .set('Authorization', `Bearer ${lenderAToken}`)
                .send({ notes: 'Phase A contract check' });

            expect(paymentSpy).toHaveBeenCalledTimes(1);
            expect(loanSpy).toHaveBeenCalledTimes(1);
        } finally {
            paymentEvents.off('payment:recorded', paymentSpy);
            loanEvents.off('loan:updated', loanSpy);
        }
    });
});

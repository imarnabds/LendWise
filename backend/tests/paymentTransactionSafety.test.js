/**
 * Comprehensive Payment Idempotency & Transaction Recovery Tests
 *
 * Executed against an isolated live MongoDB replica set (ira_test).
 * Covers:
 *  - Mandatory idempotency key validation (missing, blank, >128, control chars, header/body mismatch)
 *  - Replay (same key + same payload -> 200 idempotentReplay: true)
 *  - Payload mismatch (same key + different payload -> 409 IDEMPOTENCY_CONFLICT)
 *  - Concurrent duplicate key race -> single Payment record
 *  - Mandatory transactions (even REQUIRE_TRANSACTIONS=false cannot bypass 503 on standalone)
 *  - Bounded WriteConflict (code 112) retry on fresh session + single post-commit side-effect emission
 *  - Retry exhaustion returning retryable WriteConflict
 *  - UnknownTransactionCommitResult same-session commit retry & replay safety (no duplicate)
 *  - Mid-tx rollback leaves Loan & Payment untouched
 *  - Sequential independent payments + exact final closure
 */

const mongoose = require('mongoose');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Payment = require('../models/Payment');
const paymentService = require('../services/paymentService');
const validateEnv = require('../config/validateEnv');

describe('Payment Idempotency & Transaction Recovery Suite', () => {
    const origEnv = { ...process.env };
    const app = createApp();
    let lender;
    let lenderToken;
    let borrower;
    let loan;

    beforeAll(async () => {
        await connectDB();
    });

    afterAll(async () => {
        await cleanCollections('payments', 'loans', 'users');
        await disconnectDB();
    });

    beforeEach(async () => {
        process.env = { ...origEnv };
        await cleanCollections('payments', 'loans', 'users');

        lender = await User.create({
            name: 'Hardened Lender',
            phone: '9000033331',
            email: 'hlender@ira-test.local',
            password: 'Password123!',
            role: 'LENDER',
        });
        borrower = await User.create({
            name: 'Hardened Borrower',
            phone: '9000044442',
            email: 'hborrower@ira-test.local',
            password: 'Password123!',
            role: 'BORROWER',
        });
        lenderToken = jwt.sign(
            { id: lender._id.toString(), role: lender.role, tokenVersion: lender.tokenVersion || 0 },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        loan = await Loan.create({
            lenderId: lender._id,
            borrowerId: borrower._id,
            borrowerName: borrower.name,
            borrowerPhone: borrower.phone,
            principalAmount: 10000,
            interestRate: 2,
            durationMonths: 5,
            totalInterest: 1000,
            totalPayable: 11000,
            amountPaid: 0,
            remainingBalance: 11000,
            status: 'Active',
            startDate: new Date('2026-01-01'),
            dueDate: new Date('2026-06-01'),
            interestModel: 'FLAT_MONTHLY_SIMPLE',
            interestRateUnit: 'PERCENT_PER_MONTH',
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
        process.env = { ...origEnv };
    });

    // ── Mandatory Idempotency ────────────────────────────────────────────────

    test('rejects missing, blank, >128-char, and control-char idempotency keys with 400', async () => {
        const baseBody = { loanId: loan._id.toString(), amount: 500, paymentDate: '2026-02-01', mode: 'UPI' };

        const rMissing = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).send(baseBody);
        expect(rMissing.status).toBe(400);

        const rBlank = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).set('Idempotency-Key', '   ').send(baseBody);
        expect(rBlank.status).toBe(400);

        const rLong = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).set('Idempotency-Key', 'k'.repeat(129)).send(baseBody);
        expect(rLong.status).toBe(400);

        const rCtrl = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).send({ ...baseBody, idempotencyKey: 'bad\u0007key' });
        expect(rCtrl.status).toBe(400);

        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(0);
    });

    test('rejects conflicting Idempotency-Key between header and body with 400', async () => {
        const res = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', 'header-key-1')
            .send({ loanId: loan._id.toString(), amount: 500, paymentDate: '2026-02-01', mode: 'UPI', idempotencyKey: 'body-key-2' });
        expect(res.status).toBe(400);
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(0);
    });

    test('replays original payment on same key/payload and rejects mismatched payload with 409', async () => {
        const payload = { loanId: loan._id.toString(), amount: 1500, paymentDate: '2026-02-01', mode: 'UPI' };
        const key = 'idem-replay-check-1';

        const r1 = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).set('Idempotency-Key', key).send(payload);
        expect(r1.status).toBe(201);

        const r2 = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).set('Idempotency-Key', key).send(payload);
        expect(r2.status).toBe(200);
        expect(r2.body.idempotentReplay).toBe(true);
        expect(r2.body.payment._id).toBe(r1.body.payment._id);

        const rConflict = await request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).set('Idempotency-Key', key).send({ ...payload, amount: 2000 });
        expect(rConflict.status).toBe(409);
        expect(rConflict.body.errorCode).toBe('IDEMPOTENCY_CONFLICT');
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(1);
    });

    test('concurrent same-key requests result in exactly one Payment document', async () => {
        const payload = { loanId: loan._id.toString(), amount: 750, paymentDate: '2026-02-01', mode: 'Bank Transfer' };
        const key = 'idem-concurrent-rs-1';

        const results = await Promise.all(
            Array.from({ length: 6 }, () =>
                request(app).post('/api/payments').set('Authorization', `Bearer ${lenderToken}`).set('Idempotency-Key', key).send(payload)
            )
        );

        expect(results.every((r) => r.status === 200 || r.status === 201)).toBe(true);
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(1);
        const reloaded = await Loan.findById(loan._id).lean();
        expect(reloaded.amountPaid).toBe(750);
        expect(reloaded.remainingBalance).toBe(10250);
    });

    // ── Mandatory Transactions (No Bypass) ───────────────────────────────────

    test('standalone MongoDB always returns retryable 503 even when REQUIRE_TRANSACTIONS=false', async () => {
        process.env.REQUIRE_TRANSACTIONS = 'false';
        jest.spyOn(mongoose.connection.db, 'admin').mockReturnValue({
            command: jest.fn().mockResolvedValue({ isWritablePrimary: true }), // standalone
        });

        await expect(
            paymentService.recordPayment(
                { id: lender._id.toString(), _id: lender._id, role: 'LENDER' },
                { loanId: loan._id.toString(), amount: 500, paymentDate: '2026-02-01', idempotencyKey: 'tx-bypass-blocked-1' }
            )
        ).rejects.toMatchObject({ statusCode: 503, errorCode: 'DB_ELECTION_UNAVAILABLE', retryable: true });

        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(0);
        const reloaded = await Loan.findById(loan._id).lean();
        expect(reloaded.amountPaid).toBe(0);
    });

    test('validateEnv rejects REQUIRE_TRANSACTIONS=false in test, development, staging, and production', () => {
        process.env.MONGO_URI = 'mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/ira_pilot?w=majority';
        process.env.JWT_SECRET = 'disposable-test-jwt-secret-min-32-chars';
        process.env.OTP_SECRET = 'disposable-test-otp-secret-24';
        process.env.REQUIRE_TRANSACTIONS = 'false';

        process.env.NODE_ENV = 'test';
        expect(() => validateEnv()).toThrow(/REQUIRE_TRANSACTIONS=false is forbidden/);

        const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => { throw new Error('EXIT_1'); });
        for (const env of ['development', 'staging', 'production']) {
            exitSpy.mockClear();
            process.env.NODE_ENV = env;
            expect(() => validateEnv()).toThrow('EXIT_1');
            expect(exitSpy).toHaveBeenCalledWith(1);
        }
    });

    // ── Bounded Transaction Conflict Recovery ────────────────────────────────

    test('retries transient WriteConflict (code 112) on fresh session and emits side-effect event exactly once', async () => {
        const realSave = Payment.prototype.save;
        let injected = false;
        jest.spyOn(Payment.prototype, 'save').mockImplementation(function (...args) {
            if (!injected) {
                injected = true;
                const conflictErr = new Error('Write conflict during plan execution');
                conflictErr.code = 112;
                conflictErr.errorLabels = ['TransientTransactionError'];
                return Promise.reject(conflictErr);
            }
            return realSave.apply(this, args);
        });

        const recordWithTestConfig = paymentService._createRecordPaymentForTests({
            maxTxAttempts: 3,
            baseBackoffMs: 0,
            sleepFn: async () => {},
        });

        let eventCount = 0;
        const listener = () => { eventCount += 1; };
        paymentService.paymentEvents.on('payment:recorded', listener);

        try {
            const res = await recordWithTestConfig(
                { id: lender._id.toString(), _id: lender._id, role: 'LENDER' },
                {
                    loanId: loan._id.toString(),
                    amount: 2000,
                    paymentDate: '2026-02-01',
                    mode: 'UPI',
                    idempotencyKey: 'tx-wc-retry-1',
                }
            );
            expect(res.txAttempts).toBe(2);
            expect(res.updatedBalance).toBe(9000);
            expect(eventCount).toBe(1); // Post-commit only!
            expect(await Payment.countDocuments({ loanId: loan._id })).toBe(1);
        } finally {
            paymentService.paymentEvents.off('payment:recorded', listener);
        }
    });

    test('exhausted WriteConflict retries surface retryable conflict with zero DB corruption', async () => {
        jest.spyOn(Payment.prototype, 'save').mockImplementation(() => {
            const err = new Error('Persistent write conflict');
            err.code = 112;
            err.errorLabels = ['TransientTransactionError'];
            return Promise.reject(err);
        });

        const recordWithTestConfig = paymentService._createRecordPaymentForTests({
            maxTxAttempts: 2,
            baseBackoffMs: 0,
            sleepFn: async () => {},
        });

        await expect(
            recordWithTestConfig(
                { id: lender._id.toString(), _id: lender._id, role: 'LENDER' },
                {
                    loanId: loan._id.toString(),
                    amount: 1000,
                    paymentDate: '2026-02-01',
                    mode: 'Cash',
                    idempotencyKey: 'tx-wc-exhaust-1',
                }
            )
        ).rejects.toMatchObject({ code: 112 });

        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(0);
        const reloaded = await Loan.findById(loan._id).lean();
        expect(reloaded.amountPaid).toBe(0);
        expect(reloaded.remainingBalance).toBe(11000);
    });

    test('HTTP request cannot manipulate _maxTxAttempts, _maxCommitRetries, or _baseBackoffMs', async () => {
        let saveAttempts = 0;
        jest.spyOn(Payment.prototype, 'save').mockImplementation(() => {
            saveAttempts += 1;
            const err = new Error('Persistent write conflict');
            err.code = 112;
            err.errorLabels = ['TransientTransactionError'];
            return Promise.reject(err);
        });

        const res = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', 'http-retry-tamper-1')
            .send({
                loanId: loan._id.toString(),
                amount: 1000,
                paymentDate: '2026-02-01',
                mode: 'Cash',
                _maxTxAttempts: 100000,
                _maxCommitRetries: 100000,
                _baseBackoffMs: 0,
                _sleepFn: 'not-a-function',
            });

        expect(res.status).toBe(409);
        expect(res.body.errorCode).toBe('TRANSACTION_CONFLICT');
        // Must strictly obey the fixed internal cap (HARD_MAX_TX_ATTEMPTS = 5), never 100000
        expect(saveAttempts).toBe(paymentService.RETRY_POLICY.maxTxAttempts);
        expect(saveAttempts).toBe(5);
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(0);
    });

    test('test factory clamps retry counts to hard maximums and direct body overrides are ignored', async () => {
        let saveAttempts = 0;
        jest.spyOn(Payment.prototype, 'save').mockImplementation(() => {
            saveAttempts += 1;
            const err = new Error('Persistent write conflict');
            err.code = 112;
            err.errorLabels = ['TransientTransactionError'];
            return Promise.reject(err);
        });

        const clampedFn = paymentService._createRecordPaymentForTests({
            maxTxAttempts: 99999,
            maxCommitRetries: 99999,
            baseBackoffMs: 0,
            sleepFn: async () => {},
        });

        await expect(
            clampedFn(
                { id: lender._id.toString(), _id: lender._id, role: 'LENDER' },
                {
                    loanId: loan._id.toString(),
                    amount: 500,
                    paymentDate: '2026-02-01',
                    mode: 'UPI',
                    idempotencyKey: 'clamp-retry-1',
                    _maxTxAttempts: 1,
                }
            )
        ).rejects.toMatchObject({ code: 112 });

        expect(saveAttempts).toBe(5);
    });

    test('persists validated notes, hashes notes for idempotency conflict, and strips unsupported installmentId', async () => {
        const key = 'notes-and-strip-1';
        const rBadNotes = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', 'notes-bad-ctrl')
            .send({
                loanId: loan._id.toString(),
                amount: 500,
                paymentDate: '2026-02-01',
                mode: 'UPI',
                notes: 'Bad\u0007note',
            });
        expect(rBadNotes.status).toBe(400);

        const rOverNotes = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', 'notes-too-long')
            .send({
                loanId: loan._id.toString(),
                amount: 500,
                paymentDate: '2026-02-01',
                mode: 'UPI',
                notes: 'x'.repeat(501),
            });
        expect(rOverNotes.status).toBe(400);

        const r1 = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', key)
            .send({
                loanId: loan._id.toString(),
                amount: 600,
                paymentDate: '2026-02-01',
                mode: 'UPI',
                notes: '  UPI ref #998877  ',
                installmentId: 'fake-inst-123',
            });
        expect(r1.status).toBe(201);
        expect(r1.body.payment.notes).toBe('UPI ref #998877');
        expect(r1.body.payment.installmentId).toBeUndefined();

        // Same key + exact same notes replays safely
        const rReplay = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', key)
            .send({
                loanId: loan._id.toString(),
                amount: 600,
                paymentDate: '2026-02-01',
                mode: 'UPI',
                notes: 'UPI ref #998877',
            });
        expect(rReplay.status).toBe(200);
        expect(rReplay.body.idempotentReplay).toBe(true);

        // Same key + changed notes MUST conflict with 409
        const rMismatch = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', key)
            .send({
                loanId: loan._id.toString(),
                amount: 600,
                paymentDate: '2026-02-01',
                mode: 'UPI',
                notes: 'Different note',
            });
        expect(rMismatch.status).toBe(409);
        expect(rMismatch.body.errorCode).toBe('IDEMPOTENCY_CONFLICT');

        // Persisted notes appear in GET /api/payments history
        const history = await request(app).get('/api/payments').set('Authorization', `Bearer ${lenderToken}`);
        expect(history.status).toBe(200);
        expect(history.body.payments[0].notes).toBe('UPI ref #998877');
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(1);
    });

    test('UnknownTransactionCommitResult retries commit on same session and avoids duplicate payment', async () => {
        const realStartSession = mongoose.startSession.bind(mongoose);
        let commitCalls = 0;
        let sessionStarts = 0;

        jest.spyOn(mongoose, 'startSession').mockImplementation(async () => {
            sessionStarts += 1;
            const session = await realStartSession();
            const realCommit = session.commitTransaction.bind(session);
            session.commitTransaction = async () => {
                commitCalls += 1;
                if (commitCalls === 1) {
                    // Simulate commit actually applied on server before response dropped
                    await realCommit();
                    const unknownErr = new Error('Commit outcome unknown due to network drop');
                    unknownErr.errorLabels = ['UnknownTransactionCommitResult'];
                    throw unknownErr;
                }
                // Same-session commit retry resolves idempotently
                return realCommit();
            };
            return session;
        });

        const recordWithTestConfig = paymentService._createRecordPaymentForTests({
            maxCommitRetries: 2,
            baseBackoffMs: 0,
            sleepFn: async () => {},
        });

        const res = await recordWithTestConfig(
            { id: lender._id.toString(), _id: lender._id, role: 'LENDER' },
            {
                loanId: loan._id.toString(),
                amount: 1800,
                paymentDate: '2026-02-01',
                mode: 'UPI',
                idempotencyKey: 'tx-unknown-commit-1',
            }
        );

        expect(sessionStarts).toBe(1); // MUST NOT open a second independent transaction
        expect(commitCalls).toBe(2);
        expect(res.updatedBalance).toBe(9200);
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(1);
    });

    // ── Rollback & Sequential Lifecycle ──────────────────────────────────────

    test('rollback on mid-transaction failure leaves both Loan and Payment unchanged', async () => {
        jest.spyOn(Payment.prototype, 'save').mockRejectedValueOnce(new Error('Injected non-transient failure'));

        await expect(
            paymentService.recordPayment(
                { id: lender._id.toString(), _id: lender._id, role: 'LENDER' },
                { loanId: loan._id.toString(), amount: 3000, paymentDate: '2026-02-01', mode: 'Cash', idempotencyKey: 'tx-rollback-1' }
            )
        ).rejects.toThrow('Injected non-transient failure');

        const reloaded = await Loan.findById(loan._id).lean();
        expect(reloaded.amountPaid).toBe(0);
        expect(reloaded.remainingBalance).toBe(11000);
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(0);
    });

    test('two independent payments preserve exact balance and final payment closes loan exactly once', async () => {
        const actor = { id: lender._id.toString(), _id: lender._id, role: 'LENDER' };

        const p1 = await paymentService.recordPayment(actor, {
            loanId: loan._id.toString(), amount: 4000, paymentDate: '2026-02-01', mode: 'UPI', idempotencyKey: 'seq-pay-1',
        });
        expect(p1.updatedBalance).toBe(7000);
        expect(p1.loanStatus).toBe('Active');

        const p2 = await paymentService.recordPayment(actor, {
            loanId: loan._id.toString(), amount: 7000, paymentDate: '2026-03-01', mode: 'Bank Transfer', idempotencyKey: 'seq-pay-2',
        });
        expect(p2.updatedBalance).toBe(0);
        expect(p2.loanStatus).toBe('Closed');

        // Replaying final payment returns 200 safe replay without throwing closed-loan error
        const replay = await paymentService.recordPayment(actor, {
            loanId: loan._id.toString(), amount: 7000, paymentDate: '2026-03-01', mode: 'Bank Transfer', idempotencyKey: 'seq-pay-2',
        });
        expect(replay.idempotentReplay).toBe(true);
        expect(await Payment.countDocuments({ loanId: loan._id })).toBe(2);

        // New payment after closure is rejected permanently with 400
        await expect(
            paymentService.recordPayment(actor, {
                loanId: loan._id.toString(), amount: 100, paymentDate: '2026-03-02', mode: 'Cash', idempotencyKey: 'seq-pay-3',
            })
        ).rejects.toMatchObject({ statusCode: 400, errorCode: 'INSUFFICIENT_BALANCE', retryable: false });
    });

    test('GET /api/payments/by-idempotency-key/:key reconciles owner payments and prevents cross-lender leakage', async () => {
        const otherLender = await User.create({
            name: 'Other Lender',
            phone: '9000055553',
            email: 'otherlender@ira-test.local',
            password: 'Password123!',
            role: 'LENDER',
        });
        const otherToken = jwt.sign(
            { id: otherLender._id.toString(), role: 'LENDER', tokenVersion: 0 },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );
        const borrowerToken = jwt.sign(
            { id: borrower._id.toString(), role: 'BORROWER', tokenVersion: 0 },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        const key = 'reconcile-lookup-key-1';

        const rMissing = await request(app)
            .get(`/api/payments/by-idempotency-key/${key}`)
            .set('Authorization', `Bearer ${lenderToken}`);
        expect(rMissing.status).toBe(200);
        expect(rMissing.body.found).toBe(false);

        const rCreate = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', key)
            .send({ loanId: loan._id.toString(), amount: 1200, paymentDate: '2026-02-01', mode: 'UPI', notes: 'rec check' });
        expect(rCreate.status).toBe(201);

        const rFound = await request(app)
            .get(`/api/payments/by-idempotency-key/${key}`)
            .set('Authorization', `Bearer ${lenderToken}`);
        expect(rFound.status).toBe(200);
        expect(rFound.body.found).toBe(true);
        expect(rFound.body.payment._id).toBe(rCreate.body.payment._id);
        expect(rFound.body.payment.notes).toBe('rec check');
        expect(rFound.body.updatedBalance).toBe(9800);

        // Another lender MUST NOT see lender A's payment
        const rOther = await request(app)
            .get(`/api/payments/by-idempotency-key/${key}`)
            .set('Authorization', `Bearer ${otherToken}`);
        expect(rOther.status).toBe(200);
        expect(rOther.body.found).toBe(false);

        // Borrower forbidden
        const rBorrower = await request(app)
            .get(`/api/payments/by-idempotency-key/${key}`)
            .set('Authorization', `Bearer ${borrowerToken}`);
        expect(rBorrower.status).toBe(403);
    });
});

/**
 * Phase A-01 — Canonical Flat Monthly Simple Interest & Historical Preservation Suite
 *
 * Independent verification rules:
 *  - Expected values are manually calculated constants (NOT derived from production helpers).
 *  - Covers Tests 1–9 from the Phase A-01 specification.
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Payment = require('../models/Payment');
const {
    INTEREST_MODELS,
    INTEREST_RATE_UNITS,
    LEGACY_RATE_LABEL,
    calculateFlatMonthlyInterest,
    resolveLoanInterestModel
} = require('../utils/money');

let app;
let lenderUser, borrowerUser;
let lenderToken, borrowerToken;

beforeAll(async () => {
    await connectDB();
    app = createApp();
    await cleanCollections('users', 'loans', 'payments');

    lenderUser = await new User({
        name: 'A01 Lender',
        phone: '9800000001',
        email: 'a01lender@test.com',
        password: 'Password@123',
        role: 'LENDER',
        isVerified: true
    }).save();

    borrowerUser = await new User({
        name: 'A01 Borrower',
        phone: '9800000002',
        email: 'a01borrower@test.com',
        password: 'Password@123',
        role: 'BORROWER',
        isVerified: true
    }).save();

    const lRes = await request(app).post('/api/auth/login').send({ mobileOrEmail: '9800000001', password: 'Password@123' });
    lenderToken = lRes.body.token;
    const bRes = await request(app).post('/api/auth/login').send({ mobileOrEmail: '9800000002', password: 'Password@123' });
    borrowerToken = bRes.body.token;
});

afterAll(async () => {
    await cleanCollections('users', 'loans', 'payments');
    await disconnectDB();
});

beforeEach(async () => {
    await cleanCollections('loans', 'payments');
});

describe('Phase A-01 — Flat Monthly Simple Interest Unit Engine', () => {
    it('Test 1: ₹50,000 at 2%/month for 6 months => interest ₹6,000, payable ₹56,000', () => {
        const res = calculateFlatMonthlyInterest(50000, 2, 6);
        expect(res.interestModel).toBe(INTEREST_MODELS.FLAT_MONTHLY_SIMPLE);
        expect(res.interestRateUnit).toBe(INTEREST_RATE_UNITS.PERCENT_PER_MONTH);
        expect(res.monthlyInterest).toBe(1000);
        expect(res.totalInterest).toBe(6000);
        expect(res.totalPayable).toBe(56000);
        expect(res.emi).toBe(9333.33);
    });

    it('Test 2: ₹50,000 at 2%/month for 12 months => interest ₹12,000, payable ₹62,000', () => {
        const res = calculateFlatMonthlyInterest(50000, 2, 12);
        expect(res.monthlyInterest).toBe(1000);
        expect(res.totalInterest).toBe(12000);
        expect(res.totalPayable).toBe(62000);
        expect(res.emi).toBe(5166.67);
    });

    it('Test 3: ₹1,00,000 at 1.5%/month for 18 months => interest ₹27,000, payable ₹1,27,000', () => {
        const res = calculateFlatMonthlyInterest(100000, 1.5, 18);
        expect(res.monthlyInterest).toBe(1500);
        expect(res.totalInterest).toBe(27000);
        expect(res.totalPayable).toBe(127000);
        expect(res.emi).toBe(7055.56);
    });

    it('Test 4: Decimal rate — ₹25,000 at 1.25%/month for 8 months => interest ₹2,500, payable ₹27,500', () => {
        const res = calculateFlatMonthlyInterest(25000, 1.25, 8);
        expect(res.monthlyInterest).toBe(312.5);
        expect(res.totalInterest).toBe(2500);
        expect(res.totalPayable).toBe(27500);
        expect(res.emi).toBe(3437.5);
    });

    it('Test 5: Rounding — fractional paise (₹10,000.33 at 1.333%/month for 3 months)', () => {
        // Manual: 10000.33 * 0.01333 = 133.3043989 -> 133.30 monthly
        // Total interest: 10000.33 * 0.01333 * 3 = 399.9131967 -> 399.91
        // Total payable: 10000.33 + 399.91 = 10400.24
        // EMI: 10400.24 / 3 = 3466.74666... -> 3466.75
        const res = calculateFlatMonthlyInterest(10000.33, 1.333, 3);
        expect(res.monthlyInterest).toBe(133.3);
        expect(res.totalInterest).toBe(399.91);
        expect(res.totalPayable).toBe(10400.24);
        expect(res.emi).toBe(3466.75);
    });

    it('Test 5b: Zero interest rate is allowed (0% per month)', () => {
        const res = calculateFlatMonthlyInterest(12000, 0, 6);
        expect(res.totalInterest).toBe(0);
        expect(res.totalPayable).toBe(12000);
        expect(res.emi).toBe(2000);
    });

    it('Test 6: Rejects negative, zero-duration, non-integer, non-finite, missing, and overflow inputs', () => {
        expect(() => calculateFlatMonthlyInterest(-5000, 2, 6)).toThrow(/positive finite/i);
        expect(() => calculateFlatMonthlyInterest(0, 2, 6)).toThrow(/positive finite/i);
        expect(() => calculateFlatMonthlyInterest(5000, -1, 6)).toThrow(/non-negative finite/i);
        expect(() => calculateFlatMonthlyInterest(5000, NaN, 6)).toThrow(/non-negative finite/i);
        expect(() => calculateFlatMonthlyInterest(5000, Infinity, 6)).toThrow(/non-negative finite/i);
        expect(() => calculateFlatMonthlyInterest(5000, 2, 0)).toThrow(/positive integer/i);
        expect(() => calculateFlatMonthlyInterest(5000, 2, -3)).toThrow(/positive integer/i);
        expect(() => calculateFlatMonthlyInterest(5000, 2, 2.5)).toThrow(/positive integer/i);
        expect(() => calculateFlatMonthlyInterest(undefined, 2, 6)).toThrow(/required/i);
        expect(() => calculateFlatMonthlyInterest(5000, undefined, 6)).toThrow(/required/i);
        expect(() => calculateFlatMonthlyInterest(5000, 2, undefined)).toThrow(/required/i);
        expect(() => calculateFlatMonthlyInterest(1e15, 50, 12)).toThrow(/overflow/i);
    });
});

describe('Phase A-01 — Historical Preservation & API Persistence', () => {
    it('Test 7: Legacy loan without interestModel never defaults to FLAT_MONTHLY_SIMPLE and retains stored totals', async () => {
        // Insert directly via collection to simulate pre-migration historical document
        const insertRes = await mongoose.connection.db.collection('loans').insertOne({
            lenderId: lenderUser._id,
            borrowerId: borrowerUser._id,
            borrowerName: borrowerUser.name,
            borrowerPhone: borrowerUser.phone,
            principalAmount: 50000,
            interestRate: 2,
            durationMonths: 6,
            totalInterest: 500,       // Old stored APR value (must NOT be recalculated to 6000!)
            totalPayable: 50500,
            amountPaid: 0,
            remainingBalance: 50500,
            emi: 8416.67,
            dueDate: '05',
            startDate: new Date('2025-12-01'),
            status: 'Active',
            deletedAt: null,
            createdAt: new Date('2025-12-01'),
            updatedAt: new Date('2025-12-01')
        });
        const legacyId = insertRes.insertedId.toString();

        // Direct model resolver check
        const rawDoc = await Loan.findById(legacyId).lean();
        expect(rawDoc.interestModel).toBeUndefined();
        const resolved = resolveLoanInterestModel(rawDoc);
        expect(resolved.interestModel).toBe(INTEREST_MODELS.LEGACY_STORED_VALUES);
        expect(resolved.isLegacyInterestModel).toBe(true);
        expect(resolved.interestRateUnit).toBeNull();
        expect(resolved.interestRateLabel).toBe(LEGACY_RATE_LABEL);

        // API read must preserve stored values
        const getRes = await request(app)
            .get(`/api/loans/${legacyId}`)
            .set('Authorization', `Bearer ${borrowerToken}`);
        expect(getRes.status).toBe(200);
        expect(getRes.body.loan.interestModel).toBe(INTEREST_MODELS.LEGACY_STORED_VALUES);
        expect(getRes.body.loan.isLegacyInterestModel).toBe(true);
        expect(getRes.body.loan.totalInterest).toBe(500);
        expect(getRes.body.loan.totalPayable).toBe(50500);
        expect(getRes.body.loan.remainingBalance).toBe(50500);

        // Status update must NOT assign FLAT_MONTHLY_SIMPLE or recalculate totals
        const putRes = await request(app)
            .put(`/api/loans/${legacyId}`)
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({ status: 'Overdue', notes: 'Checked legacy status', interestModel: 'FLAT_MONTHLY_SIMPLE' });
        expect(putRes.status).toBe(200);

        const afterRaw = await mongoose.connection.db.collection('loans').findOne({ _id: insertRes.insertedId });
        expect(afterRaw.interestModel).toBeUndefined();
        expect(afterRaw.totalInterest).toBe(500);
        expect(afterRaw.totalPayable).toBe(50500);
        expect(afterRaw.remainingBalance).toBe(50500);
        expect(afterRaw.status).toBe('Overdue');
    });

    it('Test 8: POST /api/loans persists FLAT_MONTHLY_SIMPLE and ignores spoofed client totals/model', async () => {
        const res = await request(app)
            .post('/api/loans')
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                borrowerId: borrowerUser._id.toString(),
                borrowerName: borrowerUser.name,
                borrowerPhone: borrowerUser.phone,
                principalAmount: 50000,
                interestRate: 2,
                startDate: '2026-01-10',
                durationMonths: 6,
                // Attempted client overrides — server MUST ignore these
                totalInterest: 100,
                totalPayable: 50100,
                emi: 1,
                remainingBalance: 0,
                interestModel: 'LEGACY_STORED_VALUES',
                interestRateUnit: 'PERCENT_PER_YEAR'
            });

        expect(res.status).toBe(201);
        const created = await Loan.findById(res.body.loan._id).lean();
        expect(created.interestModel).toBe('FLAT_MONTHLY_SIMPLE');
        expect(created.interestRateUnit).toBe('PERCENT_PER_MONTH');
        expect(created.totalInterest).toBe(6000);
        expect(created.totalPayable).toBe(56000);
        expect(created.amountPaid).toBe(0);
        expect(created.remainingBalance).toBe(56000);
        expect(created.emi).toBe(9333.33);
    });

    it('Test 8b: POST /api/loans rejects non-integer duration, negative rate, and non-finite inputs', async () => {
        const badDuration = await request(app)
            .post('/api/loans')
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                borrowerId: borrowerUser._id.toString(),
                borrowerName: borrowerUser.name,
                borrowerPhone: borrowerUser.phone,
                principalAmount: 50000,
                interestRate: 2,
                startDate: '2026-01-10',
                durationMonths: 6.5
            });
        expect(badDuration.status).toBe(400);

        const negRate = await request(app)
            .post('/api/loans')
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                borrowerId: borrowerUser._id.toString(),
                borrowerName: borrowerUser.name,
                borrowerPhone: borrowerUser.phone,
                principalAmount: 50000,
                interestRate: -2,
                startDate: '2026-01-10',
                durationMonths: 6
            });
        expect(negRate.status).toBe(400);
    });

    it('Test 9: Payment invariants on a FLAT_MONTHLY_SIMPLE loan (partial, duplicate, overpayment, full closure)', async () => {
        const createRes = await request(app)
            .post('/api/loans')
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                borrowerId: borrowerUser._id.toString(),
                borrowerName: borrowerUser.name,
                borrowerPhone: borrowerUser.phone,
                principalAmount: 50000,
                interestRate: 2,
                startDate: '2026-01-10',
                durationMonths: 6
            });
        expect(createRes.status).toBe(201);
        const loanId = createRes.body.loan._id;

        // 1. Partial payment #1 with idempotency key
        const p1 = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', 'a01-idem-001')
            .send({
                loanId,
                amount: 10000,
                principalPortion: 9000,
                interestPortion: 1000,
                paymentDate: '2026-02-10',
                mode: 'UPI'
            });
        expect(p1.status).toBe(201);
        expect(p1.body.updatedBalance).toBe(46000);

        // 2. Duplicate replay must NOT double-charge
        const p1Dup = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${lenderToken}`)
            .set('Idempotency-Key', 'a01-idem-001')
            .send({
                loanId,
                amount: 10000,
                principalPortion: 9000,
                interestPortion: 1000,
                paymentDate: '2026-02-10',
                mode: 'UPI'
            });
        expect(p1Dup.status).toBe(200);
        expect(p1Dup.body.idempotentReplay).toBe(true);
        expect(p1Dup.body.updatedBalance).toBe(46000);

        // 3. Partial payment #2
        const p2 = await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-interestModel-5-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                loanId,
                amount: 16000,
                principalPortion: 14000,
                interestPortion: 2000,
                paymentDate: '2026-03-10',
                mode: 'Bank Transfer'
            });
        expect(p2.status).toBe(201);
        expect(p2.body.updatedBalance).toBe(30000);

        // 4. Overpayment rejected
        const overpay = await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-interestModel-6-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                loanId,
                amount: 30001,
                paymentDate: '2026-04-10',
                mode: 'Cash'
            });
        expect(overpay.status).toBe(400);

        // 5. Final repayment closes loan cleanly
        const p3 = await request(app)
            .post('/api/payments').set('Idempotency-Key', `test-interestModel-7-${Date.now()}-${Math.random().toString(36).slice(2,7)}`)
            .set('Authorization', `Bearer ${lenderToken}`)
            .send({
                loanId,
                amount: 30000,
                principalPortion: 27000,
                interestPortion: 3000,
                paymentDate: '2026-04-10',
                mode: 'Bank Transfer'
            });
        expect(p3.status).toBe(201);
        expect(p3.body.updatedBalance).toBe(0);
        expect(p3.body.loanStatus).toBe('Closed');

        // Verify ledger invariants
        const finalLoan = await Loan.findById(loanId).lean();
        const payments = await Payment.find({ loanId, status: 'Completed' }).lean();
        const sumPaid = payments.reduce((s, p) => s + p.amount, 0);
        expect(payments).toHaveLength(3);
        expect(finalLoan.amountPaid).toBe(56000);
        expect(sumPaid).toBe(finalLoan.amountPaid);
        expect(finalLoan.remainingBalance).toBe(finalLoan.totalPayable - finalLoan.amountPaid);
        expect(finalLoan.remainingBalance).toBe(0);
    });
});

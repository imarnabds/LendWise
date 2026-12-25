/**
 * Phase F-01 — Backend API Contract & Borrower Analytics Remediation Test Suite
 *
 * Covers:
 *  - F01-01: Borrower Payment History lender resolution, lender view preserved,
 *            missing lender/borrower safe fallback, strict cross-tenant isolation, 401 unauth
 *  - F01-02: Role-aware borrower vs lender report aggregations, empty datasets,
 *            multiple payments no double-count, independent arithmetic verification,
 *            cross-lender/cross-borrower non-contamination
 *  - Export Regression: PDF & Excel routes for both Lender & Borrower with zero data leakage
 */

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Payment = require('../models/Payment');
const { INTEREST_MODELS, INTEREST_RATE_UNITS } = require('../utils/money');

let app;
let lenderA, lenderB, borrowerA, borrowerB, emptyBorrower;
let tokenLenderA, tokenLenderB, tokenBorrowerA, tokenBorrowerB, tokenEmptyBorrower;
let loanAA, loanBB;

const recentDate = (monthsAgo, day) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - monthsAgo);
    d.setDate(day);
    return d;
};

beforeAll(async () => {
    await connectDB();
    app = createApp();
    await cleanCollections('users', 'loans', 'payments');

    lenderA = await new User({ name: 'Alpha Lender', phone: '9700000001', email: 'alpha@f01.test', password: 'Password@123', role: 'LENDER', isVerified: true }).save();
    lenderB = await new User({ name: 'Beta Lender', phone: '9700000002', email: 'beta@f01.test', password: 'Password@123', role: 'LENDER', isVerified: true }).save();
    borrowerA = await new User({ name: 'Asha Borrower', phone: '9700000003', email: 'asha@f01.test', password: 'Password@123', role: 'BORROWER', isVerified: true }).save();
    borrowerB = await new User({ name: 'Bharat Borrower', phone: '9700000004', email: 'bharat@f01.test', password: 'Password@123', role: 'BORROWER', isVerified: true }).save();
    emptyBorrower = await new User({ name: 'Empty Borrower', phone: '9700000005', email: 'empty@f01.test', password: 'Password@123', role: 'BORROWER', isVerified: true }).save();

    const login = async (phone) => {
        const res = await request(app).post('/api/auth/login').send({ mobileOrEmail: phone, password: 'Password@123' });
        return res.body.token;
    };
    tokenLenderA = await login('9700000001');
    tokenLenderB = await login('9700000002');
    tokenBorrowerA = await login('9700000003');
    tokenBorrowerB = await login('9700000004');
    tokenEmptyBorrower = await login('9700000005');

    // Loan AA: Alpha Lender -> Asha Borrower (FLAT_MONTHLY_SIMPLE: 50,000 @ 2%/mo for 6 mo = 56,000)
    loanAA = await new Loan({
        lenderId: lenderA._id,
        borrowerId: borrowerA._id,
        borrowerName: borrowerA.name,
        borrowerPhone: borrowerA.phone,
        principalAmount: 50000,
        interestRate: 2,
        interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
        interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
        durationMonths: 6,
        totalInterest: 6000,
        totalPayable: 56000,
        amountPaid: 15000,
        remainingBalance: 41000,
        emi: 9333.33,
        startDate: recentDate(3, 5),
        status: 'Active'
    }).save();

    // Loan BB: Beta Lender -> Bharat Borrower (20,000 @ 1%/mo for 4 mo = 20,800)
    loanBB = await new Loan({
        lenderId: lenderB._id,
        borrowerId: borrowerB._id,
        borrowerName: borrowerB.name,
        borrowerPhone: borrowerB.phone,
        principalAmount: 20000,
        interestRate: 1,
        interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
        interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
        durationMonths: 4,
        totalInterest: 800,
        totalPayable: 20800,
        amountPaid: 7000,
        remainingBalance: 13800,
        emi: 5200,
        startDate: recentDate(2, 10),
        status: 'Active'
    }).save();

    // Two payments against Loan AA (multiple payments on one loan — verify no double count)
    await Payment.create([
        {
            loanId: loanAA._id,
            lenderId: lenderA._id,
            borrowerId: borrowerA._id,
            borrowerName: borrowerA.name,
            amount: 5000,
            principalPortion: 4000,
            interestPortion: 1000,
            paymentDate: recentDate(2, 4), // On Time (day 1-7)
            mode: 'UPI',
            status: 'Completed',
            reference: 'F01-AA-1'
        },
        {
            loanId: loanAA._id,
            lenderId: lenderA._id,
            borrowerId: borrowerA._id,
            borrowerName: borrowerA.name,
            amount: 10000,
            principalPortion: 8000,
            interestPortion: 2000,
            paymentDate: recentDate(1, 10), // Late 1-7 (day 8-14)
            mode: 'Bank Transfer',
            status: 'Completed',
            reference: 'F01-AA-2'
        },
        // One payment against Loan BB (must NEVER leak to Alpha Lender or Asha Borrower)
        {
            loanId: loanBB._id,
            lenderId: lenderB._id,
            borrowerId: borrowerB._id,
            borrowerName: borrowerB.name,
            amount: 7000,
            principalPortion: 6500,
            interestPortion: 500,
            paymentDate: recentDate(1, 20), // Overdue 7+ (day 15-31)
            mode: 'Cash',
            status: 'Completed',
            reference: 'F01-BB-1'
        }
    ]);
});

afterAll(async () => {
    await cleanCollections('users', 'loans', 'payments');
    await disconnectDB();
});

describe('F01-01 — Payment History Role-Aware Related Party & Isolation', () => {
    it('Lender A sees borrower name ("Asha Borrower") and never Beta/Bharat records', async () => {
        const res = await request(app).get('/api/payments').set('Authorization', `Bearer ${tokenLenderA}`);
        expect(res.status).toBe(200);
        expect(res.body.payments).toHaveLength(2);
        res.body.payments.forEach((p) => {
            expect(p.relatedParty).toBe('Asha Borrower');
            expect(p.lenderName).toBe('Alpha Lender');
            expect(p.borrowerName).toBe('Asha Borrower');
        });
        expect(res.body.payments.map(p => p.ref)).not.toContain('F01-BB-1');
    });

    it('Borrower A sees lender name ("Alpha Lender") — NOT their own name', async () => {
        const res = await request(app).get('/api/payments').set('Authorization', `Bearer ${tokenBorrowerA}`);
        expect(res.status).toBe(200);
        expect(res.body.payments).toHaveLength(2);
        res.body.payments.forEach((p) => {
            expect(p.relatedParty).toBe('Alpha Lender');
            expect(p.relatedParty).not.toBe('Asha Borrower');
            expect(p.lenderName).toBe('Alpha Lender');
        });
        expect(res.body.payments.map(p => p.ref)).not.toContain('F01-BB-1');
    });

    it('Borrower search by lender name matches accurately', async () => {
        const hit = await request(app).get('/api/payments?search=Alpha').set('Authorization', `Bearer ${tokenBorrowerA}`);
        expect(hit.status).toBe(200);
        expect(hit.body.payments).toHaveLength(2);

        const miss = await request(app).get('/api/payments?search=Beta').set('Authorization', `Bearer ${tokenBorrowerA}`);
        expect(miss.status).toBe(200);
        expect(miss.body.payments).toHaveLength(0);
    });

    it('Handles orphaned/missing lenderId and borrowerId safely without crashing or leaking', async () => {
        const ghostLenderId = new mongoose.Types.ObjectId();
        const ghostLoanId = new mongoose.Types.ObjectId();
        const orphan = await mongoose.connection.db.collection('payments').insertOne({
            loanId: ghostLoanId,
            lenderId: ghostLenderId,
            borrowerId: borrowerA._id,
            borrowerName: '',
            amount: 500,
            principalPortion: 500,
            interestPortion: 0,
            paymentDate: recentDate(1, 3),
            mode: 'Cash',
            status: 'Completed',
            reference: 'F01-ORPHAN',
            type: 'EMI Payment',
            createdAt: new Date(),
            updatedAt: new Date()
        });

        try {
            const res = await request(app).get('/api/payments').set('Authorization', `Bearer ${tokenBorrowerA}`);
            expect(res.status).toBe(200);
            const row = res.body.payments.find(p => p.ref === 'F01-ORPHAN');
            expect(row).toBeDefined();
            expect(row.relatedParty).toBe('Unknown Lender');
            expect(row.relatedParty).not.toBe('Asha Borrower');
            expect(row.borrowerName).toBe('Asha Borrower');
        } finally {
            await mongoose.connection.db.collection('payments').deleteOne({ _id: orphan.insertedId });
        }
    });

    it('Rejects unauthenticated requests with 401', async () => {
        const res = await request(app).get('/api/payments');
        expect(res.status).toBe(401);
    });

    it('Borrower B and Lender B remain strictly isolated from Alpha/Asha records', async () => {
        const bRes = await request(app).get('/api/payments').set('Authorization', `Bearer ${tokenBorrowerB}`);
        expect(bRes.status).toBe(200);
        expect(bRes.body.payments).toHaveLength(1);
        expect(bRes.body.payments[0].relatedParty).toBe('Beta Lender');
        expect(bRes.body.payments[0].ref).toBe('F01-BB-1');

        const lRes = await request(app).get('/api/payments').set('Authorization', `Bearer ${tokenLenderB}`);
        expect(lRes.status).toBe(200);
        expect(lRes.body.payments).toHaveLength(1);
        expect(lRes.body.payments[0].relatedParty).toBe('Bharat Borrower');
    });
});

describe('F01-02 — Role-Aware Reports Aggregation & Isolation', () => {
    it('Lender A reports aggregate ONLY Alpha Lender payments (12,000 principal + 3,000 interest = 15,000)', async () => {
        const res = await request(app).get('/api/payments/reports').set('Authorization', `Bearer ${tokenLenderA}`);
        expect(res.status).toBe(200);
        const totalP = res.body.revenueTrend.reduce((s, x) => s + x.principalCollected, 0);
        const totalI = res.body.revenueTrend.reduce((s, x) => s + x.interestEarned, 0);
        expect(totalP).toBe(12000);
        expect(totalI).toBe(3000);
        expect(res.body.paymentConsistency).toEqual([
            { name: 'On Time', value: 1 },
            { name: 'Late (1-7 days)', value: 1 },
            { name: 'Overdue (7+ days)', value: 0 }
        ]);
        expect(res.body.recentTransactions).toHaveLength(2);
        res.body.recentTransactions.forEach(t => expect(t.relatedParty).toBe('Asha Borrower'));
    });

    it('Borrower A reports are non-empty and match Asha Borrower payments accurately (no cross-contamination)', async () => {
        const res = await request(app).get('/api/payments/reports').set('Authorization', `Bearer ${tokenBorrowerA}`);
        expect(res.status).toBe(200);
        expect(res.body.revenueTrend.length).toBeGreaterThan(0);

        const totalP = res.body.revenueTrend.reduce((s, x) => s + x.principalCollected, 0);
        const totalI = res.body.revenueTrend.reduce((s, x) => s + x.interestEarned, 0);
        expect(totalP).toBe(12000);
        expect(totalI).toBe(3000);
        expect(totalP + totalI).toBe(15000); // Independent sum: 5000 + 10000 (not double counted)

        expect(res.body.paymentConsistency).toEqual([
            { name: 'On Time', value: 1 },
            { name: 'Late (1-7 days)', value: 1 },
            { name: 'Overdue (7+ days)', value: 0 }
        ]);
        expect(res.body.recentTransactions).toHaveLength(2);
        res.body.recentTransactions.forEach(t => {
            expect(t.relatedParty).toBe('Alpha Lender');
            expect(t.lenderName).toBe('Alpha Lender');
        });
    });

    it('Borrower B and Lender B receive only their own 7,000 total (6,500 principal + 500 interest)', async () => {
        const bRes = await request(app).get('/api/payments/reports').set('Authorization', `Bearer ${tokenBorrowerB}`);
        expect(bRes.status).toBe(200);
        expect(bRes.body.revenueTrend.reduce((s, x) => s + x.principalCollected, 0)).toBe(6500);
        expect(bRes.body.revenueTrend.reduce((s, x) => s + x.interestEarned, 0)).toBe(500);
        expect(bRes.body.paymentConsistency.find(c => c.name === 'Overdue (7+ days)').value).toBe(1);

        const lRes = await request(app).get('/api/payments/reports').set('Authorization', `Bearer ${tokenLenderB}`);
        expect(lRes.status).toBe(200);
        expect(lRes.body.revenueTrend.reduce((s, x) => s + x.principalCollected, 0)).toBe(6500);
        expect(lRes.body.revenueTrend.reduce((s, x) => s + x.interestEarned, 0)).toBe(500);
    });

    it('Borrower with zero payments receives clean empty-state response', async () => {
        const res = await request(app).get('/api/payments/reports').set('Authorization', `Bearer ${tokenEmptyBorrower}`);
        expect(res.status).toBe(200);
        expect(res.body.revenueTrend).toEqual([]);
        expect(res.body.recentTransactions).toEqual([]);
        expect(res.body.paymentConsistency).toEqual([
            { name: 'On Time', value: 0 },
            { name: 'Late (1-7 days)', value: 0 },
            { name: 'Overdue (7+ days)', value: 0 }
        ]);
    });
});

describe('F01 Export Regression — PDF & Excel Scoped Correctly for Both Roles', () => {
    it('Borrower A PDF & Excel exports contain only Asha Borrower records (never Bharat/Beta)', async () => {
        const pdfRes = await request(app).get('/api/reports/pdf').set('Authorization', `Bearer ${tokenBorrowerA}`).responseType('blob');
        expect(pdfRes.status).toBe(200);
        const pdfText = (Buffer.isBuffer(pdfRes.body) ? pdfRes.body : Buffer.from(pdfRes.text || '')).toString('utf-8');
        expect(pdfText.startsWith('%PDF-')).toBe(true);
        expect(pdfText).toContain('Asha Borrower');
        expect(pdfText).toContain('15,000'); // Paid total
        expect(pdfText).not.toContain('Bharat Borrower');
        expect(pdfText).not.toContain('Beta Lender');

        const xlsRes = await request(app).get('/api/reports/excel').set('Authorization', `Bearer ${tokenBorrowerA}`).responseType('blob');
        expect(xlsRes.status).toBe(200);
        const xlsText = (Buffer.isBuffer(xlsRes.body) ? xlsRes.body : Buffer.from(xlsRes.text || '')).toString('utf-8');
        expect(xlsText).toContain('Asha Borrower');
        expect(xlsText).toContain('>15000<');
        expect(xlsText).not.toContain('Bharat Borrower');
        expect(xlsText).not.toContain('Beta Lender');
    });

    it('Lender A PDF & Excel exports contain only Alpha Lender records (never Bharat/Beta)', async () => {
        const pdfRes = await request(app).get('/api/reports/pdf').set('Authorization', `Bearer ${tokenLenderA}`).responseType('blob');
        expect(pdfRes.status).toBe(200);
        const pdfText = (Buffer.isBuffer(pdfRes.body) ? pdfRes.body : Buffer.from(pdfRes.text || '')).toString('utf-8');
        expect(pdfText).toContain('Alpha Lender');
        expect(pdfText).toContain('Asha Borrower');
        expect(pdfText).not.toContain('Bharat Borrower');

        const xlsRes = await request(app).get('/api/reports/excel').set('Authorization', `Bearer ${tokenLenderA}`).responseType('blob');
        expect(xlsRes.status).toBe(200);
        const xlsText = (Buffer.isBuffer(xlsRes.body) ? xlsRes.body : Buffer.from(xlsRes.text || '')).toString('utf-8');
        expect(xlsText).toContain('Alpha Lender');
        expect(xlsText).not.toContain('Bharat Borrower');
    });
});

/**
 * Expanded Financial Regression Suite (Roadmap Section 4.3)
 *
 * Verifies:
 *  - Multi-cycle partial payments (principal + interest split)
 *  - Exact remainingBalance / amountPaid / Loan status invariants
 *  - Exact final payment closure + idempotent replay after closure
 *  - Full reconciliation across Loan, Payment documents, and GET /api/payments/reports
 *  - Concurrent cross-tenant submissions (zero cross-lender leakage)
 */

const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp, connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Payment = require('../models/Payment');

describe('Expanded Financial Lifecycle & Multi-Tenant Reconciliation', () => {
    const app = createApp();
    let lenderA, lenderB, borrowerA, borrowerB, tokenA, tokenB, loanA, loanB;

    beforeAll(async () => {
        await connectDB();
    });

    afterAll(async () => {
        await cleanCollections('payments', 'loans', 'users');
        await disconnectDB();
    });

    beforeEach(async () => {
        await cleanCollections('payments', 'loans', 'users');

        lenderA = await User.create({
            name: 'Lifecycle Lender A', phone: '9100000001', email: 'la@ira-test.local',
            password: 'Password123!', role: 'LENDER',
        });
        lenderB = await User.create({
            name: 'Lifecycle Lender B', phone: '9100000002', email: 'lb@ira-test.local',
            password: 'Password123!', role: 'LENDER',
        });
        borrowerA = await User.create({
            name: 'Lifecycle Borrower A', phone: '9100000011', email: 'ba@ira-test.local',
            password: 'Password123!', role: 'BORROWER',
        });
        borrowerB = await User.create({
            name: 'Lifecycle Borrower B', phone: '9100000012', email: 'bb@ira-test.local',
            password: 'Password123!', role: 'BORROWER',
        });

        tokenA = jwt.sign({ id: lenderA._id.toString(), role: 'LENDER', tokenVersion: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });
        tokenB = jwt.sign({ id: lenderB._id.toString(), role: 'LENDER', tokenVersion: 0 }, process.env.JWT_SECRET, { expiresIn: '1h' });

        // Flat monthly simple: 10000 * 2% * 5 = 1000 interest -> 11000 totalPayable
        loanA = await Loan.create({
            lenderId: lenderA._id, borrowerId: borrowerA._id,
            borrowerName: borrowerA.name, borrowerPhone: borrowerA.phone,
            principalAmount: 10000, interestRate: 2, durationMonths: 5,
            totalInterest: 1000, totalPayable: 11000, amountPaid: 0, remainingBalance: 11000,
            status: 'Active', startDate: new Date('2026-01-01'), dueDate: '05',
            interestModel: 'FLAT_MONTHLY_SIMPLE', interestRateUnit: 'PERCENT_PER_MONTH',
        });
        loanB = await Loan.create({
            lenderId: lenderB._id, borrowerId: borrowerB._id,
            borrowerName: borrowerB.name, borrowerPhone: borrowerB.phone,
            principalAmount: 20000, interestRate: 1, durationMonths: 4,
            totalInterest: 800, totalPayable: 20800, amountPaid: 0, remainingBalance: 20800,
            status: 'Active', startDate: new Date('2026-01-01'), dueDate: '10',
            interestModel: 'FLAT_MONTHLY_SIMPLE', interestRateUnit: 'PERCENT_PER_MONTH',
        });
    });

    test('partial payments across multiple cycles reconcile identically across Loan, Payment, and Reports', async () => {
        const today = new Date().toISOString().split('T')[0];
        const installments = [
            { amount: 2200, principalPortion: 2000, interestPortion: 200, key: 'lc-p1', notes: 'cycle 1' },
            { amount: 3300, principalPortion: 3000, interestPortion: 300, key: 'lc-p2', notes: 'cycle 2' },
            { amount: 5500, principalPortion: 5000, interestPortion: 500, key: 'lc-p3', notes: 'final settlement' },
        ];

        let expectedPaid = 0;
        for (let i = 0; i < installments.length; i += 1) {
            const inst = installments[i];
            const res = await request(app)
                .post('/api/payments')
                .set('Authorization', `Bearer ${tokenA}`)
                .set('Idempotency-Key', inst.key)
                .send({
                    loanId: loanA._id.toString(),
                    amount: inst.amount,
                    principalPortion: inst.principalPortion,
                    interestPortion: inst.interestPortion,
                    paymentDate: today,
                    mode: 'UPI',
                    notes: inst.notes,
                });
            expect(res.status).toBe(201);
            expectedPaid += inst.amount;
            expect(res.body.updatedBalance).toBe(11000 - expectedPaid);
            expect(res.body.loanStatus).toBe(i === installments.length - 1 ? 'Closed' : 'Active');
        }

        // Safe replay of final settlement after closure
        const replay = await request(app)
            .post('/api/payments')
            .set('Authorization', `Bearer ${tokenA}`)
            .set('Idempotency-Key', 'lc-p3')
            .send({
                loanId: loanA._id.toString(),
                amount: 5500,
                principalPortion: 5000,
                interestPortion: 500,
                paymentDate: today,
                mode: 'UPI',
                notes: 'final settlement',
            });
        expect(replay.status).toBe(200);
        expect(replay.body.idempotentReplay).toBe(true);

        // Reconcile Loan vs Payment sum vs Reports
        const loanAfter = await Loan.findById(loanA._id).lean();
        const payments = await Payment.find({ loanId: loanA._id }).lean();
        const sumAmount = payments.reduce((s, p) => s + p.amount, 0);
        const sumPrincipal = payments.reduce((s, p) => s + p.principalPortion, 0);
        const sumInterest = payments.reduce((s, p) => s + p.interestPortion, 0);

        expect(payments).toHaveLength(3);
        expect(sumAmount).toBe(11000);
        expect(sumPrincipal).toBe(10000);
        expect(sumInterest).toBe(1000);
        expect(loanAfter.amountPaid).toBe(11000);
        expect(loanAfter.remainingBalance).toBe(0);
        expect(loanAfter.status).toBe('Closed');

        const reportRes = await request(app).get('/api/payments/reports').set('Authorization', `Bearer ${tokenA}`);
        expect(reportRes.status).toBe(200);
        const totalReportPrincipal = reportRes.body.revenueTrend.reduce((s, r) => s + r.principalCollected, 0);
        const totalReportInterest = reportRes.body.revenueTrend.reduce((s, r) => s + r.interestEarned, 0);
        expect(totalReportPrincipal).toBe(10000);
        expect(totalReportInterest).toBe(1000);
        expect(reportRes.body.recentTransactions).toHaveLength(3);
    });

    test('concurrent multi-lender submissions preserve strict tenant isolation and exact balances', async () => {
        const today = new Date().toISOString().split('T')[0];

        const [a1, a2, b1, b2] = await Promise.all([
            request(app).post('/api/payments').set('Authorization', `Bearer ${tokenA}`).set('Idempotency-Key', 'mt-a1')
                .send({ loanId: loanA._id.toString(), amount: 1000, paymentDate: today, mode: 'Cash' }),
            request(app).post('/api/payments').set('Authorization', `Bearer ${tokenA}`).set('Idempotency-Key', 'mt-a1')
                .send({ loanId: loanA._id.toString(), amount: 1000, paymentDate: today, mode: 'Cash' }),
            request(app).post('/api/payments').set('Authorization', `Bearer ${tokenB}`).set('Idempotency-Key', 'mt-b1')
                .send({ loanId: loanB._id.toString(), amount: 2000, paymentDate: today, mode: 'Bank Transfer' }),
            request(app).post('/api/payments').set('Authorization', `Bearer ${tokenB}`).set('Idempotency-Key', 'mt-b2')
                .send({ loanId: loanB._id.toString(), amount: 800, paymentDate: today, mode: 'UPI' }),
        ]);

        expect([200, 201]).toContain(a1.status);
        expect([200, 201]).toContain(a2.status);
        expect(b1.status).toBe(201);
        expect(b2.status).toBe(201);

        const reloadedA = await Loan.findById(loanA._id).lean();
        const reloadedB = await Loan.findById(loanB._id).lean();
        expect(reloadedA.amountPaid).toBe(1000);
        expect(reloadedA.remainingBalance).toBe(10000);
        expect(reloadedB.amountPaid).toBe(2800);
        expect(reloadedB.remainingBalance).toBe(18000);

        // Cross-tenant reconciliation check
        const lookup = await request(app).get('/api/payments/by-idempotency-key/mt-a1').set('Authorization', `Bearer ${tokenB}`);
        expect(lookup.status).toBe(200);
        expect(lookup.body.found).toBe(false);
    });
});

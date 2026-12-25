/**
 * Read-Only Legacy Loan Interest Model Diagnostic Script (Phase A-01.9)
 *
 * STRICT SAFETY GUARANTEE:
 *   This script performs ZERO writes, updates, migrations, or index changes.
 *   It connects using process.env.MONGO_URI (or --uri arg) strictly to read and
 *   classify loans lacking an explicit `interestModel` field.
 *
 * Usage:
 *   node backend/scripts/audit_legacy_interest_models.js
 */

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const {
    INTEREST_MODELS,
    roundMoney,
    calculateFlatMonthlyInterest,
    calculateLegacyAprDiagnostic
} = require('../utils/money');

const run = async () => {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        console.error('MONGO_URI is not set. Aborting read-only diagnostic.');
        process.exit(1);
    }

    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    const db = mongoose.connection.db;
    const loansCol = db.collection('loans');

    const totalLoans = await loansCol.countDocuments({});
    const explicitFlatMonthly = await loansCol.countDocuments({ interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE });
    const explicitLegacy = await loansCol.countDocuments({ interestModel: INTEREST_MODELS.LEGACY_STORED_VALUES });
    const missingModel = await loansCol.find({
        $or: [{ interestModel: { $exists: false } }, { interestModel: null }]
    }).toArray();

    const findings = [];
    let matchesAprOnly = 0;
    let matchesFlatOnly = 0;
    let matchesBoth = 0;
    let ambiguousNeither = 0;
    let payableDiscrepancies = 0;

    for (const loan of missingModel) {
        const p = roundMoney(loan.principalAmount || 0);
        const r = Number(loan.interestRate || 0);
        const n = Number(loan.durationMonths || 0);
        const storedInterest = roundMoney(loan.totalInterest || 0);
        const storedPayable = roundMoney(loan.totalPayable || 0);
        const storedPaid = roundMoney(loan.amountPaid || 0);
        const storedRemaining = roundMoney(loan.remainingBalance || 0);

        const apr = calculateLegacyAprDiagnostic(p, r, n);
        let flat = { totalInterest: null, totalPayable: null };
        try {
            flat = calculateFlatMonthlyInterest(p, r, n);
        } catch {
            // Invalid legacy term/rate — leave null for diagnostic visibility
        }

        const eq = (a, b) => a !== null && b !== null && Math.abs(a - b) <= 0.02;
        const aprMatch = eq(storedInterest, apr.totalInterest);
        const flatMatch = eq(storedInterest, flat.totalInterest);

        let classification;
        if (aprMatch && flatMatch) {
            classification = 'MATCHES_BOTH_AMBIGUOUS';
            matchesBoth++;
        } else if (aprMatch) {
            classification = 'CANDIDATE_LEGACY_APR_ONLY';
            matchesAprOnly++;
        } else if (flatMatch) {
            classification = 'CANDIDATE_FLAT_MONTHLY_ONLY';
            matchesFlatOnly++;
        } else {
            classification = 'AMBIGUOUS_NEITHER_FORMULA';
            ambiguousNeither++;
        }

        const expectedPayableFromStored = roundMoney(p + storedInterest);
        const expectedRemainingFromStored = roundMoney(storedPayable - storedPaid);
        const payableMismatch = !eq(storedPayable, expectedPayableFromStored);
        const remainingMismatch = !eq(storedRemaining, expectedRemainingFromStored);
        if (payableMismatch || remainingMismatch) {
            payableDiscrepancies++;
        }

        findings.push({
            loanId: String(loan._id),
            status: loan.status,
            deletedAt: loan.deletedAt || null,
            principalAmount: p,
            interestRate: r,
            durationMonths: n,
            storedTotalInterest: storedInterest,
            storedTotalPayable: storedPayable,
            storedAmountPaid: storedPaid,
            storedRemainingBalance: storedRemaining,
            diagnosticAprInterest: apr.totalInterest,
            diagnosticFlatMonthlyInterest: flat.totalInterest,
            classification,
            payableMismatch,
            remainingMismatch
        });
    }

    const report = {
        mode: 'READ_ONLY',
        database: db.databaseName,
        inspectedAt: new Date().toISOString(),
        summary: {
            totalLoans,
            explicitFlatMonthly,
            explicitLegacy,
            missingInterestModelCount: missingModel.length,
            matchesAprOnly,
            matchesFlatOnly,
            matchesBoth,
            ambiguousNeither,
            payableOrRemainingDiscrepancies: payableDiscrepancies
        },
        recordsWithoutModel: findings
    };

    console.log(JSON.stringify(report, null, 2));
    await mongoose.disconnect();
};

run().catch(async (err) => {
    console.error('Diagnostic failed:', err.message);
    try { await mongoose.disconnect(); } catch { /* ignore */ }
    process.exit(1);
});

/**
 * Money Utility — Canonical Financial Calculation Engine for IRA.
 *
 * Approved Model (Phase A-01, Product Owner Decision):
 *   FLAT_MONTHLY_SIMPLE
 *     totalInterest  = principalAmount * (monthlyInterestRate / 100) * durationMonths
 *     totalPayable   = principalAmount + totalInterest
 *     remainingBalance = totalPayable - amountPaid
 *     monthlyInterest  = principalAmount * (monthlyInterestRate / 100)
 *     emi              = totalPayable / durationMonths (equal monthly installment estimate)
 *
 * Historical Data Policy:
 *   Existing loans persisted before Phase A-01 have NO `interestModel` field and MUST
 *   NEVER silently default to FLAT_MONTHLY_SIMPLE during reads or status updates.
 *   Use `resolveLoanInterestDisplay` to preserve legacy stored values intact.
 *
 * Precision Policy:
 *   All monetary amounts are rounded strictly to 2 decimal places (paise) via `roundMoney`.
 */

const INTEREST_MODELS = Object.freeze({
    FLAT_MONTHLY_SIMPLE: 'FLAT_MONTHLY_SIMPLE',
    LEGACY_STORED_VALUES: 'LEGACY_STORED_VALUES'
});

const INTEREST_RATE_UNITS = Object.freeze({
    PERCENT_PER_MONTH: 'PERCENT_PER_MONTH'
});

const LEGACY_RATE_LABEL = 'Legacy loan — historical rate basis';

/**
 * Rounds a finite number or numeric string to 2 decimal places cleanly.
 * @param {number|string} amount
 * @returns {number}
 */
const roundMoney = (amount) => {
    const num = typeof amount === 'number' ? amount : parseFloat(amount);
    if (!Number.isFinite(num)) return 0;
    return Math.round((num + Number.EPSILON) * 100) / 100;
};

/**
 * Strictly validates inputs and computes Flat Monthly Simple Interest.
 * Throws an Error (statusCode = 400) on invalid, negative, non-finite, or overflowing values.
 *
 * @param {number|string} principalAmount
 * @param {number|string} monthlyInterestRate  Percentage per month (e.g. 2 for 2% / month)
 * @param {number|string} durationMonths       Positive integer number of months
 * @returns {{
 *   interestModel: 'FLAT_MONTHLY_SIMPLE',
 *   interestRateUnit: 'PERCENT_PER_MONTH',
 *   principalAmount: number,
 *   interestRate: number,
 *   durationMonths: number,
 *   monthlyInterest: number,
 *   totalInterest: number,
 *   totalPayable: number,
 *   emi: number
 * }}
 */
const calculateFlatMonthlyInterest = (principalAmount, monthlyInterestRate, durationMonths) => {
    const makeErr = (msg) => {
        const err = new Error(msg);
        err.statusCode = 400;
        return err;
    };

    if (principalAmount === undefined || principalAmount === null || principalAmount === '' || typeof principalAmount === 'boolean') {
        throw makeErr('Principal amount is required.');
    }
    if (monthlyInterestRate === undefined || monthlyInterestRate === null || monthlyInterestRate === '' || typeof monthlyInterestRate === 'boolean') {
        throw makeErr('Interest rate is required.');
    }
    if (durationMonths === undefined || durationMonths === null || durationMonths === '' || typeof durationMonths === 'boolean') {
        throw makeErr('Duration months is required.');
    }

    const rawP = Number(principalAmount);
    const rawR = Number(monthlyInterestRate);
    const rawN = Number(durationMonths);

    if (!Number.isFinite(rawP) || rawP <= 0) {
        throw makeErr('Principal amount must be a positive finite number.');
    }
    if (!Number.isFinite(rawR) || rawR < 0) {
        throw makeErr('Interest rate must be a non-negative finite number.');
    }
    if (!Number.isFinite(rawN) || !Number.isInteger(rawN) || rawN <= 0) {
        throw makeErr('Duration months must be a positive integer.');
    }

    const p = roundMoney(rawP);
    if (p <= 0) {
        throw makeErr('Principal amount must be greater than zero.');
    }

    // Overflow guard before rounding
    const rawTotalInterest = p * (rawR / 100) * rawN;
    if (!Number.isFinite(rawTotalInterest) || rawTotalInterest < 0 || rawTotalInterest > Number.MAX_SAFE_INTEGER / 100) {
        throw makeErr('Calculated interest overflows safe monetary precision limits.');
    }

    const totalInterest = roundMoney(rawTotalInterest);
    const rawTotalPayable = p + totalInterest;
    if (!Number.isFinite(rawTotalPayable) || rawTotalPayable > Number.MAX_SAFE_INTEGER / 100) {
        throw makeErr('Calculated total payable overflows safe monetary precision limits.');
    }

    const totalPayable = roundMoney(rawTotalPayable);
    const monthlyInterest = roundMoney(p * (rawR / 100));
    const emi = roundMoney(totalPayable / rawN);

    return {
        interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
        interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
        principalAmount: p,
        interestRate: rawR,
        durationMonths: rawN,
        monthlyInterest,
        totalInterest,
        totalPayable,
        emi
    };
};

/**
 * Resolves display and metadata fields for any Loan document WITHOUT mutating
 * or recalculating historical/legacy records.
 *
 * Missing `interestModel` ALWAYS resolves to LEGACY_STORED_VALUES — never FLAT_MONTHLY_SIMPLE.
 *
 * @param {object} loan
 * @returns {{
 *   interestModel: string,
 *   interestRateUnit: string | null,
 *   isLegacyInterestModel: boolean,
 *   interestRateLabel: string
 * }}
 */
const resolveLoanInterestModel = (loan) => {
    if (loan && loan.interestModel === INTEREST_MODELS.FLAT_MONTHLY_SIMPLE) {
        const rate = Number.isFinite(Number(loan.interestRate)) ? Number(loan.interestRate) : 0;
        return {
            interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
            interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
            isLegacyInterestModel: false,
            interestRateLabel: `${rate}% / month`
        };
    }

    return {
        interestModel: INTEREST_MODELS.LEGACY_STORED_VALUES,
        interestRateUnit: null,
        isLegacyInterestModel: true,
        interestRateLabel: LEGACY_RATE_LABEL
    };
};

/**
 * Legacy diagnostic helper — strictly for READ-ONLY historical comparison scripts.
 * Never used for loan origination or write paths.
 */
const calculateLegacyAprDiagnostic = (principalAmount, interestRate, durationMonths) => {
    const p = roundMoney(principalAmount);
    const r = Number(interestRate) || 0;
    const n = parseInt(durationMonths, 10) || 0;
    if (p <= 0 || r < 0 || n <= 0) {
        return { totalInterest: 0, totalPayable: p, emi: p };
    }
    const totalInterest = roundMoney(p * (r / 100) * (n / 12));
    const totalPayable = roundMoney(p + totalInterest);
    return { totalInterest, totalPayable, emi: roundMoney(totalPayable / n) };
};

module.exports = {
    INTEREST_MODELS,
    INTEREST_RATE_UNITS,
    LEGACY_RATE_LABEL,
    roundMoney,
    calculateFlatMonthlyInterest,
    resolveLoanInterestModel,
    calculateLegacyAprDiagnostic,
    // Backwards-compatible alias pointing to the approved canonical model
    calculateSimpleInterest: calculateFlatMonthlyInterest
};

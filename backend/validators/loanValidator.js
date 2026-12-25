/**
 * Request body validators for loan endpoints.
 * Uses built-in JS validation — no external libs required.
 */

class ValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
        this.statusCode = 400;
    }
}

/**
 * Validate the body for POST /api/loans (creating a new loan).
 * Throws a ValidationError if any required field is missing, non-finite, negative, or invalid.
 * Note: Client-supplied `totalInterest`, `totalPayable`, `emi`, `remainingBalance`,
 *       `interestModel`, and `interestRateUnit` are intentionally ignored here;
 *       the server always computes and sets them authoritatively.
 */
const validateCreateLoan = (body) => {
    const { borrowerName, borrowerPhone, principalAmount, interestRate, startDate, durationMonths, lenderId, borrowerId } = body || {};

    if (!borrowerName || typeof borrowerName !== 'string' || borrowerName.trim().length === 0) {
        throw new ValidationError('Borrower name is required.');
    }
    if (!borrowerPhone || typeof borrowerPhone !== 'string' || borrowerPhone.trim().length === 0) {
        throw new ValidationError('Borrower phone is required.');
    }

    if (principalAmount === undefined || principalAmount === null || principalAmount === '' || typeof principalAmount === 'boolean') {
        throw new ValidationError('Principal amount must be a positive finite number.');
    }
    const p = Number(principalAmount);
    if (!Number.isFinite(p) || p <= 0) {
        throw new ValidationError('Principal amount must be a positive finite number.');
    }

    if (interestRate === undefined || interestRate === null || interestRate === '' || typeof interestRate === 'boolean') {
        throw new ValidationError('Interest rate must be a non-negative finite number.');
    }
    const r = Number(interestRate);
    if (!Number.isFinite(r) || r < 0) {
        throw new ValidationError('Interest rate must be a non-negative finite number.');
    }

    if (!startDate || Number.isNaN(Date.parse(startDate))) {
        throw new ValidationError('A valid start date is required.');
    }

    if (durationMonths === undefined || durationMonths === null || durationMonths === '' || typeof durationMonths === 'boolean') {
        throw new ValidationError('Duration months must be a positive integer.');
    }
    const n = Number(durationMonths);
    if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) {
        throw new ValidationError('Duration months must be a positive integer.');
    }

    return {
        borrowerName: borrowerName.trim(),
        borrowerPhone: borrowerPhone.trim(),
        borrowerAddress: (body.borrowerAddress || '').trim(),
        principalAmount: p,
        interestRate: r,
        startDate,
        durationMonths: n,
        collateral: (body.collateral || '').trim(),
        notes: (body.notes || '').trim(),
        lenderId: lenderId ? String(lenderId).trim() : undefined,
        borrowerId: borrowerId ? String(borrowerId).trim() : undefined
    };
};

module.exports = { validateCreateLoan, ValidationError };

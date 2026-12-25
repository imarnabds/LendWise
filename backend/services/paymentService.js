/**
 * Payment Service — all business logic for payment operations.
 *
 * Responsibilities:
 *  - Atomic payment recording with MongoDB driver v7-compatible ACID transaction detection
 *  - Strict lender-only authorization for Completed payment confirmation
 *  - Non-negative, finite allocation validation (principalPortion + interestPortion === amount)
 *  - Idempotency key deduplication with payload-hash mismatch protection (409)
 *  - Financial invariant enforcement (remainingBalance = totalPayable - amountPaid)
 *  - Paginated, filterable payment history (regex-safe)
 *  - Revenue / analytics reports (aggregation pipeline)
 *  - Event notification hooks for real-time synchronization
 */

const crypto = require('crypto');
const EventEmitter = require('events');
const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const Loan = require('../models/Loan');
const User = require('../models/User');
const redisConfig = require('../config/redis');
const logger = require('../utils/logger');
const { roundMoney } = require('../utils/money');
const { recordTxFailure, recordPaymentError } = require('../middleware/metrics');

const paymentEvents = new EventEmitter();

// ────────────────────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────────────────────

const buildPaginationMeta = (totalRecords, page, limit) => ({
    currentPage: page,
    totalPages: Math.ceil(totalRecords / limit) || 1,
    totalRecords,
    limit
});

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * MongoDB Node Driver v6/v7-compatible replica-set / mongos transaction detection.
 * Replaces removed client.topology.hasReplicaSet().
 */
const supportsTransactions = async () => {
    try {
        if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
            return false;
        }
        const hello = await mongoose.connection.db.admin().command({ hello: 1 });
        return Boolean(hello && (hello.setName || hello.msg === 'isdbgrid'));
    } catch (err) {
        logger.warn(`Transaction capability check failed: ${err.message}`);
        return false;
    }
};

// Fixed internal transaction retry limits — NEVER configurable via HTTP request bodies.
const DEFAULT_MAX_TX_ATTEMPTS = 5;
const HARD_MAX_TX_ATTEMPTS = 5;
const DEFAULT_MAX_COMMIT_RETRIES = 4;
const HARD_MAX_COMMIT_RETRIES = 4;
const DEFAULT_BASE_BACKOFF_MS = 25;
const MAX_BACKOFF_MS = 400;
const MAX_NOTES_LENGTH = 500;
const NOTES_CTRL_REGEX = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/;

const normalizeNotes = (notes) => {
    if (notes === undefined || notes === null) return '';
    if (typeof notes !== 'string') {
        const err = new Error('Payment notes must be a string.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    const trimmed = notes.trim();
    if (trimmed.length > MAX_NOTES_LENGTH) {
        const err = new Error(`Payment notes must not exceed ${MAX_NOTES_LENGTH} characters.`);
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    if (NOTES_CTRL_REGEX.test(trimmed)) {
        const err = new Error('Payment notes contain invalid control characters.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    return trimmed;
};

const computePaymentPayloadHash = ({ loanId, amount, principalPortion, interestPortion, paymentDate, mode, notes }) => {
    const canonical = JSON.stringify({
        loanId: String(loanId),
        amount: roundMoney(amount),
        principalPortion: roundMoney(principalPortion),
        interestPortion: roundMoney(interestPortion),
        paymentDate: new Date(paymentDate).toISOString().split('T')[0],
        mode: mode || 'Cash',
        notes: typeof notes === 'string' ? notes.trim() : ''
    });
    return crypto.createHash('sha256').update(canonical).digest('hex');
};

const buildReplayResponse = async (existingPayment, payloadHash) => {
    if (existingPayment.payloadHash && existingPayment.payloadHash !== payloadHash) {
        const err = new Error('Idempotency key has already been used with a different payment payload.');
        err.statusCode = 409;
        err.errorCode = 'IDEMPOTENCY_CONFLICT';
        err.retryable = false;
        throw err;
    }
    const currentLoan = await Loan.findById(existingPayment.loanId).lean();
    return {
        message: `Duplicate request safely ignored: Payment of ₹${existingPayment.amount} already recorded.`,
        payment: existingPayment,
        updatedBalance: currentLoan ? roundMoney(currentLoan.remainingBalance) : undefined,
        loanStatus: currentLoan ? currentLoan.status : undefined,
        idempotentReplay: true
    };
};

// ────────────────────────────────────────────────────────────
// Service Methods
// ────────────────────────────────────────────────────────────

/**
 * Internal factory allowing unit tests to inject bounded retry limits / clock stubs
 * without ever exposing retry controls on the public HTTP API or request body.
 */
const createRecordPayment = (internalRetryConfig = {}) => {
    const clampedMaxTxAttempts = Number.isInteger(internalRetryConfig.maxTxAttempts) && internalRetryConfig.maxTxAttempts > 0
        ? Math.min(internalRetryConfig.maxTxAttempts, HARD_MAX_TX_ATTEMPTS)
        : DEFAULT_MAX_TX_ATTEMPTS;
    const clampedMaxCommitRetries = Number.isInteger(internalRetryConfig.maxCommitRetries) && internalRetryConfig.maxCommitRetries > 0
        ? Math.min(internalRetryConfig.maxCommitRetries, HARD_MAX_COMMIT_RETRIES)
        : DEFAULT_MAX_COMMIT_RETRIES;
    const clampedBaseBackoffMs = Number.isFinite(internalRetryConfig.baseBackoffMs) && internalRetryConfig.baseBackoffMs >= 0
        ? Math.min(internalRetryConfig.baseBackoffMs, MAX_BACKOFF_MS)
        : DEFAULT_BASE_BACKOFF_MS;
    const sleep = typeof internalRetryConfig.sleepFn === 'function'
        ? internalRetryConfig.sleepFn
        : (ms) => new Promise((r) => setTimeout(r, ms));

    return async (actor, body) => {
    // 0. Conservative Phase A RBAC: only lenders can record/confirm Completed payments
    if (!actor || (actor.role || '').toUpperCase() !== 'LENDER') {
        const err = new Error('Access denied. Only lenders can record and confirm completed payments.');
        err.statusCode = 403;
        throw err;
    }

    const { loanId, amount, interestPortion, principalPortion, paymentDate, mode, notes, idempotencyKey } = body || {};

    if (!loanId || amount === undefined || amount === null || !paymentDate) {
        const err = new Error('Loan ID, amount, and payment date are required.');
        err.statusCode = 400;
        throw err;
    }

    if (!mongoose.Types.ObjectId.isValid(loanId)) {
        const err = new Error('Invalid loan ID format.');
        err.statusCode = 400;
        throw err;
    }

    if (typeof amount === 'boolean' || (typeof amount === 'string' && amount.trim() === '')) {
        const err = new Error('Payment amount must be a valid positive number.');
        err.statusCode = 400;
        throw err;
    }

    const rawAmount = Number(amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
        const err = new Error('Payment amount must be greater than zero.');
        err.statusCode = 400;
        throw err;
    }
    const parsedAmount = roundMoney(rawAmount);
    if (parsedAmount <= 0) {
        const err = new Error('Payment amount must be greater than zero.');
        err.statusCode = 400;
        throw err;
    }

    const parsedDate = new Date(paymentDate);
    if (Number.isNaN(parsedDate.getTime())) {
        const err = new Error('A valid payment date is required.');
        err.statusCode = 400;
        throw err;
    }

    const allowedModes = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];
    const normalizedMode = mode || 'Cash';
    if (!allowedModes.includes(normalizedMode)) {
        const err = new Error(`Invalid payment mode. Allowed values: ${allowedModes.join(', ')}.`);
        err.statusCode = 400;
        throw err;
    }

    // 1. Validate allocation portions (reject negative, NaN, Infinity, or mismatch)
    let parsedPrincipalPortion = 0;
    let parsedInterestPortion = 0;

    if (principalPortion !== undefined && principalPortion !== null && principalPortion !== '') {
        const rawP = Number(principalPortion);
        if (!Number.isFinite(rawP) || rawP < 0) {
            const err = new Error('Principal portion must be a non-negative finite number.');
            err.statusCode = 400;
            throw err;
        }
        parsedPrincipalPortion = roundMoney(rawP);
    }

    if (interestPortion !== undefined && interestPortion !== null && interestPortion !== '') {
        const rawI = Number(interestPortion);
        if (!Number.isFinite(rawI) || rawI < 0) {
            const err = new Error('Interest portion must be a non-negative finite number.');
            err.statusCode = 400;
            throw err;
        }
        parsedInterestPortion = roundMoney(rawI);
    }

    const hasPrincipal = principalPortion !== undefined && principalPortion !== null && principalPortion !== '';
    const hasInterest = interestPortion !== undefined && interestPortion !== null && interestPortion !== '';

    if (hasPrincipal && hasInterest) {
        if (roundMoney(parsedPrincipalPortion + parsedInterestPortion) !== parsedAmount) {
            const err = new Error(`Principal portion (₹${parsedPrincipalPortion}) and interest portion (₹${parsedInterestPortion}) must sum to total payment amount (₹${parsedAmount}).`);
            err.statusCode = 400;
            throw err;
        }
    } else if (hasPrincipal && !hasInterest) {
        if (parsedPrincipalPortion > parsedAmount) {
            const err = new Error(`Principal portion (₹${parsedPrincipalPortion}) cannot exceed total payment amount (₹${parsedAmount}).`);
            err.statusCode = 400;
            throw err;
        }
        parsedInterestPortion = roundMoney(parsedAmount - parsedPrincipalPortion);
    } else if (!hasPrincipal && hasInterest) {
        if (parsedInterestPortion > parsedAmount) {
            const err = new Error(`Interest portion (₹${parsedInterestPortion}) cannot exceed total payment amount (₹${parsedAmount}).`);
            err.statusCode = 400;
            throw err;
        }
        parsedPrincipalPortion = roundMoney(parsedAmount - parsedInterestPortion);
    }

    // Validate MANDATORY idempotency key (non-empty string, 1..128 chars, no control characters)
    if (typeof idempotencyKey !== 'string') {
        const err = new Error('Idempotency key is required for all payment writes (pass Idempotency-Key header or idempotencyKey in body).');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    const cleanIdempotencyKey = idempotencyKey.trim();
    if (cleanIdempotencyKey.length === 0) {
        const err = new Error('Idempotency key must not be blank.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    if (cleanIdempotencyKey.length > 128) {
        const err = new Error('Idempotency key must not exceed 128 characters.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    if (/[\x00-\x1F\x7F]/.test(cleanIdempotencyKey)) {
        const err = new Error('Idempotency key contains invalid control characters.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }

    const cleanNotes = normalizeNotes(notes);

    const payloadHash = computePaymentPayloadHash({
        loanId,
        amount: parsedAmount,
        principalPortion: parsedPrincipalPortion,
        interestPortion: parsedInterestPortion,
        paymentDate: parsedDate,
        mode: normalizedMode,
        notes: cleanNotes
    });

    const actorStr = (actor.id || actor._id).toString();

    // 2. Check idempotency key before checking loan balance (allows replay after closing loan!)
    const existingPreCheck = await Payment.findOne({ lenderId: actorStr, idempotencyKey: cleanIdempotencyKey });
    if (existingPreCheck) {
        return buildReplayResponse(existingPreCheck, payloadHash);
    }

    // 3. Enforce MongoDB replica-set / mongos transaction support unconditionally.
    // REQUIRE_TRANSACTIONS=false can NEVER bypass transactional safety.
    const txSupported = await supportsTransactions();
    if (!txSupported) {
        const err = new Error('Database transactions are required for financial writes but unavailable on this MongoDB deployment.');
        err.statusCode = 503;
        err.errorCode = 'DB_ELECTION_UNAVAILABLE';
        err.retryable = true;
        throw err;
    }

    // Helpers for bounded MongoDB transaction conflict recovery
    const hasErrorLabel = (e, label) => Boolean(
        e && typeof e.hasErrorLabel === 'function' && e.hasErrorLabel(label)
    ) || Boolean(Array.isArray(e?.errorLabels) && e.errorLabels.includes(label));

    const isTransientTxError = (e) => Boolean(
        hasErrorLabel(e, 'TransientTransactionError') || e?.code === 112
    );

    const isUnknownCommitError = (e) => hasErrorLabel(e, 'UnknownTransactionCommitResult');

    const MAX_TX_ATTEMPTS = clampedMaxTxAttempts;
    const MAX_COMMIT_RETRIES = clampedMaxCommitRetries;
    const BASE_BACKOFF_MS = clampedBaseBackoffMs;
    const computeBackoff = (attempt) => {
        const exp = Math.min(BASE_BACKOFF_MS * Math.pow(2, attempt - 1), MAX_BACKOFF_MS);
        const jitter = BASE_BACKOFF_MS > 0 ? Math.floor(Math.random() * Math.min(25, BASE_BACKOFF_MS)) : 0;
        return Math.min(exp + jitter, MAX_BACKOFF_MS);
    };

    const commitWithRetry = async (session) => {
        let commitAttempt = 0;
        while (true) {
            try {
                await session.commitTransaction();
                return;
            } catch (commitErr) {
                if (isUnknownCommitError(commitErr) && commitAttempt < MAX_COMMIT_RETRIES) {
                    commitAttempt += 1;
                    await sleep(computeBackoff(commitAttempt));
                    continue;
                }
                throw commitErr;
            }
        }
    };

    let committedResult = null;

    // 4. Bounded full-transaction retry loop on TransientTransactionError / WriteConflict (code 112).
    // Side effects (cache invalidation, socket event emission) happen ONLY after confirmed commit.
    for (let attempt = 1; attempt <= MAX_TX_ATTEMPTS; attempt += 1) {
        // Re-check idempotency before every attempt (including retries after transient aborts)
        const existingBeforeAttempt = await Payment.findOne({ lenderId: actorStr, idempotencyKey: cleanIdempotencyKey });
        if (existingBeforeAttempt) {
            return buildReplayResponse(existingBeforeAttempt, payloadHash);
        }

        // Re-read authoritative Loan state before every attempt
        const loan = await Loan.findById(loanId);
        if (!loan) {
            const err = new Error('Loan not found.');
            err.statusCode = 404;
            throw err;
        }
        if (actorStr !== loan.lenderId.toString()) {
            const err = new Error('Access denied. You are not a party to this loan with write authorization.');
            err.statusCode = 403;
            throw err;
        }
        if (loan.deletedAt !== null) {
            const err = new Error('Payment rejected: Cannot process payment on a soft-deleted or archived loan.');
            err.statusCode = 400;
            err.errorCode = 'VALIDATION_ERROR';
            err.retryable = false;
            throw err;
        }
        if (loan.remainingBalance <= 0 || loan.status === 'Closed') {
            const err = new Error('Payment rejected: Loan is already fully paid and closed.');
            err.statusCode = 400;
            err.errorCode = 'INSUFFICIENT_BALANCE';
            err.retryable = false;
            throw err;
        }

        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            // Atomic Query & Update inside transaction: enforce relationship + sufficient balance
            const updatedLoan = await Loan.findOneAndUpdate(
                {
                    _id: loan._id,
                    lenderId: loan.lenderId,
                    borrowerId: loan.borrowerId,
                    deletedAt: null,
                    remainingBalance: { $gte: parsedAmount }
                },
                {
                    $inc: {
                        amountPaid: parsedAmount,
                        remainingBalance: -parsedAmount
                    }
                },
                { returnDocument: 'after', session }
            );

            if (!updatedLoan) {
                const err = new Error(`Payment rejected: Payment amount (₹${parsedAmount}) exceeds remaining loan balance or loan relationship mismatch.`);
                err.statusCode = 400;
                err.errorCode = 'INSUFFICIENT_BALANCE';
                err.retryable = false;
                throw err;
            }

            updatedLoan.amountPaid = roundMoney(updatedLoan.amountPaid);
            updatedLoan.remainingBalance = roundMoney(updatedLoan.remainingBalance);

            if (updatedLoan.remainingBalance <= 0) {
                updatedLoan.remainingBalance = 0;
                updatedLoan.status = 'Closed';
            } else if (updatedLoan.status === 'Overdue') {
                updatedLoan.status = 'Active';
            }

            await updatedLoan.save({ session });

            const payment = new Payment({
                loanId: loan._id,
                lenderId: loan.lenderId,
                borrowerId: loan.borrowerId,
                borrowerName: loan.borrowerName,
                amount: parsedAmount,
                interestPortion: parsedInterestPortion,
                principalPortion: parsedPrincipalPortion,
                paymentDate: parsedDate,
                mode: normalizedMode,
                notes: cleanNotes,
                status: 'Completed',
                type: parsedPrincipalPortion > 0 ? 'Principal + Interest' : 'EMI Payment',
                idempotencyKey: cleanIdempotencyKey,
                payloadHash
            });

            await payment.save({ session });

            // Commit with UnknownTransactionCommitResult same-session retry semantics
            await commitWithRetry(session);

            committedResult = { loan, updatedLoan, payment, attempt };
            break;
        } catch (error) {
            if (session.inTransaction()) {
                try {
                    await session.abortTransaction();
                } catch {
                    // Ignore abort error when primary stepped down mid-transaction
                }
                recordTxFailure();
            }

            // Duplicate idempotency-key race -> replay safely or return 409 IDEMPOTENCY_CONFLICT
            if (error.code === 11000) {
                try {
                    const existing = await Payment.findOne({ lenderId: actorStr, idempotencyKey: cleanIdempotencyKey });
                    if (existing) {
                        return buildReplayResponse(existing, payloadHash);
                    }
                } catch {
                    // Fall through
                }
            }

            // If commit outcome remained unknown after commit retries, verify via idempotency key
            // before surfacing retryable error (prevents duplicate retry intent).
            if (isUnknownCommitError(error)) {
                try {
                    const existingAfterUnknown = await Payment.findOne({ lenderId: actorStr, idempotencyKey: cleanIdempotencyKey });
                    if (existingAfterUnknown) {
                        return buildReplayResponse(existingAfterUnknown, payloadHash);
                    }
                } catch {
                    // Fall through to retryable 503
                }
                recordPaymentError();
                throw error;
            }

            // Retry full transaction on fresh session for TransientTransactionError / WriteConflict (112)
            if (isTransientTxError(error) && attempt < MAX_TX_ATTEMPTS) {
                await sleep(computeBackoff(attempt));
                continue;
            }

            recordPaymentError();
            throw error;
        } finally {
            await session.endSession();
        }
    }

    const { loan, updatedLoan, payment, attempt } = committedResult;

    logger.info(`Payment recorded: ₹${parsedAmount} for loan ${loan._id} (tx=true, attempts=${attempt})`);

    // Post-commit side effects ONLY (never executed inside retryable transaction body)
    await redisConfig.invalidatePattern(`loans:${loan.lenderId}:*`);
    await redisConfig.invalidatePattern(`loans:${loan.borrowerId}:*`);
    await redisConfig.invalidatePattern(`dashboard:${loan.lenderId}*`);
    await redisConfig.invalidatePattern(`dashboard:${loan.borrowerId}*`);
    await redisConfig.invalidateKey(`reports:${loan.lenderId}:LENDER`);
    await redisConfig.invalidateKey(`reports:${loan.borrowerId}:BORROWER`);

    paymentEvents.emit('payment:recorded', { payment, loan: updatedLoan });

    return {
        message: `Payment of ₹${parsedAmount} recorded successfully for ${loan.borrowerName}`,
        payment,
        updatedBalance: updatedLoan.remainingBalance,
        loanStatus: updatedLoan.status,
        transactional: true,
        txAttempts: attempt
    };
    };
};

/**
 * POST /api/payments — Record a Completed payment atomically (LENDER ONLY).
 * Always uses fixed internal retry constants; request bodies cannot override retry policy.
 */
const recordPayment = createRecordPayment();

/**
 * GET /api/payments/:id — Retrieve single payment detail with Loan relationship authorization.
 */
const getPaymentById = async (actor, paymentId) => {
    if (!mongoose.Types.ObjectId.isValid(paymentId)) {
        const err = new Error('Invalid payment ID format.');
        err.statusCode = 400;
        throw err;
    }

    const payment = await Payment.findById(paymentId).lean();
    if (!payment) {
        const err = new Error('Payment not found.');
        err.statusCode = 404;
        throw err;
    }

    const loan = await Loan.findById(payment.loanId).lean();
    if (!loan) {
        const err = new Error('Associated loan not found.');
        err.statusCode = 404;
        throw err;
    }

    const actorId = (actor.id || actor._id).toString();
    const isLender = loan.lenderId.toString() === actorId;
    const isBorrower = loan.borrowerId.toString() === actorId;

    if (!isLender && !isBorrower) {
        const err = new Error('Access denied. You are not a party to the loan associated with this payment.');
        err.statusCode = 403;
        throw err;
    }

    return { payment };
};

/**
 * GET /api/payments/by-idempotency-key/:key — Lender-scoped reconciliation lookup.
 * Safely resolves uncertain payment outcomes and 409 IDEMPOTENCY_CONFLICT states
 * without leaking another lender's records.
 */
const getPaymentByIdempotencyKey = async (actor, rawKey) => {
    if (!actor || (actor.role || '').toUpperCase() !== 'LENDER') {
        const err = new Error('Access denied. Only lenders can reconcile payment references.');
        err.statusCode = 403;
        throw err;
    }
    if (typeof rawKey !== 'string') {
        const err = new Error('Idempotency key is required.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }
    const cleanKey = rawKey.trim();
    if (cleanKey.length === 0 || cleanKey.length > 128 || /[\x00-\x1F\x7F]/.test(cleanKey)) {
        const err = new Error('Invalid idempotency key format.');
        err.statusCode = 400;
        err.errorCode = 'VALIDATION_ERROR';
        err.retryable = false;
        throw err;
    }

    const actorId = (actor.id || actor._id).toString();
    const payment = await Payment.findOne({ lenderId: actorId, idempotencyKey: cleanKey })
        .select('reference paymentDate loanId amount principalPortion interestPortion mode notes status type idempotencyKey payloadHash createdAt')
        .lean();

    if (!payment) {
        return {
            found: false,
            idempotencyKey: cleanKey,
        };
    }

    const currentLoan = await Loan.findById(payment.loanId).select('remainingBalance status').lean();
    return {
        found: true,
        idempotencyKey: cleanKey,
        payloadHash: payment.payloadHash || '',
        payment,
        updatedBalance: currentLoan ? roundMoney(currentLoan.remainingBalance) : undefined,
        loanStatus: currentLoan ? currentLoan.status : undefined,
    };
};

/**
 * GET /api/payments — Paginated, filtered payment history.
 * Role-aware tenant isolation & related-party resolution (Phase F-01):
 *  - LENDER: scopes strictly to { lenderId: actorId }; relatedParty = borrower name.
 *  - BORROWER: scopes strictly to { borrowerId: actorId }; relatedParty = lender name
 *    resolved via populated `lenderId` (never substitutes the borrower's own name).
 */
const getPayments = async (actor, { pagination, filters }) => {
    const { page, limit } = pagination;
    const actorId = actor.id || actor._id;
    const normalizedRole = (actor.role || '').toUpperCase();
    const isBorrower = normalizedRole === 'BORROWER';

    const query = isBorrower
        ? { borrowerId: actorId }
        : { lenderId: actorId };

    if (filters.search) {
        const safeRegex = { $regex: escapeRegex(filters.search), $options: 'i' };
        if (isBorrower) {
            const matchingLenders = await User.find({ name: safeRegex, role: 'LENDER' }).select('_id').lean();
            const lenderIds = matchingLenders.map(u => u._id);
            query.$or = [
                ...(lenderIds.length > 0 ? [{ lenderId: { $in: lenderIds } }] : []),
                { reference: safeRegex },
                { type: safeRegex }
            ];
        } else {
            query.borrowerName = safeRegex;
        }
    }
    if (filters.status) {
        query.status = filters.status;
    }

    const skip = (page - 1) * limit;

    const [totalRecords, payments] = await Promise.all([
        Payment.countDocuments(query),
        Payment.find(query)
            .select('reference paymentDate borrowerName type amount mode status notes lenderId borrowerId loanId principalPortion interestPortion')
            .populate('lenderId', 'name')
            .populate('borrowerId', 'name')
            .sort({ paymentDate: -1 })
            .skip(skip)
            .limit(limit)
            .lean()
    ]);

    const data = payments.map(p => {
        const lenderDoc = p.lenderId && typeof p.lenderId === 'object' ? p.lenderId : null;
        const borrowerDoc = p.borrowerId && typeof p.borrowerId === 'object' ? p.borrowerId : null;
        const resolvedLenderName = (lenderDoc && lenderDoc.name) ? lenderDoc.name : 'Unknown Lender';
        const resolvedBorrowerName = p.borrowerName || ((borrowerDoc && borrowerDoc.name) ? borrowerDoc.name : 'Unknown Borrower');

        return {
            id: p.reference || `TXN-${p._id.toString().slice(-3).toUpperCase()}`,
            date: p.paymentDate.toISOString().split('T')[0],
            relatedParty: isBorrower ? resolvedLenderName : resolvedBorrowerName,
            lenderName: resolvedLenderName,
            borrowerName: resolvedBorrowerName,
            type: p.type,
            amount: roundMoney(p.amount),
            mode: p.mode,
            notes: p.notes || '',
            status: p.status,
            ref: p.reference,
            loanId: p.loanId,
            paymentId: p._id,
            principalPortion: roundMoney(p.principalPortion || 0),
            interestPortion: roundMoney(p.interestPortion || 0)
        };
    });

    return {
        payments: data,
        pagination: buildPaginationMeta(totalRecords, page, limit)
    };
};

/**
 * GET /api/payments/reports — Role-scoped revenue & repayment analytics (Phase F-01).
 *  - LENDER: aggregates Completed payments where lenderId = actor.id
 *  - BORROWER: aggregates Completed payments where borrowerId = actor.id
 */
const getReports = async (actor) => {
    const actorId = actor.id || actor._id;
    const normalizedRole = (actor.role || '').toUpperCase();
    const isBorrower = normalizedRole === 'BORROWER';

    const cacheKey = `reports:${actorId}:${normalizedRole}`;
    const cached = await redisConfig.getCache(cacheKey);
    if (cached) return cached;

    const actorObjId = new mongoose.Types.ObjectId(actorId);
    const roleScope = isBorrower
        ? { borrowerId: actorObjId }
        : { lenderId: actorObjId };

    const sevenMonthsAgo = new Date();
    sevenMonthsAgo.setMonth(sevenMonthsAgo.getMonth() - 7);

    const revenueAgg = await Payment.aggregate([
        {
            $match: {
                ...roleScope,
                status: 'Completed',
                paymentDate: { $gte: sevenMonthsAgo }
            }
        },
        {
            $group: {
                _id: { $month: '$paymentDate' },
                principalCollected: {
                    $sum: { $subtract: ['$amount', { $ifNull: ['$interestPortion', 0] }] }
                },
                interestEarned: {
                    $sum: { $ifNull: ['$interestPortion', 0] }
                }
            }
        },
        { $sort: { _id: 1 } }
    ]);

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const revenueTrend = revenueAgg.map(item => ({
        name: monthNames[item._id - 1],
        principalCollected: roundMoney(item.principalCollected),
        interestEarned: roundMoney(item.interestEarned)
    }));

    const consistencyAgg = await Payment.aggregate([
        { $match: { ...roleScope, status: 'Completed' } },
        {
            $project: {
                dayOfPayment: { $dayOfMonth: '$paymentDate' }
            }
        },
        {
            $bucket: {
                groupBy: '$dayOfPayment',
                boundaries: [1, 8, 15, 32],
                default: 'Other',
                output: { count: { $sum: 1 } }
            }
        }
    ]);

    const consistencyMap = {};
    consistencyAgg.forEach(b => { consistencyMap[b._id] = b.count; });

    const paymentConsistency = [
        { name: 'On Time', value: consistencyMap[1] || 0 },
        { name: 'Late (1-7 days)', value: consistencyMap[8] || 0 },
        { name: 'Overdue (7+ days)', value: consistencyMap[15] || 0 }
    ];

    const recentPayments = await Payment.find({
        ...roleScope,
        status: 'Completed'
    })
        .select('paymentDate borrowerName lenderId type amount mode status')
        .populate('lenderId', 'name')
        .sort({ paymentDate: -1 })
        .limit(10)
        .lean();

    const recentTransactions = recentPayments.map(p => {
        const lenderDoc = p.lenderId && typeof p.lenderId === 'object' ? p.lenderId : null;
        const resolvedLenderName = (lenderDoc && lenderDoc.name) ? lenderDoc.name : 'Unknown Lender';
        const resolvedBorrowerName = p.borrowerName || 'Unknown Borrower';

        return {
            date: p.paymentDate.toISOString().split('T')[0],
            borrower: resolvedBorrowerName,
            lenderName: resolvedLenderName,
            relatedParty: isBorrower ? resolvedLenderName : resolvedBorrowerName,
            type: p.type,
            amount: roundMoney(p.amount),
            mode: p.mode,
            status: p.status
        };
    });

    const result = {
        revenueTrend,
        paymentConsistency,
        recentTransactions
    };

    await redisConfig.setCache(cacheKey, result, 120);
    return result;
};

module.exports = {
    paymentEvents,
    supportsTransactions,
    recordPayment,
    getPaymentById,
    getPaymentByIdempotencyKey,
    getPayments,
    getReports,
    RETRY_POLICY: Object.freeze({
        maxTxAttempts: HARD_MAX_TX_ATTEMPTS,
        maxCommitRetries: HARD_MAX_COMMIT_RETRIES,
        baseBackoffMs: DEFAULT_BASE_BACKOFF_MS,
        maxBackoffMs: MAX_BACKOFF_MS
    }),
    _createRecordPaymentForTests: process.env.NODE_ENV === 'test' ? createRecordPayment : undefined
};

/**
 * Payment Controller — thin HTTP layer.
 * Extracts request data and passes authenticated actor (req.user) to service layer.
 * All business logic, idempotency enforcement & resource authorization live in paymentService.js.
 */

const paymentService = require('../services/paymentService');

const recordPayment = async (req, res, next) => {
    try {
        const rawHeader = req.headers['idempotency-key'];
        const headerKey = typeof rawHeader === 'string' && rawHeader.trim().length > 0
            ? rawHeader.trim()
            : undefined;
        const bodyKey = typeof req.body?.idempotencyKey === 'string' && req.body.idempotencyKey.trim().length > 0
            ? req.body.idempotencyKey.trim()
            : undefined;

        if (headerKey && bodyKey && headerKey !== bodyKey) {
            const err = new Error('Conflicting Idempotency-Key values between header and request body.');
            err.statusCode = 400;
            err.errorCode = 'VALIDATION_ERROR';
            err.retryable = false;
            throw err;
        }

        const effectiveKey = headerKey ?? req.body?.idempotencyKey;
        // Strict allowlist: never forward internal retry hooks or arbitrary request keys to the service layer.
        const payload = {
            loanId: req.body?.loanId,
            amount: req.body?.amount,
            interestPortion: req.body?.interestPortion,
            principalPortion: req.body?.principalPortion,
            paymentDate: req.body?.paymentDate,
            mode: req.body?.mode,
            notes: req.body?.notes,
            idempotencyKey: effectiveKey
        };
        const result = await paymentService.recordPayment(req.user, payload);
        res.status(result.idempotentReplay ? 200 : 201).json(result);
    } catch (error) {
        next(error);
    }
};

const getPayments = async (req, res, next) => {
    try {
        const result = await paymentService.getPayments(req.user, {
            pagination: req.pagination,
            filters: req.filters
        });
        res.json(result);
    } catch (error) {
        next(error);
    }
};

const getPaymentById = async (req, res, next) => {
    try {
        const result = await paymentService.getPaymentById(req.user, req.params.id);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

const getPaymentByIdempotencyKey = async (req, res, next) => {
    try {
        const result = await paymentService.getPaymentByIdempotencyKey(req.user, req.params.key);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

const getReports = async (req, res, next) => {
    try {
        const result = await paymentService.getReports(req.user);
        res.json(result);
    } catch (error) {
        next(error);
    }
};

module.exports = {
    recordPayment,
    getPaymentById,
    getPaymentByIdempotencyKey,
    getPayments,
    getReports
};

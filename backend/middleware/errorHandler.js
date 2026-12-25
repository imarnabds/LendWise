/**
 * Centralized error-handling middleware.
 * Catches all errors thrown in routes / controllers / services
 * and returns a consistent JSON response.
 */

const logger = require('../utils/logger');
const { redactSensitive } = require('../config/security');

const TRANSIENT_MONGO_CODES = new Set([91, 189, 10107, 11600, 11602, 13435, 13436]);
const TRANSIENT_MONGO_NAMES = new Set([
    'MongoNetworkError',
    'MongoNetworkTimeoutError',
    'MongoServerSelectionError',
    'MongoNotConnectedError'
]);

const hasMongoLabel = (err, label) =>
    typeof err?.hasErrorLabel === 'function' && err.hasErrorLabel(label);

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || err.status || 500;
    let message = err.message || 'Internal Server Error';
    let errorCode = err.errorCode || null;
    let retryable = typeof err.retryable === 'boolean' ? err.retryable : false;

    // Handle Mongoose CastError (invalid ObjectId format)
    if (err.name === 'CastError') {
        statusCode = 400;
        message = `Invalid ID format: ${err.value}`;
        errorCode = 'VALIDATION_ERROR';
        retryable = false;
    }

    // Handle MongoDB duplicate key error (E11000)
    if (err.code === 11000) {
        statusCode = 409;
        const field = Object.keys(err.keyPattern || err.keyValue || {})[0] || 'field';
        message = `A record with this ${field} already exists.`;
        errorCode = errorCode || 'DUPLICATE_KEY';
        retryable = false;
    }

    // Deterministic precedence (Phase H-09):
    //  1. MongoDB primary election / step-down / network unavailability / unknown commit -> 503 DB_ELECTION_UNAVAILABLE (retryable)
    //  2. Transaction WriteConflict / TransientTransactionError (without DB-unavailable signal) -> 409 TRANSACTION_CONFLICT (retryable)
    //  3. Validation, balance, idempotency conflict, duplicate key, internal errors -> non-retryable
    if (
        TRANSIENT_MONGO_CODES.has(err.code) ||
        TRANSIENT_MONGO_NAMES.has(err.name) ||
        hasMongoLabel(err, 'UnknownTransactionCommitResult') ||
        hasMongoLabel(err, 'RetryableWriteError')
    ) {
        statusCode = 503;
        message = 'Database is temporarily unavailable during a failover or election. Please retry safely with the same idempotency key.';
        errorCode = 'DB_ELECTION_UNAVAILABLE';
        retryable = true;
    } else if (err.code === 112 || hasMongoLabel(err, 'TransientTransactionError')) {
        statusCode = 409;
        message = 'Concurrent transaction conflict detected. Please retry the request with the same idempotency key.';
        errorCode = 'TRANSACTION_CONFLICT';
        retryable = true;
    }

    if (!errorCode) {
        if (statusCode === 400) errorCode = 'VALIDATION_ERROR';
        else if (statusCode === 401) errorCode = 'UNAUTHORIZED';
        else if (statusCode === 403) errorCode = 'FORBIDDEN';
        else if (statusCode === 404) errorCode = 'NOT_FOUND';
        else if (statusCode === 409) errorCode = 'CONFLICT';
        else if (statusCode === 503) { errorCode = 'SERVICE_UNAVAILABLE'; retryable = true; }
        else errorCode = 'INTERNAL_ERROR';
    }

    if (retryable) {
        res.setHeader('Retry-After', '2');
    }

    // Log the error with redacted request data
    if (statusCode >= 500) {
        logger.error(`${statusCode} ${req.method} ${req.originalUrl} [${errorCode}] — ${message}`, {
            stack: err.stack,
            body: redactSensitive(req.body),
            user: req.user?.id
        });
    } else {
        logger.warn(`${statusCode} ${req.method} ${req.originalUrl} [${errorCode}] — ${message}`);
    }

    res.status(statusCode).json({
        success: false,
        errorCode,
        retryable,
        message: statusCode >= 500 && !retryable && process.env.NODE_ENV === 'production'
            ? 'Internal Server Error'
            : message,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack })
    });
};

module.exports = errorHandler;

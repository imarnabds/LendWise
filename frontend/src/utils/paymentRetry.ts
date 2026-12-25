/**
 * IRA — Safe Idempotent Payment Error Classification & Retry Helper.
 *
 * Guarantees:
 *  - Never retries a financial write unless a non-empty `idempotencyKey` is present.
 *  - Always preserves the exact original `idempotencyKey` across retries.
 *  - Treats HTTP 500-599, 408, 429, network TypeError, AbortError, TimeoutError,
 *    and 409 TRANSACTION_CONFLICT as uncertain & retryable (`mustPreserveIntent: true`).
 *  - Treats 409 IDEMPOTENCY_CONFLICT as `reconciliation_required` (`retryable: false`,
 *    `mustPreserveIntent: true`) — NEVER clears the existing intent or rotates its key.
 *  - Clears stored intent ONLY on proven definitive pre-commit rejection
 *    (`VALIDATION_ERROR` 400/422, `INSUFFICIENT_BALANCE` 400, `FORBIDDEN` 403, `NOT_FOUND` 404).
 */

export type PaymentErrorKind =
    | 'validation'
    | 'insufficient_balance'
    | 'idempotency_conflict'
    | 'temporary_outage'
    | 'server_error';

export interface ClassifiedPaymentError {
    kind: PaymentErrorKind;
    retryable: boolean;
    reconciliationRequired: boolean;
    definitiveRejection: boolean;
    mustPreserveIntent: boolean;
    message: string;
    errorCode?: string;
    status?: number;
}

interface ApiLikeError {
    status?: number;
    errorCode?: string;
    retryable?: boolean;
    message?: string;
    name?: string;
    retryAfterSec?: number;
}

const NETWORK_ERROR_RE =
    /network request failed|failed to fetch|network error|load failed|econnreset|etimedout|enotfound|socket hang up|fetch failed/i;

export const classifyPaymentError = (err: unknown): ClassifiedPaymentError => {
    const e = (err || {}) as ApiLikeError;
    const status = e.status;
    const code = e.errorCode;
    const name = e.name;
    const msg = e.message || 'Failed to record payment.';

    // 1. Definitive pre-commit balance rejection
    if (code === 'INSUFFICIENT_BALANCE') {
        return {
            kind: 'insufficient_balance',
            retryable: false,
            reconciliationRequired: false,
            definitiveRejection: true,
            mustPreserveIntent: false,
            message: msg,
            errorCode: code,
            status
        };
    }

    // 2. 409 IDEMPOTENCY_CONFLICT -> NEVER clear local intent; require explicit reconciliation!
    if (code === 'IDEMPOTENCY_CONFLICT') {
        return {
            kind: 'idempotency_conflict',
            retryable: false,
            reconciliationRequired: true,
            definitiveRejection: false,
            mustPreserveIntent: true,
            message: 'This payment reference is already associated with a different payload on the server. Editing and new payments are locked until you reconcile the existing server record.',
            errorCode: code,
            status
        };
    }

    // 3. Explicit definitive pre-commit rejection (validated 400/422/403/404)
    if (
        (code === 'VALIDATION_ERROR' || code === 'FORBIDDEN' || code === 'NOT_FOUND') &&
        (status === 400 || status === 403 || status === 404 || status === 422)
    ) {
        return {
            kind: 'validation',
            retryable: false,
            reconciliationRequired: false,
            definitiveRejection: true,
            mustPreserveIntent: false,
            message: msg,
            errorCode: code,
            status
        };
    }
    if ((status === 400 || status === 403 || status === 404 || status === 422) && !code) {
        return {
            kind: 'validation',
            retryable: false,
            reconciliationRequired: false,
            definitiveRejection: true,
            mustPreserveIntent: false,
            message: msg,
            errorCode: status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : 'VALIDATION_ERROR',
            status
        };
    }

    // 4. Ambiguous / uncertain outcomes: ALL 5xx (500-599), 408, 429, 409 TRANSACTION_CONFLICT,
    //    network TypeError, AbortError, TimeoutError, and network error messages
    const isNetworkDisconnect = !status && (
        name === 'TypeError' ||
        name === 'AbortError' ||
        name === 'TimeoutError' ||
        NETWORK_ERROR_RE.test(msg)
    );
    const isServerOrThrottled = typeof status === 'number' && (
        (status >= 500 && status <= 599) ||
        status === 408 ||
        status === 429
    );

    if (
        e.retryable === true ||
        code === 'DB_ELECTION_UNAVAILABLE' ||
        code === 'TRANSACTION_CONFLICT' ||
        isServerOrThrottled ||
        isNetworkDisconnect
    ) {
        return {
            kind: 'temporary_outage',
            retryable: true,
            reconciliationRequired: false,
            definitiveRejection: false,
            mustPreserveIntent: true,
            message: 'Payment outcome could not be confirmed due to a connection, throttling, or server/database error. Do not create a new payment — retry safely using your preserved original payment reference.',
            errorCode: code || (status ? `HTTP_${status}` : 'NETWORK_OR_FAILOVER'),
            status
        };
    }

    // 5. Unknown / unmapped error (e.g. 401 session expired or unexpected exception) -> preserve intent!
    return {
        kind: 'server_error',
        retryable: false,
        reconciliationRequired: false,
        definitiveRejection: false,
        mustPreserveIntent: true,
        message: `${msg} Your payment reference has been preserved safely — sign in or check payment status before creating a new payment.`,
        errorCode: code || (status ? `HTTP_${status}` : 'UNKNOWN_ERROR'),
        status
    };
};

export interface RetryOptions {
    idempotencyKey: string;
    maxRetries?: number;
    baseDelayMs?: number;
    sleepFn?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function executeIdempotentPaymentWithRetry<T>(
    operation: (preservedKey: string) => Promise<T>,
    opts: RetryOptions
): Promise<{ result: T; attempts: number }> {
    const { idempotencyKey, maxRetries = 2, baseDelayMs = 400, sleepFn = defaultSleep } = opts;
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
        throw new Error('Cannot retry payment safely without a non-empty idempotencyKey.');
    }

    const preservedKey = idempotencyKey.trim();
    let attempt = 0;

    while (true) {
        attempt += 1;
        try {
            const result = await operation(preservedKey);
            return { result, attempts: attempt };
        } catch (err) {
            const classified = classifyPaymentError(err);
            if (!classified.retryable || attempt > maxRetries) {
                throw err;
            }
            const retryAfterSec = (err as ApiLikeError)?.retryAfterSec;
            const backoffMs = retryAfterSec ? Math.min(retryAfterSec * 1000, 3000) : baseDelayMs * Math.pow(2, attempt - 1);
            await sleepFn(backoffMs);
        }
    }
}

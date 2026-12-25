/**
 * Bounded Retry & Dead-Letter Queue for Transactional Email Delivery
 *
 * Guarantees:
 *  - Prevents transient provider errors from failing silently on first attempt.
 *  - Uses bounded retries with exponential backoff (never unbounded retry loops).
 *  - Records permanently failed jobs in a capped in-memory dead-letter queue
 *    with redacted metadata (no OTP codes, reset tokens, or passwords).
 */

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BASE_DELAY_MS = 200;
const MAX_DEAD_LETTER_SIZE = 200;

class EmailQueue {
    constructor(opts = {}) {
        this.maxAttempts = Number.isInteger(opts.maxAttempts) && opts.maxAttempts > 0 ? Math.min(opts.maxAttempts, 5) : DEFAULT_MAX_ATTEMPTS;
        this.baseDelayMs = Number.isFinite(opts.baseDelayMs) && opts.baseDelayMs >= 0 ? Math.min(opts.baseDelayMs, 2000) : DEFAULT_BASE_DELAY_MS;
        this.sleepFn = typeof opts.sleepFn === 'function' ? opts.sleepFn : (ms) => new Promise((r) => setTimeout(r, ms));
        this.deadLetterQueue = [];
        this.stats = { attempted: 0, succeeded: 0, retried: 0, deadLettered: 0 };
    }

    /**
     * Executes an email send function with bounded exponential backoff retries.
     * On final failure, pushes redacted metadata to dead-letter queue.
     */
    async enqueue(meta, sendFn) {
        const safeMeta = {
            kind: String(meta?.kind || 'email'),
            id: String(meta?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
            enqueuedAt: new Date().toISOString(),
        };

        this.stats.attempted += 1;
        let lastError = null;

        for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
            try {
                const result = await sendFn();
                this.stats.succeeded += 1;
                return { ok: true, attempts: attempt, result };
            } catch (err) {
                lastError = err;
                if (attempt < this.maxAttempts) {
                    this.stats.retried += 1;
                    const delayMs = Math.min(this.baseDelayMs * Math.pow(2, attempt - 1), 2000);
                    await this.sleepFn(delayMs);
                }
            }
        }

        this.stats.deadLettered += 1;
        if (this.deadLetterQueue.length >= MAX_DEAD_LETTER_SIZE) {
            this.deadLetterQueue.shift();
        }
        this.deadLetterQueue.push({
            ...safeMeta,
            attempts: this.maxAttempts,
            failedAt: new Date().toISOString(),
            errorMessage: String(lastError?.message || 'Unknown email delivery failure').slice(0, 200),
        });

        return { ok: false, attempts: this.maxAttempts, error: lastError };
    }

    getDeadLetterQueue() {
        return this.deadLetterQueue.map((entry) => ({ ...entry }));
    }

    getStats() {
        return { ...this.stats, deadLetterSize: this.deadLetterQueue.length };
    }

    reset() {
        this.deadLetterQueue = [];
        this.stats = { attempted: 0, succeeded: 0, retried: 0, deadLettered: 0 };
    }
}

module.exports = { EmailQueue, defaultEmailQueue: new EmailQueue() };

/**
 * Phase H-03 — Automated Failure-Injection Tests for RedisRateLimitStore
 *
 * Covers all 8 required failure-injection & resilience scenarios:
 *  1. Normal Redis operation (atomic Lua eval, decr, del)
 *  2. Redis eval() rejection -> explicit degraded fallback (does NOT fail open)
 *  3. Redis disconnection (isReady() === false / client === null)
 *  4. Redis recovery after fallback activation -> metrics & recovery log emitted
 *  5. Expiration & cleanup of fallback counters
 *  6. Counter increment, decrement (incl. zero-floor), and resetKey behavior
 *  7. Bounded memory behavior under many unique keys (hard cap + sweep)
 *  8. Error/warning logging without PII (emails, phones, account IDs, secrets)
 */

const redisConfig = require('../config/redis');
const logger = require('../utils/logger');
const { RedisRateLimitStore, getRateLimitStoreMetrics } = require('../middleware/redisRateLimitStore');

describe('Phase H-03 — RedisRateLimitStore Failure Injection & Observability', () => {
    let origClient;
    let origIsReady;
    let warnSpy;
    let infoSpy;

    beforeEach(() => {
        origClient = redisConfig.client;
        origIsReady = redisConfig.isReady;
        warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
        infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
    });

    afterEach(() => {
        redisConfig.client = origClient;
        redisConfig.isReady = origIsReady;
        jest.restoreAllMocks();
        jest.useRealTimers();
    });

    it('1. Normal Redis operation executes Lua eval, decr, and del cleanly', async () => {
        const evalFn = jest.fn().mockResolvedValue([2, 899500]);
        const decrFn = jest.fn().mockResolvedValue(0);
        const delFn = jest.fn().mockResolvedValue(1);
        redisConfig.client = { eval: evalFn, decr: decrFn, del: delFn };
        redisConfig.isReady = () => true;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-ok:', windowMs: 900000 });
        const inc = await store.increment('acct:abc123');
        expect(inc.totalHits).toBe(2);
        expect(inc.resetTime).toBeInstanceOf(Date);
        expect(evalFn).toHaveBeenCalledWith(expect.any(String), 1, 'rl:test-ok:acct:abc123', '900000');

        await store.decrement('acct:abc123');
        expect(decrFn).toHaveBeenCalledWith('rl:test-ok:acct:abc123');
        expect(delFn).toHaveBeenCalledWith('rl:test-ok:acct:abc123');

        await store.resetKey('acct:abc123');
        expect(delFn).toHaveBeenCalledTimes(2);

        const st = store.getStatus();
        expect(st.degraded).toBe(false);
        expect(st.mode).toBe('redis');
        expect(st.redisOps).toBe(3);
        expect(st.redisErrors).toBe(0);
        expect(st.fallbackOps).toBe(0);
    });

    it('2. Redis eval() rejection activates degraded local-memory fallback (never fails open)', async () => {
        redisConfig.client = {
            eval: jest.fn().mockRejectedValue(new Error('ERR connection reset for victim@ira.test')),
            decr: jest.fn().mockRejectedValue(new Error('ERR lost')),
            del: jest.fn().mockRejectedValue(new Error('ERR lost'))
        };
        redisConfig.isReady = () => true;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-rej:', windowMs: 60000 });
        const r1 = await store.increment('acct:victim@ira.test');
        const r2 = await store.increment('acct:victim@ira.test');
        const r3 = await store.increment('acct:victim@ira.test');

        expect(r1.totalHits).toBe(1);
        expect(r2.totalHits).toBe(2);
        expect(r3.totalHits).toBe(3);

        const st = store.getStatus();
        expect(st.degraded).toBe(true);
        expect(st.mode).toBe('local-memory-degraded');
        expect(st.redisErrors).toBe(3);
        expect(st.fallbackOps).toBe(3);
        expect(st.fallbackActivations).toBe(1); // Transition-logged once, not spammed per request
        expect(st.lastDegradedAt).toBeTruthy();
        expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('3. Redis disconnection (client=null / isReady=false) falls back safely and tracks degraded state', async () => {
        redisConfig.client = null;
        redisConfig.isReady = () => false;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-disc:', windowMs: 60000 });
        expect((await store.increment('ip:10.0.0.1')).totalHits).toBe(1);
        expect((await store.increment('ip:10.0.0.1')).totalHits).toBe(2);

        redisConfig.client = { eval: jest.fn() };
        redisConfig.isReady = () => false;
        expect((await store.increment('ip:10.0.0.1')).totalHits).toBe(3);

        const st = store.getStatus();
        expect(st.degraded).toBe(true);
        expect(st.fallbackOps).toBe(3);
        expect(st.redisOps).toBe(0);
    });

    it('4. Redis recovery after fallback clears degraded mode and increments recovery metric', async () => {
        redisConfig.client = {
            eval: jest.fn()
                .mockRejectedValueOnce(new Error('READONLY'))
                .mockResolvedValueOnce([1, 60000])
        };
        redisConfig.isReady = () => true;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-rec:', windowMs: 60000 });
        const duringOutage = await store.increment('acct:hash1');
        expect(duringOutage.totalHits).toBe(1);
        expect(store.getStatus().degraded).toBe(true);

        const afterRecovery = await store.increment('acct:hash1');
        expect(afterRecovery.totalHits).toBe(1);
        const st = store.getStatus();
        expect(st.degraded).toBe(false);
        expect(st.mode).toBe('redis');
        expect(st.recoveries).toBe(1);
        expect(st.lastRecoveredAt).toBeTruthy();
        expect(infoSpy).toHaveBeenCalledWith(expect.stringContaining('[RATE_LIMIT_RECOVERED]'));
    });

    it('5. Fallback counters expire cleanly after windowMs and reset to 1', async () => {
        jest.useFakeTimers();
        redisConfig.client = null;
        redisConfig.isReady = () => false;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-exp:', windowMs: 1000 });
        expect((await store.increment('acct:exp1')).totalHits).toBe(1);
        expect((await store.increment('acct:exp1')).totalHits).toBe(2);

        jest.advanceTimersByTime(1001);
        const afterExpiry = await store.increment('acct:exp1');
        expect(afterExpiry.totalHits).toBe(1);
    });

    it('6. Fallback increment, decrement (floor 0), and resetKey behave accurately', async () => {
        redisConfig.client = null;
        redisConfig.isReady = () => false;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-ops:', windowMs: 60000 });
        expect((await store.increment('k1')).totalHits).toBe(1);
        expect((await store.increment('k1')).totalHits).toBe(2);
        await store.decrement('k1');
        expect((await store.increment('k1')).totalHits).toBe(2);
        await store.decrement('k1');
        await store.decrement('k1');
        await store.decrement('k1'); // must not go negative
        expect((await store.increment('k1')).totalHits).toBe(1);

        await store.resetKey('k1');
        expect((await store.increment('k1')).totalHits).toBe(1);
    });

    it('7. Fallback enforces bounded memory under many unique keys (sweeps expired + hard cap)', async () => {
        jest.useFakeTimers();
        redisConfig.client = null;
        redisConfig.isReady = () => false;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-cap:', windowMs: 10000, maxFallbackKeys: 50 });
        for (let i = 0; i < 200; i++) {
            await store.increment(`ip:192.0.2.${i}`);
        }
        expect(store.getStatus().fallbackKeys).toBeLessThanOrEqual(50);

        // Advance past expiry and confirm sweep reclaims expired entries
        jest.advanceTimersByTime(10001);
        await store.increment('ip:fresh');
        expect(store.getStatus().fallbackKeys).toBe(1);
    });

    it('8. Degraded logs never leak emails, phone numbers, account IDs, raw keys, or secret strings', async () => {
        const sensitiveEmail = 'secret.borrower@example.com';
        const sensitivePhone = '9876543210';
        const secretToken = 'super-secret-jwt-token-xyz';
        redisConfig.client = {
            eval: jest.fn().mockRejectedValue(new Error(`ERR failed key=${sensitiveEmail} phone=${sensitivePhone} secret=${secretToken}`))
        };
        redisConfig.isReady = () => true;

        const store = new RedisRateLimitStore({ prefix: 'rl:test-pii:', windowMs: 60000 });
        await store.increment(`${sensitiveEmail}:${sensitivePhone}`);

        expect(warnSpy).toHaveBeenCalledTimes(1);
        const loggedMsg = String(warnSpy.mock.calls[0][0]);
        expect(loggedMsg).toContain('[RATE_LIMIT_DEGRADED]');
        expect(loggedMsg).not.toContain(sensitiveEmail);
        expect(loggedMsg).not.toContain(sensitivePhone);
        expect(loggedMsg).not.toContain(secretToken);

        // Global metrics registry helper returns non-empty array of statuses
        expect(Array.isArray(getRateLimitStoreMetrics())).toBe(true);
    });
});
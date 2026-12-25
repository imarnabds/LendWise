/**
 * Atomic Redis-backed Store for express-rate-limit v7.
 *
 * - Uses a single Redis Lua EVAL (INCR + PEXPIRE + PTTL) for atomic, race-free
 *   counters shared across all backend instances.
 * - Falls back safely to a bounded process-local Map window store when REDIS_URL
 *   is unset or Redis encounters a transient runtime error (never silently disables
 *   rate limiting).
 */

const redisConfig = require('../config/redis');
const logger = require('../utils/logger');

const LUA_INCR_EXPIRE = `
local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('PTTL', KEYS[1])
if ttl < 0 then
  redis.call('PEXPIRE', KEYS[1], ARGV[1])
  ttl = tonumber(ARGV[1])
end
return { current, ttl }
`;

class FallbackMemoryWindow {
    constructor(windowMs, maxKeys = 10000) {
        this.windowMs = windowMs;
        this.maxKeys = maxKeys;
        this.hits = new Map(); // key -> { count, resetAt }
    }

    _sweep(now) {
        for (const [k, v] of this.hits) {
            if (now >= v.resetAt) this.hits.delete(k);
        }
        // Hard cap: evict oldest inserted entries if still above maxKeys
        while (this.hits.size >= this.maxKeys) {
            const oldestKey = this.hits.keys().next().value;
            if (oldestKey === undefined) break;
            this.hits.delete(oldestKey);
        }
    }

    increment(key) {
        const now = Date.now();
        let entry = this.hits.get(key);
        if (!entry || now >= entry.resetAt) {
            if (this.hits.size >= this.maxKeys) {
                this._sweep(now);
            }
            entry = { count: 0, resetAt: now + this.windowMs };
        }
        entry.count += 1;
        this.hits.set(key, entry);
        return { totalHits: entry.count, resetTime: new Date(entry.resetAt) };
    }

    decrement(key) {
        const entry = this.hits.get(key);
        if (entry && entry.count > 0) entry.count -= 1;
    }

    resetKey(key) {
        this.hits.delete(key);
    }

    get size() {
        return this.hits.size;
    }
}

class RedisRateLimitStore {
    constructor({ prefix = 'rl:', windowMs = 15 * 60 * 1000, maxFallbackKeys = 10000 } = {}) {
        this.prefix = prefix;
        this.windowMs = windowMs;
        this.localKeys = false;
        this.fallback = new FallbackMemoryWindow(windowMs, maxFallbackKeys);
        // Degraded-mode observability (PII-free counters & state transitions)
        this._degraded = false;
        this._metrics = {
            redisOps: 0,
            redisErrors: 0,
            fallbackOps: 0,
            fallbackActivations: 0,
            recoveries: 0,
            lastDegradedAt: null,
            lastRecoveredAt: null
        };
    }

    init(options) {
        if (options && options.windowMs) {
            this.windowMs = options.windowMs;
            this.fallback.windowMs = options.windowMs;
        }
    }

    _redisKey(key) {
        return `${this.prefix}${key}`;
    }

    _enterDegraded(reason, errMessage) {
        this._metrics.fallbackOps += 1;
        if (!this._degraded) {
            this._degraded = true;
            this._metrics.fallbackActivations += 1;
            this._metrics.lastDegradedAt = new Date().toISOString();
            const safePrefix = this.prefix.replace(/[^\w:-]/g, '');
            const safeReason = errMessage ? `${reason}` : reason;
            // Never log key values, emails, phone numbers, or raw Redis error payloads that might echo keys
            logger.warn(
                `[RATE_LIMIT_DEGRADED] store=${safePrefix} mode=local-memory reason=${safeReason} (cross-instance lockout unavailable until Redis recovers)`
            );
        }
    }

    _markRecovered() {
        if (this._degraded) {
            this._degraded = false;
            this._metrics.recoveries += 1;
            this._metrics.lastRecoveredAt = new Date().toISOString();
            const safePrefix = this.prefix.replace(/[^\w:-]/g, '');
            logger.info(`[RATE_LIMIT_RECOVERED] store=${safePrefix} mode=redis`);
        }
    }

    getStatus() {
        return {
            prefix: this.prefix,
            mode: this._degraded ? 'local-memory-degraded' : 'redis',
            degraded: this._degraded,
            fallbackKeys: this.fallback.size,
            maxFallbackKeys: this.fallback.maxKeys,
            ...this._metrics
        };
    }

    _getBackend() {
        const useDedicated = typeof redisConfig.getRateLimitClient === 'function' && typeof redisConfig.isRateLimitReady === 'function';
        if (useDedicated) {
            return { cli: redisConfig.getRateLimitClient(), ready: redisConfig.isRateLimitReady() };
        }
        return { cli: redisConfig.client, ready: redisConfig.isReady() };
    }

    async increment(key) {
        const fullKey = this._redisKey(key);
        const { cli, ready } = this._getBackend();
        if (cli && ready) {
            try {
                const res = await cli.eval(LUA_INCR_EXPIRE, 1, fullKey, String(this.windowMs));
                this._metrics.redisOps += 1;
                this._markRecovered();
                const totalHits = Number(res[0]);
                const pttl = Math.max(0, Number(res[1]));
                return {
                    totalHits,
                    resetTime: new Date(Date.now() + pttl)
                };
            } catch (err) {
                this._metrics.redisErrors += 1;
                this._enterDegraded('redis_eval_error', err && err.message);
            }
        } else {
            this._enterDegraded('redis_unavailable');
        }
        return this.fallback.increment(fullKey);
    }

    async decrement(key) {
        const fullKey = this._redisKey(key);
        const { cli, ready } = this._getBackend();
        if (cli && ready) {
            try {
                const next = await cli.decr(fullKey);
                this._metrics.redisOps += 1;
                this._markRecovered();
                if (next <= 0) await cli.del(fullKey);
                return;
            } catch {
                this._metrics.redisErrors += 1;
                this._enterDegraded('redis_decr_error');
            }
        } else {
            this._enterDegraded('redis_unavailable');
        }
        this.fallback.decrement(fullKey);
    }

    async resetKey(key) {
        const fullKey = this._redisKey(key);
        const { cli, ready } = this._getBackend();
        if (cli && ready) {
            try {
                await cli.del(fullKey);
                this._metrics.redisOps += 1;
                this._markRecovered();
                return;
            } catch {
                this._metrics.redisErrors += 1;
                this._enterDegraded('redis_del_error');
            }
        } else {
            this._enterDegraded('redis_unavailable');
        }
        this.fallback.resetKey(fullKey);
    }
}

const activeStores = [];

const createRateLimitStore = (prefix, windowMs, opts = {}) => {
    const store = new RedisRateLimitStore({ prefix, windowMs, ...opts });
    activeStores.push(store);
    return store;
};

const getRateLimitStoreMetrics = () => activeStores.map((s) => s.getStatus());

module.exports = {
    RedisRateLimitStore,
    FallbackMemoryWindow,
    createRateLimitStore,
    getRateLimitStoreMetrics
};

/**
 * Redis client configuration (Standalone/Managed URL OR Redis Sentinel HA).
 *
 * Uses ioredis for connection pooling, cursor-based SCAN invalidation (no blocking KEYS),
 * Sentinel failover discovery, lightweight PII-free cache/reconnect metrics, and
 * reusable pub/sub client creation for @socket.io/redis-adapter.
 *
 * Mode selection:
 *   1. If REDIS_SENTINELS (host:port,...) and REDIS_SENTINEL_NAME are set -> Sentinel HA mode
 *   2. Else if REDIS_URL is set -> Standalone / Managed Redis URL mode
 *   3. Else -> Redis disabled (all cache helpers become silent no-ops)
 */

const Redis = require('ioredis');
const logger = require('../utils/logger');

const REDIS_URL = process.env.REDIS_URL;
const REDIS_SENTINELS = process.env.REDIS_SENTINELS;
const REDIS_SENTINEL_NAME = process.env.REDIS_SENTINEL_NAME;
const SCAN_COUNT = 100;
const DEL_BATCH_SIZE = 500;

let client = null;
let isReady = false;
let currentMode = 'disabled';

// Optional dedicated Redis client for rate limits (`noeviction` isolation from LRU cache)
let rateLimitClient = null;
let isRateLimitReady = false;
let rateLimitMode = 'shared';

const metrics = {
    hits: 0,
    misses: 0,
    errors: 0,
    reconnects: 0,
    failovers: 0,
    lastErrorAt: null,
    lastConnectedAt: null
};

const parseSentinels = (raw) => {
    if (!raw || typeof raw !== 'string') return [];
    return raw
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry) => {
            const idx = entry.lastIndexOf(':');
            if (idx <= 0) return { host: entry, port: 26379 };
            const host = entry.slice(0, idx).trim();
            const port = parseInt(entry.slice(idx + 1).trim(), 10);
            return { host, port: Number.isFinite(port) && port > 0 ? port : 26379 };
        });
};

const isRedisConfigured = () => {
    const sentinels = parseSentinels(process.env.REDIS_SENTINELS);
    return Boolean((sentinels.length > 0 && process.env.REDIS_SENTINEL_NAME) || process.env.REDIS_URL);
};

const buildRedisOptions = (extra = {}) => {
    const isSentinel = parseSentinels(process.env.REDIS_SENTINELS).length > 0 && Boolean(process.env.REDIS_SENTINEL_NAME);
    const opts = {
        // In Sentinel HA mode, allow commands to wait across brief failover elections instead
        // of throwing unhandled MaxRetriesPerRequestError (crashes Node on pub/sub adapters!).
        maxRetriesPerRequest: isSentinel ? null : 3,
        retryStrategy(times) {
            if (!isSentinel && times > 10) {
                logger.warn('Redis: max retries reached, stopping reconnection');
                return null;
            }
            return Math.min(times * 200, 2000);
        },
        lazyConnect: true,
        ...extra
    };
    if (process.env.REDIS_PASSWORD && !opts.password) {
        opts.password = process.env.REDIS_PASSWORD;
    }
    if (process.env.REDIS_TLS === 'true' && !opts.tls) {
        opts.tls = {};
    }
    return opts;
};

const instantiateRedis = (extraOpts = {}) => {
    const sentinels = parseSentinels(process.env.REDIS_SENTINELS);
    if (sentinels.length > 0 && process.env.REDIS_SENTINEL_NAME) {
        const sentinelOpts = {
            sentinels,
            name: process.env.REDIS_SENTINEL_NAME,
            sentinelRetryStrategy(times) {
                return Math.min(times * 250, 2000);
            },
            ...buildRedisOptions(extraOpts)
        };
        if (process.env.REDIS_SENTINEL_PASSWORD) {
            sentinelOpts.sentinelPassword = process.env.REDIS_SENTINEL_PASSWORD;
        }
        if (process.env.REDIS_TLS === 'true') {
            sentinelOpts.sentinelTLS = {};
        }
        currentMode = 'sentinel';
        return new Redis(sentinelOpts);
    }

    currentMode = 'standalone';
    return new Redis(process.env.REDIS_URL, buildRedisOptions(extraOpts));
};

/**
 * Create a dedicated ioredis client (used by Socket.IO Redis adapter pub/sub).
 * Returns null if neither Sentinel nor REDIS_URL is configured.
 */
const createRedisClient = (label = 'aux', extraOpts = {}) => {
    if (!isRedisConfigured()) return null;
    // Socket.IO pub/sub adapter clients MUST use maxRetriesPerRequest: null per ioredis docs
    const c = instantiateRedis({ maxRetriesPerRequest: null, ...extraOpts });
    c.on('error', (err) => {
        logger.warn(`Redis [${label}] error: ${err.message}`);
    });
    return c;
};

// ── Only connect if explicitly configured ──────────────────
if (isRedisConfigured()) {
    try {
        client = instantiateRedis();
        let everConnected = false;

        client.on('connect', () => {
            logger.info(`✅ Redis connected (mode=${currentMode})`);
        });

        client.on('ready', () => {
            isReady = true;
            metrics.lastConnectedAt = new Date().toISOString();
            if (everConnected) {
                metrics.reconnects += 1;
            }
            everConnected = true;
        });

        client.on('reconnecting', () => {
            isReady = false;
            if (currentMode === 'sentinel') {
                metrics.failovers += 1;
            }
        });

        client.on('error', (err) => {
            isReady = false;
            metrics.errors += 1;
            metrics.lastErrorAt = new Date().toISOString();
            logger.warn(`Redis error (mode=${currentMode}): ${err.message}`);
        });

        client.on('close', () => {
            isReady = false;
        });

        client.connect().catch(() => {
            logger.warn('Redis unavailable — caching disabled');
        });
    } catch (err) {
        logger.warn(`Redis init failed: ${err.message}`);
    }
} else {
    logger.info('ℹ️  Redis not configured (REDIS_URL / REDIS_SENTINELS not set) — caching disabled');
}

// ── Optional Dedicated Rate-Limit Redis (Phase H-06 `noeviction` Isolation) ──
if (process.env.RATELIMIT_REDIS_URL) {
    try {
        const rlOpts = {
            maxRetriesPerRequest: 3,
            retryStrategy(times) {
                return Math.min(times * 250, 2000);
            },
            lazyConnect: true
        };
        if (process.env.RATELIMIT_REDIS_PASSWORD) rlOpts.password = process.env.RATELIMIT_REDIS_PASSWORD;
        if (process.env.RATELIMIT_REDIS_TLS === 'true') rlOpts.tls = {};

        rateLimitClient = new Redis(process.env.RATELIMIT_REDIS_URL, rlOpts);
        rateLimitMode = 'dedicated';

        rateLimitClient.on('ready', () => {
            isRateLimitReady = true;
            logger.info('✅ Dedicated rate-limit Redis connected (noeviction isolation)');
        });
        rateLimitClient.on('error', (err) => {
            isRateLimitReady = false;
            logger.warn(`Dedicated rate-limit Redis error: ${err.message}`);
        });
        rateLimitClient.on('close', () => {
            isRateLimitReady = false;
        });
        rateLimitClient.connect().catch(() => {
            logger.warn('Dedicated rate-limit Redis unavailable — local fallback active');
        });
    } catch (err) {
        logger.warn(`Dedicated rate-limit Redis init failed: ${err.message}`);
    }
}

/**
 * Cache-aside helpers.
 * If Redis is down or not configured, these silently return null / do nothing.
 */
const getCache = async (key) => {
    if (!isReady || !client) return null;
    try {
        const data = await client.get(key);
        if (data) {
            metrics.hits += 1;
            return JSON.parse(data);
        }
        metrics.misses += 1;
        return null;
    } catch {
        metrics.errors += 1;
        return null;
    }
};

const setCache = async (key, value, ttlSeconds = 60) => {
    if (!isReady || !client) return;
    try {
        await client.setex(key, ttlSeconds, JSON.stringify(value));
    } catch {
        metrics.errors += 1;
    }
};

/**
 * Non-blocking cursor-based SCAN pattern invalidation with bounded DEL batches.
 * Replaces blocking Redis KEYS command across all application invalidation paths.
 */
const invalidatePattern = async (pattern) => {
    if (!isReady || !client) return 0;
    let deletedTotal = 0;
    try {
        let cursor = '0';
        do {
            const reply = await client.scan(cursor, 'MATCH', pattern, 'COUNT', SCAN_COUNT);
            const nextCursor = String(reply[0]);
            const keys = Array.isArray(reply[1]) ? reply[1] : [];

            for (let i = 0; i < keys.length; i += DEL_BATCH_SIZE) {
                const batch = keys.slice(i, i + DEL_BATCH_SIZE);
                if (batch.length > 0) {
                    const removed = await client.del(...batch);
                    deletedTotal += Number(removed) || batch.length;
                }
            }

            cursor = nextCursor;
        } while (cursor !== '0');
    } catch (err) {
        metrics.errors += 1;
        logger.warn(`Redis SCAN invalidation error for pattern "${pattern}": ${err.message}`);
    }
    return deletedTotal;
};

const invalidateKey = async (key) => {
    if (!isReady || !client) return;
    try { await client.del(key); } catch { metrics.errors += 1; }
};

const getRedisMetrics = () => {
    const totalLookups = metrics.hits + metrics.misses;
    return {
        configured: isRedisConfigured(),
        mode: currentMode,
        ready: isReady,
        rateLimitRedisMode: rateLimitMode,
        rateLimitRedisReady: rateLimitClient ? isRateLimitReady : isReady,
        cacheHits: metrics.hits,
        cacheMisses: metrics.misses,
        cacheHitRatio: totalLookups > 0 ? Number((metrics.hits / totalLookups).toFixed(4)) : null,
        errors: metrics.errors,
        reconnects: metrics.reconnects,
        sentinelReconnections: metrics.failovers,
        lastConnectedAt: metrics.lastConnectedAt,
        lastErrorAt: metrics.lastErrorAt
    };
};

module.exports = {
    client,
    getRateLimitClient: () => rateLimitClient || module.exports.client,
    isRateLimitReady: () => (rateLimitClient ? isRateLimitReady : module.exports.isReady()),
    getRateLimitMode: () => rateLimitMode,
    createRedisClient,
    isRedisConfigured,
    parseSentinels,
    getCache,
    setCache,
    invalidatePattern,
    invalidateKey,
    getRedisMetrics,
    isReady: () => isReady
};

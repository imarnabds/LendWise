/**
 * Protected Internal Operational Metrics Route (Phase H-05).
 *
 * SECURITY:
 *  - Fail-closed: if INTERNAL_METRICS_KEY is unset (or < 16 chars), returns 404 (disabled).
 *  - Requires exact timing-safe match via `X-Internal-Metrics-Key` header (never query string).
 *  - Never exposes PII, user IDs, emails, phone numbers, JWTs, or database URIs.
 *  - Reverse proxy MUST also block `/api/internal/` from public internet traffic.
 */

const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const mongoose = require('mongoose');
const redisConfig = require('../config/redis');
const { getRateLimitStoreMetrics } = require('../middleware/redisRateLimitStore');
const { getProcessMetrics } = require('../middleware/metrics');
const { getSocketAdapterStatus, getConnectedSocketCount } = require('../socket/socketServer');

const router = express.Router();

let cachedMongoStatus = null;
let cachedMongoAt = 0;

const getMongoReplicaStatus = async () => {
    const now = Date.now();
    if (cachedMongoStatus && now - cachedMongoAt < 5000) {
        return cachedMongoStatus;
    }

    const base = {
        readyState: mongoose.connection.readyState,
        state: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        setName: null,
        isWritablePrimary: null,
        hostCount: null
    };

    if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
        try {
            const hello = await mongoose.connection.db.admin().command({ hello: 1 });
            base.setName = hello.setName || null;
            base.isWritablePrimary = Boolean(hello.isWritablePrimary);
            base.hostCount = Array.isArray(hello.hosts) ? hello.hosts.length : null;
        } catch {
            base.state = 'error';
        }
    }

    cachedMongoStatus = base;
    cachedMongoAt = now;
    return base;
};

const requireInternalMetricsKey = (req, res, next) => {
    const expected = process.env.INTERNAL_METRICS_KEY;
    if (!expected || typeof expected !== 'string' || expected.trim().length < 16) {
        return res.status(404).json({ success: false, message: 'Not found' });
    }

    const provided = req.get('X-Internal-Metrics-Key');
    if (!provided || typeof provided !== 'string') {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const a = Buffer.from(provided, 'utf8');
    const b = Buffer.from(expected.trim(), 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    return next();
};

router.get('/metrics', requireInternalMetricsKey, async (req, res) => {
    const pkg = require('../package.json');
    const rateLimits = getRateLimitStoreMetrics();
    const rateLimitDegraded = rateLimits.some((s) => s.degraded);
    const mongo = await getMongoReplicaStatus();
    const redis = redisConfig.getRedisMetrics();
    const proc = getProcessMetrics();

    res.setHeader('Cache-Control', 'no-store');
    res.json({
        instanceId: process.env.INSTANCE_ID || 'ira-node-1',
        version: pkg.version,
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        alerts: {
            rateLimitDegraded,
            mongoDisconnected: mongo.readyState !== 1,
            redisDisconnected: redis.configured && !redis.ready
        },
        mongo,
        redis,
        rateLimits,
        sockets: {
            adapter: getSocketAdapterStatus(),
            connectedClients: getConnectedSocketCount()
        },
        ...proc
    });
});

const readBackupLastSuccess = () => {
    const statusFile = process.env.BACKUP_STATUS_FILE;
    if (!statusFile || typeof statusFile !== 'string') return null;
    try {
        if (!fs.existsSync(statusFile)) return null;
        const raw = fs.readFileSync(statusFile, 'utf8').trim();
        const match = raw.match(/ira_backup_last_success_timestamp_seconds(?:\{scope="([^"]+)"\})?\s+(\d+(?:\.\d+)?)/);
        if (match) {
            const val = Number(match[2]);
            if (!Number.isFinite(val) || val <= 0) return null;
            const scope = match[1] ? match[1].replace(/[^a-zA-Z0-9_-]/g, '_') : null;
            return { timestamp: Math.floor(val), scope };
        }
        const parsed = JSON.parse(raw);
        const ts = Number(parsed?.lastSuccessTimestampSeconds);
        if (!Number.isFinite(ts) || ts <= 0) return null;
        const scope = parsed?.scope ? String(parsed.scope).replace(/[^a-zA-Z0-9_-]/g, '_') : null;
        return { timestamp: Math.floor(ts), scope };
    } catch {
        return null;
    }
};

// Prometheus text exposition format (same timing-safe auth, zero PII, zero extra dependencies)
router.get('/metrics/prom', requireInternalMetricsKey, async (req, res) => {
    const inst = (process.env.INSTANCE_ID || 'ira-node-1').replace(/[^a-zA-Z0-9_-]/g, '_');
    const rateLimits = getRateLimitStoreMetrics();
    const rateLimitDegraded = rateLimits.some((s) => s.degraded) ? 1 : 0;
    const rlActivations = rateLimits.reduce((s, x) => s + (x.fallbackActivations || 0), 0);
    const rlRecoveries = rateLimits.reduce((s, x) => s + (x.recoveries || 0), 0);
    const mongo = await getMongoReplicaStatus();
    const redis = redisConfig.getRedisMetrics();
    const proc = getProcessMetrics();
    const backupLastSuccess = readBackupLastSuccess();

    const lines = [
        '# HELP ira_up Instance availability (1=up)',
        '# TYPE ira_up gauge',
        `ira_up{instance="${inst}"} 1`,
        '# HELP ira_mongo_connected MongoDB connection ready (1=connected)',
        '# TYPE ira_mongo_connected gauge',
        `ira_mongo_connected{instance="${inst}"} ${mongo.readyState === 1 ? 1 : 0}`,
        '# HELP ira_mongo_is_primary Whether connected MongoDB node is writable primary',
        '# TYPE ira_mongo_is_primary gauge',
        `ira_mongo_is_primary{instance="${inst}"} ${mongo.isWritablePrimary ? 1 : 0}`,
        '# HELP ira_redis_ready Cache/adapter Redis readiness (1=ready)',
        '# TYPE ira_redis_ready gauge',
        `ira_redis_ready{instance="${inst}"} ${redis.ready ? 1 : 0}`,
        '# HELP ira_ratelimit_redis_ready Dedicated or shared rate-limit Redis readiness',
        '# TYPE ira_ratelimit_redis_ready gauge',
        `ira_ratelimit_redis_ready{instance="${inst}",mode="${redis.rateLimitRedisMode}"} ${redis.rateLimitRedisReady ? 1 : 0}`,
        '# HELP ira_ratelimit_degraded Whether any rate-limit store is in local-memory degraded mode',
        '# TYPE ira_ratelimit_degraded gauge',
        `ira_ratelimit_degraded{instance="${inst}"} ${rateLimitDegraded}`,
        '# HELP ira_ratelimit_fallback_activations_total Cumulative degraded-mode activations',
        '# TYPE ira_ratelimit_fallback_activations_total counter',
        `ira_ratelimit_fallback_activations_total{instance="${inst}"} ${rlActivations}`,
        '# HELP ira_ratelimit_recoveries_total Cumulative recoveries back to Redis',
        '# TYPE ira_ratelimit_recoveries_total counter',
        `ira_ratelimit_recoveries_total{instance="${inst}"} ${rlRecoveries}`,
        '# HELP ira_socket_connected_clients Active Socket.IO client connections',
        '# TYPE ira_socket_connected_clients gauge',
        `ira_socket_connected_clients{instance="${inst}",adapter="${getSocketAdapterStatus()}"} ${getConnectedSocketCount()}`,
        '# HELP ira_http_requests_total Total HTTP requests served',
        '# TYPE ira_http_requests_total counter',
        `ira_http_requests_total{instance="${inst}"} ${proc.http.totalRequests}`,
        '# HELP ira_http_errors_5xx_total Total HTTP 5xx responses',
        '# TYPE ira_http_errors_5xx_total counter',
        `ira_http_errors_5xx_total{instance="${inst}"} ${proc.http.serverErrors5xx}`,
        '# HELP ira_http_latency_p95_ms Rolling HTTP p95 latency in milliseconds',
        '# TYPE ira_http_latency_p95_ms gauge',
        `ira_http_latency_p95_ms{instance="${inst}"} ${proc.http.latencyMs.p95}`,
        '# HELP ira_transaction_failures_total Aborted MongoDB payment transactions',
        '# TYPE ira_transaction_failures_total counter',
        `ira_transaction_failures_total{instance="${inst}"} ${proc.financialOps.transactionFailures}`,
        '# HELP ira_payment_errors_total Failed payment processing attempts',
        '# TYPE ira_payment_errors_total counter',
        `ira_payment_errors_total{instance="${inst}"} ${proc.financialOps.paymentErrors}`,
        '# HELP ira_event_loop_delay_p95_ms Node.js event-loop delay p95 in ms',
        '# TYPE ira_event_loop_delay_p95_ms gauge',
        `ira_event_loop_delay_p95_ms{instance="${inst}"} ${proc.eventLoop.p95Ms}`,
        '# HELP ira_memory_rss_mb Process resident set size in MiB',
        '# TYPE ira_memory_rss_mb gauge',
        `ira_memory_rss_mb{instance="${inst}"} ${proc.memory.rssMB}`
    ];

    // Only emit backup freshness timestamp when a real verified backup status file exists.
    // Never invent synthetic success timestamps — absence triggers IRABackupMissed / stale alert checks.
    if (backupLastSuccess !== null) {
        const label = backupLastSuccess.scope ? `{scope="${backupLastSuccess.scope}"}` : '';
        lines.push(
            '# HELP ira_backup_last_success_timestamp_seconds Unix epoch timestamp of last verified encrypted backup',
            '# TYPE ira_backup_last_success_timestamp_seconds gauge',
            `ira_backup_last_success_timestamp_seconds${label} ${backupLastSuccess.timestamp}`
        );
    }

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
    res.send(lines.join('\n') + '\n');
});

module.exports = router;

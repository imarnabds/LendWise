/**
 * Phase H-06 — Prometheus Exposition Endpoint & Dedicated Rate-Limit Redis Tests
 */
const express = require('express');
const request = require('supertest');
const internalRoutes = require('../routes/internal');
const { getRateLimitMode, getRedisMetrics } = require('../config/redis');

const app = express();
app.use('/api/internal', internalRoutes);

describe('Phase H-06 — Prometheus Exposition & Redis Isolation Helpers', () => {
    const origKey = process.env.INTERNAL_METRICS_KEY;

    afterEach(() => {
        if (origKey === undefined) delete process.env.INTERNAL_METRICS_KEY;
        else process.env.INTERNAL_METRICS_KEY = origKey;
    });

    it('1. /api/internal/metrics/prom fails closed (404 unset, 401 wrong key)', async () => {
        delete process.env.INTERNAL_METRICS_KEY;
        expect((await request(app).get('/api/internal/metrics/prom')).status).toBe(404);

        process.env.INTERNAL_METRICS_KEY = 'ira-h06-prom-test-secret-key-12345';
        expect((await request(app).get('/api/internal/metrics/prom')).status).toBe(401);
        expect((await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', 'wrong')).status).toBe(401);
    });

    it('2. /api/internal/metrics/prom returns valid Prometheus exposition format with zero secrets/PII', async () => {
        process.env.INTERNAL_METRICS_KEY = 'ira-h06-prom-test-secret-key-12345';
        const res = await request(app)
            .get('/api/internal/metrics/prom')
            .set('X-Internal-Metrics-Key', 'ira-h06-prom-test-secret-key-12345');

        expect(res.status).toBe(200);
        expect(res.headers['content-type']).toContain('text/plain');
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.text).toContain('# TYPE ira_up gauge');
        expect(res.text).toContain('ira_ratelimit_degraded');
        expect(res.text).toContain('ira_ratelimit_redis_ready');
        expect(res.text).toContain('ira_mongo_is_primary');
        expect(res.text).toContain('ira_transaction_failures_total');
        expect(res.text).toContain('ira_event_loop_delay_p95_ms');
        expect(res.text).not.toContain('ira-h06-prom-test-secret-key-12345');
        expect(res.text).not.toContain('mongodb://');
    });

    it('3. Redis metrics include rateLimitRedisMode (shared fallback when RATELIMIT_REDIS_URL unset)', () => {
        expect(['shared', 'dedicated']).toContain(getRateLimitMode());
        const m = getRedisMetrics();
        expect(m).toHaveProperty('rateLimitRedisMode');
        expect(m).toHaveProperty('rateLimitRedisReady');
    });
});

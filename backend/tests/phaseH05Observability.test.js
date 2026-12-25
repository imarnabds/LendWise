/**
 * Phase H-05 — Protected Internal Observability Metrics & Redis Sentinel Parser Tests
 */

const express = require('express');
const request = require('supertest');
const internalRoutes = require('../routes/internal');
const { parseSentinels, getRedisMetrics } = require('../config/redis');
const { requestMetricsMiddleware, getProcessMetrics } = require('../middleware/metrics');

const createMetricsApp = () => {
    const app = express();
    app.use(requestMetricsMiddleware);
    app.use('/api/internal', internalRoutes);
    app.get('/api/health', (req, res) => res.json({ status: 'healthy' }));
    return app;
};

describe('Phase H-05 — Internal Observability & Sentinel Parsing', () => {
    const origKey = process.env.INTERNAL_METRICS_KEY;
    let app;

    beforeEach(() => {
        app = createMetricsApp();
    });

    afterEach(() => {
        if (origKey === undefined) delete process.env.INTERNAL_METRICS_KEY;
        else process.env.INTERNAL_METRICS_KEY = origKey;
    });

    it('1. Fails closed with 404 when INTERNAL_METRICS_KEY is unset or too short', async () => {
        delete process.env.INTERNAL_METRICS_KEY;
        expect((await request(app).get('/api/internal/metrics')).status).toBe(404);

        process.env.INTERNAL_METRICS_KEY = 'short-key';
        expect((await request(app).get('/api/internal/metrics').set('X-Internal-Metrics-Key', 'short-key')).status).toBe(404);
    });

    it('2. Rejects missing or wrong X-Internal-Metrics-Key with 401 (query-string key ignored)', async () => {
        process.env.INTERNAL_METRICS_KEY = 'ira-h05-test-metrics-secret-key-2026';

        expect((await request(app).get('/api/internal/metrics')).status).toBe(401);
        expect((await request(app).get('/api/internal/metrics').set('X-Internal-Metrics-Key', 'wrong-key')).status).toBe(401);
        expect((await request(app).get('/api/internal/metrics?key=ira-h05-test-metrics-secret-key-2026')).status).toBe(401);
    });

    it('3. Returns complete PII-free operational payload when authenticated', async () => {
        process.env.INTERNAL_METRICS_KEY = 'ira-h05-test-metrics-secret-key-2026';
        await request(app).get('/api/health');

        const res = await request(app)
            .get('/api/internal/metrics')
            .set('X-Internal-Metrics-Key', 'ira-h05-test-metrics-secret-key-2026');

        expect(res.status).toBe(200);
        expect(res.headers['cache-control']).toBe('no-store');
        expect(res.body).toHaveProperty('instanceId');
        expect(res.body).toHaveProperty('alerts.rateLimitDegraded');
        expect(res.body).toHaveProperty('mongo.readyState');
        expect(res.body).toHaveProperty('redis.mode');
        expect(res.body).toHaveProperty('rateLimits');
        expect(Array.isArray(res.body.rateLimits)).toBe(true);
        expect(res.body).toHaveProperty('sockets.adapter');
        expect(res.body).toHaveProperty('sockets.connectedClients');
        expect(res.body).toHaveProperty('http.latencyMs.p95');
        expect(res.body).toHaveProperty('financialOps.transactionFailures');
        expect(res.body).toHaveProperty('financialOps.paymentErrors');
        expect(res.body).toHaveProperty('eventLoop.utilization');
        expect(res.body).toHaveProperty('memory.rssMB');
        expect(res.body).toHaveProperty('cpu.userMs');

        // Confirm zero secrets / URIs leaked
        const raw = JSON.stringify(res.body);
        expect(raw).not.toContain('ira-h05-test-metrics-secret-key-2026');
        expect(raw).not.toContain('mongodb://');
        expect(raw).not.toContain('redis://');
    });

    it('4. Public /api/health remains minimal and does not expose rate-limit or infra internals', async () => {
        const res = await request(app).get('/api/health');
        expect(res.status).toBe(200);
        expect(res.body).not.toHaveProperty('rateLimits');
        expect(res.body).not.toHaveProperty('financialOps');
        expect(res.body).not.toHaveProperty('eventLoop');
    });

    it('5. parseSentinels parses host:port lists accurately and applies default port 26379', () => {
        expect(parseSentinels('')).toEqual([]);
        expect(parseSentinels('s1:26379, s2:26380, s3')).toEqual([
            { host: 's1', port: 26379 },
            { host: 's2', port: 26380 },
            { host: 's3', port: 26379 }
        ]);
    });

    it('6. getRedisMetrics and getProcessMetrics return safe structured snapshots', () => {
        const rm = getRedisMetrics();
        expect(rm).toHaveProperty('mode');
        expect(rm).toHaveProperty('cacheHits');
        expect(rm).toHaveProperty('cacheMisses');
        expect(rm).toHaveProperty('reconnects');

        const pm = getProcessMetrics();
        expect(pm.http.totalRequests).toBeGreaterThanOrEqual(0);
    });
});

/**
 * Phase H-10 — Backup Freshness Scope Label & Internal Metrics Parsing Test
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');
const request = require('supertest');
const internalRoutes = require('../routes/internal');

describe('Phase H-10 — Backup Freshness Scope Label', () => {
    const app = express();
    app.use('/api/internal', internalRoutes);
    const KEY = 'ira-h10-metrics-test-key-32chars-ok';
    let tmpStatus;

    beforeAll(() => {
        process.env.INTERNAL_METRICS_KEY = KEY;
        tmpStatus = path.join(os.tmpdir(), `ira-h10-scope-${Date.now()}.prom`);
    });

    afterEach(() => {
        delete process.env.BACKUP_STATUS_FILE;
        if (fs.existsSync(tmpStatus)) fs.unlinkSync(tmpStatus);
    });

    afterAll(() => {
        delete process.env.INTERNAL_METRICS_KEY;
    });

    test('preserves scope="offsite_verified" and scope="local_only" labels accurately', async () => {
        fs.writeFileSync(tmpStatus, 'ira_backup_last_success_timestamp_seconds{scope="offsite_verified"} 1766388000\n');
        process.env.BACKUP_STATUS_FILE = tmpStatus;

        const r1 = await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', KEY);
        expect(r1.status).toBe(200);
        expect(r1.text).toContain('ira_backup_last_success_timestamp_seconds{scope="offsite_verified"} 1766388000');

        fs.writeFileSync(tmpStatus, 'ira_backup_last_success_timestamp_seconds{scope="local_only"} 1766388123\n');
        const r2 = await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', KEY);
        expect(r2.status).toBe(200);
        expect(r2.text).toContain('ira_backup_last_success_timestamp_seconds{scope="local_only"} 1766388123');
    });

    test('remains compatible with legacy unlabeled timestamp line', async () => {
        fs.writeFileSync(tmpStatus, 'ira_backup_last_success_timestamp_seconds 1766388222\n');
        process.env.BACKUP_STATUS_FILE = tmpStatus;
        const r = await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', KEY);
        expect(r.status).toBe(200);
        expect(r.text).toContain('ira_backup_last_success_timestamp_seconds 1766388222');
    });
});

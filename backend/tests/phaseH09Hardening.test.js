/**
 * Phase H-09 — Release Blocker Closure Tests
 *
 * Covers:
 *  1. 5xx log PII redaction (email, phone, mobileOrEmail, nested, arrays, mixed-case, inline strings, circular refs).
 *  2. Strict backup crypto policy (independent MAC key, >= 32B keys, reject identical keys, explicit versioned keyId).
 *  3. Backup freshness Prometheus metric (omitted when unset/missing, emitted privately when valid, auth protected).
 *  4. Deterministic payment error precedence (DB election 503 beats TransientTransactionError 409).
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const request = require('supertest');

const { redactSensitive } = require('../config/security');
const errorHandler = require('../middleware/errorHandler');
const internalRoutes = require('../routes/internal');
const backupCrypto = require('../../infra/scripts/backup_crypto');

const makeMockRes = () => {
    const headers = {};
    let statusCode = 200;
    let body = null;
    return {
        headers,
        setHeader: (k, v) => { headers[k] = v; },
        status: (code) => { statusCode = code; return { json: (obj) => { body = obj; } }; },
        getStatus: () => statusCode,
        getBody: () => body
    };
};

describe('Phase H-09 — PII Log Redaction', () => {
    test('redacts email, phone, mobileOrEmail, nested objects, arrays, mixed case & inline strings while preserving diagnostics', () => {
        const circular = { label: 'self' };
        circular.self = circular;

        const payload = {
            email: 'alice.synthetic@example.com',
            PHONE: '+91 98765 43210',
            MobileOrEmail: 'bob.synthetic@example.com',
            password: 'SuperSecretPassword!1',
            idToken: 'eyJhbGciOiJSUzI1NiJ9.fake.sig',
            otp: '482910',
            profile: {
                contactEmail: 'nested.user@example.com',
                borrowerPhone: '9123456789'
            },
            contacts: [
                { email: 'arr1@example.com', note: 'Call +919988776655 soon' },
                'raw string user@domain.org and 9876543210'
            ],
            errorDetail: 'Failed lookup for serialized.user@example.com phone 9012345678',
            circular,
            statusCode: 500,
            errorCode: 'INTERNAL_ERROR',
            method: 'POST',
            path: '/api/payments'
        };

        const out = redactSensitive(payload);
        const serialized = JSON.stringify(out);

        for (const forbidden of [
            'alice.synthetic@example.com',
            '98765',
            '43210',
            'bob.synthetic@example.com',
            'SuperSecretPassword!1',
            'eyJhbGciOiJSUzI1NiJ9',
            '482910',
            'nested.user@example.com',
            '9123456789',
            'arr1@example.com',
            '9988776655',
            'user@domain.org',
            '9876543210',
            'serialized.user@example.com',
            '9012345678'
        ]) {
            expect(serialized).not.toContain(forbidden);
        }

        expect(out.statusCode).toBe(500);
        expect(out.errorCode).toBe('INTERNAL_ERROR');
        expect(out.method).toBe('POST');
        expect(out.path).toBe('/api/payments');
        expect(out.circular.self).toBe('[CIRCULAR]');
    });
});

describe('Phase H-09 — Strict Backup Crypto Policy', () => {
    let tmpDir;
    let encKey32;
    let macKey32;
    let shortKey16;
    let plainFile;
    let encFile;

    beforeAll(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ira-h09-policy-'));
        encKey32 = path.join(tmpDir, 'enc32.key');
        macKey32 = path.join(tmpDir, 'mac32.key');
        shortKey16 = path.join(tmpDir, 'short16.key');
        plainFile = path.join(tmpDir, 'plain.gz');
        encFile = path.join(tmpDir, 'out.gz.enc');

        fs.writeFileSync(encKey32, crypto.randomBytes(32).toString('hex'));
        fs.writeFileSync(macKey32, crypto.randomBytes(32).toString('hex'));
        fs.writeFileSync(shortKey16, crypto.randomBytes(16).toString('hex'));
        fs.writeFileSync(plainFile, Buffer.from('IRA-H09-POLICY-PAYLOAD'));
    });

    afterAll(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    test('rejects missing MAC key, short keys, identical keys, and default/placeholder keyId in strict mode', () => {
        expect(() => backupCrypto.encryptFile({
            inFile: plainFile, outFile: encFile, keyFile: encKey32, keyId: 'kms-2026-q4', strict: true
        })).toThrow(/independent --mac-key-file/);

        expect(() => backupCrypto.encryptFile({
            inFile: plainFile, outFile: encFile, keyFile: shortKey16, macKeyFile: macKey32, keyId: 'kms-2026-q4', strict: true
        })).toThrow(/at least 32 random bytes/);

        expect(() => backupCrypto.encryptFile({
            inFile: plainFile, outFile: encFile, keyFile: encKey32, macKeyFile: shortKey16, keyId: 'kms-2026-q4', strict: true
        })).toThrow(/at least 32 random bytes/);

        expect(() => backupCrypto.encryptFile({
            inFile: plainFile, outFile: encFile, keyFile: encKey32, macKeyFile: encKey32, keyId: 'kms-2026-q4', strict: true
        })).toThrow(/strictly independent/);

        for (const badId of ['', 'default', 'test', 'dev', 'local', 'changeme', 'placeholder']) {
            expect(() => backupCrypto.encryptFile({
                inFile: plainFile, outFile: encFile, keyFile: encKey32, macKeyFile: macKey32, keyId: badId, strict: true
            })).toThrow(/non-default versioned --key-id/);
        }
    });

    test('accepts distinct 32-byte keys with explicit versioned keyId in strict mode', () => {
        const res = backupCrypto.encryptFile({
            inFile: plainFile, outFile: encFile, keyFile: encKey32, macKeyFile: macKey32, keyId: 'kms-2026-q4', strict: true
        });
        expect(res.strictPolicy).toBe(true);
        expect(res.hmacEnabled).toBe(true);
        expect(res.keyId).toBe('kms-2026-q4');

        const verified = backupCrypto.decryptOrVerify({
            inFile: encFile, keyFile: encKey32, macKeyFile: macKey32, verifyOnly: true
        });
        expect(verified.ok).toBe(true);
        expect(verified.hmacVerified).toBe(true);
    });
});

describe('Phase H-09 — Backup Freshness Prometheus Metric', () => {
    const app = express();
    app.use('/api/internal', internalRoutes);
    const KEY = 'ira-h09-unit-metrics-key-32-chars-ok';
    let tmpStatus;

    beforeAll(() => {
        process.env.INTERNAL_METRICS_KEY = KEY;
        tmpStatus = path.join(os.tmpdir(), `ira-h09-bkp-${Date.now()}.prom`);
    });

    afterEach(() => {
        delete process.env.BACKUP_STATUS_FILE;
        if (fs.existsSync(tmpStatus)) fs.unlinkSync(tmpStatus);
    });

    afterAll(() => {
        delete process.env.INTERNAL_METRICS_KEY;
    });

    test('omits backup freshness metric when status file is unset or missing (never invents synthetic success)', async () => {
        const res1 = await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', KEY);
        expect(res1.status).toBe(200);
        expect(res1.text).not.toContain('ira_backup_last_success_timestamp_seconds');

        process.env.BACKUP_STATUS_FILE = tmpStatus; // missing file
        const res2 = await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', KEY);
        expect(res2.status).toBe(200);
        expect(res2.text).not.toContain('ira_backup_last_success_timestamp_seconds');
    });

    test('emits exact backup freshness timestamp privately when status file is valid and rejects unauthenticated scrapes', async () => {
        const ts = 1766384400;
        fs.writeFileSync(tmpStatus, `ira_backup_last_success_timestamp_seconds ${ts}\n`);
        process.env.BACKUP_STATUS_FILE = tmpStatus;

        const unauth = await request(app).get('/api/internal/metrics/prom');
        expect(unauth.status).toBe(401);

        const ok = await request(app).get('/api/internal/metrics/prom').set('X-Internal-Metrics-Key', KEY);
        expect(ok.status).toBe(200);
        expect(ok.text).toContain(`ira_backup_last_success_timestamp_seconds ${ts}`);
    });
});

describe('Phase H-09 — Deterministic Payment Error Classification Precedence', () => {
    const req = { method: 'POST', originalUrl: '/api/payments', body: { amount: 100 }, user: { id: 'u1' } };

    test('DB election code 10107 beats TransientTransactionError label -> returns 503 DB_ELECTION_UNAVAILABLE', () => {
        const res = makeMockRes();
        const combined = Object.assign(new Error('not primary'), {
            code: 10107,
            hasErrorLabel: (l) => l === 'TransientTransactionError'
        });
        errorHandler(combined, req, res, () => {});
        expect(res.getStatus()).toBe(503);
        expect(res.headers['Retry-After']).toBe('2');
        expect(res.getBody()).toMatchObject({
            errorCode: 'DB_ELECTION_UNAVAILABLE',
            retryable: true
        });
    });

    test('pure WriteConflict (112) without DB-unavailable signal returns 409 TRANSACTION_CONFLICT', () => {
        const res = makeMockRes();
        const conflict = Object.assign(new Error('write conflict'), {
            code: 112,
            hasErrorLabel: (l) => l === 'TransientTransactionError'
        });
        errorHandler(conflict, req, res, () => {});
        expect(res.getStatus()).toBe(409);
        expect(res.headers['Retry-After']).toBe('2');
        expect(res.getBody()).toMatchObject({
            errorCode: 'TRANSACTION_CONFLICT',
            retryable: true
        });
    });
});

/**
 * Phase H-07 Resilience, Cryptographic Backup & Payment Failover Tests.
 *
 * Covers:
 *  1. AES-256-GCM authenticated backup encryption + Encrypt-then-MAC HMAC verification
 *     (round-trip, wrong key, 1-byte tamper, AAD tamper, truncated file, invalid tag,
 *     wrong MAC key, replaced archive+SHA256 rejected by HMAC, cleanup on error).
 *  2. Payment error classification (VALIDATION_ERROR, INSUFFICIENT_BALANCE,
 *     IDEMPOTENCY_CONFLICT, TRANSACTION_CONFLICT, DB_ELECTION_UNAVAILABLE, Retry-After).
 *  3. Redis rate-limit isolation, degraded fallback, recovery & zero-PII logging.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const backupCrypto = require('../../infra/scripts/backup_crypto');
const errorHandler = require('../middleware/errorHandler');
const { RedisRateLimitStore } = require('../middleware/redisRateLimitStore');
const logger = require('../utils/logger');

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

describe('Phase H-07 — AES-256-GCM Backup Encryption & Integrity', () => {
    let tmpDir;
    let encKeyFile;
    let wrongKeyFile;
    let macKeyFile;
    let wrongMacKeyFile;
    let plainFile;
    let encFile;
    let decFile;

    beforeAll(() => {
        tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ira-h07-crypto-'));
        encKeyFile = path.join(tmpDir, 'enc.key');
        wrongKeyFile = path.join(tmpDir, 'wrong.key');
        macKeyFile = path.join(tmpDir, 'mac.key');
        wrongMacKeyFile = path.join(tmpDir, 'wrong-mac.key');
        plainFile = path.join(tmpDir, 'sample.archive.gz');
        encFile = path.join(tmpDir, 'sample.archive.gz.enc');
        decFile = path.join(tmpDir, 'sample.restored.archive.gz');

        fs.writeFileSync(encKeyFile, crypto.randomBytes(32).toString('hex'));
        fs.writeFileSync(wrongKeyFile, crypto.randomBytes(32).toString('hex'));
        fs.writeFileSync(macKeyFile, crypto.randomBytes(32).toString('hex'));
        fs.writeFileSync(wrongMacKeyFile, crypto.randomBytes(32).toString('hex'));
        fs.writeFileSync(plainFile, Buffer.from('IRA-SYNTHETIC-ARCHIVE-PAYLOAD-' + 'X'.repeat(2048)));
    });

    afterAll(() => {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    });

    afterEach(() => {
        if (fs.existsSync(decFile)) fs.unlinkSync(decFile);
    });

    test('1. AES-256-GCM encrypt/decrypt round-trip with keyId + SHA-256 + HMAC-SHA256 succeeds', () => {
        const encRes = backupCrypto.encryptFile({
            inFile: plainFile,
            outFile: encFile,
            keyFile: encKeyFile,
            keyId: 'kms-test-2026',
            macKeyFile
        });
        expect(encRes.algorithm).toBe('aes-256-gcm');
        expect(encRes.hmacEnabled).toBe(true);
        expect(encRes.keyId).toBe('kms-test-2026');

        const meta = backupCrypto.inspectEnvelope({ inFile: encFile });
        expect(meta.keyId).toBe('kms-test-2026');
        expect(meta.saltBytes).toBe(32);
        expect(meta.nonceBytes).toBe(12);
        expect(meta.authTagBytes).toBe(16);

        const decRes = backupCrypto.decryptOrVerify({
            inFile: encFile,
            outFile: decFile,
            keyFile: encKeyFile,
            macKeyFile,
            verifyOnly: false
        });
        expect(decRes.ok).toBe(true);
        expect(decRes.hmacVerified).toBe(true);
        expect(decRes.sha256Verified).toBe(true);
        expect(fs.readFileSync(decFile).equals(fs.readFileSync(plainFile))).toBe(true);
    });

    test('2. Incorrect encryption key is rejected and leaves no plaintext output', () => {
        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: encFile,
                outFile: decFile,
                keyFile: wrongKeyFile,
                macKeyFile,
                verifyOnly: false
            })
        ).toThrow(/Authenticated decryption failed/);
        expect(fs.existsSync(decFile)).toBe(false);
    });

    test('3. One-byte ciphertext modification is detected (even without MAC file)', () => {
        const tampered = path.join(tmpDir, 'tampered_ct.enc');
        const buf = Buffer.from(fs.readFileSync(encFile));
        buf[buf.length - 5] ^= 0xff;
        fs.writeFileSync(tampered, buf);
        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: tampered,
                outFile: decFile,
                keyFile: encKeyFile,
                verifyOnly: false
            })
        ).toThrow(/Authenticated decryption failed/);
        expect(fs.existsSync(decFile)).toBe(false);
    });

    test('4. Truncated archive is rejected immediately', () => {
        const truncated = path.join(tmpDir, 'truncated.enc');
        fs.writeFileSync(truncated, fs.readFileSync(encFile).subarray(0, 20));
        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: truncated,
                keyFile: encKeyFile,
                verifyOnly: true
            })
        ).toThrow(/Truncated/);
    });

    test('5. Invalid GCM authentication tag is rejected', () => {
        const badTag = path.join(tmpDir, 'badtag.enc');
        const buf = Buffer.from(fs.readFileSync(encFile));
        const meta = backupCrypto.inspectEnvelope({ inFile: encFile });
        const tagOffset = 6 + meta.keyId.length + 32 + 12;
        buf[tagOffset] ^= 0x01;
        fs.writeFileSync(badTag, buf);
        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: badTag,
                keyFile: encKeyFile,
                verifyOnly: true
            })
        ).toThrow(/Authenticated decryption failed/);
    });

    test('6. Replaced archive + forged SHA-256 is still rejected by independent HMAC-SHA256 key', () => {
        const swapped = path.join(tmpDir, 'swapped.enc');
        const buf = Buffer.from(fs.readFileSync(encFile));
        buf[buf.length - 10] ^= 0xaa;
        fs.writeFileSync(swapped, buf);
        const forgedSha = crypto.createHash('sha256').update(buf).digest('hex');
        fs.writeFileSync(`${swapped}.sha256`, `${forgedSha}  swapped.enc\n`);
        fs.copyFileSync(`${encFile}.hmac`, `${swapped}.hmac`);

        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: swapped,
                keyFile: encKeyFile,
                macKeyFile,
                verifyOnly: true
            })
        ).toThrow(/HMAC-SHA256 manifest authentication failed/);

        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: encFile,
                keyFile: encKeyFile,
                macKeyFile: wrongMacKeyFile,
                verifyOnly: true
            })
        ).toThrow(/HMAC-SHA256 manifest authentication failed/);
    });

    test('7. AAD header modification (keyId byte) is detected by GCM tag', () => {
        const aadTamper = path.join(tmpDir, 'aad.enc');
        const buf = Buffer.from(fs.readFileSync(encFile));
        buf[6] ^= 0x01; // first byte of keyId
        fs.writeFileSync(aadTamper, buf);
        expect(() =>
            backupCrypto.decryptOrVerify({
                inFile: aadTamper,
                keyFile: encKeyFile,
                verifyOnly: true
            })
        ).toThrow(/Authenticated decryption failed/);
    });
});

describe('Phase H-07 — Payment Failover Error Classification (errorHandler)', () => {
    const req = { method: 'POST', originalUrl: '/api/payments', body: { amount: 500 }, user: { id: 'u1' } };

    test('classifies MongoDB NotWritablePrimary (10107) and PrimarySteppedDown (189) as retryable 503', () => {
        for (const code of [10107, 189, 11600, 91]) {
            const res = makeMockRes();
            const err = Object.assign(new Error('not primary'), { code });
            errorHandler(err, req, res, () => {});
            expect(res.getStatus()).toBe(503);
            expect(res.headers['Retry-After']).toBe('2');
            expect(res.getBody()).toMatchObject({
                success: false,
                errorCode: 'DB_ELECTION_UNAVAILABLE',
                retryable: true
            });
        }
    });

    test('classifies UnknownTransactionCommitResult and MongoNetworkError as retryable 503', () => {
        const res1 = makeMockRes();
        const err1 = { message: 'commit unknown', hasErrorLabel: (l) => l === 'UnknownTransactionCommitResult' };
        errorHandler(err1, req, res1, () => {});
        expect(res1.getStatus()).toBe(503);
        expect(res1.getBody().errorCode).toBe('DB_ELECTION_UNAVAILABLE');
        expect(res1.getBody().retryable).toBe(true);

        const res2 = makeMockRes();
        const err2 = Object.assign(new Error('socket dropped'), { name: 'MongoNetworkError' });
        errorHandler(err2, req, res2, () => {});
        expect(res2.getStatus()).toBe(503);
        expect(res2.getBody().retryable).toBe(true);
    });

    test('classifies WriteConflict (112) as retryable 409 TRANSACTION_CONFLICT', () => {
        const res = makeMockRes();
        errorHandler(Object.assign(new Error('write conflict'), { code: 112 }), req, res, () => {});
        expect(res.getStatus()).toBe(409);
        expect(res.headers['Retry-After']).toBe('2');
        expect(res.getBody()).toMatchObject({
            errorCode: 'TRANSACTION_CONFLICT',
            retryable: true
        });
    });

    test('keeps INSUFFICIENT_BALANCE, IDEMPOTENCY_CONFLICT, and VALIDATION_ERROR non-retryable', () => {
        const balRes = makeMockRes();
        errorHandler(
            Object.assign(new Error('exceeds balance'), { statusCode: 400, errorCode: 'INSUFFICIENT_BALANCE', retryable: false }),
            req, balRes, () => {}
        );
        expect(balRes.getStatus()).toBe(400);
        expect(balRes.getBody().retryable).toBe(false);
        expect(balRes.headers['Retry-After']).toBeUndefined();

        const idemRes = makeMockRes();
        errorHandler(
            Object.assign(new Error('mismatch'), { statusCode: 409, errorCode: 'IDEMPOTENCY_CONFLICT', retryable: false }),
            req, idemRes, () => {}
        );
        expect(idemRes.getStatus()).toBe(409);
        expect(idemRes.getBody().retryable).toBe(false);

        const castRes = makeMockRes();
        errorHandler(Object.assign(new Error('bad id'), { name: 'CastError', value: 'xyz' }), req, castRes, () => {});
        expect(castRes.getStatus()).toBe(400);
        expect(castRes.getBody().errorCode).toBe('VALIDATION_ERROR');
        expect(castRes.getBody().retryable).toBe(false);
    });
});

describe('Phase H-07 — Dedicated Rate-Limit Redis Failure, Fallback & Zero-PII Alerting', () => {
    test('rate-limit store isolates failure to memory fallback, emits zero PII logs, and recovers cleanly', async () => {
        const warnSpy = jest.spyOn(logger, 'warn').mockImplementation(() => {});
        const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});

        const store = new RedisRateLimitStore({ prefix: 'rl:h07:', windowMs: 60000 });
        let healthy = true;
        const mockCli = {
            eval: jest.fn(async () => {
                if (!healthy) throw new Error('ECONNREFUSED secret.email@example.com');
                return [1, 60000];
            }),
            decr: jest.fn(async () => 0),
            del: jest.fn(async () => 1)
        };
        store._getBackend = () => ({ cli: mockCli, ready: healthy });

        // Normal op
        const r1 = await store.increment('acct:secret.email@example.com');
        expect(r1.totalHits).toBe(1);
        expect(store.getStatus().degraded).toBe(false);

        // Simulated dedicated rate-limit Redis failure
        healthy = false;
        const r2 = await store.increment('acct:secret.email@example.com');
        expect(r2.totalHits).toBe(1); // local memory fallback
        expect(store.getStatus().degraded).toBe(true);
        expect(store.getStatus().fallbackActivations).toBe(1);

        // Verify zero PII leaked into warning log
        expect(warnSpy).toHaveBeenCalledTimes(1);
        expect(warnSpy.mock.calls[0][0]).toContain('[RATE_LIMIT_DEGRADED]');
        expect(warnSpy.mock.calls[0][0]).not.toContain('secret.email@example.com');

        // Recovery
        healthy = true;
        const r3 = await store.increment('acct:secret.email@example.com');
        expect(r3.totalHits).toBe(1);
        expect(store.getStatus().degraded).toBe(false);
        expect(store.getStatus().recoveries).toBe(1);
        expect(infoSpy.mock.calls[0][0]).toContain('[RATE_LIMIT_RECOVERED]');

        warnSpy.mockRestore();
        infoSpy.mockRestore();
    });
});

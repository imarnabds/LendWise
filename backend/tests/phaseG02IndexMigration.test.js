/**
 * Phase G-02 — Workstream G02-03: Hardened Index Migration Script Safety Suite
 *
 * Tests all 12 required safety guarantees against pure policy validation and
 * a dedicated disposable database (`ira_g02_migration_test`). NEVER touches `microlend`.
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const {
    validateMigrationPolicy,
    runMigrationOnDb
} = require('../scripts/g01_safe_index_migration');

const DISPOSABLE_DB = 'ira_g02_migration_test';
let conn;
let testDb;

beforeAll(async () => {
    // Pass static os adapter so mongodb >=7.9 runs cleanly inside Jest 29 VM without --experimental-vm-modules
    conn = await mongoose.createConnection(`mongodb://127.0.0.1:27017/${DISPOSABLE_DB}`, {
        runtimeAdapters: { os: require('os') }
    }).asPromise();
    testDb = conn.db;
    await testDb.dropDatabase();
});

afterAll(async () => {
    if (testDb) await testDb.dropDatabase();
    if (conn) await conn.close();
});

beforeEach(async () => {
    await testDb.dropDatabase();
});

describe('G02-03 — Index Migration Script Safety Guards (All 12 Scenarios)', () => {
    const noopLog = () => {};

    it('1. Defaults to dry-run mode with zero index writes', async () => {
        const res = await runMigrationOnDb(testDb, { applyMode: false, logger: noopLog });
        expect(res.refused).toBe(false);
        expect(res.mode).toBe('DRY-RUN');
        expect(res.actions.every((a) => a.status === 'WOULD_CREATE')).toBe(true);
        const cols = await testDb.listCollections().toArray();
        expect(cols).toHaveLength(0);
    });

    it('2. Refuses --apply against protected database "microlend"', () => {
        const check = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'development',
            expectedTargetDb: 'microlend',
            connectedDbName: 'microlend',
            allowlist: ['microlend'],
            confirmNonProd: true
        });
        expect(check.allowed).toBe(false);
        expect(check.reason).toContain('protected database');
    });

    it('3. Refuses --apply when NODE_ENV=production', () => {
        const check = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'production',
            expectedTargetDb: DISPOSABLE_DB,
            connectedDbName: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true
        });
        expect(check.allowed).toBe(false);
        expect(check.reason).toContain('NODE_ENV=production');
    });

    it('4. Refuses --apply when allowlist is missing/empty', () => {
        const check = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'development',
            expectedTargetDb: DISPOSABLE_DB,
            connectedDbName: DISPOSABLE_DB,
            allowlist: [],
            confirmNonProd: true
        });
        expect(check.allowed).toBe(false);
        expect(check.reason).toContain('--allowlist');
    });

    it('5. Refuses --apply when target database is not in allowlist', () => {
        const check = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'development',
            expectedTargetDb: 'other_unapproved_db',
            connectedDbName: 'other_unapproved_db',
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true
        });
        expect(check.allowed).toBe(false);
        expect(check.reason).toContain('not present in --allowlist');
    });

    it('6. Refuses --apply when connected database mismatches expected --target-db (or missing)', () => {
        const mismatch = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'development',
            expectedTargetDb: 'expected_db',
            connectedDbName: DISPOSABLE_DB,
            allowlist: ['expected_db', DISPOSABLE_DB],
            confirmNonProd: true
        });
        expect(mismatch.allowed).toBe(false);
        expect(mismatch.reason).toContain('does not match');

        const missing = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'development',
            expectedTargetDb: DISPOSABLE_DB,
            connectedDbName: '',
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true
        });
        expect(missing.allowed).toBe(false);
        expect(missing.reason).toContain('missing or unknown');

        const noConfirm = validateMigrationPolicy({
            applyMode: true,
            nodeEnv: 'development',
            expectedTargetDb: DISPOSABLE_DB,
            connectedDbName: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: false
        });
        expect(noConfirm.allowed).toBe(false);
        expect(noConfirm.reason).toContain('--confirm-non-prod');
    });

    it('7. Blocks unique index creation when duplicate preflight finds duplicates', async () => {
        await testDb.collection('users').insertMany([
            { name: 'Dup1', phone: '9999990001', email: 'dup@ira.test', role: 'BORROWER' },
            { name: 'Dup2', phone: '9999990002', email: 'dup@ira.test', role: 'BORROWER' }
        ]);

        const res = await runMigrationOnDb(testDb, {
            applyMode: true,
            nodeEnv: 'test',
            expectedTargetDb: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true,
            logger: noopLog
        });

        expect(res.ok).toBe(false);
        expect(res.blocked).toBe(true);
        const emailAction = res.actions.find((a) => a.collection === 'users' && a.name === 'email_1');
        expect(emailAction.status).toBe('BLOCKED_DUPLICATES');
        expect(emailAction.duplicateGroups).toBe(1);
    });

    it('8. Refuses to replace or drop conflicting existing index definition', async () => {
        await testDb.collection('users').createIndex({ email: 1 }, { name: 'email_1', unique: false });

        const res = await runMigrationOnDb(testDb, {
            applyMode: true,
            nodeEnv: 'test',
            expectedTargetDb: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true,
            logger: noopLog
        });

        expect(res.ok).toBe(false);
        expect(res.blocked).toBe(true);
        const emailAction = res.actions.find((a) => a.collection === 'users' && a.name === 'email_1');
        expect(emailAction.status).toBe('CONFLICT');

        // Confirm conflicting index was NOT dropped or overwritten
        const idxs = await testDb.collection('users').indexes();
        const emailIdx = idxs.find((i) => i.name === 'email_1');
        expect(emailIdx).toBeDefined();
        expect(Boolean(emailIdx.unique)).toBe(false);
    });

    it('9. Approved disposable dry-run prints planned actions without mutating DB', async () => {
        const res = await runMigrationOnDb(testDb, {
            applyMode: false,
            nodeEnv: 'test',
            expectedTargetDb: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: false,
            logger: noopLog
        });
        expect(res.ok).toBe(true);
        expect(res.actions.some((a) => a.status === 'WOULD_CREATE')).toBe(true);
        expect((await testDb.listCollections().toArray())).toHaveLength(0);
    });

    it('10. Explicitly approved disposable --apply creates all target indexes including PasswordResetToken', async () => {
        const res = await runMigrationOnDb(testDb, {
            applyMode: true,
            nodeEnv: 'test',
            expectedTargetDb: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true,
            logger: noopLog
        });

        expect(res.ok).toBe(true);
        expect(res.blocked).toBe(false);
        expect(res.actions.every((a) => a.status === 'CREATED')).toBe(true);

        const resetIdxs = await testDb.collection('passwordresettokens').indexes();
        const tokenHashIdx = resetIdxs.find((i) => i.name === 'tokenHash_1');
        const expiresIdx = resetIdxs.find((i) => i.name === 'expiresAt_1');
        expect(tokenHashIdx.unique).toBe(true);
        expect(expiresIdx.expireAfterSeconds).toBe(0);

        // Second run is cleanly idempotent ([OK])
        const res2 = await runMigrationOnDb(testDb, {
            applyMode: true,
            nodeEnv: 'test',
            expectedTargetDb: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true,
            logger: noopLog
        });
        expect(res2.ok).toBe(true);
        expect(res2.actions.every((a) => a.status === 'OK')).toBe(true);
    });

    it('11. Never automatically deletes unrelated existing indexes', async () => {
        await testDb.collection('users').createIndex({ legacyCustomField: 1 }, { name: 'legacy_custom_idx' });

        await runMigrationOnDb(testDb, {
            applyMode: true,
            nodeEnv: 'test',
            expectedTargetDb: DISPOSABLE_DB,
            allowlist: [DISPOSABLE_DB],
            confirmNonProd: true,
            logger: noopLog
        });

        const idxs = await testDb.collection('users').indexes();
        expect(idxs.some((i) => i.name === 'legacy_custom_idx')).toBe(true);
    });

    it('12. Source code NEVER invokes syncIndexes() or dropIndex()/dropIndexes()', () => {
        const src = fs.readFileSync(path.resolve(__dirname, '../scripts/g01_safe_index_migration.js'), 'utf8');
        // Strip comments before checking executable calls
        const codeOnly = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
        expect(codeOnly).not.toMatch(/\.syncIndexes\s*\(/);
        expect(codeOnly).not.toMatch(/\.dropIndex(es)?\s*\(/);
    });
});

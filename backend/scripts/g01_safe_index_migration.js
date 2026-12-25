/**
 * Phase G-02 — Hardened Non-Destructive Additive Index Migration Script
 *
 * SAFETY GUARANTEES:
 *  - Defaults to DRY-RUN mode (zero writes unless `--apply` is explicitly passed)
 *  - HARD-REFUSES `--apply` when `NODE_ENV=production`
 *  - HARD-REFUSES `--apply` against protected databases (`microlend`, `lendwise`, `admin`, `local`, `config`)
 *  - Requires explicit `--target-db=<name>` matching an explicit `--allowlist=<db1,db2>`
 *  - Requires explicit `--confirm-non-prod` acknowledgement for `--apply`
 *  - Verifies the ACTUAL connected database name matches `--target-db` (refuses mismatch/missing)
 *  - Runs duplicate preflight before creating any unique index; refuses creation if duplicates exist
 *  - Refuses to alter, replace, or drop conflicting existing indexes
 *  - NEVER calls `syncIndexes()` and NEVER drops any index automatically
 *
 * Usage (dry-run default):
 *   node scripts/g01_safe_index_migration.js --target-db=ira_rs_dev
 *
 * Usage (approved disposable apply):
 *   node scripts/g01_safe_index_migration.js --apply --target-db=ira_rs_dev --allowlist=ira_rs_dev --confirm-non-prod
 */

const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const PROTECTED_DATABASES = new Set(['microlend', 'lendwise', 'admin', 'local', 'config']);

const TARGET_INDEXES = [
    {
        collection: 'users',
        name: 'phone_1',
        key: { phone: 1 },
        options: { unique: true, partialFilterExpression: { phone: { $type: 'string', $gt: '' } } },
        preflight: { field: 'phone', match: { phone: { $type: 'string', $gt: '' } }, group: '$phone' }
    },
    {
        collection: 'users',
        name: 'email_1',
        key: { email: 1 },
        options: { unique: true, partialFilterExpression: { email: { $type: 'string', $gt: '' } } },
        preflight: { field: 'email', match: { email: { $type: 'string', $gt: '' } }, group: { $toLower: '$email' } }
    },
    {
        collection: 'users',
        name: 'firebaseUid_1',
        key: { firebaseUid: 1 },
        options: { unique: true, partialFilterExpression: { firebaseUid: { $type: 'string', $gt: '' } } },
        preflight: { field: 'firebaseUid', match: { firebaseUid: { $type: 'string', $gt: '' } }, group: '$firebaseUid' }
    },
    {
        collection: 'payments',
        name: 'lenderId_1_idempotencyKey_1',
        key: { lenderId: 1, idempotencyKey: 1 },
        options: { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string', $gt: '' } } },
        preflight: {
            field: 'idempotencyKey',
            match: { idempotencyKey: { $type: 'string', $gt: '' } },
            group: { lenderId: '$lenderId', idempotencyKey: '$idempotencyKey' }
        }
    },
    {
        collection: 'borrowerinvites',
        name: 'expiresAt_1',
        key: { expiresAt: 1 },
        options: { expireAfterSeconds: 0 }
    },
    {
        collection: 'borrowerinvites',
        name: 'tokenHash_1',
        key: { tokenHash: 1 },
        options: { unique: true },
        preflight: { field: 'tokenHash', match: { tokenHash: { $type: 'string', $gt: '' } }, group: '$tokenHash' }
    },
    {
        collection: 'borrowerinvites',
        name: 'userId_1',
        key: { userId: 1 },
        options: {}
    },
    {
        collection: 'passwordresettokens',
        name: 'expiresAt_1',
        key: { expiresAt: 1 },
        options: { expireAfterSeconds: 0 }
    },
    {
        collection: 'passwordresettokens',
        name: 'tokenHash_1',
        key: { tokenHash: 1 },
        options: { unique: true },
        preflight: { field: 'tokenHash', match: { tokenHash: { $type: 'string', $gt: '' } }, group: '$tokenHash' }
    },
    {
        collection: 'passwordresettokens',
        name: 'userId_1',
        key: { userId: 1 },
        options: {}
    }
];

const sameJson = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);

const parseArgValue = (argv, prefix) => {
    const found = argv.find((a) => a.startsWith(prefix));
    return found ? found.slice(prefix.length).trim() : '';
};

/**
 * Validate apply-mode safety gates strictly BEFORE any index creation occurs.
 * Pure helper exported for automated testing.
 */
const validateMigrationPolicy = ({
    applyMode,
    nodeEnv,
    expectedTargetDb,
    connectedDbName,
    allowlist,
    confirmNonProd
}) => {
    const cleanConnected = String(connectedDbName || '').trim();
    if (!cleanConnected) {
        return { allowed: false, reason: 'REFUSED: Connected database name is missing or unknown.' };
    }

    if (!applyMode) {
        return { allowed: true, mode: 'DRY-RUN', dbName: cleanConnected };
    }

    if (String(nodeEnv || '').toLowerCase() === 'production') {
        return { allowed: false, reason: 'REFUSED: --apply is strictly blocked when NODE_ENV=production.' };
    }

    if (!confirmNonProd) {
        return { allowed: false, reason: 'REFUSED: --apply requires explicit --confirm-non-prod acknowledgement.' };
    }

    if (PROTECTED_DATABASES.has(cleanConnected.toLowerCase())) {
        return { allowed: false, reason: `REFUSED: --apply is strictly blocked against protected database "${cleanConnected}".` };
    }

    const cleanExpected = String(expectedTargetDb || '').trim();
    if (!cleanExpected) {
        return { allowed: false, reason: 'REFUSED: --apply requires explicit --target-db=<databaseName>.' };
    }

    if (cleanExpected !== cleanConnected) {
        return {
            allowed: false,
            reason: `REFUSED: Connected database "${cleanConnected}" does not match expected --target-db "${cleanExpected}".`
        };
    }

    const cleanAllowlist = Array.isArray(allowlist)
        ? allowlist.map((s) => s.trim()).filter(Boolean)
        : [];

    if (cleanAllowlist.length === 0) {
        return { allowed: false, reason: 'REFUSED: --apply requires a non-empty --allowlist=<db1,db2>.' };
    }

    if (!cleanAllowlist.includes(cleanConnected)) {
        return { allowed: false, reason: `REFUSED: Target database "${cleanConnected}" is not present in --allowlist.` };
    }

    return { allowed: true, mode: 'APPLY', dbName: cleanConnected };
};

/**
 * Execute dry-run or approved additive migration against an active MongoDB `db` handle.
 * Never calls `syncIndexes()`. Never drops or replaces any index.
 */
const runMigrationOnDb = async (db, options = {}) => {
    const applyMode = Boolean(options.applyMode);
    const nodeEnv = options.nodeEnv !== undefined ? options.nodeEnv : process.env.NODE_ENV;
    const connectedDbName = db && db.databaseName ? db.databaseName : '';
    const log = options.logger || ((line) => console.log(line));

    log(`Target database: ${connectedDbName || '<MISSING>'}`);
    log(`Mode: ${applyMode ? 'APPLY (additive only)' : 'DRY-RUN (no writes)'}`);

    const policy = validateMigrationPolicy({
        applyMode,
        nodeEnv,
        expectedTargetDb: options.expectedTargetDb,
        connectedDbName,
        allowlist: options.allowlist,
        confirmNonProd: options.confirmNonProd
    });

    if (!policy.allowed) {
        return {
            ok: false,
            refused: true,
            reason: policy.reason,
            dbName: connectedDbName,
            actions: []
        };
    }

    const actions = [];
    let blocked = false;

    for (const spec of TARGET_INDEXES) {
        const col = db.collection(spec.collection);
        const existing = await col.indexes().catch(() => []);
        const match = existing.find((i) => i.name === spec.name || sameJson(i.key, spec.key));

        if (match) {
            const uniqueMatch = Boolean(match.unique) === Boolean(spec.options.unique);
            const filterMatch = sameJson(match.partialFilterExpression || null, spec.options.partialFilterExpression || null);
            const ttlMatch = (match.expireAfterSeconds ?? null) === (spec.options.expireAfterSeconds ?? null);
            if (uniqueMatch && filterMatch && ttlMatch) {
                log(`[OK] ${spec.collection}.${spec.name} already matches target definition.`);
                actions.push({ status: 'OK', collection: spec.collection, name: spec.name });
            } else {
                log(`[CONFLICT] ${spec.collection}.${spec.name} exists with different options; manual approval required (never auto-dropped).`);
                actions.push({ status: 'CONFLICT', collection: spec.collection, name: spec.name });
                blocked = true;
            }
            continue;
        }

        if (spec.preflight) {
            const dups = await col.aggregate([
                { $match: spec.preflight.match },
                { $group: { _id: spec.preflight.group, count: { $sum: 1 } } },
                { $match: { count: { $gt: 1 } } }
            ]).toArray();
            if (dups.length > 0) {
                log(`[BLOCKED] ${spec.collection}.${spec.name}: ${dups.length} duplicate group(s) detected.`);
                actions.push({ status: 'BLOCKED_DUPLICATES', collection: spec.collection, name: spec.name, duplicateGroups: dups.length });
                blocked = true;
                continue;
            }
        }

        if (!applyMode) {
            log(`[DRY-RUN WOULD CREATE] ${spec.collection}.${spec.name} key=${JSON.stringify(spec.key)} options=${JSON.stringify(spec.options)}`);
            actions.push({ status: 'WOULD_CREATE', collection: spec.collection, name: spec.name });
        } else {
            await col.createIndex(spec.key, { name: spec.name, ...spec.options });
            log(`[CREATED] ${spec.collection}.${spec.name}`);
            actions.push({ status: 'CREATED', collection: spec.collection, name: spec.name });
        }
    }

    return {
        ok: !blocked,
        refused: false,
        blocked,
        dbName: connectedDbName,
        mode: policy.mode,
        actions
    };
};

async function main() {
    const argv = process.argv.slice(2);
    const applyMode = argv.includes('--apply');
    const confirmNonProd = argv.includes('--confirm-non-prod');
    const expectedTargetDb = parseArgValue(argv, '--target-db=') || process.env.MIGRATION_TARGET_DB || '';
    const allowlistRaw = parseArgValue(argv, '--allowlist=') || process.env.MIGRATION_ALLOWLIST || '';
    const allowlist = allowlistRaw.split(',').map((s) => s.trim()).filter(Boolean);

    const uri = process.env.MONGO_URI_MIGRATION || process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!uri) throw new Error('MONGO_URI / MONGO_URI_MIGRATION is required.');

    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    try {
        const result = await runMigrationOnDb(mongoose.connection.db, {
            applyMode,
            nodeEnv: process.env.NODE_ENV,
            expectedTargetDb,
            allowlist,
            confirmNonProd
        });

        if (result.refused) {
            console.error(result.reason);
            process.exit(2);
        }
        process.exit(applyMode && result.blocked ? 1 : 0);
    } finally {
        await mongoose.disconnect();
    }
}

if (require.main === module) {
    main().catch((err) => {
        console.error('Migration script error:', err.message);
        process.exit(1);
    });
}

module.exports = {
    PROTECTED_DATABASES,
    TARGET_INDEXES,
    validateMigrationPolicy,
    runMigrationOnDb
};

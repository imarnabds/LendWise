const mongoose = require('mongoose');
const logger = require('../utils/logger');

// Protected legacy and system database names that IRA must NEVER connect to.
const PROTECTED_LEGACY_DATABASES = new Set([
    'microlend',
    'lendwise',
    'admin',
    'local',
    'config',
]);

// Explicit IRA database namespace policy: every application database must start with `ira_`.
const IRA_DB_NAMESPACE_PATTERN = /^ira_[a-zA-Z0-9_-]{1,60}$/;
const MONGO_SCHEME_PATTERN = /^mongodb(?:\+srv)?:\/\//i;
const LOCAL_HOST_PATTERN = /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)$/i;

/**
 * Safely extracts the database name from a mongodb:// or mongodb+srv:// URI path.
 * Query parameters (such as ?authSource=admin) are stripped and NEVER treated as DB names.
 * Never returns or logs credentials.
 */
const parseMongoDatabaseName = (mongoUri) => {
    if (typeof mongoUri !== 'string' || !MONGO_SCHEME_PATTERN.test(mongoUri.trim())) {
        return null;
    }
    const trimmed = mongoUri.trim();
    const afterScheme = trimmed.replace(MONGO_SCHEME_PATTERN, '');
    const slashIdx = afterScheme.indexOf('/');
    if (slashIdx === -1) {
        return null;
    }
    const pathAndQuery = afterScheme.slice(slashIdx + 1);
    const dbPart = pathAndQuery.split('?')[0].split('#')[0].trim();
    if (!dbPart || dbPart.includes('/')) {
        return null;
    }
    try {
        return decodeURIComponent(dbPart);
    } catch {
        return null;
    }
};

/**
 * Safely extracts hostnames from a mongodb:// or mongodb+srv:// URI (strips userinfo).
 */
const extractMongoHosts = (mongoUri) => {
    const afterScheme = mongoUri.trim().replace(MONGO_SCHEME_PATTERN, '');
    const authority = afterScheme.split('/')[0].split('?')[0];
    const hostsPart = authority.includes('@') ? authority.slice(authority.lastIndexOf('@') + 1) : authority;
    return hostsPart
        .split(',')
        .map((entry) => entry.trim().replace(/:\d+$/, ''))
        .filter(Boolean);
};

/**
 * Validates MongoDB URI & explicit `ira_` database namespace policy.
 * Always throws clean, credential-free Error messages.
 */
const validateMongoConfig = ({
    mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI,
    explicitDbName = process.env.MONGO_DB_NAME,
    nodeEnv = process.env.NODE_ENV,
} = {}) => {
    if (typeof mongoUri !== 'string' || mongoUri.trim().length === 0) {
        throw new Error('MONGO_URI (or MONGODB_URI) is required. IRA does not fall back to a default database.');
    }

    const trimmedUri = mongoUri.trim();
    if (!MONGO_SCHEME_PATTERN.test(trimmedUri)) {
        throw new Error('Invalid MONGO_URI scheme. URI must begin with mongodb:// or mongodb+srv://.');
    }

    // Ensure malformed authority or unencoded path errors fail clearly without leaking URI
    const afterScheme = trimmedUri.replace(MONGO_SCHEME_PATTERN, '');
    const authority = afterScheme.split('/')[0].split('?')[0].trim();
    if (!authority || (authority.includes('@') && !authority.split('@').pop())) {
        throw new Error('Malformed MONGO_URI host authority.');
    }

    const uriDbName = parseMongoDatabaseName(trimmedUri);
    const envDbName = typeof explicitDbName === 'string' && explicitDbName.trim().length > 0
        ? explicitDbName.trim()
        : null;

    if (!uriDbName && !envDbName) {
        throw new Error(
            'Explicit MongoDB database name is required in MONGO_URI (e.g., /ira_dev, /ira_test, /ira_staging, /ira_pilot) or MONGO_DB_NAME.'
        );
    }

    if (uriDbName && envDbName && uriDbName !== envDbName) {
        throw new Error(
            `Conflicting MongoDB database names: URI specifies "${uriDbName}" while MONGO_DB_NAME specifies "${envDbName}".`
        );
    }

    const dbName = uriDbName || envDbName;

    if (PROTECTED_LEGACY_DATABASES.has(dbName.toLowerCase())) {
        throw new Error(
            `Protected legacy/system database "${dbName}" is forbidden. Use an isolated ira_* database.`
        );
    }

    if (!IRA_DB_NAMESPACE_PATTERN.test(dbName)) {
        throw new Error(
            `Database "${dbName}" violates the IRA namespace policy. Every application database must begin with "ira_" (e.g., ira_dev, ira_test, ira_staging, ira_pilot).`
        );
    }

    if (nodeEnv === 'production' && process.env.ALLOW_LOCAL_MONGO_IN_PROD !== 'true') {
        const hosts = extractMongoHosts(trimmedUri);
        if (hosts.some((h) => LOCAL_HOST_PATTERN.test(h))) {
            throw new Error(
                'Production mode refuses localhost/127.0.0.1 MongoDB hosts. Configure a remote IRA replica-set URI (e.g., Atlas ira_pilot or ira_staging).'
            );
        }
    }

    return { dbName };
};

const connectDB = async () => {
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    const maxPoolSize = parseInt(process.env.MONGO_MAX_POOL_SIZE || '50', 10);
    const minPoolSize = parseInt(process.env.MONGO_MIN_POOL_SIZE || '5', 10);

    let dbName;
    try {
        ({ dbName } = validateMongoConfig({ mongoUri }));
    } catch (validationError) {
        logger.error(`FATAL: MongoDB configuration rejected: ${validationError.message}`);
        process.exit(1);
    }

    try {
        const conn = await mongoose.connect(mongoUri, {
            dbName,
            serverSelectionTimeoutMS: 10000,
            maxPoolSize,
            minPoolSize,
        });
        logger.info(`✅ MongoDB connected successfully: ${conn.connection.host}/${dbName} (pool ${minPoolSize}-${maxPoolSize})`);
    } catch (error) {
        logger.error(`❌ MongoDB connection error: ${error.message}`);
        process.exit(1);
    }
};

connectDB.PROTECTED_LEGACY_DATABASES = PROTECTED_LEGACY_DATABASES;
connectDB.IRA_DB_NAMESPACE_PATTERN = IRA_DB_NAMESPACE_PATTERN;
connectDB.parseMongoDatabaseName = parseMongoDatabaseName;
connectDB.validateMongoConfig = validateMongoConfig;

module.exports = connectDB;

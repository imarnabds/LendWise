/**
 * Automated Database Namespace (`ira_*`) & Runtime Safety Tests
 *
 * Strictly unit-level validation — never connects to any real or legacy database.
 */

const {
    validateMongoConfig,
    parseMongoDatabaseName,
    PROTECTED_LEGACY_DATABASES,
    IRA_DB_NAMESPACE_PATTERN,
} = require('../config/db');
const validateEnv = require('../config/validateEnv');

describe('MongoDB `ira_*` Namespace & Runtime Safety', () => {
    const origEnv = { ...process.env };

    afterEach(() => {
        process.env = { ...origEnv };
    });

    test('exposes protected legacy/system sets and `ira_` namespace pattern', () => {
        expect(PROTECTED_LEGACY_DATABASES.has('microlend')).toBe(true);
        expect(PROTECTED_LEGACY_DATABASES.has('lendwise')).toBe(true);
        expect(PROTECTED_LEGACY_DATABASES.has('admin')).toBe(true);
        expect(PROTECTED_LEGACY_DATABASES.has('local')).toBe(true);
        expect(PROTECTED_LEGACY_DATABASES.has('config')).toBe(true);
        expect(IRA_DB_NAMESPACE_PATTERN.test('ira_dev')).toBe(true);
        expect(IRA_DB_NAMESPACE_PATTERN.test('customer_prod')).toBe(false);
    });

    test('accepts all legitimate IRA application and isolated test databases', () => {
        const validCases = [
            ['mongodb://127.0.0.1:27017/ira_dev', 'development', 'ira_dev'],
            ['mongodb://127.0.0.1:27017/ira_test', 'test', 'ira_test'],
            ['mongodb://127.0.0.1:27017/ira_backup_src', 'test', 'ira_backup_src'],
            ['mongodb://127.0.0.1:27017/ira_backup_dst', 'test', 'ira_backup_dst'],
            ['mongodb://mongo-ha:27017/ira_ha_test?replicaSet=ira-ha-rs0&authSource=admin', 'production', 'ira_ha_test'],
            ['mongodb://mongo-lt:27017/ira_loadtest?replicaSet=lt-rs0', 'production', 'ira_loadtest'],
            ['mongodb://127.0.0.1:27020/ira_rs_dev?replicaSet=ira-rs0&directConnection=true', 'development', 'ira_rs_dev'],
            ['mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/ira_staging?retryWrites=true&w=majority', 'production', 'ira_staging'],
            ['mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/ira_pilot?retryWrites=true&w=majority', 'production', 'ira_pilot'],
        ];
        for (const [uri, nodeEnv, expectedDb] of validCases) {
            expect(validateMongoConfig({ mongoUri: uri, nodeEnv })).toEqual({ dbName: expectedDb });
        }
    });

    test('rejects arbitrary non-IRA database names', () => {
        const nonIraUris = [
            'mongodb://127.0.0.1:27017/customer_prod',
            'mongodb://127.0.0.1:27017/production',
            'mongodb://127.0.0.1:27017/another_application',
            'mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/myapp?w=majority',
            'mongodb://127.0.0.1:27017/ira',
        ];
        for (const uri of nonIraUris) {
            expect(() => validateMongoConfig({ mongoUri: uri, nodeEnv: 'development' }))
                .toThrow(/namespace policy/i);
        }
        expect(() => validateMongoConfig({
            mongoUri: 'mongodb://127.0.0.1:27017/',
            explicitDbName: 'customer_prod',
            nodeEnv: 'development',
        })).toThrow(/namespace policy/i);
    });

    test('rejects protected legacy and system databases across mongodb:// and mongodb+srv://', () => {
        const forbidden = [
            'mongodb://127.0.0.1:27017/microlend',
            'mongodb://127.0.0.1:27017/MicroLend?retryWrites=true',
            'mongodb://127.0.0.1:27017/lendwise',
            'mongodb://placeholder_user:placeholder_pass@mongo1:27017,mongo2:27017/LendWise?replicaSet=rs0',
            'mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/microlend?w=majority',
            'mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/lendwise?w=majority',
            'mongodb://127.0.0.1:27017/admin',
            'mongodb://127.0.0.1:27017/local',
            'mongodb://127.0.0.1:27017/config',
        ];
        for (const uri of forbidden) {
            try {
                validateMongoConfig({ mongoUri: uri, nodeEnv: 'development' });
                throw new Error(`Expected rejection for ${uri}`);
            } catch (err) {
                expect(err.message).toMatch(/forbidden/i);
                expect(err.message).not.toContain('placeholder_pass');
            }
        }
    });

    test('rejects missing MONGO_URI, malformed URIs, and never leaks credentials', () => {
        expect(() => validateMongoConfig({ mongoUri: '', nodeEnv: 'development' })).toThrow(/required/i);
        expect(() => validateMongoConfig({ mongoUri: 'mongodb://@', nodeEnv: 'development' })).toThrow(/Malformed/i);

        const badScheme = 'http://secretuser:supersecretpass@example.com/ira_dev';
        try {
            validateMongoConfig({ mongoUri: badScheme, nodeEnv: 'development' });
            throw new Error('Expected throw');
        } catch (err) {
            expect(err.message).toMatch(/mongodb:\/\/ or mongodb\+srv:\/\//i);
            expect(err.message).not.toContain('secretuser');
            expect(err.message).not.toContain('supersecretpass');
        }
    });

    test('does NOT treat query params like authSource=admin as the application database name', () => {
        expect(parseMongoDatabaseName('mongodb://127.0.0.1:27017/?authSource=admin')).toBeNull();
        expect(parseMongoDatabaseName('mongodb+srv://placeholder_user:placeholder_pass@cluster.example.net/?authSource=admin&retryWrites=true')).toBeNull();
        expect(() => validateMongoConfig({
            mongoUri: 'mongodb://127.0.0.1:27017/?authSource=admin',
            nodeEnv: 'development',
        })).toThrow(/database name is required/i);
    });

    test('rejects conflicting URI database name vs explicit MONGO_DB_NAME', () => {
        expect(() => validateMongoConfig({
            mongoUri: 'mongodb://127.0.0.1:27017/ira_dev',
            explicitDbName: 'ira_staging',
            nodeEnv: 'development',
        })).toThrow(/Conflicting MongoDB database names/i);
    });

    test('rejects localhost/127.0.0.1 in production unless explicitly overridden', () => {
        expect(() => validateMongoConfig({
            mongoUri: 'mongodb://127.0.0.1:27017/ira_pilot',
            nodeEnv: 'production',
        })).toThrow(/refuses localhost/i);
    });

    test('validateEnv rejects legacy/non-IRA database in test mode', () => {
        process.env.NODE_ENV = 'test';
        process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/customer_prod';
        process.env.JWT_SECRET = 'disposable-test-jwt-secret-min-32-chars';
        expect(() => validateEnv()).toThrow(/namespace policy/i);
    });
});

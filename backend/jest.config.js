/**
 * Minimal Jest 29 config for IRA backend.
 *
 * firebase-admin@14.7.0 -> jwks-rsa -> jose@6.3.1 relies on Node 22+/24 native
 * require(esm). Production Node.js 24 loads jose natively; Jest 29's CJS runtime
 * cannot parse ESM inside node_modules without a stub (revisit on Jest 30+).
 */
module.exports = {
    testEnvironment: 'node',
    moduleNameMapper: {
        '^jose$': '<rootDir>/tests/__mocks__/jose.js'
    }
};

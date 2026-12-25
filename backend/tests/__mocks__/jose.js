// Minimal CJS stub for jose@6 (pure ESM) under Jest 29 unit tests only.
// Production Node.js 24 loads real jose@6.3.1 natively via require(esm).
module.exports = {
    importJWK: async () => { throw new Error('jose stub: mock verifyIdToken in Jest unit tests'); },
    exportSPKI: async () => { throw new Error('jose stub: mock verifyIdToken in Jest unit tests'); },
    exportPKCS8: async () => { throw new Error('jose stub: mock verifyIdToken in Jest unit tests'); }
};

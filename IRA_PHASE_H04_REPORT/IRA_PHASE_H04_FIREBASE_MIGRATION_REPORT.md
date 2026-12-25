# IRA Phase H-04 — Firebase Admin SDK v14 Migration Report

**Date:** 2026-12-21  
**Upgrade:** `firebase-admin@13.10.0` → **`firebase-admin@14.7.0`** (`engines: { node: ">=22" }`)  
**Package Impact:** `added 2 packages, removed 27 packages, changed 25 packages` (eliminated unused legacy cluster + `uuid@9`!)

---

## 1. Breaking Changes Addressed

1. **Node.js `>=22` requirement:** Satisfied via upgrade to `Node.js 24 LTS` (`node:24-alpine` / host `v24.18.0`).
2. **Legacy namespaced API removed in v14:** Migrated [`backend/config/firebase.js`](file:///<workspace>/backend/config/firebase.js) from `require('firebase-admin')` to official modular subpath imports:
   - `const { initializeApp, cert, getApps } = require('firebase-admin/app');`
   - `const { getAuth } = require('firebase-admin/auth');`
   - Preserved a minimal `.auth()` accessor (`verifyIdToken`) plus `isInitialized()` and `getInitError()` helpers so [`authService.js`](file:///<workspace>/backend/services/authService.js) and existing callers remain clean without importing Firestore, Storage, or Realtime Database.
3. **Strict `"exports"` map:** `firebase-admin@14` blocks `require('firebase-admin/package.json')` (only relevant to smoke scripts; zero runtime impact).
4. **Jest 29 CJS compatibility for `jose@6.3.1`:** `firebase-admin@14.7.0 → jwks-rsa → jose@6.3.1` uses pure ESM (`require(esm)` works natively in **Node 24 production**, verified in container!). Added minimal [`backend/jest.config.js`](file:///<workspace>/backend/jest.config.js) + [`backend/tests/__mocks__/jose.js`](file:///<workspace>/backend/tests/__mocks__/jose.js) exclusively for Jest 29 unit tests (revisit when upgrading to Jest 30+).

---

## 2. Verification Evidence (Clearly Distinguished!)

### A. Unit-Test & Mocked Integration Evidence (`20 / 20` Suites, `245 / 245` Tests PASS)
[`backend/tests/phaseH04Firebase.test.js`](file:///<workspace>/backend/tests/phaseH04Firebase.test.js) (`8 / 8` PASS in `3.332 s`), plus `googleOtp.test.js`, `phaseA.test.js`, and `phaseF03SessionRevocation.test.js`:
1. Valid Firebase ID token (existing Google user, preserves `role` & `tokenVersion: 4`).
2. Invalid Firebase ID token rejected (`auth/argument-error`, no JWT issued).
3. Expired Firebase ID token rejected (`auth/id-token-expired`, no JWT issued).
4. Revoked Firebase ID token rejected (`auth/id-token-revoked`, no JWT issued).
5. Invalid issuer / audience claim rejected (`auth/argument-error`, no JWT issued).
6. Initialization failure safety (`jest.isolateModules`): malformed inline JSON, missing file path, and unconfigured env all leave `isInitialized() === false` and reject safely with `503` / `app/no-app` without crashing Express.
7. Service / network failure (`auth/internal-error` / `ECONNRESET`) rejects cleanly without leaking JWT.
8. Modular v14 auth facade exports verified (`auth`, `auth().verifyIdToken`, `isInitialized`).

### B. Real Credential-Backed Evidence (No Secrets Exposed)
- Host `backend/.env` check (boolean only): `envPathSet: true`, `fileExists: true`, `hasProjectId: true`, `hasPrivateKey: true`, **`rsaBits: 2048`** (Node 24 OpenSSL 3.5 compatible).
- Real SDK init + malformed-token call (`node`):
  ```json
  { "initialized": true, "hasInitError": false, "realSdkMalformedTokenCode": "auth/argument-error" }
  ```
- **Honest Limitation:** No live Google/Firebase **user-signed valid ID token** was minted or verified end-to-end because doing so requires an interactive client Firebase Auth sign-in session (not available headless in this environment).

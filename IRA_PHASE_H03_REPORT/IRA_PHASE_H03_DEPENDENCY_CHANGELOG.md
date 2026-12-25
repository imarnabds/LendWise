# IRA Phase H-03 — Dependency & Code Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`; all prior uncommitted changes preserved; `148` → `152` entries due strictly to new H-03 files and report folder)  
**Policy:** Zero `npm audit fix`, zero `--force`, zero blind `overrides`, zero major upgrades, zero downgrades.

---

## 1. Exact Before → After Package Versions (`backend/package-lock.json`)

| Group | Package | Path | Before | After | Action |
|---|---|---|---|---|---|
| **1 — Database** | `mongoose` | Direct (`dependencies`) | `9.9.5` | **`9.13.6`** | `npm install mongoose@9.13.6 --save` |
| **1 — Database** | `mongodb` | Transitive (`mongoose`) | `7.5.0` | **`7.9.1`** | Pulled cleanly by `mongoose@9.13.6` (`~7.9`) |
| **2 — Express HTTP** | `morgan` | Direct (`dependencies`) | `1.12.0` | **`1.12.1`** | `npm install morgan@1.12.1 --save` |
| **2 — Express HTTP** | `proxy-addr` | Transitive (`express`) | `2.0.7` | **`2.0.8`** | `npm update proxy-addr` |
| **2 — Express HTTP** | `body-parser` | Transitive (`express`) | `2.3.0` | **`2.4.0`** | `npm update body-parser` |
| **2 — Express HTTP** | `qs` | Transitive (`express`) | `6.16.0` | **`6.17.2`** | `npm update qs` |
| **3 — Realtime** | `socket.io` | Direct (`dependencies`) | `4.8.3` | **`4.8.4`** | `npm install socket.io@4.8.4 --save` |
| **3 — Realtime** | `socket.io-client` | Direct (`devDependencies`) | `4.8.3` | **`4.8.4`** | `npm install socket.io-client@4.8.4 --save-dev` |
| **3 — Realtime** | `engine.io` | Transitive (`socket.io`) | `6.6.10` | **`6.6.13`** | `npm update engine.io` |
| **3 — Realtime** | `engine.io-client` | Transitive (`socket.io-client`) | `6.6.6` | **`6.6.9`** | `npm update engine.io-client` |
| **3 — Realtime** | `socket.io-adapter` | Transitive (`socket.io`, `@socket.io/redis-adapter`) | `2.5.8` | **`2.5.9`** | `npm update socket.io-adapter` |
| **3 — Realtime** | `ws` | Transitive (`engine.io`, `socket.io-adapter`) | `8.21.3` | **`8.23.4`** | `npm update ws` |
| **4 — Email & Transitives** | `nodemailer` | Direct (`dependencies`) | `10.0.16` | **`10.6.10`** | `npm install nodemailer@10.6.10 --save` |
| **4 — Email & Transitives** | `websocket-driver` | Transitive (`firebase-admin → faye-websocket`) | `0.7.5` | **`0.8.3`** | `npm update websocket-driver` |
| **4 — Email & Transitives** | `@fastify/busboy` | Transitive (`firebase-admin`) | `3.2.0` | **`3.2.7`** | `npm update @fastify/busboy` |
| **4 — Email & Transitives** | `@grpc/grpc-js` | Transitive (`google-gax`) | `1.14.4` | **`1.14.7`** | `npm update @grpc/grpc-js` |
| **4 — Email & Transitives** | `fast-xml-parser` | Transitive (`@google-cloud/storage`) | `5.8.0` | **`5.12.1`** | `npm update fast-xml-parser` |
| **4 — Email & Transitives** | `semver` | Transitive (`jsonwebtoken`, Jest tooling) | `6.3.1, 7.7.4` | **`6.3.2, 7.8.6`** | `npm update semver` |
| **4 — Email & Transitives** | `brace-expansion` | Transitive (`minimatch`) | `1.1.18` | **`1.1.22`** | `npm update brace-expansion` |
| **4 — Email & Transitives** | `cross-spawn` | Transitive (dev tooling) | `7.0.6` | **`7.1.2`** | `npm update cross-spawn` |
| **5 — Cleanup** | `bcryptjs` | Direct (`dependencies`) | `3.0.3` | **REMOVED** | `npm uninstall bcryptjs` |
| **HELD (No Major / No Downgrade)** | `firebase-admin` | Direct (`dependencies`) | `13.10.0` | `13.10.0` | Held — `14.7.0` requires Node `>=22` (Docker uses `node:20-alpine`) |
| **HELD (No Downgrade)** | `swagger-jsdoc` | Direct (`dependencies`) | `6.2.8` | `6.2.8` | Held — npm suggests downgrade to `1.2.1` |
| **HELD (No Downgrade)** | `jest` | Direct (`devDependencies`) | `29.7.0` | `29.7.0` | Held — npm suggests downgrade to `19.0.2` |

---

## 2. Source & Test File Changes

| File | Action | Purpose |
|---|---|---|
| [`backend/package.json`](file:///<workspace>/backend/package.json) | Modified | Updated `mongoose`, `morgan`, `nodemailer`, `socket.io`, `socket.io-client`; removed `bcryptjs`. |
| [`backend/package-lock.json`](file:///<workspace>/backend/package-lock.json) | Modified | Lockfile updated cleanly; verified with `npm ci` (`591` packages added in `8s`). |
| [`backend/tests/setup.js`](file:///<workspace>/backend/tests/setup.js) | Modified | Added official `runtimeAdapters: { os: require('os') }` option to `mongoose.connect()` so `mongodb@7.9.1` works cleanly inside Jest 29's CJS VM without `--experimental-vm-modules` (root-cause fix documented below). |
| [`backend/tests/phaseG02IndexMigration.test.js`](file:///<workspace>/backend/tests/phaseG02IndexMigration.test.js) | Modified | Added `runtimeAdapters: { os: require('os') }` to `mongoose.createConnection()`. |
| [`backend/tests/phaseH01Scaling.test.js`](file:///<workspace>/backend/tests/phaseH01Scaling.test.js) | Modified | Replaced `bcryptjs.hashSync(...)` with static pre-generated `$2b$10$` / `$2a$10$` fixtures for `'LegacyPass@99'` (zero `bcryptjs` dependency needed while preserving legacy hash tests). |
| [`backend/reset_pass.js`](file:///<workspace>/backend/reset_pass.js) | Modified | Removed unused/redundant `bcryptjs` import and pre-save double-hashing (now assigns plaintext before `lender.save()` so `User.js`'s native `bcrypt` `pre('save')` hook hashes once). |
| [`backend/middleware/redisRateLimitStore.js`](file:///<workspace>/backend/middleware/redisRateLimitStore.js) | Modified | Added explicit degraded-mode observability (`getStatus()`, `getRateLimitStoreMetrics()`, transition-only PII-free `[RATE_LIMIT_DEGRADED]` / `[RATE_LIMIT_RECOVERED]` logs) and hard-capped bounded `FallbackMemoryWindow` (`maxFallbackKeys: 10000`). |
| [`backend/tests/phaseH03RedisRateLimitFallback.test.js`](file:///<workspace>/backend/tests/phaseH03RedisRateLimitFallback.test.js) | **Created** | 8 automated failure-injection tests covering every Redis outage, recovery, expiry, cap, and PII-redaction scenario. |

---

## 3. Notable Root-Cause Finding During Group 1 Upgrade

After upgrading to `mongoose@9.13.6` / `mongodb@7.9.1`, standalone Node.js connected in `21 ms`, but Jest 29 timed out on `beforeAll` with `MongoServerError: Missing required sub-document 'driver' in the client metadata document`.

- **Root Cause:** `mongodb@7.9.1`'s `resolveRuntimeAdapters()` uses dynamic `import('os')`, which throws `ERR_VM_DYNAMIC_IMPORT_CALLBACK_MISSING_FLAG` inside Jest 29's CJS VM sandbox. `MongoClient` catches that error via `utils.squashError` and silently sends an empty `client: {}` metadata object, which MongoDB rejects (`code: 183`).
- **Clean Fix:** Passing MongoDB's official `runtimeAdapters: { os: require('os') }` option in the two Jest connection helpers (`tests/setup.js` and `tests/phaseG02IndexMigration.test.js`). Standard `npx jest` now passes **19/19 suites (`237/237` tests)** with zero experimental flags and zero warnings. Production Node.js is unaffected (`import('os')` works natively).

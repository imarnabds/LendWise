# IRA Phase H-04 — Full Regression & ACID Verification Report

**Date:** 2026-12-21  
**Status:** **ALL PASS (100%)**

---

## 1. Regression Matrix

| Surface | Command | Suites / Modules | Result | Duration |
|---|---|---:|---|---:|
| **Backend Jest (`Node v24.18.0`)** | `npx.cmd jest --runInBand --forceExit` | **`20 / 20` suites (`245 / 245` tests)** | **PASS** | `31.466 s` |
| **Mobile Jest (`Node v24.18.0`)** | `npx.cmd jest` | **`6 / 6` suites (`25 / 25` tests)** | **PASS** | `5.095 s` |
| **Frontend Build (`tsc -b && vite build`)** | `npm.cmd run build` | **`3,053` modules (`0` TS errors)** | **PASS** | `7.77 s` |
| **Clean Install (`npm ci`)** | `npm.cmd ci --no-audit --no-fund` | **`566` packages** | **PASS** | `8 s` |
| **Docker Build (`node:24-alpine`)** | `docker compose -f docker-compose.loadtest.yml build backend-a` | **`314` prod pkgs (`2` moderate, `0` crit/high)** | **PASS** | `34 s` |
| **Docker Smoke Test (`v24.24.0`)** | `scratch/h04_alpine_smoke.js` | `uid: 1000`, `bcrypt` `$2b$`/`$2a$`, `firebase-admin@14.7.0`, `jose` native ESM | **PASS** | `< 2 s` |
| **Real Credential Firebase Init** | `node` (`config/firebase.js`) | `initialized: true`, `realSdkMalformedTokenCode: "auth/argument-error"` | **PASS** | `< 2 s` |
| **Skipped / Failed Tests** | — | **`0` failed, `0` skipped** | **PASS** | — |

---

## 2. Backend Suites Verified (`20 / 20`)

All 19 prior H-03 suites plus new **`tests/phaseH04Firebase.test.js` (`8 / 8`)**:
- Auth, RBAC, `tokenVersion` revocation (`phaseF03SessionRevocation`, `auth`, `security`)
- Firebase v14 modular SDK (`phaseH04Firebase`, `googleOtp`, `phaseA`)
- Flat Monthly Simple interest (`interestModel`)
- Loans, payments, idempotency, concurrency (`1` accepted, `9` rejected, `remainingBalance=0`, `Closed`)
- Borrower history & reports (`phaseF01`, `reports`, `borrower`)
- Password reset & Redis report-cache invalidation (`phaseF02PasswordReset`, `phaseF02CacheInvalidation`)
- Redis rate-limit fallback (`phaseH03RedisRateLimitFallback`, `8 / 8`)
- Scaling safeguards & legacy `$2b$`/`$2a$` static hash checks (`phaseH01Scaling`)
- Index migration guards (`phaseG02IndexMigration`, `12 / 12`)
- Socket.IO (`sockets`) & AI (`ai`)

---

## 3. Disposable Replica-Set ACID Verification (`scratch/h03_acid_check.js`)

Executed on isolated `ira_h03_acid_test` (`lt-rs0`, `REQUIRE_TRANSACTIONS=true`, Node `v24.18.0`, `mongoose@9.13.6`, `mongodb@7.9.1`). Torn down cleanly with `down -v`; unrelated volumes (`bondx_phase5_venv`, `bondx_uv_cache`) verified intact.

- `supportsTransactions`: **`true`** (`isWritablePrimary: true`)
- `commitTest`: **`passed: true`** (`amountPaid: 1000`, `remainingBalance: 10000`, `paymentCount: 1`)
- `abortTest`: **`passed: true`** (`abortThrew: true`, `amountPaid: 1000`, `remainingBalance: 10000`, `paymentCount: 0`)
- `concurrencyRace` (10-way): **`passed: true`** (`fulfilled: 1`, `rejected: 9`, `finalAmountPaid: 11000`, `finalRemaining: 0`, `finalStatus: "Closed"`, `completedSum: 11000`, `invariantOk: true`)
- `legacyBcryptOk`: **`true`**

**Original `microlend` DB (`27017`) remained 100% untouched. No deployment performed.**

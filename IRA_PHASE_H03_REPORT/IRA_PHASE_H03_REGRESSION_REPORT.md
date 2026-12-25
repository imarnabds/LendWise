# IRA Phase H-03 — Regression, Clean-Install & ACID Verification Report

**Date:** 2026-12-21  
**Status:** **ALL PASS (100%)**

---

## 1. Per-Group Incremental Verification

| Group | Targeted Suites | Result | Duration |
|---|---|---|---|
| **Group 1 — Database (`mongoose@9.13.6`, `mongodb@7.9.1`)** | `loans`, `payments`, `concurrency`, `phaseG02IndexMigration` (after `runtimeAdapters` fix) | **`4 / 4` (`69 / 69` PASS)** | `5.215 s` |
| **Group 2 — Express HTTP (`morgan`, `proxy-addr`, `body-parser`, `qs`)** | `security`, `auth`, `phaseH01Scaling` | **`3 / 3` (`51 / 51` PASS)** | `5.133 s` |
| **Group 3 — Socket.IO (`socket.io@4.8.4`, `engine.io`, `ws`)** | `sockets`, `phaseF03SessionRevocation` | **`2 / 2` (`23 / 23` PASS)** | `7.243 s` |
| **Redis Fallback Suite** | `phaseH03RedisRateLimitFallback` | **`1 / 1` (`8 / 8` PASS)** | `0.715 s` |

---

## 2. Final Full Regression Matrix

| Surface | Command | Suites / Modules | Result | Duration |
|---|---|---:|---|---:|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`19 / 19` suites (`237 / 237` tests)** | **PASS** | `31.872 s` |
| **Mobile Jest** | `npx.cmd jest` | **`6 / 6` suites (`25 / 25` tests)** | **PASS** | `4.187 s` |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | **`3,053` modules (`0` TS errors)** | **PASS** | `7.84 s` |
| **Skipped / Failed Tests** | — | **`0` failed, `0` skipped** | **PASS** | — |

*(Verified in backend Jest: auth/RBAC, legacy `$2b$`/`$2a$` password hashes, `tokenVersion` revocation, payment idempotency, Flat Monthly Simple interest, borrower reports/history, cache invalidation, Firebase `verifyIdToken` mocks, concurrency `1` accepted / `9` rejected, health probe, and all 8 Redis failure-injection tests.)*

---

## 3. Clean-Install & Alpine Docker Verification

- **`npm ci --no-audit --no-fund`** in `backend/`: **PASS** (`added 591 packages in 8s`).
- **Docker `node:20-alpine` build** (`docker compose -f docker-compose.loadtest.yml build backend-a`): **PASS** (`added 344 packages, 10 moderate severity vulnerabilities`, **0 critical, 0 high**).
- **Alpine runtime smoke test** (`node v20.20.2`, `scratch/h03_alpine_smoke.js`):
  - `mongoose`: `9.13.6`, `express`: `5.2.1`, `body-parser`: `2.4.0`, `proxy-addr`: `2.0.8`, `morgan`: `1.12.1`, `nodemailer`: `10.6.10`, `socket.io`: `4.8.4`, `ws`: `8.23.4`
  - `bcrypt2b`: **`true`**, `bcrypt2a`: **`true`**, `bcryptWrong`: **`false`**, `bcryptNewStartsWith2b10`: **`true`**
  - `bcryptjsPresent`: **`false`**

---

## 4. Isolated Disposable MongoDB Replica-Set ACID Verification (`scratch/h03_acid_check.js`)

Target: disposable `ira_h03_acid_test` on `mongo-lt` (`lt-rs0`, `127.0.0.1:27021`, `REQUIRE_TRANSACTIONS=true`). **Original `microlend` DB (`27017`) never accessed.**

| Check | Result | Evidence |
|---|---|---|
| Topology & `supportsTransactions()` | **PASS** | `setName: "lt-rs0"`, `isWritablePrimary: true`, `supportsTransactions: true` (`mongoose@9.13.6` / `mongodb@7.9.1`) |
| Multi-document **ACID COMMIT** | **PASS** | `amountPaid: 1000`, `remainingBalance: 10000`, `paymentCount: 1` |
| Multi-document **ACID ABORT** | **PASS** | Deliberate error rolled back BOTH docs: `amountPaid: 1000`, `remainingBalance: 10000`, `paymentCount: 0` |
| **10-way concurrent full-payoff race** | **PASS** | `fulfilled: 1`, `rejected: 9`, `finalAmountPaid: 11000`, `finalRemaining: 0`, `finalStatus: "Closed"`, `completedSum: 11000`, `invariantOk: true` |
| Legacy `$2b$` hash comparison | **PASS** | `legacyBcryptOk: true` |

Temporary `ira-lt-mongo` container, network `ira-lt-net`, and named volumes (`ira-lt-mongo-data`, `ira-lt-mongo-config`) removed cleanly via `docker compose -f docker-compose.loadtest.yml down -v`. Unrelated volumes (`bondx_phase5_venv`, `bondx_uv_cache`) verified intact.

# IRA — Phase H-07 Final Regression Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Host Node.js Runtime:** `v24.18.0`  
**Overall Automated Regression Result:** **PASS (`100%` across Backend, Mobile, and Frontend)**

---

## 1. Regression Summary

| Suite | Command | Result | Duration |
|---|---|---:|---:|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`23 / 23` suites, `266 / 266` tests PASS** | `68.75 s` |
| **Mobile Jest** | `npx.cmd jest` | **`7 / 7` suites, `29 / 29` tests PASS** | `10.159 s` |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | **`3,054` modules transformed, `0` errors** | `14.64 s` |

## 2. New Phase H-07 Automated Tests Added & Passing

- **Backend:** [`backend/tests/phaseH07Resilience.test.js`](file:///<workspace>/backend/tests/phaseH07Resilience.test.js) (`12` new tests):
  - `7` AES-256-GCM authenticated backup encryption + Encrypt-then-MAC HMAC-SHA256 tests (round-trip, wrong key, 1-byte ciphertext tamper, truncated file, invalid GCM tag, replaced archive + forged SHA-256 rejected by independent HMAC key, AAD `keyId` tamper).
  - `4` payment failover error-classification tests (`10107`/`189`/`11600`/`91`, `UnknownTransactionCommitResult`, `MongoNetworkError`, `112` `WriteConflict`, `INSUFFICIENT_BALANCE`, `IDEMPOTENCY_CONFLICT`, `CastError`, `Retry-After: 2`).
  - `1` dedicated rate-limit Redis failure → bounded memory fallback → zero-PII warning log → automatic recovery test.
- **Mobile Shared:** [`mobile/packages/shared/src/__tests__/paymentRetry.test.ts`](file:///<workspace>/mobile/packages/shared/src/__tests__/paymentRetry.test.ts) (`4` new tests):
  - Rejects blank/missing `idempotencyKey`.
  - Preserves exact `Idempotency-Key` across `503 DB_ELECTION_UNAVAILABLE` retries and accepts `idempotentReplay: true`.
  - Never retries `INSUFFICIENT_BALANCE`, `VALIDATION_ERROR`, or `IDEMPOTENCY_CONFLICT`.
  - Accurately classifies all 5 payment error kinds.

## 3. Items Not Re-Executed in H-07 (Transparent Disclosure)

- **Blocked (Docker Desktop daemon offline after restart):** Containerized `backup_encrypt_verify.sh` + `mongodump` run, live `ha-redis-ratelimit` container kill test, and `promtool check config` on the updated `prometheus.yml`. *(All unit/logic layers verified on host Node.js `v24.18.0`; Docker checks queued for staging/Docker restart.)*
- **Not Tested / Externally Blocked:** Cloud provisioning, live user-signed Firebase ID token, dedicated transactional SMTP delivery, Alertmanager cloud routing.

## 4. Safety Verification
- Original `microlend` DB (`27017`): **untouched**.
- Historical loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy): **untouched** (`UNRESOLVED — OWNER DECISION REQUIRED`).
- Personal Gmail SMTP: **not invoked**.
- Deployments executed: **none** (no staging, no production, no paid cloud resources).
- Phase H-08: **not started**.

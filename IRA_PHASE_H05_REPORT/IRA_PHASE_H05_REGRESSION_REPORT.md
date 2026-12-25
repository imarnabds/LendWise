# IRA Phase H-05 — Full Regression & Preservation Report

**Date:** 2026-12-22  
**Status:** **ALL PASS (100%)**

---

## 1. Regression Matrix

| Surface | Command | Suites / Modules | Result | Duration |
|---|---|---:|---|---:|
| **Backend Jest (`Node v24.18.0`)** | `npx.cmd jest --runInBand --forceExit` | **`21 / 21` suites (`251 / 251` tests)** | **PASS** | `44.638 s` |
| **Mobile Jest (`Node v24.18.0`)** | `npx.cmd jest` | **`6 / 6` suites (`25 / 25` tests)** | **PASS** | `4.688 s` |
| **Frontend Build (`tsc -b && vite build`)** | `npm.cmd run build` | **`3,053` modules (`0` TS errors)** | **PASS** | `9.00 s` |
| **HA Docker Stack Build** | `docker compose -f docker-compose.ha.yml build ha-backend-a ha-backend-b` | Both `node:24-alpine` images built cleanly | **PASS** | `41 s` |
| **3-Node MongoDB HA Failover** | `node scratch/h05_ha_tests.js test-mongo-ha` | Secondary down `201`, Primary down election `11.89 s`, `40/40` reads `200`, `201` + `200 idempotentReplay` | **PASS** | `47 s` |
| **Redis Sentinel HA Failover** | `node scratch/h05_redis_ha.js` | Numeric-IP quorum failover `3.86 s`, backend reconnect `11.95 s`, `alerts.rateLimitDegraded` fired & recovered | **PASS** | `18 s` |
| **Cross-Instance Sentinel Socket.IO** | Inline verification post-`socketServer.js` fix | `adapterA/B: "redis"`, `crossNodePaymentCreatedOnB: true`, `sockA/BDisconnected: true`, `oldJwtOnNodeBStatus: 401` | **PASS** | `13 s` |
| **TLS 1.2/1.3 & Proxy Security** | `node scratch/h05_ha_tests.js test-security` | `301` redirect, TLS 1.2/1.3 OK, TLS 1.1 rejected, `/api/internal/metrics` `403`/`401`/`200`, `413` body limit, WSS OK | **PASS** | `< 5 s` |
| **SMTP Sink (Mailpit)** | `node scratch/h05_ha_tests.js test-smtp` | Password-reset email captured, enumeration-safe message | **PASS** | `< 5 s` |
| **3-Node Authenticated DR Drill** | `node scratch/h05_ha_tests.js test-dr` | `dump 219 ms`, `restore 834 ms`, exact counts, indexes, & `₹2,000,000` ledger parity | **PASS** | `< 5 s` |
| **`k6` 100-VU TLS Read-Heavy** | `grafana/k6:0.55.2` `ha_read_100vu.js` | **`6,634 / 6,634` (`0.00%` err, `65.99/s`, p95 `10.60 ms`, max `30.67 ms`)** | **PASS** | `1m40.5s` |
| **`k6` Mixed Read/Write ACID** | `grafana/k6:0.55.2` `ha_mixed_rw.js` | **`4,978 / 4,978` (`738` ACID writes, `0.00%` err, write p95 `32.21 ms`)** | **PASS** | `1m10.2s` |
| **Final Financial Reconciliation** | `node scratch/h05_ha_tests.js reconcile` | **`500` loans, `2,744` payments, `invariantFails: 0`, `ledgerFails: 0`** | **PASS** | `< 5 s` |

---

## 2. Backend Files Added / Modified in Phase H-05

- **Modified:** `backend/config/redis.js` (Sentinel HA + `getRedisMetrics()`), `backend/socket/socketServer.js` (`isRedisConfigured()` bug fix + `getConnectedSocketCount()`), `backend/services/paymentService.js` (`recordTxFailure`/`recordPaymentError`), `backend/server.js` (metrics middleware + `/api/internal` mount).
- **Added:** `backend/middleware/metrics.js`, `backend/routes/internal.js`, `backend/tests/phaseH05Observability.test.js`, `docker-compose.ha.yml`, `infra/nginx.production.conf`, `infra/nginx.ha-test.conf`, `loadtest/k6/ha_read_100vu.js`, `loadtest/k6/ha_mixed_rw.js`.
- **Zero dependency changes** (`package.json` and `package-lock.json` untouched since H-04 `npm ci` verification).

---

## 3. Cleanup & Preservation Verification

- `docker compose -f docker-compose.ha.yml down -v` removed all 11 `ira-ha-*` containers, `ira-ha-net`, and `ira-ha-mongo-1/2/3` volumes cleanly.
- Unrelated Docker volumes (`bondx_phase5_venv`, `bondx_uv_cache`) verified intact.
- Temporary token file `loadtest/k6/ha_tokens.json` deleted.
- Original `microlend` DB (`27017`) remained **100% untouched** (`6a9d345a75596161d6701f44` `₹2,000` discrepancy remains `UNRESOLVED — OWNER DECISION REQUIRED`).
- **No deployment performed. No paid cloud infrastructure provisioned. H-06 not started.**

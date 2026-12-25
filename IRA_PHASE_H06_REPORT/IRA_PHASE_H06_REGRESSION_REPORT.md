# IRA — Phase H-06 Final Regression Report

**Phase:** H-06 — Staging Integration, Extended Resilience Testing & Production Readiness  
**Execution Date:** 2026-12-21  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6` (`167` preserved working-tree entries)  
**Overall Regression Status:** **PASS (100% across Backend, Mobile, and Frontend)**

---

## 1. Summary Matrix

| Suite | Command | Result | Duration |
|---|---|---:|---:|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`22 / 22` suites, `254 / 254` tests PASS** | `40.147 s` |
| **Mobile Jest** | `npx.cmd jest` | **`6 / 6` suites, `25 / 25` tests PASS** | `4.888 s` |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | **`3,053` modules transformed, `0` TS/build errors** | `8.40 s` |
| **Prometheus Alert Rules** | `prom/prometheus:v3.2.1 promtool check rules` | **`SUCCESS: 8 rules found`** (exit `0`) | — |
| **HA Financial Reconciliation** | `h05_ha_tests.js reconcile` (`ira_ha_test`) | **`500` loans, `5,823` payments, `0` invariant fails, `0` ledger fails** | — |
| **Backup Encryption & Tamper Test** | `infra/scripts/backup_encrypt_verify.sh` (`alpine:latest`) | Round-trip `cmp` OK, `sha256sum -c` OK, 1-byte tamper detected | — |

---

## 2. Backend Jest Suite Breakdown (`22 / 22`, `254 / 254`)

All 22 test suites passed with zero failures on Node.js `v24.18.0` (Docker HA runtime uses `node:24-alpine` `v24.24.0`):

1. `tests/phaseA.test.js` (`11.779 s`)
2. `tests/phaseF03SessionRevocation.test.js` (`5.6 s`)
3. `tests/phaseF02PasswordReset.test.js`
4. `tests/loans.test.js`
5. `tests/phaseH06Integration.test.js` *(new — dedicated rate-limit Redis isolation + Prometheus `/api/internal/metrics/prom` auth/format)*
6. `tests/sockets.test.js`
7. `tests/security.test.js`
8. `tests/phaseF02CacheInvalidation.test.js`
9. `tests/auth.test.js`
10. `tests/interestModel.test.js` (`FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH` / `LEGACY_STORED_VALUES`)
11. `tests/payments.test.js`
12. `tests/phaseF01.test.js`
13. `tests/phaseH01Scaling.test.js`
14. `tests/borrower.test.js`
15. `tests/concurrency.test.js` *(10 concurrent ₹1,100 payments against ₹1,100 balance → `1` accepted `201`, `9` rejected `400`; closed loan rejects subsequent payment `400`)*
16. `tests/ai.test.js`
17. `tests/phaseH04Firebase.test.js` (`firebase-admin@14.7.0` modular API)
18. `tests/reports.test.js`
19. `tests/phaseG02IndexMigration.test.js`
20. `tests/googleOtp.test.js`
21. `tests/phaseH05Observability.test.js`
22. `tests/phaseH03RedisRateLimitFallback.test.js`

---

## 3. Mobile Jest Suite Breakdown (`6 / 6`, `25 / 25`)

1. `packages/shared/src/__tests__/envConfig.test.ts`
2. `packages/shared/src/__tests__/interest.test.ts`
3. `packages/shared/src/__tests__/roleGuard.test.ts`
4. `packages/shared/src/__tests__/session.test.ts`
5. `packages/shared/src/__tests__/apiClient.test.ts`
6. `packages/shared/src/__tests__/socketService.test.ts`

---

## 4. Cleanup & Repository Safety Verification

- Disposable HA stack `ira-ha-test` torn down cleanly (`docker compose -f docker-compose.ha.yml down -v`): all 13 `ira-ha-*` containers, `ira-ha-net`, and `ira-ha-mongo-1/2/3` volumes removed.
- Temporary token file `loadtest/k6/ha_tokens.json` deleted (`Test-Path` → `False`).
- Unrelated Docker volumes `bondx_phase5_venv` and `bondx_uv_cache` confirmed **preserved**.
- Original `microlend` database on `27017` **untouched**; historical `₹2,000` discrepancy remains unresolved pending owner decision.
- No deployment performed; no paid cloud resources provisioned; no secrets exposed; Phase H-07 not started.

# IRA — Phase H-10 Final Regression Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Host Node.js:** `v24.18.0` | **Docker Engine:** `29.6.2`  
**Overall Automated Regression Result:** **PASS (`100%` — freshly executed in H-10)**

---

## 1. Fresh Phase H-10 Execution Matrix

| Suite / Acceptance Check | Command / Script | Result | Duration |
|---|---|---:|---:|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`25 / 25` suites, `275 / 275` tests PASS** (`0` failed, `0` skipped) | **`54.901 s`** |
| **Mobile Jest** | `npx.cmd jest` | **`8 / 8` suites, `33 / 33` tests PASS** (`0` failed, `0` skipped) | **`6.904 s`** |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | **`3,054` modules transformed, `0` errors** | **`11.97 s`** |
| **Live 3-Node MongoDB Failover (8D)** | `node scratch/h10_mongo_failover_8d.js` | **`PASS`** (`1.03 s` election, `503 DB_ELECTION_UNAVAILABLE`, `1/10` race accepted, `0` dups/fails) | `28 s` |
| **Backup Offsite-Upload Policy** | `node scratch/h10_offsite_policy_test.js` | **`5 / 5` scenarios PASS** (missing/fail/success/local-only/partial cleanup) | `~8 s` |
| **Secret-Scan Reconciliation + `dist/`** | `node scratch/h10_secret_scan_reconcile.js` | **`432 + 41 + 0 + 0 = 473`**, `0` `.env`, `0` source hits (`1` public Firebase client key in `dist/`) | `< 3 s` |

## 2. Focused Suite Highlights Included in Backend/Mobile Totals

- `tests/phaseH10OffsiteScope.test.js` (`2` tests — `scope="offsite_verified"` / `scope="local_only"` / unlabeled compat)
- `tests/phaseH09Hardening.test.js` (`7` tests — PII redaction, strict backup policy, backup freshness metric, `503 > 409` precedence)
- `tests/phaseH07Resilience.test.js` (`12` tests — AES-256-GCM + HMAC, payment failover classification, Redis fallback zero-PII)
- `tests/concurrency.test.js` (`10` concurrent ₹1,100 payments vs ₹1,100 balance → `1` accepted, `9` rejected)
- `tests/phaseH06Integration.test.js`, `phaseH05Observability.test.js`, `phaseH04Firebase.test.js`, `phaseH03RedisRateLimitFallback.test.js`
- `mobile/packages/shared/src/__tests__/legacyPaymentRetry.test.ts` (`4` tests) & `paymentRetry.test.ts` (`4` tests)

## 3. Warnings & Not-Run Items

- Standard Jest `--forceExit` reminder displayed (unchanged); `dotenv@17.3.1` loaded test `.env` without printing secret values.
- `Blocked`: Interactive Android/iOS mobile device E2E (`NO_ADB_IN_PATH`, `NO_EMULATOR_IN_PATH`).
- `External Owner Action Required`: Cloud staging, live Firebase user-signed token, dedicated transactional SMTP with SPF/DKIM/DMARC, scheduled backup cron.

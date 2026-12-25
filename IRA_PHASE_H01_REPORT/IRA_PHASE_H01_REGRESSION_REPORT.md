# IRA Phase H-01 — Regression Report

**Date:** 2026-12-21

---

## 1. Single Fresh Full Backend Execution

- **Command:** `Set-Location <workspace>\backend; npx.cmd jest --runInBand --forceExit`
- **All Suites in One Execution:** **YES**
- **Actual Suite Count:** **`18`** (**18 passed, 0 failed, 0 skipped**)
- **Actual Test Count:** **`228`** (**228 passed, 0 failed, 0 skipped**)
- **Duration:** `28.843 s`

### All 18 Passing Backend Suites
1. `tests/auth.test.js` *(updated `await` for async `comparePassword()`)*
2. `tests/phaseA.test.js` (`7.848 s`)
3. `tests/phaseF03SessionRevocation.test.js`
4. `tests/phaseF02PasswordReset.test.js`
5. `tests/sockets.test.js`
6. `tests/phaseH01Scaling.test.js` *(new — 3 tests)*
7. `tests/loans.test.js`
8. `tests/phaseF02CacheInvalidation.test.js` *(updated RESP `SCAN` handler)*
9. `tests/payments.test.js`
10. `tests/phaseF01.test.js`
11. `tests/security.test.js`
12. `tests/interestModel.test.js`
13. `tests/concurrency.test.js`
14. `tests/borrower.test.js`
15. `tests/googleOtp.test.js`
16. `tests/ai.test.js`
17. `tests/reports.test.js`
18. `tests/phaseG02IndexMigration.test.js`

---

## 2. Mobile, Frontend & Infrastructure Checks

| Check | Exact Command | Result | Details |
|---|---|---|---|
| **Mobile Jest** | `Set-Location <workspace>\mobile; npx.cmd jest` | **PASS (`6/6`, `25/25`)** | `4.32 s`, `0` failed, `0` skipped |
| **Frontend Build** | `Set-Location <workspace>\frontend; npm.cmd run build` | **PASS** | `tsc -b && vite build`, `3,053` modules, `6.63 s`, `0` TS errors |
| **Cross-Instance Docker Suite** | `node scratch/h01_cross_instance_test.js` | **PASS** | `50/50` LB, Redis `SCAN`, cross-node cache, `payment.created` A→B, session revocation A+B |
| **100-VU Load Test** | `node scratch/h01_load_test.js` | **PASS** | `46,087` read reqs (`759.5 RPS`, `p95 = 184.73 ms`, `0%` errors), `20/20` writes (`p95 = 88.59 ms`), `100/100` sockets (`176 ms`), `0` invariant/ledger fails |
| **10-Way Race Re-Verify (`409` fix)** | `node scratch/h01_race_recheck.js` | **PASS** | `1×201`, `4×400`, `5×409`, **`0×500`** |

---

## 3. Safety & Cleanup Confirmation

- Original `microlend` DB: **100% untouched** (never connected to by load tests or seeders).
- `docker-compose.loadtest.yml` stack: **torn down cleanly (`down -v`)**; unrelated Docker volumes (`bondx_phase5_venv`, `bondx_uv_cache`) confirmed intact.
- Pre-existing `140` Git entries: **preserved** (checkpoint backed up to `scratch/pre_phase_h01_backup/`).
- No deployment executed.

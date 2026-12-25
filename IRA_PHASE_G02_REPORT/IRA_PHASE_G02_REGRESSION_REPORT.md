# IRA Phase G-02 — Regression Report

**Date:** 2026-12-21

---

## 1. Baseline Comparison

| Suite | Phase G-01 Baseline | Phase G-02 Result | Status |
|---|---|---|---|
| **Backend Jest (Single Execution)** | `16` suites / `213` tests PASS | **`17` suites / `225` tests PASS** (`40.895 s`, `0` fail, `0` skip) | **PASS** |
| **Mobile Jest** | `6` suites / `25` tests PASS | **`6` suites / `25` tests PASS** (`5.728 s`, `0` fail, `0` skip) | **PASS** |
| **Frontend Build** | `3,053` modules / `0` TS errors | **`3,053` modules / `0` TS errors** (`9.42 s`) | **PASS** |

---

## 2. All 17 Passing Backend Suites (One Fresh Execution)

1. `tests/phaseG02IndexMigration.test.js` (new — 12 tests)
2. `tests/phaseA.test.js` (`12.758 s`)
3. `tests/phaseF03SessionRevocation.test.js` (`7.273 s`)
4. `tests/phaseF02PasswordReset.test.js`
5. `tests/loans.test.js`
6. `tests/phaseF02CacheInvalidation.test.js`
7. `tests/sockets.test.js`
8. `tests/payments.test.js`
9. `tests/security.test.js`
10. `tests/phaseF01.test.js`
11. `tests/auth.test.js`
12. `tests/interestModel.test.js`
13. `tests/concurrency.test.js`
14. `tests/borrower.test.js`
15. `tests/ai.test.js`
16. `tests/reports.test.js`
17. `tests/googleOtp.test.js`

---

## 3. Environment & Database Safety Confirmation

- Original `microlend` DB: **100% untouched** (read-only verified).
- Isolated `docker-compose.replica-set.yml` stack: **shut down with `down -v`**; only `ira-rs-dev` container, network, and dedicated volumes removed (`bondx_phase5_venv`, `bondx_uv_cache` untouched).
- Pre-existing `137` uncommitted Git entries: **preserved** (checkpoint backed up to `scratch/pre_phase_g02_backup/`).
- No deployment executed.

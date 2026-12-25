# IRA Phase F-03 — Regression Report

**Date:** 2026-12-21

---

## 1. Single Fresh Full Backend Execution (Resolves F-02 Reporting Gap)

- **Exact Command:** `Set-Location <workspace>\backend; npx.cmd jest --runInBand --forceExit`
- **All Suites Ran Together in One Execution:** **YES**
- **Actual Suite Count:** **`16`** (**16 passed, 0 failed, 0 skipped**)
- **Actual Test Count:** **`213`** (**213 passed, 0 failed, 0 skipped**)
- **Duration:** `49.325 s`

### All 16 Passing Backend Suites
1. `tests/phaseF03SessionRevocation.test.js` (`8.338 s` — new, 10 tests)
2. `tests/phaseA.test.js` (`14.878 s`)
3. `tests/phaseF02PasswordReset.test.js` (11 tests)
4. `tests/phaseF02CacheInvalidation.test.js` (4 tests)
5. `tests/sockets.test.js`
6. `tests/loans.test.js`
7. `tests/phaseF01.test.js` (12 tests)
8. `tests/interestModel.test.js`
9. `tests/payments.test.js`
10. `tests/auth.test.js`
11. `tests/security.test.js`
12. `tests/concurrency.test.js` (`10` concurrent payments: `1` accepted `201`, `9` rejected `400`, invariant `600 = 1100 - 500`)
13. `tests/borrower.test.js`
14. `tests/ai.test.js`
15. `tests/reports.test.js`
16. `tests/googleOtp.test.js`

---

## 2. Mobile, Frontend Build & ESLint Checks

| Check | Exact Command | Result | Details |
|---|---|---|---|
| **Mobile Jest** | `Set-Location <workspace>\mobile; npx.cmd jest` | **PASS** | `6/6` suites, `25/25` tests (`5.614 s`) |
| **Frontend Build** | `Set-Location <workspace>\frontend; npm.cmd run build` | **PASS** | `tsc -b && vite build`, `3,053` modules, `11.62 s`, `0` TS errors (`Settings-B7h_YxeZ.js` = `10.99 kB` / `3.39 kB` gzip) |
| **ESLint (Touched File)** | `npx.cmd eslint src/pages/Settings/Settings.tsx` | **PASS** | `0` errors, `0` warnings |
| **ESLint (Full `frontend/src`)** | `npx.cmd eslint src` | **PRE-EXISTING ONLY** | `10` errors, `7` warnings — **all in untouched files** (`0` introduced in Phase F-03) |

---

## 3. Database & Repository Safety

- Original `microlend` database: **100% untouched**.
- Disposable `microlend_f03_bench` database: **dropped cleanly**.
- Pre-existing `131` uncommitted entries: **preserved** (checkpoint backed up to `scratch/pre_phase_f03_backup/`).
- No deployment executed.

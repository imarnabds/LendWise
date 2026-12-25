# IRA Phase G-01 — Regression Report

**Date:** 2026-12-21

---

## 1. Full Suite Baseline Comparison

| Suite | Phase F-03 Baseline | Phase G-01 Result | Status |
|---|---|---|---|
| **Backend Jest** | `16` suites / `213` tests PASS | **`16` suites / `213` tests PASS** (`49.631 s`, `0` fail, `0` skip) | **PASS** |
| **Mobile Jest** | `6` suites / `25` tests PASS | **`6` suites / `25` tests PASS** (`5.696 s`, `0` fail, `0` skip) | **PASS** |
| **Frontend Build** | `3,053` modules / `0` TS errors | **`3,053` modules / `0` TS errors** (`11.65 s`) | **PASS** |

*(Zero application source files were modified during Phase G-01; only the standalone dry-run-default additive migration script [`backend/scripts/g01_safe_index_migration.js`](file:///<workspace>/backend/scripts/g01_safe_index_migration.js) was added.)*

---

## 2. All 16 Passing Backend Suites (One Execution)

1. `tests/phaseA.test.js` (`16.584 s` — includes standalone `REQUIRE_TRANSACTIONS=true` `503` guard)
2. `tests/phaseF03SessionRevocation.test.js` (`7.612 s`)
3. `tests/phaseF02PasswordReset.test.js`
4. `tests/sockets.test.js`
5. `tests/phaseF02CacheInvalidation.test.js`
6. `tests/loans.test.js`
7. `tests/security.test.js`
8. `tests/payments.test.js`
9. `tests/phaseF01.test.js`
10. `tests/auth.test.js`
11. `tests/concurrency.test.js` (`10` concurrent payments: `1` accepted `201`, `9` rejected `400`, invariant `600 = 1100 - 500`)
12. `tests/borrower.test.js`
13. `tests/interestModel.test.js`
14. `tests/ai.test.js`
15. `tests/reports.test.js`
16. `tests/googleOtp.test.js`

---

## 3. Safety Confirmation

- Original `microlend` database: **100% untouched** (zero writes, zero index changes, zero `syncIndexes()`).
- Temporary replica set (`g01rs`, port `27018`, DB `ira_phase_g01_rs`): **stopped, dropped, port closed, temp directory deleted**.
- Pre-existing `135` uncommitted entries: **preserved** (checkpoint backed up to `scratch/pre_phase_g01_backup/`).
- No deployment executed.

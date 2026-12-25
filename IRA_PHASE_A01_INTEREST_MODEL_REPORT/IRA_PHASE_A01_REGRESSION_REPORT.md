# IRA Phase A-01 Regression Verification Report

## 1. Before vs After Test Summary

| Suite / Check | Pre-Phase A-01 Baseline | Post-Phase A-01 Result | Status |
|---|---|---|---|
| **Backend Jest (`--runInBand`)** | `11/11` suites, `165/165` tests PASS | **`12/12` suites, `176/176` tests PASS** (`21.028 s`) | **PASS** |
| **Mobile Jest** | `5/5` suites, `22/22` tests PASS | **`6/6` suites, `25/25` tests PASS** (`4.782 s`) | **PASS** |
| **Frontend `tsc -b && vite build`** | PASS (`0` TS errors, `index-nkAfUHVh.js` `78.89 kB`) | **PASS (`0` TS errors, `index-CsLyap9m.js` `79.32 kB` / `23.25 kB` gzip, `5.88 s`)** | **PASS** |
| **ESLint on Changed A-01 Frontend Files** | — | **`0` errors / `0` warnings** | **PASS** |
| **Stale `APR` / `% per year` Production Labels** | Present (BorrowerDashboard, BorrowerMyLoans, Mobile, Report, AI, Swagger) | **`0` remaining** | **PASS** |
| **Legacy DB Mutation Check** | `4` loans without `interestModel` in `microlend` | **`4` loans untouched (`READ_ONLY` script)** | **PASS** |

## 2. Preserved Phase A Security & Payment Guarantees

- `tests/phaseA.test.js`: **PASS** (privilege escalation blocked, unique indexes, OTP log redaction, JWT hardening, invite token activation, payment idempotency, negative allocation rejection).
- `tests/payments.test.js`: **PASS**
- `tests/concurrency.test.js`: **PASS** (10 concurrent payments of ₹1,100 → `Accepted: 1 | Rejected: 9`, final balance `0`, status `Closed`).
- `tests/security.test.js`: **PASS**
- `tests/auth.test.js`, `tests/googleOtp.test.js`, `tests/sockets.test.js`, `tests/borrower.test.js`, `tests/ai.test.js`, `tests/reports.test.js`: **ALL PASS**.

## 3. Known Remaining Prerequisites (Unchanged / Out of Scope)

- **Replica-Set ACID Verification:** Local MongoDB instance remains standalone; full replica-set commit/abort test requires a disposable replica-set environment.
- **Phase A-04 Ledger Discrepancy:** Loan `6a9d345a75596161d6701f44` (`amountPaid: 2000` with missing linked `Payment`) remains untouched pending owner approval.
- **Optional Future Migration:** All 4 historical loans match APR-only diagnostically; any historical reclassification requires a separate backup-verified, approved migration.

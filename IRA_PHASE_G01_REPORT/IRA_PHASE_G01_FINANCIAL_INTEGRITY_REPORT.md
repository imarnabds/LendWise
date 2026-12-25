# IRA Phase G-01 — Financial Integrity Report

**Date:** 2026-12-21  
**Workstream:** `G01-06`

---

## 1. Verified Financial Invariants (Synthetic QA Datasets)

| Invariant | Verification Method | Classification | Result |
|---|---|---|---|
| `principalAmount` unchanged during payment recording | `payments.test.js`, `phaseA.test.js`, G-01 RS test | Verified by automated test + actual DB op | **PASS** |
| Only `Completed` payments affect report totals and `amountPaid` | `phaseF01.test.js`, `phaseF02CacheInvalidation.test.js`, `payments.test.js` | Verified by automated test | **PASS** |
| Completed payments never double counted across reports | `phaseF01.test.js` (Loan AA: `5000 + 10000 = 15000`) | Verified by automated test | **PASS** |
| Rejected/failed payment attempts leave `amountPaid` & `remainingBalance` unchanged | G-01 RS mid-tx abort test (`FORCED_PAYMENT_SAVE_FAILURE`) + `payments.test.js` | Verified through actual DB operation + automated test | **PASS** |
| Concurrent overpayment prevented inside REAL MongoDB transactions | G-01 RS test (`5 × ₹9,200` → `1` fulfilled, `4` rejected, `remainingBalance: 0`, `Closed`) | Verified through actual DB operation | **PASS** |
| Concurrent overpayment prevented in standalone atomic path | `concurrency.test.js` (`10 × ₹1,100` → `1` accepted `201`, `9` rejected `400`) | Verified by automated test | **PASS** |
| `Idempotency-Key` replay (`200`) & payload mismatch (`409`) | `phaseA.test.js` | Verified by automated test | **PASS** |
| Negative/mismatched `principalPortion`/`interestPortion` rejected (`400`) | `phaseA.test.js`, `payments.test.js` | Verified by automated test | **PASS** |
| `FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH` formula unchanged | `interestModel.test.js` (`₹50,000 @ 2%/mo × 6 = ₹6,000 interest, ₹56,000 payable`) | Verified by automated test | **PASS** |
| Legacy loans lacking `interestModel` remain `LEGACY_STORED_VALUES` | `interestModel.test.js` + read-only `microlend` check (`4` historical loans untouched) | Verified by automated test + read-only inspection | **PASS** |

---

## 2. Unchanged Policy Boundaries

- No new payment allocation policy (principal-first vs interest-first vs proportional) was invented.
- No early-repayment rebate or prepayment penalty rules were added.
- No EMI rounding changes were made.
- Historical loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) remains untouched pending owner approval.

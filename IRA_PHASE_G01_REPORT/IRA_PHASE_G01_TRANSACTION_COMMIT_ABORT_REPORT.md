# IRA Phase G-01 — Transaction Commit & Abort Report

**Date:** 2026-12-21  
**Workstream:** `G01-01`  
**Script:** `scratch/g01_rs_acid_test.js`  
**Target:** Disposable MongoDB `8.3.4` single-node replica set (`g01rs`, `127.0.0.1:27018`, DB `ira_phase_g01_rs`) — **original `microlend` DB untouched**.  
**Classification:** **Verified through actual database operation (PASS — 5/5 scenarios)**

---

## 1. Replica-Set ACID Verification Results

| # | Test Scenario | Result | Exact Evidence |
|---|---|---|---|
| 1 | `paymentService.supportsTransactions()` on RS | **PASS** | Returned `true` (`setName: "g01rs"`, `isWritablePrimary: true`) |
| 2 | Raw multi-document **COMMIT** (`g01_raw_a` + `g01_raw_b`) | **PASS** | Outside-session reads returned `docA: { v: 100 }` and `docB: { v: 200 }` |
| 3 | Raw multi-document **ABORT** (true DB rollback) | **PASS** | Threw `INTENTIONAL_MID_TX_FAILURE` before commit; after `abortTransaction()`, `docAExistsAfterAbort: false`, `docBExistsAfterAbort: false` |
| 4 | Real `paymentService.recordPayment()` **COMMIT** (`REQUIRE_TRANSACTIONS=true`) | **PASS** | `transactional: true`, `amountPaid: 2000`, `remainingBalance: 9200`, `paymentCount: 1` |
| 5 | Real `paymentService.recordPayment()` **MID-TX ABORT** (forced `Payment.prototype.save` failure *after* `Loan.findOneAndUpdate`) | **PASS** | `errorPropagated: "FORCED_PAYMENT_SAVE_FAILURE"`, `loanAmountPaidAfterAbort: 2000`, `loanRemainingAfterAbort: 9200`, `paymentCountAfterAbort: 1` (**zero partial write**) |
| 6 | Concurrent overpayment race (`5 × ₹9,200` against `remainingBalance = ₹9,200`) | **PASS** | `fulfilled: 1`, `rejected: 4`, `finalAmountPaid: 11200`, `finalRemainingBalance: 0`, `finalStatus: "Closed"`, `finalPaymentCount: 2` |

---

## 2. Standalone Fail-Closed Verification

- **Test:** `backend/tests/phaseA.test.js` → `rejects writes with 503 when REQUIRE_TRANSACTIONS=true on standalone MongoDB`
- **Status:** **Verified by automated test (PASS)**
- When `REQUIRE_TRANSACTIONS=true` on a standalone MongoDB instance (`setName: null`), `paymentService.recordPayment()` refuses to write and returns HTTP `503` — never silently falling back to non-transactional writes.

---

## 3. Cleanup Confirmation

- Disposable database `ira_phase_g01_rs` dropped cleanly.
- Temporary `mongod.exe` terminated; port `27018` confirmed closed (`Get-NetTCPConnection`).
- Temporary dbpath directory removed.

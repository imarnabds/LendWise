# IRA Phase H-01 — Financial Integrity Report (Under Load)

**Date:** 2026-12-21  
**Target:** Disposable `ira_loadtest` DB (`1,000` loans, `5,000+` payments) — **original `microlend` DB untouched**  
**Classification:** **`VERIFIED THROUGH ACTUAL LOAD TEST`**

---

## 1. Post-Load Full Reconciliation Audit

| Check | Loans Checked | Failures | Result |
|---|---:|---:|---|
| Balance invariant (`totalPayable - amountPaid === remainingBalance`) | `1,000` | **`0`** | **PASS** |
| Ledger reconciliation (`SUM(Completed payments) === loan.amountPaid`) | `1,000` | **`0`** | **PASS** |
| Pre-load seed invariant check | `1,000` | **`0`** | **PASS** |

## 2. Concurrent Transactional Write Verification

- **20 distinct concurrent idempotent payments:** `20/20` HTTP `201`, `0%` errors, `p95 = 88.59 ms`.
- **Duplicate `Idempotency-Key` replay:** HTTP **`200`** (no duplicate record).
- **Mismatched payload `Idempotency-Key` reuse:** HTTP **`409`**.
- **10-way concurrent full-balance overpayment race:**
  - Before `errorHandler.js` fix: `1×201`, `1×400`, `8×500` (zero double-charge).
  - After `errorHandler.js` fix: **`1×201`, `4×400`, `5×409`, `0×500`** (zero double-charge, clean `409 Conflict`!).
- **Cross-node isolation:** Zero cross-user data leakage observed across `46,087` read requests and `100` concurrent Socket.IO connections.

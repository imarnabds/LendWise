# IRA Phase H-02 — Financial Integrity & Concurrency Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-06 — Post-soak 1,000-loan ledger reconciliation & live 10-way concurrent full-payoff race verification on the H-02 stack  
**Database:** Isolated disposable MongoDB 8.0 replica set `ira_loadtest` (`REQUIRE_TRANSACTIONS=true`). **Original `microlend` DB remained 100% untouched.**

---

## 1. Post-Soak 1,000-Loan Reconciliation (`h02_ops.js monitor`)

After the 10-minute 100-VU `k6` soak (and mid-soak real `₹25` heartbeat payment committed via `ira-node-a`), `h02_ops.js` queried **all `1,000` loans** and independently aggregated every `Completed` record in the `payments` collection:

| Check | Scope | Failures | Result |
|---|---:|---:|---|
| Loan balance invariant (`totalPayable - amountPaid === remainingBalance`, tolerance `0.02`) | `1,000` loans | **`0`** | **PASS** |
| Ledger sum match (`SUM(Completed payments) === loan.amountPaid`, tolerance `0.02`) | `1,000` loans | **`0`** | **PASS** |

---

## 2. Live 10-Way Concurrent Full-Payoff Race (`scratch/h01_race_recheck.js`)

Executed immediately post-soak against loan `6b29520298ddfe26a9635fed` on the live two-node native-`bcrypt` + Redis-rate-limit stack (`10` distinct `Idempotency-Key` values fired simultaneously via `Promise.all` for the exact full remaining balance):

| HTTP Status | Count | Meaning |
|---|---:|---|
| **`201 Created`** | **`1`** | Exactly one atomic payoff transaction committed. |
| **`409 Conflict`** | **`9`** | WiredTiger `WriteConflict` (`code === 112` / `TransientTransactionError`) mapped cleanly by `errorHandler.js`. |
| **`500 Internal Server Error`** | **`0`** | Zero unhandled server errors or double-payments. |

- `zero500s`: **`true`**
- `exactlyOne201`: **`true`**

---

## 3. Historical `microlend` Ledger Discrepancy Reminder

- Loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy in the original `microlend` DB, documented in Phase G-01) was **NOT** touched or altered. It remains **`UNRESOLVED — OWNER DECISION REQUIRED`**.

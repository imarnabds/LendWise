# IRA — FINANCIAL LEDGER RECONCILIATION REPORT (PHASE A-04)

**Investigation Date:** 2026-12-21  
**Database Inspected (Read-Only):** `mongodb://127.0.0.1:27017/microlend`  
**Modifications Made to Existing Data:** **NONE**

---

## 1. Reconciliation Tool Outcome (`node backend/reconcile_audit.js`)

- Total Users: **12**
- Total Loans: **4** (all `Active`)
- Total Payments: **2**
- Financial Invariant (`remainingBalance = totalPayable - amountPaid`): **4 PASS, 0 FAIL**
- Orphan Records: **0**
- Status Sanity: **0 mismatches**
- **Payment Ledger Reconciliation (`SUM(payments) vs loan.amountPaid`):** **3 PASS, 1 FAIL (exit code 1)**

---

## 2. Discrepancy Record Details (Anonymized)

| Field | Value |
|---|---|
| Loan ID | `6a9d345a75596161d6701f44` |
| `principalAmount` | ₹10,000 |
| `interestRate` | `12%` |
| `durationMonths` | `12` |
| `totalInterest` | ₹1,200 |
| `totalPayable` | ₹11,200 |
| **`amountPaid` (stored on Loan)** | **₹2,000** |
| **`remainingBalance` (stored on Loan)** | **₹9,200** |
| **Linked `Completed` Payment records** | **0 (SUM = ₹0)** |
| **Reconciliation Difference** | **₹2,000** |
| `status` | `Active` |
| `createdAt` | `2026-09-06T09:37:30.392Z` |
| `updatedAt` | `2026-09-06T09:37:30.392Z` |
| `__v` | `0` |

---

## 3. Forensic Evidence & Root-Cause Classification

Comparison against all other loans in `microlend`:

- Loans `6a9bbc743931e5ce316a6f2b` and `6a9bbce1e77ebee9a15a970d` (created `2026-09-05`): `updatedAt` is ~45 ms **after** `createdAt`, both have **1 matching Payment document (`₹2,000`)**, and both appear clearly in `backend/logs/combined.log` (smoke-test entries `Smoke Borrower`).
- Loan `6a9d345a75596161d6701f44` (created `2026-09-06T09:37:30.392Z`): **`createdAt === updatedAt` to the exact millisecond**, `__v: 0`, **0 Payment documents**, and **0 occurrences in `backend/logs/combined.log` or `backend/logs/error.log`**.

**Classification:** **LIKELY DIRECT DB SEED / MANUAL INSERT** (bypassing `POST /api/payments`), **OR** an early test run whose `Payment` document was removed/never written. Note that there is **zero evidence** of an HTTP partial payment failure in the backend logs.

*(Secondary observation — loan `6a9d3903c7799e15d49b1650`: `principal: 5000`, `interestRate: 2`, `duration: 12`, `totalInterest: 100`. That record passes `reconcile_audit.js` because `amountPaid: 0`, but it is real evidence of the Phase A-01 Monthly-vs-APR interest rate mismatch.)*

---

## 4. Recommended Remediation Options (Approval Required)

**DO NOT execute any option without explicit product owner approval and a verified `mongodump` backup:**

1. **Option A (Recommended if test/seed data):** Verify whether `6a9d345a75596161d6701f44` is a disposable smoke-test loan. If confirmed non-production, archive or remove it in an explicit maintenance script.
2. **Option B (If a real ₹2,000 offline payment occurred):** Obtain lender/borrower confirmation and receipt reference, then insert an accurately dated, clearly tagged historical reconciliation `Payment` record (`mode`, `reference`, `paymentDate`).
3. **Option C (If no ₹2,000 payment ever occurred):** Reset `amountPaid: 0` and `remainingBalance: 11200` with an accompanying audit note.

**Current Status:** **APPROVAL-BLOCKED** — Original record preserved completely untouched.

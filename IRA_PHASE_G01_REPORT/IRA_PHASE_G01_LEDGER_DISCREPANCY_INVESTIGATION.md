# IRA Phase G-01 — Historical ₹2,000 Ledger Discrepancy Investigation

**Date:** 2026-12-21  
**Workstream:** `G01-04`  
**Target Loan ID:** `6a9d345a75596161d6701f44`  
**Original `microlend` Database:** **100% untouched (read-only queries only)**  
**Classification:** **`UNRESOLVED` — Approval Required Before Any Modification**

---

## 1. Exact Read-Only Record Evidence (PII-Free)

### Target Loan (`6a9d345a75596161d6701f44`)
| Field | Value |
|---|---:|
| `principalAmount` | `₹10,000` |
| `interestRate` | `12` (`interestModel: null` — legacy) |
| `durationMonths` | `12` |
| `totalInterest` | `₹1,200` |
| `totalPayable` | `₹11,200` |
| `amountPaid` | **`₹2,000`** |
| `remainingBalance` | `₹9,200` (`11200 - 2000`, internally consistent) |
| `emi` | **`0`** |
| `status` | `Active` |
| `deletedAt` | `null` |
| `startDate` | `2026-01-01T00:00:00.000Z` |
| `createdAt` | `2026-09-06T09:37:30.392Z` |
| `updatedAt` | `2026-09-06T09:37:30.392Z` (`createdAt === updatedAt`) |
| `__v` | `0` |

### Associated Payment Search
- Payments matching `loanId: ObjectId("6a9d345a75596161d6701f44")`: **`0`** (`Completed: 0`, `Processing: 0`, `Failed: 0`, `Other: 0`)
- Payments matching string `loanId: "6a9d345a75596161d6701f44"`: **`0`**
- Total `payments` in entire `microlend` DB: **`2`** (sum `₹4,000`)
- Orphan payments in entire `microlend` DB: **`0`**
- Hits for `6a9d345a75596161d6701f44` in `backend/logs/combined.log` & `error.log`: **`0`**

---

## 2. Comparative Context Across All 4 Loans in `microlend`

| Loan ID | `createdAt` | `updatedAt` | `emi` | `amountPaid` | Linked Payments |
|---|---|---|---:|---:|---:|
| `6a9bbc743931e5ce316a6f2b` | `2026-09-05T06:53:40.622Z` | `2026-09-05T06:53:40.670Z` (`+48ms`) | `933.33` | `₹2,000` | `1` (`2026-09-05T06:53:40.677Z`, `+7ms`) |
| `6a9bbce1e77ebee9a15a970d` | `2026-09-05T06:55:29.548Z` | `2026-09-05T06:55:29.593Z` (`+45ms`) | `933.33` | `₹2,000` | `1` (`2026-09-05T06:55:29.599Z`, `+6ms`) |
| **`6a9d345a75596161d6701f44`** | `2026-09-06T09:37:30.392Z` | `2026-09-06T09:37:30.392Z` (`+0ms`) | **`0`** | **`₹2,000`** | **`0`** |
| `6a9d3903c7799e15d49b1650` | `2026-09-06T09:57:24.023Z` | `2026-09-06T09:57:24.023Z` (`+0ms`) | `425` | `₹0` | `0` |

### Evidence Analysis (Distinguishing Circumstantial vs Proof)
- Both `2026-09-05` loans show `updatedAt` advancing `45–48 ms` after `createdAt`, followed `6–7 ms` later by a `Completed` `₹2,000` `Payment` document (normal two-step write sequence).
- `6a9d345a75596161d6701f44` differs in having **`emi: 0`**, **`createdAt === updatedAt`**, and **`0` payments**. This is **consistent with** a direct database insert/seed or legacy pre-payment test record created with `amountPaid: 2000` and `remainingBalance: 9200` already set — **however**, because no creation script log, backup snapshot, or MongoDB audit log from `2026-09-06` exists, neither `createdAt === updatedAt` nor missing application logs constitutes conclusive proof.
- **Classification:** **`UNRESOLVED`**.

---

## 3. Recommended Options (Owner Approval Required — Zero Changes Made)

- **Option A (If verified synthetic test record):** Archive and remove the test loan after taking a backup.
- **Option B (If verified real historical ₹2,000 repayment):** Record a verified, clearly annotated historical reconciliation payment referencing external bank/cash proof (with owner sign-off).
- **Option C (If no payment actually occurred):** Reset `amountPaid` to `0` and `remainingBalance` to `11200` with an explicit audit record.

**Additional evidence required to resolve:** External bank/cash receipt for `2026-09-06` (or confirmation from the product owner that this was a synthetic QA/seed loan).

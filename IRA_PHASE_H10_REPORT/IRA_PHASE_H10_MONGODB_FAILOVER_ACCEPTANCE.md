# IRA — Phase H-10 Live 3-Node MongoDB Failover Acceptance (Docker 8D)

**Date:** 2026-12-22  
**Evidence Label:** **Locally Tested Only** *(isolated disposable 3-node `mongo:8.0` replica set `ira-h10-rs0`, database `ira_h10_test` — original `microlend` DB completely untouched)*  
**Script:** `scratch/h10_mongo_failover_8d.js` *(invokes IRA's real Mongoose models, `paymentService.recordPayment`, and `errorHandler`)*  
**Overall Result:** **`PASS`**

---

## 1. Topology & Setup

- `3` healthy `mongo:8.0` containers (`ira-h10-m1`, `ira-h10-m2`, `ira-h10-m3`, loopback-only ports `27041–27043`, replica set `ira-h10-rs0`).
- Initial writable primary: **`ira-h10-m2`** (`isWritablePrimary: true`, `REQUIRE_TRANSACTIONS=true`, `w=majority`).
- Synthetic `FLAT_MONTHLY_SIMPLE` loans seeded:
  - `loanSeq`: principal `₹10,000`, total interest `₹1,200`, `totalPayable: ₹11,200`.
  - `loanRace`: principal `₹1,000`, total interest `₹100`, `totalPayable: ₹1,100`.

## 2. Measured Acceptance Results

| # | Scenario | Result | Exact Measured Output |
|---|---|---|---|
| 1 | Sequential payment (`₹500`) | **PASS** | `transactional: true` |
| 2 | Duplicate replay with exact same `Idempotency-Key` | **PASS** | `replayDetected: true` |
| 3 | Same `Idempotency-Key` with changed payload (`₹600`) | **PASS** | **`409 IDEMPOTENCY_CONFLICT` (`retryable: false`, `retryAfter: null`)** |
| 4 | Primary step-down (`rs.stepDown(30, 5)`) during `₹1,000` write | **PASS** | **`ira-h10-m2 → ira-h10-m1`** in **`1,032 ms` (`1.03 s`)** |
| 5 | First attempt error classification during election | **PASS** | Raw `MongoServerError` **`code: 10107`** → **`503 DB_ELECTION_UNAVAILABLE` (`retryable: true`, `Retry-After: 2`)** *(no HTTP 500!)* |
| 6 | Retry with exact same `Idempotency-Key` on new primary | **PASS** | `ok: true`, `transactional: true`, `idempotentReplay: false`, **`updatedBalance: 9700`** (`11,200 - 500 - 1,000 = 9,700`) |
| 7 | Concurrent 10-way payment race (`10 × ₹1,100` vs `₹1,100` balance) | **PASS** | **`accepted: 1`**, **`rejected: 9`** (`409 TRANSACTION_CONFLICT`, `retryable: true`, `Retry-After: 2`) |
| 8 | Full ledger reconciliation | **PASS** | **`loansChecked: 2`**, **`completedPayments: 3`** (`totalCollected: 2600`), **`duplicateIdempotencyKeys: 0`**, **`invariantFails: 0`**, **`ledgerFails: 0`** |

## 3. Cleanup
All `ira-h10-m1`, `ira-h10-m2`, `ira-h10-m3` containers, volumes, and `ira-h10-rs-net` removed cleanly inside the script's `finally` block.

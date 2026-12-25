# IRA — Phase H-09 Payment Error Classification Report

**Date:** 2026-12-22  
**Evidence Label:** **Implemented & Verified**

---

## 1. Deterministic Precedence Policy (`backend/middleware/errorHandler.js`)

Updated [`backend/middleware/errorHandler.js`](file:///<workspace>/backend/middleware/errorHandler.js) so database unavailability **always** takes precedence over transaction conflict labels:

| Priority | Match Condition | HTTP | `errorCode` | `retryable` | `Retry-After` |
|---:|---|---:|---|:---:|:---:|
| **1** | Mongo codes `91, 189, 10107, 11600, 11602, 13435, 13436`, `MongoNetwork*` / `MongoServerSelectionError` / `MongoNotConnectedError`, `UnknownTransactionCommitResult`, `RetryableWriteError` | **`503`** | **`DB_ELECTION_UNAVAILABLE`** | **`true`** | **`2`** |
| **2** | `WriteConflict` (`112`) or `TransientTransactionError` *(without Priority 1 signal)* | **`409`** | **`TRANSACTION_CONFLICT`** | **`true`** | **`2`** |
| **3** | `CastError`, explicit `VALIDATION_ERROR`, `INSUFFICIENT_BALANCE`, `IDEMPOTENCY_CONFLICT`, `DUPLICATE_KEY` (`11000`), `INTERNAL_ERROR` | `400`/`409`/`500` | Explicit code | **`false`** | — |

## 2. Automated Verification (`phaseH09Hardening.test.js` + `phaseH07Resilience.test.js`)

- Combined `code: 10107` + `hasErrorLabel('TransientTransactionError')` → **`503 DB_ELECTION_UNAVAILABLE`**, `retryable: true`, `Retry-After: 2` (`PASS`).
- Pure `code: 112` + `hasErrorLabel('TransientTransactionError')` → **`409 TRANSACTION_CONFLICT`**, `retryable: true`, `Retry-After: 2` (`PASS`).
- Web (`frontend/src/utils/paymentRetry.ts`), mobile shared (`mobile/packages/shared/src/api/endpoints.ts`), and legacy mobile (`mobile/src/api/client.ts` + `RecordPaymentScreen.tsx`) all preserve exact original `Idempotency-Key`, apply bounded retries strictly to retryable responses, and never retry validation/balance/idempotency-conflict errors.

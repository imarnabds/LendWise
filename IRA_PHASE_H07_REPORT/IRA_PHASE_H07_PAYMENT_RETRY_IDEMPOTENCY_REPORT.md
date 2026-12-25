# IRA — Phase H-07 Payment Retry & Idempotency Report

**Date:** 2026-12-22  
**Context:** Phase H-06 recorded `8 / 2,044` transient payment write failures during an `11.68 s` live MongoDB primary election (`REQUIRE_TRANSACTIONS=true`, `w: "majority"`). Both backends survived and final reconciliation passed (`500` loans, `5,823` payments, `0` fails). Phase H-07 makes those transient errors machine-distinguishable and safe to retry end-to-end.

---

## 1. Changes Implemented

### Backend
- [`backend/middleware/errorHandler.js`](file:///<workspace>/backend/middleware/errorHandler.js):
  - Returns deterministic `errorCode` and `retryable: boolean` on every error response.
  - Classifies MongoDB failover/election codes (`91`, `189`, `10107`, `11600`, `11602`, `13435`, `13436`), network errors (`MongoNetworkError`, `MongoNetworkTimeoutError`, `MongoServerSelectionError`, `MongoNotConnectedError`), `UnknownTransactionCommitResult`, and `RetryableWriteError` as **`503 DB_ELECTION_UNAVAILABLE` (`retryable: true`, `Retry-After: 2`)**.
  - Classifies `WriteConflict` (`112`) and `TransientTransactionError` as **`409 TRANSACTION_CONFLICT` (`retryable: true`, `Retry-After: 2`)**.
  - Preserves non-retryable classifications for `VALIDATION_ERROR` (`400`), `INSUFFICIENT_BALANCE` (`400`), `IDEMPOTENCY_CONFLICT` (`409`), `DUPLICATE_KEY` (`409`), and `INTERNAL_ERROR` (`500`).
- [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js):
  - Tags `INSUFFICIENT_BALANCE` (`retryable: false`), `IDEMPOTENCY_CONFLICT` (`retryable: false`), and `DB_ELECTION_UNAVAILABLE` (`503`, `retryable: true`).
  - Wraps `session.abortTransaction()` safely when a primary steps down mid-transaction.
  - Extends duplicate-idempotency-key race replay handling (`error.code === 11000`) to both transactional and non-transactional paths.

### Web Frontend
- [`frontend/src/api.ts`](file:///<workspace>/frontend/src/api.ts): attaches `status`, `errorCode`, `retryable`, `retryAfterSec`, and `data` to thrown `Error` objects.
- [`frontend/src/utils/paymentRetry.ts`](file:///<workspace>/frontend/src/utils/paymentRetry.ts): implements `classifyPaymentError()` (5 kinds: `validation`, `insufficient_balance`, `idempotency_conflict`, `temporary_outage`, `server_error`) and `executeIdempotentPaymentWithRetry()` (rejects blank key, preserves exact `Idempotency-Key`, bounded backoff, never retries non-retryable errors).
- [`frontend/src/pages/Lender/RecordPayment.tsx`](file:///<workspace>/frontend/src/pages/Lender/RecordPayment.tsx):
  - Rotates `idempotencyKeyRef.current` **only** after confirmed acceptance (`201` / `200` replay) or explicit user edits.
  - Preserves exact `Idempotency-Key` across temporary failures.
  - Displays clear inline alert banner distinguishing temporary outage (with **"Retry Same Payment Safely"** button) from validation/balance/conflict/permanent errors.

### Mobile Shared
- [`mobile/packages/shared/src/api/client.ts`](file:///<workspace>/mobile/packages/shared/src/api/client.ts): attaches `errorCode`, `retryable`, and `retryAfterSec`.
- [`mobile/packages/shared/src/api/endpoints.ts`](file:///<workspace>/mobile/packages/shared/src/api/endpoints.ts): adds `classifyPaymentError()` and `apiRecordPaymentWithRetry()` with strict non-empty `idempotencyKey` guard and bounded exponential backoff.
- [`mobile/packages/shared/src/types/payments.ts`](file:///<workspace>/mobile/packages/shared/src/types/payments.ts): adds optional `paymentDate`, `mode`, `interestPortion`, `principalPortion` to `RecordPaymentPayload`.

---

## 2. Classification Matrix

| Scenario | HTTP | `errorCode` | `retryable` | `Retry-After` | Client Behavior |
|---|---:|---|:---:|:---:|---|
| Validation / invalid ID | `400` | `VALIDATION_ERROR` | `false` | — | Show message; do not retry |
| Closed loan / exceeds balance | `400` | `INSUFFICIENT_BALANCE` | `false` | — | Show message; do not retry |
| Same key, different payload | `409` | `IDEMPOTENCY_CONFLICT` | `false` | — | Prompt user to review; do not retry |
| Duplicate replay (same payload) | `200` | — (`idempotentReplay: true`) | — | — | Treat as confirmed success; rotate key |
| MongoDB `WriteConflict` / `TransientTransactionError` | `409` | `TRANSACTION_CONFLICT` | `true` | `2` | Bounded retry with **same `Idempotency-Key`** |
| MongoDB election / step-down / network / unknown commit | `503` | `DB_ELECTION_UNAVAILABLE` | `true` | `2` | Bounded retry + safe retry button with **same `Idempotency-Key`** |
| Unexpected permanent server error | `500` | `INTERNAL_ERROR` | `false` | — | Show generic error; do not auto-retry |

---

## 3. Verification Status

- **Implemented & Verified:** Backend error-handler tests (`phaseH07Resilience.test.js`), mobile shared retry/idempotency tests (`paymentRetry.test.ts`), existing backend concurrency & idempotency tests (`concurrency.test.js`, `phaseA.test.js`), frontend `tsc -b && vite build`.
- **Locally Tested Only:** End-to-end live failover reconciliation verified in H-06 (`500` loans, `5,823` payments, `0` fails).
- **External Owner Action Required:** Re-verify UX banner & retry flow against real MongoDB Atlas primary step-down in staging (`rs.stepDown()` or Atlas Test Failover).

# IRA — Phase H-08 Payment Failover & Retry Acceptance Report

**Date:** 2026-12-22

---

## 1. Source Inspection & Consistency Check

| Module | Behavior Audited | Status / Finding | Evidence Label |
|---|---|---|---|
| `backend/middleware/errorHandler.js` | Classifies `10107`/`189`/`11600`/`91`, `MongoNetworkError`, `UnknownTransactionCommitResult` → `503 DB_ELECTION_UNAVAILABLE` (`retryable: true`, `Retry-After: 2`); `112`/`TransientTransactionError` → `409 TRANSACTION_CONFLICT` (`retryable: true`, `Retry-After: 2`); `VALIDATION_ERROR`, `INSUFFICIENT_BALANCE`, `IDEMPOTENCY_CONFLICT` → `retryable: false`. | **PASS** *(Note: `TransientTransactionError` check precedes `TRANSIENT_MONGO_CODES`, so an error carrying both returns `409` instead of `503`; both are `retryable: true`.)* | Implemented & Verified |
| `backend/services/paymentService.js` | Safe `try/catch` around `abortTransaction()` during primary step-down; duplicate-key `11000` replay lookup covers both transactional & non-transactional paths; tags `INSUFFICIENT_BALANCE` / `IDEMPOTENCY_CONFLICT` / `DB_ELECTION_UNAVAILABLE`. | **PASS** | Implemented & Verified |
| `frontend/src/api.ts` + `frontend/src/utils/paymentRetry.ts` + `frontend/src/pages/Lender/RecordPayment.tsx` | Preserves exact `Idempotency-Key` on failure, rotates only after `201`/`200` replay or explicit user edit; bounded retry helper rejects missing key; displays **"Retry Same Payment Safely"** button on temporary outage. | **PASS** | Implemented & Verified |
| `mobile/packages/shared/src/api/client.ts` + `endpoints.ts` + `types/payments.ts` | Exposes `errorCode`/`retryable`/`retryAfterSec`; `apiRecordPaymentWithRetry` requires non-empty `idempotencyKey` and preserves exact key across retries (`paymentRetry.test.ts` `4/4` PASS). | **PASS** | Implemented & Verified |
| `mobile/src/screens/Lender/RecordPaymentScreen.tsx` *(legacy pre-monorepo screen)* | Calls legacy `apiRecordPayment()` **without** `idempotencyKey` or `apiRecordPaymentWithRetry`. | **GAP DOCUMENTED** *(Do not assume legacy screen has retry/idempotency until migrated to `packages/shared`.)* | Implemented & Verified (source inspection) |
| `backend/config/security.js` `redactSensitive()` | Covers passwords, tokens, OTPs, secrets — **does not** redact `email`, `phone`, or `mobileOrEmail` in 5xx error logs. | **GAP DOCUMENTED** | Implemented & Verified (source inspection) |

## 2. Live Failover Acceptance Status

| Check | Status | Notes |
|---|---|---|
| Fresh H-08 live MongoDB election + write + same-key retry acceptance | **Blocked** | Docker Desktop daemon offline in H-08. |
| Earlier H-06 live 3-node MongoDB failover evidence | **PASS (Earlier Phase)** | `ira-ha-mongo-1 → ira-ha-mongo-2` (`11.68 s`), `500` loans / `5,823` payments reconciled, **`0` invariant fails, `0` ledger fails**. |
| Fresh H-08 concurrency & idempotency Jest tests (`concurrency.test.js`, `phaseA.test.js`, `phaseH07Resilience.test.js`) | **PASS** | `10` concurrent ₹1,100 payments against ₹1,100 loan → `1` accepted (`201`), `9` rejected (`400`); closed loan rejects subsequent payment (`400`). |

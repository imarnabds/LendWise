# Security Policy, Durable Storage, Account Isolation & Payment Safety — IRA

## Explicit `ira_*` Database Namespace Policy

Enforced by `backend/config/db.js` and `backend/config/validateEnv.js`:
- Every application database name MUST match `/^ira_[a-zA-Z0-9_-]{1,60}$/`.
- Rejected: arbitrary names, protected legacy/system names (`microlend`, `lendwise`, `admin`, `local`, `config`), malformed URIs, missing DB names (`?authSource=admin` stripped), and URI vs `MONGO_DB_NAME` conflicts.
- `production` rejects `localhost`/`127.0.0.1`/`0.0.0.0`/`::1` unless `ALLOW_LOCAL_MONGO_IN_PROD=true`.
- Historical `microlend` protection guards remain **intact**.

## Request-Immutable Transaction Retry Policy

- `backend/controllers/paymentController.js` strictly allowlists (`loanId`, `amount`, `interestPortion`, `principalPortion`, `paymentDate`, `mode`, `notes`, `idempotencyKey`) — stripping `_maxTxAttempts`, `_maxCommitRetries`, `_baseBackoffMs`, `_sleepFn`, and `installmentId`.
- `backend/services/paymentService.js` enforces immutable limits: `HARD_MAX_TX_ATTEMPTS = 5`, `HARD_MAX_COMMIT_RETRIES = 4`, `DEFAULT_BASE_BACKOFF_MS = 25`, `MAX_BACKOFF_MS = 400`.
- `_createRecordPaymentForTests` is exported only when `NODE_ENV === 'test'` and clamped to hard limits.

## Mandatory Owner-Scoped Durable Payment-Intent Storage

- **NO silent in-memory fallback in production** on either Web or Mobile.
  - Web (`frontend/src/utils/paymentIntentStore.ts`): verifies `window.localStorage` availability, `setItem()`, and **read-back equality** (ownerUserId, idempotencyKey, payload) before submitting any payment. Throws `PaymentIntentStorageError` on unavailable/quota/read-back failure.
  - Mobile (`mobile/packages/shared/src/storage/paymentIntentStore.ts`): verifies `SecureStore.isAvailableAsync()`, `setItemAsync()`, and **read-back equality** before submitting any payment. Throws `MobilePaymentIntentStorageError` on unavailable/write/read-back failure.
  - Explicit injectable test adapters (`_setPaymentIntentStorageAdapterForTests`, `_setMobilePaymentIntentAdapterForTests`) exist strictly for unit tests.
- **Cross-account isolation:** Every intent is stored under `${ownerUserId}::${scope}` using the stable authenticated lender ID (`user.id`). Logout and account switches NEVER delete unresolved intents. Another lender cannot read, retry, or clear another user's intent. Missing `ownerUserId` blocks recovery and submission.
- **Data minimization & browser exposure disclosure:** Stored records contain ONLY `ownerUserId`, `scope`, `idempotencyKey`, `payload` (`loanId`, `amount`, `interestPortion`, `principalPortion`, `paymentDate`, `mode`, optional `notes`), `status`, timestamps, and last error code/message. **NO** borrower names, auth tokens, passwords, session cookies, or provider credentials are stored. **Disclosure:** Browser `localStorage` is plaintext (NOT encrypted and NOT protected against XSS); unresolved intents are retained until explicit resolution/reconciliation and are never silently purged. Mobile uses encrypted `expo-secure-store` (iOS Keychain / Android Keystore).

## Ambiguous Response Handling & Reconciliation

- **Uncertain & retryable (`mustPreserveIntent: true`, `retryable: true`):** HTTP `500–599`, `408`, `429`, `409 TRANSACTION_CONFLICT`, `503 DB_ELECTION_UNAVAILABLE`, unstatused `TypeError`, `AbortError`, `TimeoutError`, and network error messages.
- **Conflict requiring manual reconciliation (`reconciliation_required`, `mustPreserveIntent: true`, `retryable: false`):** `409 IDEMPOTENCY_CONFLICT`. Original key & payload are preserved, editing/new submission is locked, and the user reconciles via lender-scoped `GET /api/payments/by-idempotency-key/:key` before acknowledging & clearing.
- **Unknown / unmapped errors (including `401` session expiration):** `mustPreserveIntent: true` (never silently discarded).
- **Definitive pre-commit rejection (`definitiveRejection: true`, clears intent):** validated `400`/`422` (`VALIDATION_ERROR`, `INSUFFICIENT_BALANCE`), `403` (`FORBIDDEN`), `404` (`NOT_FOUND`).

## Unconditional Financial Transaction Safety

- **`REQUIRE_TRANSACTIONS=false` is forbidden in ALL environments.**
- Standalone MongoDB always fails closed with retryable **`503 DB_ELECTION_UNAVAILABLE`**.
- Same-session `commitWithRetry()` handles `UnknownTransactionCommitResult` with replay lookup fallback.
- Post-commit side effects run **strictly once** after confirmed commit.

## Public-Release Secret Scan Summary (`607 / 607` Files)

- Verified with `comprehensive_secret_scan.js` after cleanup (exact counts recorded in `IRA_FINAL_RELEASE_REVIEW_REPORT.md`).

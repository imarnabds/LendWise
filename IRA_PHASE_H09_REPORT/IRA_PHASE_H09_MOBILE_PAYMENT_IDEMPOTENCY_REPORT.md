# IRA — Phase H-09 Mobile Payment Idempotency Report

**Date:** 2026-12-22  
**Evidence Label:** **Implemented & Verified**

---

## 1. Reachability Finding

Source search confirmed `mobile/src/screens/Lender/RecordPaymentScreen.tsx` **IS actively reachable** in the mobile navigation stack:
- [`mobile/src/navigation/LenderTabs.tsx`](file:///<workspace>/mobile/src/navigation/LenderTabs.tsx#L12) imports `RecordPaymentScreen`.
- [`mobile/src/navigation/LenderTabs.tsx`](file:///<workspace>/mobile/src/navigation/LenderTabs.tsx#L49) mounts `<PaymentStack.Screen name="LenderRecordPayment" component={RecordPaymentScreen} />`.

It was NOT dead code — fixing it closed a real duplicate-payment risk on mobile.

## 2. Changes Implemented

- [`mobile/src/api/client.ts`](file:///<workspace>/mobile/src/api/client.ts):
  - Enriched `apiFetch` errors with `status`, `errorCode`, `retryable`, `retryAfterSec`, and `data`.
  - Extended `apiRecordPayment` to accept `idempotencyKey` and send header `Idempotency-Key`.
  - Added `classifyLegacyPaymentError()` and `apiRecordPaymentWithRetry()` (rejects missing/blank key, bounded retries ONLY on retryable outage/conflict errors, preserves exact original `Idempotency-Key`).
- [`mobile/src/screens/Lender/RecordPaymentScreen.tsx`](file:///<workspace>/mobile/src/screens/Lender/RecordPaymentScreen.tsx):
  - Added `inFlightRef` guard preventing duplicate concurrent taps while a request is pending.
  - Added `idempotencyKeyRef` generated per payment intent, rotated **only** after confirmed acceptance (`201` / `200 idempotentReplay`) or explicit user edit (`update()`).
  - Never rotates the key on timeout/network/Mongo election failures.
  - Displays understandable inline retry/error card (**"Retry Same Payment Safely"** on retryable outage).

## 3. Automated Test Coverage

Added [`mobile/packages/shared/src/__tests__/legacyPaymentRetry.test.ts`](file:///<workspace>/mobile/packages/shared/src/__tests__/legacyPaymentRetry.test.ts) (`4/4` PASS):
- Blank/missing `idempotencyKey` rejected.
- Transient `503 DB_ELECTION_UNAVAILABLE` → retry preserves exact key `'mob-fixed-123'` → accepts `200 idempotentReplay: true`.
- `VALIDATION_ERROR`, `INSUFFICIENT_BALANCE`, and `IDEMPOTENCY_CONFLICT` never retried (`1` fetch call only).
- All error kinds classified accurately (including `TypeError` network failures).
- Combined with `paymentRetry.test.ts` (`4/4` PASS) in `mobile/packages/shared`, mobile Jest now stands at **`8/8` suites, `33/33` tests PASS**.

*(Note: interactive React Native screen-render E2E testing on an emulator/device remains **Not Tested** in this CLI environment.)*

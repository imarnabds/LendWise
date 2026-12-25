# Known Issues, Remaining Advisories & Owner Decisions — IRA

1. **Per-installment ledger allocation (`installmentId`) is NOT implemented:** `backend/models/Loan.js` has no installment subdocument/table; `GET /api/loans/pending` computes overdue dues dynamically from `Loan.dueDate` and recent `Payment` records. `installmentId` is excluded from `RecordPaymentPayload`, mobile Collections submission, and the backend controller allowlist. User-entered `notes` (max 500 chars) are validated, persisted on `Payment`, returned in payment history, and included in the idempotency payload hash.
2. **Browser `localStorage` exposure (Web durable payment-intent store):** Web `localStorage` (`ira_pending_payment_intents_v2`) is **NOT encrypted** and **NOT immune to XSS**. Stored records are minimized to replay-essential metadata only (`ownerUserId`, `scope`, `idempotencyKey`, `payload`, `status`, timestamps, error code/message) — **NO** borrower names, auth tokens, passwords, cookies, or provider credentials. Mobile uses encrypted `expo-secure-store` (Keychain/Keystore).
3. **Frontend production dependency advisories (6 remaining — 0 critical, NOT clean):** 5 high (4 in `firebase` cluster requiring semver-major `firebase@13.5.1`; Firestore/RTDB unused + newly published transitive `es-toolkit >=1.26.0 <1.53.1`, `fix=true` deferred to avoid unrequested dependency churn), 1 moderate (`i18next` requiring `i18next@27.2.16`).
4. **Mobile production dependency advisories (34 remaining — 0 critical, NOT clean):** 18 high, 15 moderate, 1 low across transitive Expo 54 / RN 0.81 packages.
5. **Frontend ESLint warnings (4 remaining — 0 errors):** `react-refresh/only-export-components` in 4 context modules.
6. **No automated frontend React/E2E test script in `frontend/package.json`:** `paymentIntentStore.ts` and `paymentRetry.ts` were verified via a standalone Node.js 24 native-TS test script using injected storage adapters; real browser/Playwright E2E tests are deferred.
7. **Mobile hardware/EAS scenarios untested:** storage failure, account isolation, ambiguous response, and E2E lost-response replay tests used injected `SecureStorageAdapter` mocks in Jest — **no physical iOS/Android hardware or EAS builds were executed**.
8. **Product identity decisions pending owner approval:** Android/iOS IDs, slugs, EAS project IDs, URL schemes, npm names, and storage keys preserved unchanged (see matrix in `RELEASE_MANIFEST.md`).
9. **External $0/mo cloud services not provisioned** (Atlas M0 `ira_pilot`, Render Free, Cloudflare Pages Free, Firebase Spark, Brevo Free).
10. **Historical ₹2,000 ledger discrepancy (original local DB):** untouched owner decision.
11. **Free-tier pilot limitation:** not production-grade for real-money lending.
12. **Resolved in this candidate:**
    - Silent in-memory fallback removed from both Web (`localStorage`) and Mobile (`SecureStore`) durable payment-intent stores; write + read-back verification is now mandatory and fails closed before payment submission.
    - All payment intents bound to authenticated `ownerUserId` with composite `${ownerUserId}::${scope}` keys; cross-account isolation enforced across logout/switch/re-login.
    - All ambiguous responses (HTTP `500–599`, `408`, `429`, network `TypeError`, `AbortError`, `TimeoutError`, `409 TRANSACTION_CONFLICT`, unknown/`401`) preserve the original key & immutable payload.
    - `409 IDEMPOTENCY_CONFLICT` marks `reconciliation_required`, freezes edits/new payments, preserves original key & payload, and provides `GET /api/payments/by-idempotency-key/:key` reconciliation workflow.
    - Stored payment-intent records minimized (removed `borrowerName` from persistent store).

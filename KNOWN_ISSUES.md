# Known Issues, Remaining Advisories & Owner Decisions — IRA

**Updated:** 2026-12-25 (post-migration engineering cycle)

## Resolved in Post-Migration Engineering Cycle
- **P0 GitHub Actions Backend CI (`ce76a87`, run `51753582650`):** Configured `mongo:8` single-node replica set (`rs0`) with writable-primary check and `REQUIRE_TRANSACTIONS=true`. **All 3 jobs green (`backend-tests`, `mobile-tests`, `frontend-build`).**
- **Frontend transitive `es-toolkit` advisory (`high`):** Patched `1.44.0 → 1.54.0` (`recharts@3.7.0` child dep). Frontend prod advisories dropped from **`6` → `5`** (`0` critical).
- **Frontend Fast Refresh ESLint warnings (`4` → `0`):** Configured `allowExportNames` for the 4 context hooks in `frontend/eslint.config.js` while keeping `react-refresh/only-export-components` active. `eslint .` passes with **`0` errors, `0` warnings**.
- **Global unresolved-payment recovery UX (Web):** Added `UnresolvedPaymentsBanner.tsx` in `DashboardLayout.tsx` so lenders see pending/uncertain/`reconciliation_required` intents across all lender routes (owner-scoped, zero extra PII).
- **Automated browser E2E tests (Web):** Added `@playwright/test` (`frontend/playwright.config.ts` + `frontend/e2e/ira.spec.ts`) covering uncertain `503` reload persistence, global banner, Lender A → B → A account isolation, safe same-key replay, and `409 IDEMPOTENCY_CONFLICT` reconciliation workflow. Wired into GitHub Actions CI.
- **Expanded financial & email reliability tests:** Added `backend/tests/financialLifecycle.test.js` (multi-cycle partial payments, Loan/Payment/Reports reconciliation, multi-lender concurrency) and `backend/utils/emailQueue.js` + `backend/tests/emailQueue.test.js` (bounded exponential retry + redacted dead-letter queue).
- **Stale migration/CI docs & checks:** Confirmed `backend/routes/dial2verify.js` is absent and no Compose file has obsolete `version:` keys. Updated `README.md`, `MIGRATION_NOTES.md`, `TEST_REPORT.md`, `KNOWN_ISSUES.md`, and `IRA_OWNER_ACTION_AND_APPROVAL_REGISTER.md`.

## Remaining Open Items (Require Owner Decisions / External Resources)
1. **Per-installment ledger allocation (`installmentId`) is NOT implemented (`OWN-06`):** Requires finance/product waterfall decision before schema design. Payments apply atomically to the overall `Loan` balance.
2. **Frontend production dependency advisories (`5` remaining — `0` critical, NOT clean, `OWN-02`):** 4 high in `firebase` cluster (requires semver-major `firebase@13.5.1`; Firestore/RTDB unused), 1 moderate in `i18next` (requires semver-major `i18next@27.2.16`).
3. **Mobile production dependency advisories (`34` remaining — `0` critical, NOT clean, `OWN-02`):** 18 high, 15 moderate, 1 low across transitive Expo 54 / RN 0.81 packages.
4. **Browser `localStorage` plaintext/XSS exposure:** Web durable payment-intent storage (`ira_pending_payment_intents_v2`) is unencrypted (minimized to replay-essential non-PII fields; no `borrowerName`/tokens/passwords). Mobile uses encrypted `expo-secure-store`.
5. **Physical mobile hardware / emulator / EAS preview builds (`OWN-09`):** Untested; simulated `SecureStorageAdapter` Jest tests only.
6. **External $0/mo or staging cloud services (`OWN-01`, `OWN-04`, `OWN-05`):** MongoDB Atlas, Render/hosting, Cloudflare Pages, Firebase Spark project, and Brevo transactional email account are **not provisioned**.
7. **Backup KMS / offsite storage / formal RPO/RTO (`OWN-07`, `OWN-08`):** Local scripts verified; cloud KMS/immutable offsite storage and owner-approved SLAs remain open.
8. **Product identity / store IDs (`OWN-03`):** Android/iOS IDs (`com.lendwise.*`), Expo slugs, EAS project IDs, URL schemes, and npm names preserved unchanged pending owner approval.
9. **Historical ₹2,000 ledger discrepancy (`OWN-06`):** Exists in original local `microlend` DB (`127.0.0.1:27017`); untouched.
10. **Staging & Production deployment gates (`OWN-10`, `OWN-11`):** **NOT AUTHORIZED.**

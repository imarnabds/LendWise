# IRA — PHASE A CHANGELOG

**Execution Date:** 2026-12-21  
**Pre-existing Work:** All 28 modified tracked files and 10 untracked items from before Phase A were backed up and preserved (never reverted).

| File | Task ID | Purpose & Behavioural Impact |
|---|---|---|
| `backend/config/security.js` *(new)* | A-07 | Centralized `getJwtSecret()`, `getOtpSecret()`, `redactSensitive()`, `safeEqualHex()` with zero hardcoded fallbacks |
| `backend/config/validateEnv.js` | A-07 | Fails startup outside `test` if `MONGO_URI`/`JWT_SECRET` missing; enforces strong secret in production |
| `backend/middleware/auth.js` | A-07 | Uses `getJwtSecret()` (removed hardcoded fallback) |
| `backend/socket/socketAuth.js` | A-07 | Uses `getJwtSecret()` (eliminated HTTP/Socket secret mismatch) |
| `backend/middleware/errorHandler.js` | A-03, A-07 | Maps `E11000` → `409 Conflict`, redacts `req.body`, includes `success: false`, masks `500` details in prod |
| `backend/utils/logger.js` | A-07 | Added Winston `redactFormat` + `Bearer` token masking |
| `backend/models/Otp.js` | A-07 | Uses `getOtpSecret()`, `safeEqualHex()`, unique index `{ email: 1, purpose: 1 }`, added `borrower_invite` enum |
| `backend/models/BorrowerInvite.js` *(new)* | A-06 | Single-use HMAC-hashed 24h invitation tokens with atomic `consumeInvite` |
| `backend/models/User.js` | A-03, A-06 | Repaired partial unique indexes (`phone`, `email`, `firebaseUid`) using `{ $type: 'string', $gt: '' }`; added `invite` provider |
| `backend/models/Payment.js` | A-05 | Added `min: 0` on portions, `idempotencyKey` + `payloadHash` + unique sparse partial index, collision-resistant `reference` |
| `backend/services/emailService.js` | A-07, Brand | Removed plaintext OTP logging, masked emails, honest SMTP error return, added `sendBorrowerInviteEmail`, IRA branding |
| `backend/services/authService.js` | A-03, A-06, A-07 | Added `inviteBorrower`/`activateBorrowerAccount`, normalized phone/email, dup checks (`409`), honest `502` on SMTP failure, removed raw login identifier log |
| `backend/controllers/authController.js` | A-06 | Added `inviteBorrower` & `activateBorrowerAccount` handlers |
| `backend/routes/auth.js` | A-06 | Added `POST /invite-borrower` (`LENDER` only) and `POST /activate-borrower` |
| `backend/routes/loans.js` | A-06 | Added `requireRole('LENDER')` on `POST /api/loans` and `GET /api/loans/borrower-history` |
| `backend/services/loanService.js` | A-05, A-06 | Removed borrower self-promotion, validated `requestedLenderId` role, escaped regex search, guarded dashboard `$divide` by 0 |
| `backend/services/paymentService.js` | A-02, A-05 | `hello` replica-set detection + `REQUIRE_TRANSACTIONS` guard, lender-only Completed payments, non-negative finite allocation check, idempotency replay/409, regex escape |
| `backend/controllers/paymentController.js` | A-05 | Reads `Idempotency-Key` header; returns `200` on replay, `201` on create |
| `backend/middleware/validate.js` | A-05 | Caps `limit` cleanly at `100` (`Math.min(parsedLimit, 100)`) instead of resetting to `20` |
| `backend/socket/socketEvents.js` | A-09 | Dispatches canonical `payment.created`, `loan.created`, `loan.updated`, `loan.deleted` events |
| `backend/server.js`, `backend/docs/swagger.js`, `backend/services/aiService.js`, `backend/services/reportService.js`, `backend/controllers/reportController.js` | Brand | Migrated customer-facing titles, logs, AI replies, PDF/Excel headers, and filenames (`ira-report.*`) to **IRA** |
| `backend/tests/phaseA.test.js` *(new)* | A-10 | 21 focused security, integrity, idempotency, onboarding, index, and contract tests |
| `backend/tests/{auth,loans,security,sockets,ai,reports}.test.js` | A-05, A-07, Brand | Removed fallback secrets, updated borrower payment policy test to `403`, updated brand regex to `IRA` |
| `frontend/src/components/ErrorBoundary.tsx` *(new)* | A-08, Brand | Recoverable IRA-branded React ErrorBoundary |
| `frontend/src/layouts/DashboardLayout.tsx` | A-08 | Fixed `useTranslation()` call order (`rules-of-hooks`) |
| `frontend/src/pages/Auth/ActivateAccount.tsx` *(new)* | A-06, Brand | Secure one-time borrower password setup UI |
| `frontend/src/App.tsx` | A-06, A-08 | Wrapped root in `ErrorBoundary`, removed `/borrower/add-borrower` & `/add-borrower`, added `/activate-account` |
| `frontend/src/components/Sidebar.tsx` | A-06, Brand | Removed `Add Borrower` from borrower menu; updated wordmark to `IRA` |
| `frontend/src/api.ts` | A-05, A-06 | Added `apiInviteBorrower`, `apiActivateBorrower`, `Idempotency-Key` header support |
| `frontend/src/pages/Lender/AddBorrower.tsx` | A-06, Brand | Replaced predictable password auto-signup with secure invite flow + one-time share modal; removed client role-upgrade |
| `frontend/src/pages/Lender/RecordPayment.tsx` | A-05 | Fixed double-counting bug, added paginated `limit=100` fetch loop for >20 loans, per-intent `Idempotency-Key`, loading/error states |
| `frontend/index.html`, `Landing.tsx`, `HeroSection.tsx`, `LoginForm.tsx`, `GoogleAuthModal.tsx`, `LendWiseAIBot.tsx`, `Reports.tsx`, `services/socket.ts`, `locales/en.json`, `locales/bn.json` | Brand | Migrated customer-facing branding, `<title>`, SVG favicon, downloads, and EN/BN strings to **IRA** |
| `mobile/packages/shared/src/socket/socketService.ts` | A-09 | Switched listeners to canonical `payment.created`, `loan.created/updated/deleted` |
| `mobile/packages/shared/src/api/endpoints.ts` | A-09 | Reads `{ payments }` envelope cleanly + supports `idempotencyKey` |
| `mobile/app.json`, `mobile/apps/*/app.json`, `mobile/apps/*/src/screens/**/*.tsx`, `packages/shared/src/{config/env.ts,auth/roleGuard.ts,components/LoadingScreen.tsx}` | Brand | Updated mobile display names & customer-facing copy to **IRA** |
| `mobile/packages/shared/src/__tests__/{roleGuard,socketService}.test.ts` | A-09, Brand | Updated to `IRA` & `payment.created` |
| `README.md`, `frontend/README.md`, `mobile/README.md` | Brand | Updated titles & descriptions to **IRA** |

# IRA — Phase H-08 Git Release Consolidation Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**No commits, stashes, resets, rebases, or pushes performed.**

## 1. Baseline Delta Explanation (H-07 → H-08)

- Pre-H-07 working-tree count: **`167`** entries.
- Post-H-07 (before writing `IRA_PHASE_H07_REPORT/`): **`169`** entries (`+2`: `backend/tests/phaseH07Resilience.test.js`, `frontend/src/utils/paymentRetry.ts`).
- Current H-08 baseline (`git status --short`): **`171`** entries (`+1`: untracked directory `IRA_PHASE_H07_REPORT/` containing 12 reports; **`449`** expanded individual files via `git status -uall`; `110` modified tracked, `60` untracked short, `0` deleted).

## 2. Content-Level Secret & Hygiene Scan (`407` Scanned Text Files)

- **Evidence label:** Implemented & Verified (host Node.js scan; values NEVER printed).
- Total expanded files (`-uall`): **`449`** (`407` text files scanned, `41` binary/lock/large files skipped, **`0` `.env` files**).
- Production secret hits (`private_key_block`, `aws_access_key`, `google_api_key`, `slack_token`, `openai_like_key`, `mongodb_srv_with_creds`, `hardcoded_bearer_jwt`): **`0`**.
- Flagged **disposable local-test-only** strings (review before any public repository push):
  - `docker-compose.ha.yml` — `hardcoded_ha_test_secret_in_compose` (loopback-only local HA test stack)
  - `docker-compose.ha.yml` — `hardcoded_disposable_metrics_key` (loopback-only local HA test stack)

## 3. Proposed Logical PR Counts

- **PR 2:** `73` entries
- **PR 1:** `52` entries
- **PR 3:** `24` entries
- **PR 4 (shared w/ PR 1/2/3):** `3` entries
- **PR 5:** `17` entries
- **PR 4:** `2` entries

## 4. Overlapping Files, Circular Dependencies & Commit Order

- **Overlapping files requiring careful hunk-level staging (cannot safely split out without PR 1–3 context):**
  - `backend/middleware/errorHandler.js` (PR 1 base + PR 4 failover classification)
  - `backend/services/paymentService.js` (PR 1 core payment logic + PR 4 retryable error tagging)
  - `frontend/src/api.ts` (PR 2 API client + PR 4 error metadata)
  - `frontend/src/pages/Lender/RecordPayment.tsx` (PR 2 UI redesign + PR 4 safe retry UX)
  - `mobile/packages/shared/` (untracked parent dir containing PR 2 client + PR 4 retry helpers & tests)
- **Note on legacy mobile screen:** `mobile/src/screens/Lender/RecordPaymentScreen.tsx` (legacy pre-monorepo screen) does **not** yet pass `idempotencyKey` or use `apiRecordPaymentWithRetry` (unlike `mobile/packages/shared/src/api/endpoints.ts`).
- **Circular dependencies:** None (`backend`, `frontend`, and `mobile` communicate strictly via REST/Socket.IO contracts).
- **Recommended commit & independent test sequence:**
  1. **PR 1** (Financial Integrity & Security Core) → run backend core Jest suites.
  2. **PR 2** (IRA Branding & Web/Mobile UI) → run `frontend` build + `mobile` Jest.
  3. **PR 3** (Runtime, Redis/HA, Firebase v14, Observability, Dockerfiles) → run backend Jest + Docker HA acceptance (once Docker Desktop runs).
  4. **PR 4** (Phase H-07 Hardening: AES-256-GCM backup crypto, failover retry, metrics relay) → run all 3 regression suites + backup CLI acceptance.
  5. **PR 5** (Engineering Documentation & Audit Reports) → markdown link check.

## 5. Complete Path-Level Inventory (`171` Entries)

| Exact Path | Status | Type | Proposed PR | Deps | Env-Specific | Special Review |
|---|:---:|---|---|:---:|:---:|:---:|
| `README.md` | `M` | documentation | PR 2 | PR 1 | No | No |
| `backend/.env.example` | `M` | configuration | PR 1 | none | Yes | No |
| `backend/Dockerfile` | `M` | source | PR 3 | PR 1 | No | Yes |
| `backend/config/db.js` | `M` | source | PR 1 | none | No | No |
| `backend/config/firebase.js` | `M` | source | PR 3 | PR 1 | No | Yes |
| `backend/config/redis.js` | `M` | source | PR 3 | PR 1 | No | Yes |
| `backend/config/validateEnv.js` | `M` | source | PR 1 | none | No | No |
| `backend/controllers/authController.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/controllers/paymentController.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/controllers/reportController.js` | `M` | source | PR 1 | none | No | No |
| `backend/db_status.json` | `M` | source | PR 1 | none | Yes | No |
| `backend/docs/swagger.js` | `M` | source | PR 1 | none | No | No |
| `backend/middleware/auth.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/middleware/errorHandler.js` | `M` | source | PR 4 (shared w/ PR 1/2/3) | PR 1, PR 2, PR 3 | No | Yes |
| `backend/middleware/rateLimiter.js` | `M` | source | PR 1 | none | No | No |
| `backend/middleware/validate.js` | `M` | source | PR 1 | none | No | No |
| `backend/models/Loan.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/models/Payment.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/models/User.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/package-lock.json` | `M` | configuration | PR 3 | PR 1 | No | No |
| `backend/package.json` | `M` | configuration | PR 3 | PR 1 | No | Yes |
| `backend/reset_pass.js` | `M` | source | PR 1 | none | No | No |
| `backend/routes/auth.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/routes/loans.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/server.js` | `M` | source | PR 1 | none | No | No |
| `backend/services/aiService.js` | `M` | source | PR 1 | none | No | No |
| `backend/services/authService.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/services/loanService.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/services/paymentService.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/services/reportService.js` | `M` | source | PR 1 | none | No | No |
| `backend/socket/socketAuth.js` | `M` | source | PR 1 | none | No | No |
| `backend/socket/socketEvents.js` | `M` | source | PR 1 | none | No | No |
| `backend/socket/socketServer.js` | `M` | source | PR 1 | none | No | No |
| `backend/tests/ai.test.js` | `M` | test | PR 1 | none | No | No |
| `backend/tests/auth.test.js` | `M` | test | PR 1 | none | No | Yes |
| `backend/tests/loans.test.js` | `M` | test | PR 1 | none | No | Yes |
| `backend/tests/payments.test.js` | `M` | test | PR 1 | none | No | Yes |
| `backend/tests/reports.test.js` | `M` | test | PR 1 | none | No | No |
| `backend/tests/security.test.js` | `M` | test | PR 1 | none | No | Yes |
| `backend/tests/setup.js` | `M` | test | PR 1 | none | No | No |
| `backend/tests/sockets.test.js` | `M` | test | PR 1 | none | No | No |
| `backend/utils/logger.js` | `M` | source | PR 1 | none | No | No |
| `backend/utils/money.js` | `M` | source | PR 1 | none | No | Yes |
| `backend/validators/loanValidator.js` | `M` | source | PR 1 | none | No | Yes |
| `frontend/Dockerfile` | `M` | source | PR 3 | PR 1 | No | Yes |
| `frontend/README.md` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/index.html` | `M` | configuration | PR 2 | PR 1 | No | No |
| `frontend/src/App.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/api.ts` | `M` | source | PR 4 (shared w/ PR 1/2/3) | PR 1, PR 2, PR 3 | No | Yes |
| `frontend/src/components/AIBot/LendWiseAIBot.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Button.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Button.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Card.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/FeatureCard.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Header.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Header.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/HeroSection.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Input.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/LoginForm.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Modal.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Modal.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/ProtectedRoute.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Sidebar.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/Sidebar.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/SocialLogin.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/StatsBar.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/ThemeToggle.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/context/ThemeContext.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/context/Toast.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/hooks/useTheme.ts` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/index.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/layouts/AuthLayout.module.css` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/layouts/AuthLayout.tsx` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/layouts/DashboardLayout.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/layouts/DashboardLayout.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/locales/bn.json` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/locales/en.json` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Auth/Auth.module.css` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Auth/ForgotPassword.tsx` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Auth/PhoneLogin.module.css` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Auth/PhoneLogin.tsx` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Auth/Signup.tsx` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Borrower/BorrowerDashboard.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Borrower/BorrowerDashboard.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Borrower/BorrowerMyLoans.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Borrower/UpcomingDues.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Landing.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/AddBorrower.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/AddBorrower.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/BorrowerHistory.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/BorrowerList.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/BorrowerList.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/LenderDashboard.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/LenderDashboard.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/PendingPayments.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/RecordPayment.module.css` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Lender/RecordPayment.tsx` | `M` | source | PR 4 (shared w/ PR 1/2/3) | PR 1, PR 2, PR 3 | No | Yes |
| `frontend/src/pages/Lender/Reports.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Lender/Reports.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Login.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/OfflinePage.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Settings/Settings.module.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Settings/Settings.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Shared/PaymentHistory.tsx` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/src/services/socket.ts` | `M` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/tailwind.css` | `M` | source | PR 2 | PR 1 | No | No |
| `frontend/tailwind.config.js` | `M` | configuration | PR 2 | PR 1 | No | No |
| `mobile/app.json` | `M` | configuration | PR 2 | PR 1 | No | No |
| `mobile/package-lock.json` | `M` | configuration | PR 3 | PR 1 | No | No |
| `mobile/package.json` | `M` | configuration | PR 3 | PR 1 | No | Yes |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_A_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_F01_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_F02_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_F03_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_G01_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_G02_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H01_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H02_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H03_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H04_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H05_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H06_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H07_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_PHASE_H08_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `IRA_UI_TRANSFORMATION_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `MICROLEND_AUDIT_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | No | No |
| `backend/config/security.js` | `??` | source | PR 1 | none | No | Yes |
| `backend/jest.config.js` | `??` | configuration | PR 3 | PR 1 | No | No |
| `backend/middleware/metrics.js` | `??` | source | PR 3 | PR 1 | No | No |
| `backend/middleware/redisRateLimitStore.js` | `??` | source | PR 3 | PR 1 | No | Yes |
| `backend/models/BorrowerInvite.js` | `??` | source | PR 1 | none | No | No |
| `backend/models/Otp.js` | `??` | source | PR 1 | none | No | No |
| `backend/models/PasswordResetToken.js` | `??` | source | PR 1 | none | No | No |
| `backend/routes/internal.js` | `??` | source | PR 3 | PR 1 | No | Yes |
| `backend/scripts/audit_legacy_interest_models.js` | `??` | infrastructure | PR 1 | none | No | No |
| `backend/scripts/g01_safe_index_migration.js` | `??` | infrastructure | PR 1 | none | No | No |
| `backend/services/emailService.js` | `??` | source | PR 1 | none | No | Yes |
| `backend/tests/__mocks__/` | `??` | test | PR 1 | none | No | No |
| `backend/tests/googleOtp.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/interestModel.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/phaseA.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/phaseF01.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/phaseF02CacheInvalidation.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/phaseF02PasswordReset.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/phaseF03SessionRevocation.test.js` | `??` | test | PR 1 | none | No | No |
| `backend/tests/phaseG02IndexMigration.test.js` | `??` | test | PR 3 | PR 1 | No | No |
| `backend/tests/phaseH01Scaling.test.js` | `??` | test | PR 3 | PR 1 | No | No |
| `backend/tests/phaseH03RedisRateLimitFallback.test.js` | `??` | test | PR 3 | PR 1 | No | No |
| `backend/tests/phaseH04Firebase.test.js` | `??` | test | PR 3 | PR 1 | No | No |
| `backend/tests/phaseH05Observability.test.js` | `??` | test | PR 3 | PR 1 | No | No |
| `backend/tests/phaseH06Integration.test.js` | `??` | test | PR 3 | PR 1 | No | No |
| `backend/tests/phaseH07Resilience.test.js` | `??` | test | PR 4 | PR 1, PR 3 | No | No |
| `docker-compose.ha.yml` | `??` | infrastructure | PR 3 | PR 1 | Yes | No |
| `docker-compose.loadtest.yml` | `??` | test | PR 3 | PR 1 | Yes | No |
| `docker-compose.replica-set.yml` | `??` | infrastructure | PR 3 | PR 1 | Yes | No |
| `frontend/src/components/ErrorBoundary.tsx` | `??` | source | PR 2 | PR 1 | No | No |
| `frontend/src/components/GoogleAuthModal.tsx` | `??` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/design-system/` | `??` | source | PR 2 | PR 1 | No | No |
| `frontend/src/pages/Auth/ActivateAccount.tsx` | `??` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/pages/Auth/ResetPassword.tsx` | `??` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/utils/interest.ts` | `??` | source | PR 2 | PR 1 | No | Yes |
| `frontend/src/utils/paymentRetry.ts` | `??` | source | PR 4 | PR 1, PR 3 | No | No |
| `infra/` | `??` | infrastructure | PR 3 | PR 1 | No | No |
| `loadtest/` | `??` | test | PR 3 | PR 1 | No | No |
| `mobile/README.md` | `??` | source | PR 2 | PR 1 | No | No |
| `mobile/apps/` | `??` | source | PR 2 | PR 1 | No | No |
| `mobile/eas.json` | `??` | configuration | PR 2 | PR 1 | Yes | No |
| `mobile/jest.config.js` | `??` | configuration | PR 3 | PR 1 | No | No |
| `mobile/jest.setup.js` | `??` | configuration | PR 2 | PR 1 | No | No |
| `mobile/packages/` | `??` | source | PR 2 | PR 1 | No | No |

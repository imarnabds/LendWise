# IRA — Phase H-10 Release Group Review

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Git index untouched: NO files staged, NO commits created, NO branch changes.**

## 1. PR Membership Counts & Merge Order

- **PR 2:** `73` entries
- **PR 1:** `50` entries
- **PR 3:** `23` entries
- **PR 4 (shared):** `8` entries
- **PR 5:** `19` entries
- **PR 4:** `4` entries
- **Total short-status entries:** `177`

### Dependency & Merge Check Requirements
1. **PR 1 — Financial Integrity & Security Core** (`deps: none`) → Required check: core Jest (`phaseA`, `interestModel`, `payments`, `loans`, `concurrency`, `auth`, `security`, `phaseF01–F03`).
2. **PR 2 — IRA Branding & Web/Mobile UI** (`deps: PR 1`) → Required check: `frontend` `npm run build` + `mobile` `npx jest`.
3. **PR 3 — Runtime, Redis/HA & Infrastructure** (`deps: PR 1`) → Required check: `phaseH01–H06`, `phaseG02`, Docker `promtool` + Nginx syntax.
4. **PR 4 — H-07/H-09/H-10 Resilience Hardening** (`deps: PR 1, PR 2, PR 3`) → Required check: all 3 full regression suites + backup offsite-policy & crypto tests + 3-node failover.
5. **PR 5 — Engineering Documentation & Audit Reports** (`deps: PR 1–4`) → Required check: markdown/link integrity & zero secret values.

## 2. Shared-File Hunk-Level Staging Instructions

Use `git add -p <file>` for overlapping tracked files when separating PR 1–3 from PR 4:
- `backend/middleware/errorHandler.js` — PR 1 base error handling; PR 4 `errorCode`/`retryable`/`503 > 409` precedence.
- `backend/config/security.js` — PR 1 JWT/OTP secret guards; PR 4 `email`/`phone`/`mobileOrEmail`/string PII redaction.
- `backend/services/paymentService.js` — PR 1 canonical idempotency/TX engine; PR 4 retryable tags & safe `abortTransaction()`.
- `backend/routes/internal.js` — PR 3 `/metrics` & `/metrics/prom`; PR 4 `BACKUP_STATUS_FILE` + `scope` label.
- `frontend/src/api.ts` & `frontend/src/pages/Lender/RecordPayment.tsx` — PR 2 UI/API; PR 4 retry metadata & safe retry button.
- `mobile/src/api/client.ts` & `mobile/src/screens/Lender/RecordPaymentScreen.tsx` — PR 2 baseline; PR 4 `Idempotency-Key` & retry.
- `mobile/packages/shared/` — untracked dir; split at file level (`paymentRetry.test.ts` & `legacyPaymentRetry.test.ts` → PR 4; rest → PR 2).

## 3. High-Risk Review Checklists

- **Financial-Integrity Review:** `backend/utils/money.js`, `models/Loan.js`, `models/Payment.js`, `services/loanService.js`, `services/paymentService.js`, `middleware/errorHandler.js`, `frontend/src/pages/Lender/RecordPayment.tsx`, `mobile/src/screens/Lender/RecordPaymentScreen.tsx`.
- **Security Review:** `backend/config/security.js`, `config/firebase.js`, `middleware/auth.js`, `middleware/rateLimiter.js`, `middleware/redisRateLimitStore.js`, `routes/internal.js`, `infra/nginx.production.conf`, `infra/monitoring/nginx-metrics-relay.conf.template`, `infra/scripts/backup_crypto.js`, `infra/scripts/backup_encrypt_verify.sh`, `.env.ha-test.example`.

## 4. Complete Path-Level Inventory (`177` Entries)

| Exact Path | Status | Type | Proposed PR | Deps | Review | Hunk Staging? |
|---|:---:|---|---|:---:|---|:---:|
| `README.md` | `M` | documentation | PR 2 | PR 1 | Standard | No |
| `backend/.env.example` | `M` | configuration | PR 1 | none | Standard | No |
| `backend/Dockerfile` | `M` | source | PR 3 | PR 1 | Security | No |
| `backend/config/db.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/config/firebase.js` | `M` | source | PR 3 | PR 1 | Security | No |
| `backend/config/redis.js` | `M` | source | PR 3 | PR 1 | Security | No |
| `backend/config/validateEnv.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/controllers/authController.js` | `M` | source | PR 1 | none | Security | No |
| `backend/controllers/paymentController.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/controllers/reportController.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/db_status.json` | `M` | source | PR 1 | none | Standard | No |
| `backend/docs/swagger.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/middleware/auth.js` | `M` | source | PR 1 | none | Security | No |
| `backend/middleware/errorHandler.js` | `M` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security + Financial | Yes (hunk-level staging) |
| `backend/middleware/rateLimiter.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/middleware/validate.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/models/Loan.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/models/Payment.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/models/User.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/package-lock.json` | `M` | configuration | PR 3 | PR 1 | Standard | No |
| `backend/package.json` | `M` | configuration | PR 3 | PR 1 | Security | No |
| `backend/reset_pass.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/routes/auth.js` | `M` | source | PR 1 | none | Security | No |
| `backend/routes/loans.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/server.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/services/aiService.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/services/authService.js` | `M` | source | PR 1 | none | Security | No |
| `backend/services/loanService.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/services/paymentService.js` | `M` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security + Financial | Yes (hunk-level staging) |
| `backend/services/reportService.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/socket/socketAuth.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/socket/socketEvents.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/socket/socketServer.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/tests/ai.test.js` | `M` | test | PR 1 | none | Standard | No |
| `backend/tests/auth.test.js` | `M` | test | PR 1 | none | Security | No |
| `backend/tests/loans.test.js` | `M` | test | PR 1 | none | Financial + Security | No |
| `backend/tests/payments.test.js` | `M` | test | PR 1 | none | Financial + Security | No |
| `backend/tests/reports.test.js` | `M` | test | PR 1 | none | Standard | No |
| `backend/tests/security.test.js` | `M` | test | PR 1 | none | Security | No |
| `backend/tests/setup.js` | `M` | test | PR 1 | none | Standard | No |
| `backend/tests/sockets.test.js` | `M` | test | PR 1 | none | Standard | No |
| `backend/utils/logger.js` | `M` | source | PR 1 | none | Standard | No |
| `backend/utils/money.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `backend/validators/loanValidator.js` | `M` | source | PR 1 | none | Financial + Security | No |
| `frontend/Dockerfile` | `M` | source | PR 3 | PR 1 | Security | No |
| `frontend/README.md` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/index.html` | `M` | configuration | PR 2 | PR 1 | Standard | No |
| `frontend/src/App.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/api.ts` | `M` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security | Yes (hunk-level staging) |
| `frontend/src/components/AIBot/LendWiseAIBot.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Button.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Button.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Card.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/FeatureCard.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Header.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Header.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/HeroSection.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Input.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/LoginForm.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Modal.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Modal.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/ProtectedRoute.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Sidebar.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/Sidebar.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/SocialLogin.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/StatsBar.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/ThemeToggle.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/context/ThemeContext.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/context/Toast.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/hooks/useTheme.ts` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/index.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/layouts/AuthLayout.module.css` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/layouts/AuthLayout.tsx` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/layouts/DashboardLayout.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/layouts/DashboardLayout.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/locales/bn.json` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/locales/en.json` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Auth/Auth.module.css` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/pages/Auth/ForgotPassword.tsx` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/pages/Auth/PhoneLogin.module.css` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/pages/Auth/PhoneLogin.tsx` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/pages/Auth/Signup.tsx` | `M` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/pages/Borrower/BorrowerDashboard.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Borrower/BorrowerDashboard.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Borrower/BorrowerMyLoans.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Borrower/UpcomingDues.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Landing.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/AddBorrower.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/AddBorrower.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/BorrowerHistory.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/BorrowerList.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/BorrowerList.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/LenderDashboard.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/LenderDashboard.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/PendingPayments.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/RecordPayment.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/RecordPayment.tsx` | `M` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security + Financial | Yes (hunk-level staging) |
| `frontend/src/pages/Lender/Reports.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Lender/Reports.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Login.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/OfflinePage.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Settings/Settings.module.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Settings/Settings.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Shared/PaymentHistory.tsx` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/services/socket.ts` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/tailwind.css` | `M` | source | PR 2 | PR 1 | Standard | No |
| `frontend/tailwind.config.js` | `M` | configuration | PR 2 | PR 1 | Standard | No |
| `mobile/app.json` | `M` | configuration | PR 2 | PR 1 | Standard | No |
| `mobile/package-lock.json` | `M` | configuration | PR 3 | PR 1 | Standard | No |
| `mobile/package.json` | `M` | configuration | PR 3 | PR 1 | Security | No |
| `mobile/src/api/client.ts` | `M` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security | Yes (hunk-level staging) |
| `mobile/src/screens/Lender/RecordPaymentScreen.tsx` | `M` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security + Financial | Yes (hunk-level staging) |
| `IRA_PHASE_A01_INTEREST_MODEL_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_A_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_F01_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_F02_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_F03_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_G01_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_G02_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H01_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H02_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H03_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H04_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H05_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H06_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H07_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H08_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H09_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_PHASE_H10_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `IRA_UI_TRANSFORMATION_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `MICROLEND_AUDIT_REPORT/` | `??` | documentation | PR 5 | PR 1-4 | Standard | No |
| `backend/config/security.js` | `??` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security | Yes (hunk-level staging) |
| `backend/jest.config.js` | `??` | configuration | PR 3 | PR 1 | Standard | No |
| `backend/middleware/metrics.js` | `??` | source | PR 3 | PR 1 | Standard | No |
| `backend/middleware/redisRateLimitStore.js` | `??` | source | PR 3 | PR 1 | Security | No |
| `backend/models/BorrowerInvite.js` | `??` | source | PR 1 | none | Standard | No |
| `backend/models/Otp.js` | `??` | source | PR 1 | none | Standard | No |
| `backend/models/PasswordResetToken.js` | `??` | source | PR 1 | none | Standard | No |
| `backend/routes/internal.js` | `??` | source | PR 4 (shared) | PR 1, PR 2, PR 3 | Security | Yes (hunk-level staging) |
| `backend/scripts/audit_legacy_interest_models.js` | `??` | infrastructure | PR 1 | none | Standard | No |
| `backend/scripts/g01_safe_index_migration.js` | `??` | infrastructure | PR 1 | none | Standard | No |
| `backend/services/emailService.js` | `??` | source | PR 1 | none | Security | No |
| `backend/tests/__mocks__/` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/googleOtp.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/interestModel.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/phaseA.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/phaseF01.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/phaseF02CacheInvalidation.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/phaseF02PasswordReset.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/phaseF03SessionRevocation.test.js` | `??` | test | PR 1 | none | Standard | No |
| `backend/tests/phaseG02IndexMigration.test.js` | `??` | test | PR 3 | PR 1 | Standard | No |
| `backend/tests/phaseH01Scaling.test.js` | `??` | test | PR 3 | PR 1 | Standard | No |
| `backend/tests/phaseH03RedisRateLimitFallback.test.js` | `??` | test | PR 3 | PR 1 | Standard | No |
| `backend/tests/phaseH04Firebase.test.js` | `??` | test | PR 3 | PR 1 | Standard | No |
| `backend/tests/phaseH05Observability.test.js` | `??` | test | PR 3 | PR 1 | Standard | No |
| `backend/tests/phaseH06Integration.test.js` | `??` | test | PR 3 | PR 1 | Standard | No |
| `backend/tests/phaseH07Resilience.test.js` | `??` | test | PR 4 | PR 1, PR 3 | Standard | No |
| `backend/tests/phaseH09Hardening.test.js` | `??` | test | PR 4 | PR 1, PR 3 | Standard | No |
| `backend/tests/phaseH10OffsiteScope.test.js` | `??` | test | PR 4 | PR 1, PR 3 | Standard | No |
| `docker-compose.ha.yml` | `??` | infrastructure | PR 3 | PR 1 | Standard | No |
| `docker-compose.loadtest.yml` | `??` | test | PR 3 | PR 1 | Standard | No |
| `docker-compose.replica-set.yml` | `??` | infrastructure | PR 3 | PR 1 | Standard | No |
| `frontend/src/components/ErrorBoundary.tsx` | `??` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/components/GoogleAuthModal.tsx` | `??` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/design-system/` | `??` | source | PR 2 | PR 1 | Standard | No |
| `frontend/src/pages/Auth/ActivateAccount.tsx` | `??` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/pages/Auth/ResetPassword.tsx` | `??` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/utils/interest.ts` | `??` | source | PR 2 | PR 1 | Security / Financial | No |
| `frontend/src/utils/paymentRetry.ts` | `??` | source | PR 4 | PR 1, PR 3 | Standard | No |
| `infra/` | `??` | infrastructure | PR 3 | PR 1 | Standard | No |
| `loadtest/` | `??` | test | PR 3 | PR 1 | Standard | No |
| `mobile/README.md` | `??` | source | PR 2 | PR 1 | Standard | No |
| `mobile/apps/` | `??` | source | PR 2 | PR 1 | Standard | No |
| `mobile/eas.json` | `??` | configuration | PR 2 | PR 1 | Standard | No |
| `mobile/jest.config.js` | `??` | configuration | PR 3 | PR 1 | Standard | No |
| `mobile/jest.setup.js` | `??` | configuration | PR 2 | PR 1 | Standard | No |
| `mobile/packages/` | `??` | source | PR 2 | PR 1 | Standard | No |

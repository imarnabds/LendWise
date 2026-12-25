# IRA Phase F-02 — Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`; all prior uncommitted work preserved)

---

## Created Files

| File | Purpose |
|---|---|
| [`backend/models/PasswordResetToken.js`](file:///<workspace>/backend/models/PasswordResetToken.js) | Single-use, 15m TTL, HMAC-SHA256 hashed password reset token schema with prior-token invalidation, 30s silent cooldown, and atomic `findOneAndDelete` consumption. |
| [`backend/tests/phaseF02PasswordReset.test.js`](file:///<workspace>/backend/tests/phaseF02PasswordReset.test.js) | 11 integration tests covering enumeration protection, loopback SMTP delivery, hashing, redaction, concurrency, expiry, rate limiting, and JWT limitation. |
| [`backend/tests/phaseF02CacheInvalidation.test.js`](file:///<workspace>/backend/tests/phaseF02CacheInvalidation.test.js) | 4 real `ioredis` TCP RESP integration tests verifying 120s caching, dual-party invalidation, cross-tenant isolation, role-key non-collision, empty caching, and Redis error fallback. |
| [`frontend/src/pages/Auth/ResetPassword.tsx`](file:///<workspace>/frontend/src/pages/Auth/ResetPassword.tsx) | Public token-based password reset UI (memory-only token, immediate URL stripping, visibility toggles, validation, expired/invalid states, EN/BN, dark/light). |
| `IRA_PHASE_F02_REPORT/*.md` | All 10 mandatory Phase F-02 deliverable reports. |
| `IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-*.png` | 7 live headless Chrome verification screenshots. |

## Modified Files

| File | Change Summary |
|---|---|
| [`backend/services/emailService.js`](file:///<workspace>/backend/services/emailService.js) | Added `sendPasswordResetEmail()` (IRA-branded HTML/text, 15m expiry, ignore warning, zero token/URL logging) and `resetTransporter()`. |
| [`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js) | Added `buildPasswordResetUrl()`, `requestPasswordReset()` (enumeration-safe), `resetPassword()` (validates password before atomic token consumption), and `FORGOT_PASSWORD_PUBLIC_MESSAGE`. |
| [`backend/controllers/authController.js`](file:///<workspace>/backend/controllers/authController.js) | Added `forgotPassword` and `resetPassword` HTTP handlers. |
| [`backend/routes/auth.js`](file:///<workspace>/backend/routes/auth.js) | Mounted `POST /api/auth/forgot-password` and `POST /api/auth/reset-password` with dedicated rate limiters. |
| [`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js) | Added `passwordResetRequestLimiter` and `passwordResetConfirmLimiter` (`10 / 15m` per IP). |
| [`backend/utils/logger.js`](file:///<workspace>/backend/utils/logger.js) | Added query-parameter token masking (`token=`, `resetToken=`, `activationToken=`) in `redactFormat`. |
| [`frontend/src/api.ts`](file:///<workspace>/frontend/src/api.ts) | Added `apiForgotPassword` and `apiResetPassword`. |
| [`frontend/src/App.tsx`](file:///<workspace>/frontend/src/App.tsx) | Registered lazy `/reset-password` route inside `AuthLayout`. |
| [`frontend/src/pages/Auth/ForgotPassword.tsx`](file:///<workspace>/frontend/src/pages/Auth/ForgotPassword.tsx) | Connected form to `POST /api/auth/forgot-password`, added validation, enumeration-safe confirmation, EN/BN translations, and accessible error/status roles. |
| [`frontend/src/pages/Lender/Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx) | Added conditional borrower vs lender chart titles, subtitles, legend names, empty states, aria labels, and theme-token chart axis/grid/tooltip styles. |
| [`frontend/src/locales/en.json`](file:///<workspace>/frontend/src/locales/en.json) | Added `passwordReset` keys and borrower-specific `reports` keys. |
| [`frontend/src/locales/bn.json`](file:///<workspace>/frontend/src/locales/bn.json) | Added Bengali `passwordReset` keys and borrower-specific `reports` keys. |

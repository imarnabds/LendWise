# IRA Phase F-02 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Working Tree Entries:** `125` modified/untracked entries (all preserved intact; zero resets/cleans performed)  
**Checkpoint Backup:** `<private-checkpoint>/pre_phase_f02_backup\` (`git_status.txt`, `staged.patch`, `head.txt`)

---

## 1. Files Audited

### Backend
- [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) — `email` stored normalized lowercase; `password` uses `minlength: 8`, `select: false`, `bcrypt.genSaltSync(10)` pre-save hook, `comparePassword` instance method. No `tokenVersion` or `passwordChangedAt` fields.
- [`backend/models/BorrowerInvite.js`](file:///<workspace>/backend/models/BorrowerInvite.js) — Established repository pattern for single-use hashed tokens (`tokenHash` unique HMAC-SHA256 via `getOtpSecret()`, TTL index on `expiresAt`, `deleteMany({ userId })` prior invalidation, atomic `findOneAndDelete` consumption).
- [`backend/models/Otp.js`](file:///<workspace>/backend/models/Otp.js) — HMAC-SHA256 hashed 6-digit OTPs with 30s cooldown and 5-attempt cap; `purpose` enum already includes `'password_reset'`.
- [`backend/services/emailService.js`](file:///<workspace>/backend/services/emailService.js) — Uses `nodemailer` configured via `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`. All 6 SMTP keys are present in `backend/.env` (values intentionally not inspected/logged). Uses `escapeHtml()` and `maskEmail()`; returns `{ success: false, error }` on SMTP failure and `{ success: true, simulated: true }` in non-production when SMTP is unset.
- [`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js) — Stateless JWTs signed via `getJwtSecret()` with `{ sub, role }`, `expiresIn: process.env.JWT_EXPIRES_IN || '7d'`. Password policy: `>= 8` characters. No `forgotPassword` or `resetPassword` handlers yet.
- [`backend/controllers/authController.js`](file:///<workspace>/backend/controllers/authController.js) & [`backend/routes/auth.js`](file:///<workspace>/backend/routes/auth.js) — Missing `/forgot-password` and `/reset-password` routes.
- [`backend/middleware/auth.js`](file:///<workspace>/backend/middleware/auth.js) & [`backend/socket/socketAuth.js`](file:///<workspace>/backend/socket/socketAuth.js) — Pure stateless JWT verification (`jwt.verify`). No server-side session store, denylist, or `tokenVersion` check exists.
- [`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js) — `rateLimiter` (`100/15m`), `authLimiter` (`5/15m`, shared across login/signup/etc.), `aiLimiter` (`20/15m`). All skip in `NODE_ENV === 'test'`.
- [`backend/config/security.js`](file:///<workspace>/backend/config/security.js) & [`backend/utils/logger.js`](file:///<workspace>/backend/utils/logger.js) — `SENSITIVE_KEY_PATTERN` already includes `resetToken`, `token`, `password`, `newPassword`, `confirmPassword`. Logger masks `Bearer` JWT strings; adding query-param token masking (`?token=...`) hardens against accidental URL leakage.
- [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js) — Uses `ioredis` when `REDIS_URL` is set; silent no-op fallback otherwise. `invalidatePattern` calls `client.keys(pattern)` + `client.del(...keys)`.
- [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js) — `getReports` caches under `reports:${actorId}:${normalizedRole}` (TTL `120 s`). `recordPayment` invalidates `reports:${loan.lenderId}*` and `reports:${loan.borrowerId}*`.

### Frontend
- [`frontend/src/App.tsx`](file:///<workspace>/frontend/src/App.tsx) — Public `/forgot-password` exists under `AuthLayout`; `/reset-password` route does not exist yet.
- [`frontend/src/pages/Auth/ForgotPassword.tsx`](file:///<workspace>/frontend/src/pages/Auth/ForgotPassword.tsx) — Informational placeholder only (uses `setTimeout`, makes no API call).
- [`frontend/src/pages/Auth/ActivateAccount.tsx`](file:///<workspace>/frontend/src/pages/Auth/ActivateAccount.tsx) — Reference IRA dark-glass single-use token UI pattern.
- [`frontend/src/components/LoginForm.tsx`](file:///<workspace>/frontend/src/components/LoginForm.tsx) — Links to `/forgot-password`.
- [`frontend/src/pages/Lender/Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx) — Still displays lender-oriented headings/legends (`Revenue Collection Trend`, `Principal Collected`, `Interest Earned`) on borrower reports.
- [`frontend/src/locales/en.json`](file:///<workspace>/frontend/src/locales/en.json) & [`frontend/src/locales/bn.json`](file:///<workspace>/frontend/src/locales/bn.json) — Missing password-reset keys and borrower-specific report chart keys.

### Environment Probes
- **SMTP Configuration:** All 6 env keys (`SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) are defined in `backend/.env`. Live tests will use a local ephemeral loopback SMTP sink (never sending test emails to real accounts).
- **FRONTEND_URL:** Not set in `backend/.env`; code safely defaults to `'http://localhost:5173'` and uses `new URL('/reset-password', baseUrl)` construction.
- **Redis Server:** `REDIS_URL` is not set in `backend/.env`; TCP `127.0.0.1:6379` is unreachable and `redis-server` binary is not installed locally. Cache invalidation will be verified via an in-process RESP TCP test server driving the real `ioredis` client in `backend/config/redis.js`.
- **MongoDB:** Local standalone instance (`setName: null`), so password reset token consumption MUST work atomically without MongoDB transactions.

---

## 2. Planned Minimal Architecture

1. **New `PasswordResetToken` Model** (`backend/models/PasswordResetToken.js`): Mirrors `BorrowerInvite.js` — stores HMAC-SHA256 `tokenHash` only (never raw token), `15`-minute TTL, `deleteMany({ userId })` prior invalidation, per-account 30s resend cooldown, and atomic `findOneAndDelete({ tokenHash })` consumption (safe on standalone MongoDB without transactions).
2. **Auth Service / Controller / Routes** (`POST /api/auth/forgot-password`, `POST /api/auth/reset-password`):
   - Enumeration-safe identical `200` public message for existing, non-existing, cooldown-skipped, and failed-email cases.
   - Dedicated `passwordResetRequestLimiter` & `passwordResetConfirmLimiter` (separate from login `authLimiter`).
   - Safe `new URL('/reset-password', frontendUrl)` link builder (no internal DB IDs in link).
   - `sendPasswordResetEmail()` in `emailService.js` reusing existing nodemailer transporter with IRA branding, 15-minute expiry notice, ignore-if-unrequested warning, and zero raw token logging.
   - **Session Invalidation Limitation (Honest Assessment):** Existing auth uses stateless JWTs (`7d` default expiry) with no DB session store or `tokenVersion` check. Password reset immediately invalidates the **old password** (verified by test). Existing stateless JWTs issued prior to reset remain valid until expiry unless a separate JWT revocation mechanism (`tokenVersion` / Redis denylist) is introduced in a future architectural phase.
3. **Frontend Password Recovery & Borrower Report Labels:**
   - Wire `ForgotPassword.tsx` to `POST /api/auth/forgot-password` with enumeration-safe confirmation.
   - Add `ResetPassword.tsx` at `/reset-password` (reads `?token=...` into memory only, immediately removes it from URL via `history.replaceState`, never persists to web storage).
   - Update `Reports.tsx` conditionally for `isBorrower` (*Repayment Trend*, *Principal Paid*, *Interest Paid*) while keeping Lender labels unchanged.
   - Add EN and BN translations to `en.json` and `bn.json`.
4. **Tests:**
   - `backend/tests/phaseF02PasswordReset.test.js` — covers all 18 security/functional scenarios (including concurrent resets, rate limiter check, email failure hiding, raw token non-storage & non-logging, and honest JWT limitation check).
   - `backend/tests/phaseF02CacheInvalidation.test.js` — spins up a local RESP TCP server and drives real `backend/config/redis.js` + `ioredis` + `paymentService.js` across lender/borrower cache hit, payment-creation invalidation, cross-tenant isolation, role-key non-collision, and failure fallback.
   - Live headless Chrome CDP verification of `/forgot-password`, `/reset-password` (missing, invalid, valid flows), `/borrower/reports` (dark & light, desktop & mobile), and `/lender/reports`.

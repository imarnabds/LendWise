# IRA Phase F-02 — Auth Implementation Report

**Date:** 2026-12-21  
**Workstream:** `F02-01` (Secure Self-Service Password Reset)

---

## 1. Status Matrix

| Capability | Status |
|---|---|
| `POST /api/auth/forgot-password` endpoint | **Implemented + Automated-Test Verified + Live-Browser Verified** |
| `POST /api/auth/reset-password` endpoint | **Implemented + Automated-Test Verified + Live-Browser Verified** |
| `PasswordResetToken` Mongoose model (hashed, 15m TTL, single-use, atomic) | **Implemented + Automated-Test Verified** |
| Account enumeration protection (uniform `200` message) | **Implemented + Automated-Test Verified + Live-Browser Verified** |
| Dedicated rate limiters (`passwordResetRequestLimiter`, `passwordResetConfirmLimiter`) | **Implemented + Automated-Test Verified** |
| `/forgot-password` & `/reset-password` React screens (EN/BN, Dark/Light) | **Implemented + Live-Browser Verified** |
| Immediate old-password invalidation after reset | **Implemented + Automated-Test Verified + Live-Browser Verified** |
| Pre-reset stateless JWT revocation | **Not Implemented (Architectural Limitation — Documented)** |
| External real-inbox SMTP delivery | **Environment Blocked (verified via local loopback SMTP wire sink instead)** |

---

## 2. Backend Implementation

- **[`backend/models/PasswordResetToken.js`](file:///<workspace>/backend/models/PasswordResetToken.js):**
  - Stores only `userId`, unique `tokenHash` (HMAC-SHA256 using `getOtpSecret()`), and `expiresAt` (`15`-minute TTL index).
  - `createToken()` enforces a silent 30s per-account cooldown, deletes all prior pending tokens for the user (`deleteMany({ userId })`), and returns `rawToken` solely in memory for email dispatch.
  - `consumeToken()` performs atomic `findOneAndDelete({ tokenHash })` with timing-safe `safeEqualHex()` digest comparison and expiration verification — safe on standalone MongoDB without transactions.
- **[`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js):**
  - `buildPasswordResetUrl(rawToken)` uses `new URL('/reset-password', process.env.FRONTEND_URL || 'http://localhost:5173')` + `searchParams.set('token', rawToken)`. Contains zero internal database IDs.
  - `requestPasswordReset({ email })` validates email syntax (`400` on malformed), normalizes email, looks up user, issues token + dispatches email when account exists, catches/logs delivery errors silently without exposing them, and returns the exact same `200` message (`"If an account exists for this email, password reset instructions will be sent."`) in all cases.
  - `resetPassword({ token, newPassword })` validates IRA's password policy (`>= 8` chars) **before** consuming the token (so typos never burn valid links), consumes token atomically, saves new password (hashed by `User` pre-save `bcrypt.genSaltSync(10)` hook), and deletes any residual tokens for the user.
- **[`backend/controllers/authController.js`](file:///<workspace>/backend/controllers/authController.js)** & **[`backend/routes/auth.js`](file:///<workspace>/backend/routes/auth.js):**
  - Mounted `POST /api/auth/forgot-password` behind `passwordResetRequestLimiter` (`10 / 15m` per IP).
  - Mounted `POST /api/auth/reset-password` behind `passwordResetConfirmLimiter` (`10 / 15m` per IP).
- **[`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js):** Added dedicated limiters isolated from login/signup `authLimiter` so shared-network users are not locked out by unrelated login traffic.

---

## 3. Session Invalidation Behavior (Honest Assessment)

- **Verified:** Old password credentials fail immediately (`401`) after password reset; new password authenticates (`200`).
- **Limitation:** Existing IRA authentication uses stateless JWTs (`exp` default `7d`) with no server-side `tokenVersion`, `passwordChangedAt`, or Redis denylist in `User.js`, `middleware/auth.js`, or `socket/socketAuth.js`. Accordingly, a JWT issued *before* password reset remains accepted until its `exp` claim expires — demonstrated transparently in `phaseF02PasswordReset.test.js` test `17-18`. Adding full JWT revocation requires a dedicated auth architecture change (not introduced here to respect Phase F-02 scope).

---

## 4. Frontend Implementation

- **[`frontend/src/api.ts`](file:///<workspace>/frontend/src/api.ts):** Added `apiForgotPassword` and `apiResetPassword`.
- **[`frontend/src/pages/Auth/ForgotPassword.tsx`](file:///<workspace>/frontend/src/pages/Auth/ForgotPassword.tsx):** Replaced placeholder timer with real API submission, inline email validation, loading spinner, enumeration-safe confirmation state, dark/light theme tokens, and EN/BN translations.
- **[`frontend/src/pages/Auth/ResetPassword.tsx`](file:///<workspace>/frontend/src/pages/Auth/ResetPassword.tsx):** Public route (`/reset-password`), keeps token strictly in memory (`useRef`), immediately strips `?token=` from browser URL bar via `window.history.replaceState`, never writes token to `localStorage`/`sessionStorage`, includes password visibility toggles, mismatch/min-length checks, clear missing/invalid/expired states, and success CTA to `/login`.
- **[`frontend/src/App.tsx`](file:///<workspace>/frontend/src/App.tsx):** Registered lazy-loaded `/reset-password` route inside `AuthLayout`.
- **[`frontend/src/locales/en.json`](file:///<workspace>/frontend/src/locales/en.json)** & **[`frontend/src/locales/bn.json`](file:///<workspace>/frontend/src/locales/bn.json):** Added complete `passwordReset` translation keys.

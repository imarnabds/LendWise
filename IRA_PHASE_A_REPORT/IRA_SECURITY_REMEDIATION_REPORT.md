# IRA — SECURITY REMEDIATION REPORT (PHASE A)

**Execution Date:** 2026-12-21

---

## 1. Remediated Findings Matrix

| ID | Original Security Finding | Severity | Remediation Implemented | Affected Files | Verification (After) |
|---|---|---|---|---|---|
| SEC-01 | Plaintext 6-digit OTP logged to `combined.log` & stdout | **CRITICAL** | Removed plaintext OTP logging entirely; added masked email logging; added Winston `redactFormat` + `Bearer` token masking | `backend/services/emailService.js`, `backend/utils/logger.js`, `backend/config/security.js` | `phaseA.test.js`: PASS (0 OTP digits logged) |
| SEC-02 | Silent `BORROWER` → `LENDER` promotion on `POST /api/loans` | **CRITICAL** | Added `requireRole('LENDER')` middleware on `POST /api/loans` & `GET /api/loans/borrower-history`; removed auto-promotion branch in `loanService.js`; removed `/borrower/add-borrower` & unguarded `/add-borrower` UI routes & sidebar link | `backend/routes/loans.js`, `backend/services/loanService.js`, `frontend/src/App.tsx`, `frontend/src/components/Sidebar.tsx` | `phaseA.test.js`: `403`, DB role unchanged |
| SEC-03 | Borrowers unilaterally record `Completed` payments | **CRITICAL** | Enforced strict `LENDER`-only check at top of `paymentService.recordPayment` (`403 Forbidden`); updated `security.test.js` accordingly | `backend/services/paymentService.js`, `backend/tests/security.test.js` | `phaseA.test.js` + `security.test.js`: `403` |
| SEC-04 | Predictable borrower auto-reg password (`Borrower@${last4}2026!`) | **CRITICAL** | Added `BorrowerInvite` model (256-bit random token stored HMAC-hashed, 24h TTL, single-use atomic consume) + `POST /api/auth/invite-borrower` (Lender only) + `POST /api/auth/activate-borrower` + `ActivateAccount.tsx`; replaced `AddBorrower.tsx` auto-signup | `backend/models/BorrowerInvite.js`, `backend/models/User.js`, `backend/services/authService.js`, `backend/controllers/authController.js`, `backend/routes/auth.js`, `frontend/src/pages/Auth/ActivateAccount.tsx`, `frontend/src/pages/Lender/AddBorrower.tsx` | `phaseA.test.js`: legacy password `401`, invalid/replay `400`, valid `200` |
| SEC-05 | Hardcoded & mismatched JWT/HMAC fallback secrets | **HIGH** | Created `backend/config/security.js` (`getJwtSecret`, `getOtpSecret`, `safeEqualHex`); removed all hardcoded fallback strings from HTTP auth, Socket auth, `authService`, `Otp`, and tests; strengthened `validateEnv.js` | `backend/config/security.js`, `backend/config/validateEnv.js`, `backend/middleware/auth.js`, `backend/socket/socketAuth.js`, `backend/services/authService.js`, `backend/models/Otp.js`, `backend/tests/*.test.js` | `phaseA.test.js`: throws when `JWT_SECRET` unset |
| SEC-06 | Negative payment allocations bypassed validation | **HIGH** | Rejected negative, `NaN`, `Infinity`, and overflowing `principalPortion` / `interestPortion` in `paymentService.js` + schema `min: 0` guards | `backend/services/paymentService.js`, `backend/models/Payment.js` | `phaseA.test.js`: negative portions `400` |
| SEC-07 | Broken `User.phone` partial unique index + duplicate email/phone profile updates | **HIGH** | Replaced `$ne: ''` with `{ $type: 'string', $gt: '' }` on `phone`, `email`, and `firebaseUid`; added explicit uniqueness checks in `updateProfile` (`409`); handled MongoDB `E11000` → `409` in `errorHandler.js` | `backend/models/User.js`, `backend/services/authService.js`, `backend/middleware/errorHandler.js` | `phaseA.test.js`: `syncIndexes()` PASS, dup updates `409` |
| SEC-09 | No payment `Idempotency-Key` protection | **HIGH** | Added `idempotencyKey` + `payloadHash` + unique sparse partial index on `Payment`; supports header or body key; replays return `200`, payload mismatch returns `409` | `backend/models/Payment.js`, `backend/services/paymentService.js`, `backend/controllers/paymentController.js`, `frontend/src/api.ts`, `frontend/src/pages/Lender/RecordPayment.tsx` | `phaseA.test.js`: 5 concurrent dup keys → 1 Payment doc |
| SEC-10 | Unescaped regex search (500 crash / ReDoS) | **HIGH** | Escaped all regex metacharacters via `escapeRegex` in `loanService.js` and `paymentService.js` | `backend/services/loanService.js`, `backend/services/paymentService.js` | `phaseA.test.js`: `?search=[invalid` → `200 []` |
| SEC-12 | Non-timing-safe OTP hash comparison & missing compound unique index | **MEDIUM** | Switched to `safeEqualHex` (`crypto.timingSafeEqual`) and added unique index `{ email: 1, purpose: 1 }` on `Otp` | `backend/models/Otp.js`, `backend/config/security.js` | `googleOtp.test.js` + `phaseA.test.js`: PASS |
| SEC-13 | `errorHandler.js` logged full `req.body` | **MEDIUM** | Redacted sensitive keys recursively via `redactSensitive(req.body)`; masked `500` error details in production | `backend/middleware/errorHandler.js` | `phaseA.test.js`: `redactSensitive` PASS |
| SMTP | Swallowed SMTP failures returned fake success | **MEDIUM** | `emailService` now returns `{ success: false }` on failure or missing SMTP in prod; `authService` throws `502` | `backend/services/emailService.js`, `backend/services/authService.js` | `phaseA.test.js`: returns `502` |

---

## 2. Outstanding Security Items (Deferred to Later Phases)

- **SEC-08 (Phase G):** `docker-compose.yml` exposes MongoDB (`27017`) and Redis (`6379`) without authentication.
- **SEC-11 (Phase F):** Web JWT still stored in `localStorage`/`sessionStorage` (HttpOnly cookie migration planned separately).
- **SEC-14 (Phase C):** In-memory IP rate limiter (`100/15m/IP`) without `trust proxy` or Redis store.
- **SEC-15 (Phase C/F):** Swagger UI loads external `unpkg.com` CDN; Nginx lacks CSP header.
- **SEC-16 (Phase C):** Unmounted dead file `backend/routes/dial2verify.js` still exists on disk (not mounted in `server.js`).
- **SEC-17 (Phase F):** `User.isVerified` still defaults to `true` for standard password signups (review during verification policy pass).
- **SEC-18 (CI/External):** `npm audit` remains blocked by offline sandbox policy (`403 Forbidden`).

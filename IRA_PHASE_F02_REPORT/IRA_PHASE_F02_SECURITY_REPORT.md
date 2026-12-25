# IRA Phase F-02 — Security Report

**Date:** 2026-12-21

---

## 1. Security Controls Implemented & Verified

| Control | Implementation | Verification |
|---|---|---|
| **Cryptographic Token Entropy** | `crypto.randomBytes(32).toString('hex')` (256-bit) | Automated (`phaseF02PasswordReset.test.js`) |
| **Hashed Storage Only** | HMAC-SHA256 via `getOtpSecret()` stored as unique `tokenHash`; raw token never saved in MongoDB | Automated test `14-15` |
| **Timing-Safe Comparison** | `safeEqualHex(record.tokenHash, expectedHash)` | `PasswordResetToken.consumeToken()` |
| **Short TTL & Single-Use** | `15`-minute TTL index + atomic `findOneAndDelete` | Automated tests `4, 6, 7, 8` |
| **Concurrent Race Safety** | `Promise.all` of 2 simultaneous resets → `[200, 400]` (exactly 1 winner, 0 leftover tokens) | Automated test `8` |
| **Prior Token Invalidation** | `createToken()` runs `deleteMany({ userId })` before creating new token | Automated test `9` |
| **Account Enumeration Protection** | Identical `200` JSON body for existing, missing, cooldown-throttled, and SMTP-failed requests | Automated tests `1-3, 16` + Live Browser |
| **Dedicated Rate Limiters** | Separate `passwordResetRequestLimiter` & `passwordResetConfirmLimiter` (`10 / 15m` per IP) isolated from login `authLimiter` + silent 30s per-account cooldown | Automated test `13` |
| **Log & URL Redaction** | `logger.js` masks Bearer JWTs and `?token=...`/`resetToken=`/`activationToken=` query parameters; zero raw tokens or reset URLs logged | Automated test `14-15` |
| **Client-Side Token Hygiene** | `ResetPassword.tsx` stores token only in `useRef`, strips `?token=` immediately via `history.replaceState`, never writes to `localStorage`/`sessionStorage` | Live Browser (`urlClean: true`, `notInStorage: true`) |
| **Password Policy & Hashing** | Validated `>= 8` chars *before* token consumption; stored via `bcrypt.genSaltSync(10)` (`$2*` hash) | Automated test `4, 7, 10, 11` |
| **Tenant Isolation Preserved** | Borrower cannot call lender-only endpoints (`403`); reset on User A does not affect User B | Automated test `17-18` |

---

## 2. Documented Architectural Limitation (Stateless JWTs)

- **Status:** **Not Implemented (Documented)**
- Resetting a password immediately invalidates the old **password** (`401` on `/api/auth/login`), verified both in Jest and live QA.
- Pre-existing stateless JWTs remain valid until their `exp` claim (default `7d`) because `User`, `middleware/auth.js`, and `socket/socketAuth.js` do not maintain a `tokenVersion`/`passwordChangedAt` check or Redis denylist.
- **Recommended Follow-up:** Introduce `tokenVersion` on `User` (incremented on password change/reset) verified during auth middleware and Socket.IO handshake in a dedicated auth-hardening phase.

---

## 3. Database & Repo Safety

- Original `microlend` database: **100% untouched**.
- Pre-existing `125` uncommitted entries preserved (checkpoint backed up to `scratch/pre_phase_f02_backup/`).
- No deployment executed.

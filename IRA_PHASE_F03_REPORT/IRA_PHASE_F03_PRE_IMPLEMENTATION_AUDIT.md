# IRA Phase F-03 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Working Tree Entries:** `131` modified/untracked entries (preserved; checkpoint backed up to `scratch/pre_phase_f03_backup/`)

---

## 1. Current JWT Issuance Inventory

All JWT creation in the backend is already centralized inside **`generateToken(user)`** in [`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js#L26-L36). Zero other `jwt.sign()` calls exist outside test files.

| # | Auth Flow | Location | Calls `generateToken(user)`? |
|---|---|---|---|
| 1 | Email/password signup | `authService.js:107` | Yes |
| 2 | Borrower account activation | `authService.js:246` | Yes |
| 3 | Email/phone + password login | `authService.js:286` | Yes |
| 4 | Firebase Phone Auth (existing user) | `authService.js:423` | Yes |
| 5 | Firebase Phone Auth (new user) | `authService.js:441` | Yes |
| 6 | Firebase Google Auth (existing verified user) | `authService.js:470` | Yes |
| 7 | Firebase Google OTP verify (existing user) | `authService.js:566` | Yes |
| 8 | Firebase Google OTP verify (new user) | `authService.js:582` | Yes |
| — | Refresh-token / session-renewal | N/A | Does not exist |

**Current JWT Payload:** `{ sub: user._id.toString(), role: user.role }` (`expiresIn: process.env.JWT_EXPIRES_IN || '7d'`). Missing `tokenVersion`.

---

## 2. Current JWT Verification & Socket Flow

Exactly **2** verification locations exist:
1. **[`backend/middleware/auth.js`](file:///<workspace>/backend/middleware/auth.js):** Verifies JWT signature & expiry only; sets `req.user = { id, role }` without querying MongoDB. Does not reject revoked tokens or deleted users.
2. **[`backend/socket/socketAuth.js`](file:///<workspace>/backend/socket/socketAuth.js):** Verifies JWT signature & expiry only during handshake; sets `socket.user = { id, role }` without querying MongoDB.

**Socket Room Architecture ([`backend/socket/socketServer.js`](file:///<workspace>/backend/socket/socketServer.js)):**
- Every authenticated socket automatically joins `user:${userId}`.
- Authorized parties may also join `loan:${loanId}` via `joinLoan`.
- No distributed `@socket.io/redis-adapter` is installed; Socket.IO operates in-memory on a single instance.
- No `disconnectUserSockets(userId)` helper exists yet.

---

## 3. Password-Update Paths

1. **Authenticated Password Change (`authService.changePassword`, line 368):** Verifies `currentPassword`, saves `newPassword` (hashed by `User` pre-save hook). Does NOT increment `tokenVersion` or disconnect sockets.
2. **Self-Service Password Reset (`authService.resetPassword`):** Validates `newPassword` (`>= 8`), atomically consumes `PasswordResetToken`, saves `newPassword`. Does NOT increment `tokenVersion` or disconnect sockets.
3. **Frontend Settings (`frontend/src/pages/Settings/Settings.tsx`):** Calls `apiChangePassword`, shows success toast, clears inputs, keeps user logged in with now-soon-to-be-revoked JWT.

---

## 4. Redis `KEYS` Usage Audit

| File | Line | Usage | Phase F-03 Action |
|---|---|---|---|
| `backend/config/redis.js` | 79 | `client.keys(pattern)` inside `invalidatePattern()` | Keep for unrelated `loans:*`/`dashboard:*` callers |
| `backend/services/paymentService.js` | 339–340 | `invalidatePattern('reports:' + lenderId + '*')` & `borrowerId` | **Replace with `invalidateKey('reports:<id>:LENDER')` & `invalidateKey('reports:<id>:BORROWER')`** |
| `backend/services/loanService.js` | 608–611, 719–722, 756–759 | `invalidatePattern('loans:*')`, `invalidatePattern('dashboard:*')` | Out of scope (unrelated Redis functionality) |
| `backend/services/paymentService.js` | 335–338 | `invalidatePattern('loans:*')`, `invalidatePattern('dashboard:*')` | Out of scope (unrelated Redis functionality) |

*(Note: `backend/tests/payments.test.js` lines 631–632 explicitly assert `invalidatePattern` on `reports:*` and will be updated to assert `invalidateKey` with the exact keys.)*

---

## 5. Planned Minimal Changes

1. Add `tokenVersion: { type: Number, default: 0, min: 0 }` (strictly excluded from `formatUser()` public responses) to `User.js`.
2. Add `tokenVersion: normalizeTokenVersion(user.tokenVersion)` claim in `generateToken(user)` (automatically covers all 8 issuance sites).
3. Add authoritative minimal projection lookup `User.findById(userId).select('role tokenVersion').lean()` in both `middleware/auth.js` and `socket/socketAuth.js`. Treat missing `tokenVersion` on legacy users/JWTs as `0`. Return safe generic `401` on mismatch/missing/deleted user.
4. Export `authEvents` (`EventEmitter`) from `authService.js`; in both `changePassword` and `resetPassword`, atomically persist new password + `tokenVersion` increment in the same `user.save()` call (no transaction dependency) and emit `authEvents.emit('session:revoked', { userId })`.
5. Add `disconnectUserSockets(userId)` in `socketServer.js` using `io.in('user:' + userId).disconnectSockets(true)` (compatible with future `@socket.io/redis-adapter`) and register listener in `socketEvents.js`.
6. Update `Settings.tsx` password change flow to display success, call `logout()` (clears local session cleanly), and navigate to `/login`.
7. Replace `invalidatePattern('reports:...')` in `paymentService.js` with `invalidateKey('reports:<lenderId>:LENDER')` and `invalidateKey('reports:<borrowerId>:BORROWER')`.

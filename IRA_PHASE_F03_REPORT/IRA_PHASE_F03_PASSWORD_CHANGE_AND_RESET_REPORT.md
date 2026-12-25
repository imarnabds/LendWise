# IRA Phase F-03 — Password Change & Reset Revocation Report

**Date:** 2026-12-21  
**Workstream:** `F03-03`

---

## 1. Unified Revocation Mechanism

Both `authService.changePassword()` and `authService.resetPassword()` execute on standalone MongoDB without requiring transactions:
1. Validate password policy (`>= 8` chars) and credentials/reset token.
2. Mutate `user.password = newPassword` AND `user.tokenVersion = normalizeTokenVersion(user.tokenVersion) + 1` in the **same single `await user.save()` document write**.
3. On password reset, `PasswordResetToken` is atomically consumed (`findOneAndDelete`) and any residual tokens for `user._id` are deleted.
4. Emit `authEvents.emit('session:revoked', { userId: user._id.toString(), reason })` to disconnect active Socket.IO connections for that user.

---

## 2. Authenticated Password Change Frontend Policy (`Settings.tsx`)

Adopted the cleanest safe policy: **full session invalidation + redirect to `/login`**.
- **File:** [`frontend/src/pages/Settings/Settings.tsx`](file:///<workspace>/frontend/src/pages/Settings/Settings.tsx)
- On successful `PUT /api/auth/password`:
  1. Clears password inputs.
  2. Displays explicit success toast: *"Password changed successfully. For your security, please sign in again."*
  3. Calls `logout()` (clears JWT from web storage, clears React auth state, disconnects Socket.IO client).
  4. Navigates cleanly to `/login` with `{ replace: true }` (no misleading `401` expiry error).

---

## 3. Verified Behavior

| Flow | Verification | Status |
|---|---|---|
| Password reset revokes pre-reset JWT (`401`) | `phaseF03SessionRevocation.test.js` + `phaseF02PasswordReset.test.js` | **Automated-Test Verified (PASS)** |
| Password reset rejects old password & reused reset token | `phaseF03SessionRevocation.test.js` + `phaseF02PasswordReset.test.js` | **Automated-Test Verified (PASS)** |
| Password reset fresh login emits `tokenVersion: 1` | `phaseF03SessionRevocation.test.js` | **Automated-Test Verified (PASS)** |
| Password change revokes BOTH current JWT and second active JWT (`401`) | `phaseF03SessionRevocation.test.js` | **Automated-Test Verified (PASS)** |
| Password change disconnects active Socket.IO session & keeps User B connected | `phaseF03SessionRevocation.test.js` | **Automated-Test Verified (PASS)** |
| Settings UI build & ESLint | `tsc -b && vite build` + `eslint src/pages/Settings/Settings.tsx` | **PASS** (0 errors/warnings) |
| Live-browser Settings password-change click-through | Not re-run in headless Chrome in F-03 | **Automated/Build Verified Only** |

# IRA Phase F-03 — Security Test Report

**Date:** 2026-12-21  
**Suite:** [`backend/tests/phaseF03SessionRevocation.test.js`](file:///<workspace>/backend/tests/phaseF03SessionRevocation.test.js) (**10/10 PASS** inside full **16/16 suite, 213/213 test** run)

---

## 1. Automated Test Results Matrix

| Category | Test Name | Status |
|---|---|---|
| Token Version & REST | `New login issues tokenVersion: 0 and never exposes tokenVersion in public user JSON` | **PASS** |
| Token Version & REST | `Legacy JWT without tokenVersion claim is accepted at version 0 and rejected after increment` | **PASS** |
| Token Version & REST | `Existing user document WITHOUT stored tokenVersion field stays compatible (version 0)` | **PASS** |
| Token Version & REST | `Rejects wrong tokenVersion, missing user, deleted user, invalid JWT, and expired JWT with 401` | **PASS** |
| Token Version & REST | `Preserves role authorization and isolates User B when User A tokenVersion increments` | **PASS** |
| All Issuance Paths | `Signup, activation, Firebase phone (existing & new), and Google/OTP (existing & new) all emit tokenVersion` | **PASS** |
| Password Reset Revocation | `Password reset revokes pre-reset JWT, rejects old password, and issues incremented version on fresh login` | **PASS** |
| Password Change Revocation | `Authenticated password change revokes ALL prior sessions (including current session) & keeps User B active` | **PASS** |
| Socket.IO Auth | `Valid handshake succeeds; invalid, expired, and revoked-version handshakes fail` | **PASS** |
| Socket.IO Disconnect | `Disconnects active sockets for affected user on password change, leaves User B connected, and permits reconnect` | **PASS** |

---

## 2. Related Updated Tests

- **`phaseF02PasswordReset.test.js` (`17-18`):** Updated from documenting the old F-02 stateless-JWT limitation (`200`) to asserting immediate revocation (`401`) in Phase F-03 — **PASS**.
- **`phaseF02CacheInvalidation.test.js`:** Extended to assert zero `KEYS reports:*` commands and exact `DEL` commands for both role-specific keys — **PASS**.
- **`payments.test.js`:** Updated report invalidation spy assertion from `invalidatePattern` to `invalidateKey` — **PASS**.
- **`sockets.test.js`, `auth.test.js`, `security.test.js`:** All passed unmodified in the single fresh full backend run.

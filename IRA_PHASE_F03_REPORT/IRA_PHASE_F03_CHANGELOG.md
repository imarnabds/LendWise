# IRA Phase F-03 — Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`; all prior uncommitted work preserved)

---

## Modified Files

| File | Change Summary |
|---|---|
| [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) | Added `tokenVersion` (`Number`, `default: 0`, `min: 0`, integer validator). Excluded from public responses. |
| [`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js) | Added `authEvents` (`EventEmitter`) & `normalizeTokenVersion()`; embedded `tokenVersion` claim in `generateToken()` (covers all 8 issuance sites); incremented `tokenVersion` in same `user.save()` write on both `changePassword()` and `resetPassword()` and emitted `session:revoked`. |
| [`backend/middleware/auth.js`](file:///<workspace>/backend/middleware/auth.js) | Made middleware `async`; verifies `ObjectId`, queries authoritative `User.findById(userId).select('role tokenVersion').lean()`, treats missing legacy version as `0`, rejects mismatched/missing/deleted users with safe generic `401`. |
| [`backend/socket/socketAuth.js`](file:///<workspace>/backend/socket/socketAuth.js) | Enforced identical DB-backed `tokenVersion` and user-existence check on Socket.IO handshake. |
| [`backend/socket/socketServer.js`](file:///<workspace>/backend/socket/socketServer.js) | Added adapter-compatible `disconnectUserSockets(userId, reason)` calling `io.in('user:' + userId).disconnectSockets(true)`. |
| [`backend/socket/socketEvents.js`](file:///<workspace>/backend/socket/socketEvents.js) | Subscribed `authEvents.on('session:revoked', ...)` to invoke `disconnectUserSockets()`. |
| [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js) | Replaced `invalidatePattern('reports:...')` with exact-key `invalidateKey('reports:<lenderId>:LENDER')` and `invalidateKey('reports:<borrowerId>:BORROWER')`. |
| [`frontend/src/pages/Settings/Settings.tsx`](file:///<workspace>/frontend/src/pages/Settings/Settings.tsx) | After successful password change, displays clear re-login toast, calls `logout()`, and navigates cleanly to `/login`. |
| [`backend/tests/payments.test.js`](file:///<workspace>/backend/tests/payments.test.js) | Updated report cache invalidation spy check from `invalidatePattern` to `invalidateKey`. |
| [`backend/tests/phaseF02PasswordReset.test.js`](file:///<workspace>/backend/tests/phaseF02PasswordReset.test.js) | Updated test `17-18` to assert immediate `401` revocation of pre-reset JWT (closing F-02 limitation). |
| [`backend/tests/phaseF02CacheInvalidation.test.js`](file:///<workspace>/backend/tests/phaseF02CacheInvalidation.test.js) | Added explicit assertions for zero `KEYS reports:*` commands and exact `DEL` keys. |

## Created Files

| File | Purpose |
|---|---|
| [`backend/tests/phaseF03SessionRevocation.test.js`](file:///<workspace>/backend/tests/phaseF03SessionRevocation.test.js) | 10 comprehensive integration tests for token versioning, all JWT issuance flows, password reset/change revocation, and Socket.IO handshake/disconnection. |
| `IRA_PHASE_F03_REPORT/*.md` | All 11 mandatory Phase F-03 deliverable reports. |

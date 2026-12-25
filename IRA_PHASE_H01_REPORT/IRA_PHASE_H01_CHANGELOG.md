# IRA Phase H-01 — Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`; all prior uncommitted work preserved)

---

## Dependencies Added
- `@socket.io/redis-adapter@^8.3.0` in [`backend/package.json`](file:///<workspace>/backend/package.json) (and lockfile). Zero broad upgrades.

## Created Files
| File | Purpose |
|---|---|
| [`docker-compose.loadtest.yml`](file:///<workspace>/docker-compose.loadtest.yml) | Isolated `ira-loadtest` dual-backend stack (`mongo:8.0` RS, password-protected `redis:7-alpine`, Backend A & B, Nginx LB + built Vite SPA). |
| [`loadtest/nginx.loadtest.conf`](file:///<workspace>/loadtest/nginx.loadtest.conf) | Nginx `least_conn` reverse proxy with WebSocket `/socket.io/` upgrade and SPA static serving. |
| [`backend/tests/phaseH01Scaling.test.js`](file:///<workspace>/backend/tests/phaseH01Scaling.test.js) | Automated tests for async bcrypt/legacy hash compatibility, spoof-resistant rate-limit keying, and zero `KEYS` in `redis.js`. |
| `IRA_PHASE_H01_REPORT/*.md` | All 13 mandatory Phase H-01 deliverable reports. |

## Modified Files
| File | Change Summary |
|---|---|
| [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) | Converted `pre('save')` hashing and `comparePassword()` from `*Sync` to `async` `bcryptjs` (100% `$2*` compatible). |
| [`backend/services/authService.js`](file:///<workspace>/backend/services/authService.js) | Awaited `user.comparePassword()` at both call sites (`login`, `changePassword`). |
| [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js) | Replaced blocking `client.keys()` with cursor-based `SCAN` (`COUNT 100`) + bounded `DEL` batches (`500`); added `createRedisClient()` and optional `REDIS_PASSWORD` support. |
| [`backend/config/db.js`](file:///<workspace>/backend/config/db.js) | Added explicit tunable `MONGO_MIN_POOL_SIZE` (default `5`) and `MONGO_MAX_POOL_SIZE` (default `50`). |
| [`backend/socket/socketServer.js`](file:///<workspace>/backend/socket/socketServer.js) | Attached `@socket.io/redis-adapter` using dedicated `pubClient`/`subClient` when `REDIS_URL` is configured, with safe fallback, `getSocketAdapterStatus()`, and clean shutdown. |
| [`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js) | Added `verifiedUserOrIpKey()` scoping authenticated limits by signature-verified JWT `sub` (forged tokens fall back to IP) and env-tunable limits keeping strict defaults. |
| [`backend/server.js`](file:///<workspace>/backend/server.js) | Added `trust proxy`, `INSTANCE_ID` / `X-Instance-Id` response header, multi-origin `CORS_ORIGINS`, `socketAdapter` in `/api/health`, and `closeSocket()` in shutdown. |
| [`backend/middleware/errorHandler.js`](file:///<workspace>/backend/middleware/errorHandler.js) | Mapped MongoDB `WriteConflict` / `TransientTransactionError` (code `112`) cleanly to HTTP `409 Conflict`. |
| [`backend/tests/auth.test.js`](file:///<workspace>/backend/tests/auth.test.js) | Added missing `await` for async `dbUserWithPass.comparePassword('password123')`. |
| [`backend/tests/phaseF02CacheInvalidation.test.js`](file:///<workspace>/backend/tests/phaseF02CacheInvalidation.test.js) | Added `SCAN` support to the in-process RESP2 test server. |

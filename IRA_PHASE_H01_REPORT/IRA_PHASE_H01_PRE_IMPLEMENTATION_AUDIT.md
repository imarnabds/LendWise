# IRA Phase H-01 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Working Tree Entries:** `140` modified/untracked entries (all preserved; checkpoint backed up to `scratch/pre_phase_h01_backup/`)

---

## 1. Installed Versions & Available Images

| Component | Version / Status |
|---|---|
| Node.js | `v24.18.0` |
| Docker Engine | `29.6.2` (live outside sandbox) |
| Cached Docker images | `mongo:8.0`, `redis:7-alpine`, `nginx:alpine`, `node:20-alpine` |
| MongoDB Server (local host) | `8.3.4` (standalone `microlend` — **never touched**) |
| Mongoose / MongoDB Driver | `9.9.5` / `7.5.0` |
| Socket.IO Server / Client | `4.8.3` / `4.8.3` |
| `@socket.io/redis-adapter` | **Not installed** (must install compatible v8.x adapter) |
| `ioredis` | `5.6.1` |
| `bcryptjs` | `3.0.3` |
| `express-rate-limit` | `7.5.0` |
| `k6` / `autocannon` / `artillery` / `wrk` | **Not installed on host** |

---

## 2. Confirmed Performance & Scaling Bottlenecks (Source Inspection)

1. **Synchronous `bcryptjs` on Node.js Event Loop (Critical under concurrent logins):**
   - `backend/models/User.js`: `bcrypt.genSaltSync(10)`, `bcrypt.hashSync()`, and `bcrypt.compareSync()`.
   - Blocks the single JS thread ~60–120 ms per login/signup/password-change/reset. Under 20–50 concurrent logins, event-loop lag spikes into multiple seconds, stalling unrelated read requests!
2. **Blocking Redis `KEYS` Pattern Scan (`backend/config/redis.js:79`):**
   - `invalidatePattern()` calls `client.keys(pattern)` (still used by `loans:*` and `dashboard:*` invalidation in `loanService.js` and `paymentService.js`). Must convert to cursor-based `SCAN` with bounded `DEL` batches.
3. **In-Memory Socket.IO (No Cross-Instance Adapter):**
   - `backend/socket/socketServer.js` operates purely in-memory. `disconnectUserSockets()` and real-time events only reach sockets attached to the *same* Node process. Requires `@socket.io/redis-adapter` with dedicated pub/sub `ioredis` clients and graceful shutdown.
4. **Shared-IP Global Rate Limiting (`backend/middleware/rateLimiter.js`):**
   - `rateLimiter` (`100 / 15m` per IP) and `authLimiter` (`5 / 15m` per IP) block legitimate users behind a shared NAT/proxy IP during 100-user activity.
   - `backend/server.js` lacks `trust proxy` configuration for reverse-proxy `X-Forwarded-For` handling and lacks an `X-Instance-Id` response/log header for multi-instance observability.
5. **Default Mongoose Connection Pool:**
   - `backend/config/db.js` uses driver defaults (`maxPoolSize: 100`) with no explicit pool tuning or `monitorCommands` metrics. Adding optional `MONGO_MAX_POOL_SIZE` (default `50`) keeps sizing explicit and tunable per node.
6. **Backend `docker-compose.yml`:**
   - Original `docker-compose.yml` and `docker-compose.replica-set.yml` must remain untouched; create new isolated `docker-compose.loadtest.yml` running `mongo:8.0` RS + `redis:7-alpine` (password protected) + Backend A + Backend B + Nginx reverse proxy/load balancer + built Vite frontend.

---

## 3. Focused Engineering Plan

1. Replace `client.keys()` in `redis.js` with cursor-based `SCAN` (`COUNT 100`) + bounded `DEL` batches (`500`).
2. Install `@socket.io/redis-adapter` in `backend/` and wire pub/sub `ioredis` clients into `socketServer.js` (with safe fallback when `REDIS_URL` is unset + clean shutdown).
3. Convert `User.js` pre-save hook and `comparePassword()` from `*Sync` to `async` `bcrypt.genSalt`/`bcrypt.hash`/`bcrypt.compare` (preserving `$2*` hash compatibility) and `await` at all 3 `comparePassword()` call sites.
4. Add `trust proxy`, `INSTANCE_ID` header (`X-Instance-Id`) & log metadata, and user-identity-scoped authenticated rate limiting (keeping unauthenticated auth/reset limiters IP-based!).
5. Author `docker-compose.loadtest.yml` + Nginx LB config (`loadtest/nginx.loadtest.conf`).
6. Seed realistic synthetic dataset (`25` lenders, `100` borrowers, `1,000` loans, `5,000` payments) into isolated `ira_loadtest` DB inside the Docker stack.
7. Run real cross-instance Socket.IO event & session revocation tests, Redis `SCAN` tests, login-burst event-loop benchmark (sync before vs async after!), and progressive 5→10→25→50→75→100 VU load tests (with `k6` or Node concurrent HTTP harness + real `socket.io-client` concurrency harness).
8. Tear down ONLY the `ira-loadtest` Compose stack & volumes, run full backend/mobile/frontend regressions, and produce all 13 reports.

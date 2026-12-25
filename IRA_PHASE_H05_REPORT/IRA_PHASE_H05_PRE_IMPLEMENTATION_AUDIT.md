# IRA Phase H-05 — Pre-Implementation Audit

**Date:** 2026-12-22  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Pre-H-05 Working Tree Entries:** `159` modified/untracked entries (all preserved; checkpoint created at `scratch/pre_phase_h05_backup/` containing `branch.txt`, `head.txt`, `git_status.txt`, `timestamp.txt`, `server.js`, and `redis.js`).

---

## 1. Existing Infrastructure Configuration Audit

| Component / File | Current State | Production HA / DR Gap |
|---|---|---|
| `docker-compose.yml` | Standalone `mongo:7`, standalone `redis:7-alpine`, single `backend`, static `frontend`, no TLS, no keyfile auth | Single points of failure; no transactions on standalone Mongo; no TLS termination; older `mongo:7` |
| `docker-compose.replica-set.yml` | Isolated single-node `mongo:8.0` RS (`ira-rs0`, loopback `27020`) | Enables ACID transactions for dev/staging; **not** multi-node failover/HA |
| `docker-compose.loadtest.yml` | Single-node `mongo:8.0` RS (`lt-rs0`), standalone `redis:7-alpine`, 2 `node:24-alpine` backends, HTTP-only Nginx | No Mongo failover, no Redis Sentinel/HA, no TLS/HTTPS redirect, no SMTP sink |
| `backend/Dockerfile` | `node:24-alpine` (EOL `2028-04-30`), non-root `USER node`, `HEALTHCHECK` | Production-ready runtime |
| `frontend/Dockerfile` | `node:24-alpine` builder → `nginx:alpine` SPA server | Ready (TLS handled at edge/ingress proxy) |
| `backend/config/redis.js` | Single `REDIS_URL` only; cursor-based `SCAN` invalidation; `isReady()` boolean | **No Sentinel support** (`REDIS_SENTINELS` / `REDIS_SENTINEL_NAME`), no cache hit/miss or reconnect counters |
| `backend/socket/socketServer.js` | `@socket.io/redis-adapter` using `createRedisClient()` + `duplicate()`; clean shutdown | Works with Sentinel once `createRedisClient()` supports Sentinel options; expose active client count helper |
| `backend/middleware/redisRateLimitStore.js` | Atomic Lua `INCR`/`PEXPIRE`/`PTTL`, hard-bounded fallback, `getRateLimitStoreMetrics()` | Metrics helper **not yet wired** to a protected internal route |
| `backend/server.js` | `trust proxy` = `TRUST_PROXY_HOPS` (`1`), Helmet CSP, `express.json({ limit: '10kb' })`, public `/api/health` | **No protected `/api/internal/metrics`** endpoint; public `/api/health` stays minimal |
| `backend/config/validateEnv.js` | Enforces `MONGO_URI`, `JWT_SECRET` (`>=32` chars in prod, blocks known placeholders) | Keep unchanged; document HA/SMTP/metrics env keys |
| `backend/services/emailService.js` | Nodemailer `10.6.10` (`SMTP_HOST/PORT/USER/PASS`, `SMTP_SECURE`), PII-masked logs, fails closed in prod if unset | Needs SMTP sink end-to-end test (Mailpit/local sink) |
| `backend/scripts/g01_safe_index_migration.js` | Hardened non-destructive index script (12 safety tests) | Preserved unchanged |
| G-02 Backup/Restore | Verified `mongodump --gzip` / `mongorestore` on single-node `mongo:8.0` | Not yet drilled on a **3-node authenticated replica set** |

---

## 2. Phase H-05 Plan

1. Add clean, backward-compatible **Redis Sentinel support** + lightweight cache/reconnect metrics to `backend/config/redis.js`.
2. Add minimal **in-process observability collector** (`backend/middleware/metrics.js`) + **fail-closed authenticated internal endpoint** (`GET /api/internal/metrics` guarded by timing-safe `X-Internal-Metrics-Key`), wiring `getRateLimitStoreMetrics()`, Socket.IO connection count, event-loop lag, HTTP latency/errors, Mongo RS status, Redis status/hit ratio, and transaction/payment error counters. Never expose on public `/api/health`.
3. Create production-ready **TLS reverse-proxy template** (`infra/nginx.production.conf`) enforcing TLS 1.2/1.3, HTTP→HTTPS redirect, HSTS, spoof-resistant `X-Forwarded-For`, WSS upgrade, body limits, and blocking `/api/internal/metrics` from external traffic.
4. Create completely isolated **`docker-compose.ha.yml`** (`ira-ha-test` project, loopback-only, zero overlap with original `microlend` or existing volumes):
   - 3-node authenticated **MongoDB 8.0 replica set** (`ira-ha-rs0`)
   - **Redis 7 Primary + Replica + 3 Sentinels**
   - **Mailpit SMTP sink** (captures real OTP & password-reset emails safely)
   - **2 × `node:24-alpine` backend nodes** (`REQUIRE_TRANSACTIONS=true`, `UV_THREADPOOL_SIZE=8`)
   - **Nginx TLS 1.2/1.3 reverse proxy** (self-signed local cert)
5. Run real failover, DR backup/restore, TLS/proxy-spoof, SMTP sink, observability, and `k6` 100-VU read-heavy + mixed read/write load tests — recording honest timings and tearing down cleanly.
6. Run full backend/mobile/frontend regressions and publish all 10 deliverables in `IRA_PHASE_H05_REPORT/`.

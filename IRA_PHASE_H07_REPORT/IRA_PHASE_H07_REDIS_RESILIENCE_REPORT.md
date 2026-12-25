# IRA — Phase H-07 Redis Resilience & Isolation Report

**Date:** 2026-12-22

---

## 1. Architecture & Policy Boundaries Verified in Source

| Concern | Cache / Socket.IO Redis | Dedicated Rate-Limit Redis | Source |
|---|---|---|---|
| Env Config | `REDIS_SENTINELS` + `REDIS_SENTINEL_NAME` or `REDIS_URL` | `RATELIMIT_REDIS_URL` (+ optional password/TLS) | [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js) |
| Eviction Policy (`docker-compose.ha.yml`) | `allkeys-lru` (`128mb`) | **`noeviction` (`64mb`)** | [`docker-compose.ha.yml`](file:///<workspace>/docker-compose.ha.yml) |
| `maxRetriesPerRequest` | `null` in Sentinel mode & all `createRedisClient()` pub/sub clients (H-06 crash fix) | `3` (all calls wrapped in `try/catch` → bounded local fallback) | `backend/config/redis.js` |
| Readiness & Metrics | `redis.ready`, `redis.mode`, `redis.reconnects`, `redis.sentinelReconnections` | `redis.rateLimitRedisMode`, `redis.rateLimitRedisReady`, `rateLimits[*].degraded` | `backend/config/redis.js`, `backend/routes/internal.js` |
| Used By | Report/loan cache (`SCAN` invalidation) + `@socket.io/redis-adapter` | Atomic Lua `EVAL`/`DECR`/`DEL` counters in `express-rate-limit` | `backend/middleware/redisRateLimitStore.js` |

---

## 2. Test Matrix & Honest Status

| # | Test Scenario | Status | Evidence |
|---|---|---|---|
| 1 | Cache Redis failure without backend crash | **Locally Tested Only** (H-06 Run 2) | Both backends stayed `Up (healthy)` across ~30 s outage |
| 2 | Cache Redis recovery & Socket.IO cross-instance delivery | **Locally Tested Only** (H-06 Run 2) | `payment.created` delivered Node A → Node B post-recovery |
| 3 | Dedicated rate-limit Redis stays healthy during cache outage | **Locally Tested Only** (H-06 Run 2) | `rlMode: "dedicated"`, `rlReady: true`, `rlDegraded: false` |
| 4 | Dedicated rate-limit Redis failure → memory fallback activation | **Implemented & Verified** (H-07 unit) | `phaseH07Resilience.test.js` + `phaseH03RedisRateLimitFallback.test.js` |
| 5 | Dedicated rate-limit Redis recovery back to Redis mode | **Implemented & Verified** (H-07 unit) | `degraded: false`, `recoveries: 1`, `[RATE_LIMIT_RECOVERED]` logged |
| 6 | Cross-instance degraded-mode alert metric (`ira_ratelimit_degraded`) | **Implemented & Verified** (H-06/H-07 unit) | Prometheus gauge + `IRARateLimitDegraded` alert rule |
| 7 | Zero PII in degraded-mode logs | **Implemented & Verified** (H-07 unit) | Asserted `secret.email@example.com` NOT echoed in `[RATE_LIMIT_DEGRADED]` log |
| 8 | Live Docker container kill/restart of `ha-redis-ratelimit` | **Blocked (Docker offline)** | Docker Desktop daemon offline after server restart |

---

## 3. Explicit Operational Limitations

1. **No Cross-Instance Lockout While Dedicated Rate-Limit Redis Is Down:** When `ha-redis-ratelimit` itself is unreachable, each backend safely falls back to its bounded process-local `FallbackMemoryWindow` (max `10,000` keys) so rate limiting never disables silently — however, brute-force counters are **per-instance only** until Redis recovers. Alert `IRARateLimitDegraded` fires within `15 s` (`severity: critical`).
2. **Docker Desktop Sentinel `+tilt` Observation (Preserved Unchanged):** During H-06 Run 2 and follow-up testing, local Docker Desktop VM clock stalls triggered Redis Sentinel `+tilt` mode (~30 s election hold). Live Sentinel promotion (`3.86 s`) was previously verified in H-05. **Owner action:** re-verify managed Redis / Sentinel failover timing on real cloud staging infrastructure.

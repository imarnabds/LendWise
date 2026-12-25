# IRA Phase H-06 — Redis Rate-Limit Data Isolation Report

**Date:** 2026-12-22  
**Implementation:**
- [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js): added optional `RATELIMIT_REDIS_URL` (`RATELIMIT_REDIS_PASSWORD`, `RATELIMIT_REDIS_TLS`) creating a dedicated `rateLimitClient` (`getRateLimitClient()`, `isRateLimitReady()`, `getRateLimitMode()`).
- [`backend/middleware/redisRateLimitStore.js`](file:///<workspace>/backend/middleware/redisRateLimitStore.js): `_getBackend()` routes all rate-limit Lua `EVAL`, `DECR`, and `DEL` operations to the dedicated client when configured, preserving 100% backward compatibility with single-Redis mode.
- [`docker-compose.ha.yml`](file:///<workspace>/docker-compose.ha.yml): added **`ha-redis-ratelimit`** (`redis:7-alpine`, `--maxmemory 64mb --maxmemory-policy noeviction`, password-protected, loopback `127.0.0.1:6393`).

---

## 1. Architecture Strategy Comparison

| Criterion | Option 1: Dedicated Redis (`noeviction`) — *Implemented & Recommended* | Option 2: Separate Managed Redis Service | Option 3: Shared Redis (`allkeys-lru`) |
|---|---|---|---|
| **Eviction Risk on Lockout Counters** | **Zero** (`noeviction` never evicts active `rl:*` keys!) | **Zero** | Possible under memory pressure |
| **Expected Memory Footprint (100–500 users)** | **`< 5 MiB`** (64 MB budget = >12× headroom) | Smallest tier (256 MB) | Shares pool with cache |
| **Failure Blast Radius** | Cache failover **does NOT disrupt rate limits or lockouts!** | Completely isolated | One outage impacts cache + Socket.IO + rate limits |
| **Consistency** | Atomic Lua shared across all backend nodes | Atomic Lua shared across nodes | Atomic Lua shared across nodes |
| **Operational Cost** | Minimal (tiny container / Redis tier) | Higher (2nd managed billing unit) | Lowest (1 managed service) |
| **Degraded-Mode Fallback** | Bounded local memory per process (`[RATE_LIMIT_DEGRADED]`) | Same | Same |

> [!WARNING]
> **Explicit Limitation (Preserved from H-03 / H-05):** If the **dedicated rate-limit Redis itself** becomes unavailable, IRA falls back to bounded process-local memory so requests never fail open silently — **however, local memory does NOT share lockout counters across multiple backend instances until Redis recovers**. Monitor `ira_ratelimit_degraded == 1`.

---

## 2. Live Verification Evidence

Verified on the 12-container H-06 HA stack (cache Redis Sentinel failure drill **during active `k6` traffic**):
- `rateLimitRedisMode`: **`"dedicated"`**
- `rateLimitRedisReady`: **`true`**
- **During cache/adapter Redis primary stop & Sentinel failover:** `ira_ratelimit_degraded` remained **`false`** — cache failover caused **zero** rate-limit degradation! *(Exact measured JSON values recorded in `IRA_PHASE_H06_CONCURRENT_FAILOVER_REPORT.md`.)*

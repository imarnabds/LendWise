# IRA Phase H-05 — Redis Sentinel HA & Recovery Report

**Date:** 2026-12-22  
**Topology:** Isolated **Redis 7.4.10** primary + replica + **3 Sentinels** (`quorum 2`, `down-after-milliseconds 2000`, `failover-timeout 8000`, password-protected).  
**Application Code Updates:**
1. [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js): added optional `REDIS_SENTINELS` + `REDIS_SENTINEL_NAME` + `REDIS_SENTINEL_PASSWORD` + `REDIS_TLS` support, plus PII-free `getRedisMetrics()`.
2. [`backend/socket/socketServer.js`](file:///<workspace>/backend/socket/socketServer.js): **BUG FIXED** — switched both `process.env.REDIS_URL` checks to `redisConfig.isRedisConfigured()` so Socket.IO attaches `@socket.io/redis-adapter` in Sentinel mode!

---

## 1. Two Real-World Bugs Caught & Resolved During Live Testing

1. **Redis Sentinel + Docker Embedded DNS `+tilt` Trap:**
   - Initially configuring Sentinels with `sentinel resolve-hostnames yes` and Docker hostname `ha-redis-master` caused `Failed to resolve hostname 'ha-redis-master'` when the container stopped; synchronous `getaddrinfo()` blocked >2 s and tripped Sentinel **`+tilt` mode** (freezing failover for 30 s).
   - **Resolution:** Reconfigured all 3 Sentinels to monitor the Redis primary by **numeric IP** (`172.20.0.x`, `OK 3 usable Sentinels`). Production Kubernetes/VM deployments should monitor stable private IPs or ensure non-blocking DNS / use managed HA Redis.
2. **Socket.IO Silent In-Memory Adapter in Sentinel Mode:**
   - First live check revealed `"adapterA": "memory", "adapterB": "memory"` because `socketServer.js` checked `process.env.REDIS_URL` directly instead of `redisConfig.isRedisConfigured()`.
   - **Resolution:** Fixed both lines in `socketServer.js`, audited the entire backend (zero other runtime `REDIS_URL` checks), rebuilt & restarted both HA backends → `"adapterA": "redis", "adapterB": "redis"`.

---

## 2. Measured Sentinel Failover & Recovery Results (`scratch/h05_redis_ha.js`)

| Check | Measured Value | Result |
|---|---|---|
| Replica sync before failover | `replicaSyncedBeforeFailover: true` (`h05:sentinel:sync = synced-ok`) | **PASS** |
| Primary stopped → new primary promoted | `172.20.0.7` → **`172.20.0.3`** | **PASS** |
| **Sentinel Failover Time** | **`3,864 ms` (`3.86 s`)** | **PASS** |
| **Backend Reconnect Time** | **`11,953 ms` (`11.95 s`)** (`reconnectsDelta: 1`) | **PASS** |
| Data survived failover | `dataSurvivedFailover: true` (`synced-ok`) | **PASS** |
| **Degraded-mode alert fired live** | `sawDegradedDuringFailover: true` (`alerts.rateLimitDegraded: true`) | **PASS** |
| Rate-limit fallback & recovery | `rateLimitFallbackActivations: 2`, **`rateLimitRecoveries: 2`** | **PASS** |
| Post-failover payment write | `201 Created` | **PASS** |

---

## 3. Post-Fix Cross-Instance Socket.IO & Revocation Verification

Executed against rebuilt `ira-ha-node-a` & `ira-ha-node-b` over the Redis Sentinel adapter:

```json
{
  "adapterA": "redis",
  "adapterB": "redis",
  "paymentStatus": 201,
  "crossNodePaymentCreatedOnB": true,
  "passwordChangeStatus": 200,
  "sockADisconnected": true,
  "sockBDisconnected": true,
  "oldJwtOnNodeBStatus": 401,
  "passed": true
}
```

> [!WARNING]
> **Explicit Degraded-Mode Limitation (Unchanged from H-03):** During a Redis outage (~`3.9–12 s` during Sentinel failover), IRA's rate limiter falls back to **process-local memory**. Local memory prevents failing open per Node.js process, **but does NOT guarantee cross-instance shared lockout counters until Redis recovers**.

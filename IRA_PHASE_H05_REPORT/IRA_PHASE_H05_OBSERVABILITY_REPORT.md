# IRA Phase H-05 — Observability & Protected Internal Metrics Report

**Date:** 2026-12-22  
**Implementation:**
- [`backend/middleware/metrics.js`](file:///<workspace>/backend/middleware/metrics.js)
- [`backend/routes/internal.js`](file:///<workspace>/backend/routes/internal.js)
- [`backend/middleware/redisRateLimitStore.js`](file:///<workspace>/backend/middleware/redisRateLimitStore.js) (`getRateLimitStoreMetrics()`)
- [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js) (`getRedisMetrics()`)
- [`backend/socket/socketServer.js`](file:///<workspace>/backend/socket/socketServer.js) (`getConnectedSocketCount()`)
- [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js) (`recordTxFailure()`, `recordPaymentError()`)
- [`backend/tests/phaseH05Observability.test.js`](file:///<workspace>/backend/tests/phaseH05Observability.test.js) (`6 / 6` PASS)

---

## 1. Access Control & PII-Safety Design

- **Route:** `GET /api/internal/metrics`
- **Fail-closed:** Returns **`404`** when `INTERNAL_METRICS_KEY` is unset or `< 16` chars.
- **Timing-safe auth:** Requires exact match on `X-Internal-Metrics-Key` header via `crypto.timingSafeEqual` (query-string key ignored; returns **`401`** if missing/wrong).
- **Double defense-in-depth:** External Nginx reverse proxy explicitly returns **`403`** on `location ^~ /api/internal/` even when a valid key is supplied (live-verified!).
- **Public `/api/health` kept minimal:** Never exposes `rateLimits`, `financialOps`, `eventLoop`, or replica-set host topology.
- **Zero PII / Zero secrets:** No emails, phone numbers, user IDs, JWTs, database URIs, Redis URLs, or request query parameters are emitted. `Cache-Control: no-store`.

---

## 2. Metrics Exposed

| Section | Fields | Operational Alerting Signal |
|---|---|---|
| **Identity & Runtime** | `instanceId`, `version`, `nodeVersion`, `environment`, `uptimeSeconds`, `timestamp` | Restart loops / version drift |
| **`alerts`** | `rateLimitDegraded`, `mongoDisconnected`, `redisDisconnected` | Immediate P1/P2 pager triggers |
| **`mongo`** | `readyState`, `state`, `setName`, `isWritablePrimary`, `hostCount` (cached 5 s) | RS quorum loss / election |
| **`redis`** | `configured`, `mode` (`sentinel`/`standalone`/`disabled`), `ready`, `cacheHits`, `cacheMisses`, `cacheHitRatio`, `errors`, `reconnects`, `sentinelReconnections` | Low hit ratio / failover churn |
| **`rateLimits`** | Per-store array from `getRateLimitStoreMetrics()` (`mode`, `degraded`, `fallbackKeys`, `maxFallbackKeys`, `redisOps`, `redisErrors`, `fallbackOps`, `fallbackActivations`, `recoveries`) | **`degraded === true`** (cross-instance lockout unavailable!) |
| **`sockets`** | `adapter` (`redis`/`memory`/`memory-fallback`), `connectedClients` | Adapter drop / connection spike |
| **`http`** | `totalRequests`, `clientErrors4xx`, `serverErrors5xx`, `errorRate5xx`, rolling `latencyMs` (`p50`, `p95`, `p99`, `max`) | SLO burn / 5xx spikes |
| **`financialOps`** | `transactionFailures`, `paymentErrors` | Any sustained increment requires investigation |
| **`eventLoop` / `memory` / `cpu`** | `meanMs`, `p50Ms`, `p95Ms`, `p99Ms`, `maxMs`, `utilization`, `rssMB`, `heapUsedMB`, `heapTotalMB`, `externalMB`, `userMs`, `systemMs` | Event-loop stall (>50 ms p95) / leak |

---

## 3. Live Verification Evidence

- **Unauth direct (`5201`):** **`401 Unauthorized`**
- **Auth via external TLS proxy (`8443`):** **`403 Forbidden`**
- **Auth direct (`5201`):** **`200 OK`**, `redis.mode: "sentinel"`, `mongo.setName: "ira-ha-rs0"`, `mongo.hostCount: 3`, `alerts.rateLimitDegraded: false` (and flipped to **`true`** live during the Redis Sentinel failover drill!).

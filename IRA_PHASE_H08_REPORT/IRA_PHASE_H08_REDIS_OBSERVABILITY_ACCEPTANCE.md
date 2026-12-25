# IRA — Phase H-08 Redis & Observability Acceptance Report

**Date:** 2026-12-22

---

## 1. Dedicated Rate-Limit Redis Acceptance

| Check | Status | Evidence |
|---|---|---|
| Source isolation (`RATELIMIT_REDIS_URL` → separate client; cache/Socket.IO → `REDIS_SENTINELS`/`REDIS_URL`) | **Implemented & Verified** | `backend/config/redis.js`, `backend/middleware/redisRateLimitStore.js` |
| Eviction policies in `docker-compose.ha.yml` (`allkeys-lru` cache vs `noeviction` rate-limit) | **Implemented & Verified** | Lines `83`, `99`, `149` of `docker-compose.ha.yml` |
| HMAC-SHA256 hashed account keys in Redis (no raw email/phone stored) | **Implemented & Verified** | `hashAccountKey()` in `backend/middleware/rateLimiter.js` |
| Unit test: failure → memory fallback → zero-PII warning log → automatic recovery | **Implemented & Verified** | `phaseH07Resilience.test.js` & `phaseH03RedisRateLimitFallback.test.js` PASS |
| Earlier live H-06 check: cache Redis outage kept `rlMode: "dedicated"`, `rlReady: true`, `rlDegraded: false` | **Locally Tested Only (H-06)** | Verified during H-06 Run 2 |
| Fresh H-08 live container stop/start of `ha-redis-ratelimit` | **Blocked** | Docker Desktop daemon offline in H-08 |

**Explicit Limitation:** While the dedicated rate-limit Redis itself is unavailable, rate limiting remains active via bounded process-local memory (`10,000` keys/instance) and triggers `IRARateLimitDegraded` (`severity: critical`), **but cross-instance lockout consistency is NOT available until Redis recovers.** Local Docker Desktop Sentinel `+tilt` observation from H-06 remains documented for staging re-verification.

---

## 2. Prometheus & Private Metrics Relay Acceptance

| Check | Status | Evidence |
|---|---|---|
| `prometheus.yml` removes fake Bearer placeholder; zero secrets in file | **Implemented & Verified** | `infra/monitoring/prometheus.yml` inspected |
| `nginx-metrics-relay.conf.template` restricts port `9100` to RFC1918/loopback & injects `X-Internal-Metrics-Key` server-side | **Implemented & Verified** | `infra/monitoring/nginx-metrics-relay.conf.template` inspected |
| `nginx.production.conf` blocks public `/api/internal/` (`return 403`) | **Implemented & Verified** | Line `69` of `infra/nginx.production.conf` |
| `ira_alerts.yml` (8 rules) syntax validation | **PASS (Earlier Phase H-06)** | `prom/prometheus:v3.2.1 promtool check rules` → `SUCCESS: 8 rules found` |
| Fresh H-08 `promtool check config` on updated `prometheus.yml` + live relay scrape | **Blocked** | Docker Desktop daemon offline in H-08 |
| Backup freshness metric (`ira_backup_last_success_timestamp_seconds`) | **Not Yet Implemented (Exporter Required)** | Rule exists in `ira_alerts.yml`; backend `/api/internal/metrics/prom` does NOT emit it — must be emitted by staging backup job/pushgateway. |

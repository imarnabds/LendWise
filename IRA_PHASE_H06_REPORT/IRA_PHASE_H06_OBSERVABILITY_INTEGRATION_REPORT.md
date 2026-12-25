# IRA Phase H-06 — Observability Integration Report

**Date:** 2026-12-22  
**Components Added:**
- Native Prometheus text exposition endpoint **`GET /api/internal/metrics/prom`** in [`backend/routes/internal.js`](file:///<workspace>/backend/routes/internal.js) (zero extra npm dependencies, same timing-safe `X-Internal-Metrics-Key` guard, blocked externally at `^~ /api/internal/` → `403`).
- [`infra/monitoring/prometheus.yml`](file:///<workspace>/infra/monitoring/prometheus.yml) scrape configuration template (`15 s` interval).
- [`infra/monitoring/ira_alerts.yml`](file:///<workspace>/infra/monitoring/ira_alerts.yml) production alert rules (validated with **`promtool`** from `prom/prometheus:v3.2.1`!).
- [`backend/tests/phaseH06Integration.test.js`](file:///<workspace>/backend/tests/phaseH06Integration.test.js) (`3 / 3` PASS).

---

## 1. Prometheus Alert Rules Verified (`promtool check rules`)

Command: `docker run --rm --entrypoint promtool -v "<workspace>\infra\monitoring:/etc/prometheus:ro" prom/prometheus:v3.2.1 check rules /etc/prometheus/ira_alerts.yml`

Result: **`SUCCESS: 8 rules found`** (`PROMTOOL_RULES_EXIT=0`).

| Alert Name | Expression | `for` | Severity | Trigger Condition |
|---|---|---|---|---|
| `IRAMongoNoPrimary` | `ira_mongo_connected == 0 or ira_mongo_is_primary == 0` | `30s` | `critical` | Disconnected or lost writable primary |
| `IRARedisUnavailable` | `ira_redis_ready == 0` | `30s` | `warning` | Cache/Socket.IO Redis unreachable |
| `IRARateLimitDegraded` | `ira_ratelimit_degraded == 1` | `15s` | `critical` | Rate limiter fell back to local memory |
| `IRAPersistent5xxSpike` | `rate(ira_http_errors_5xx_total[2m]) > 0.5` | `2m` | `critical` | Sustained 5xx errors |
| `IRAPaymentTransactionFailures` | `increase(ira_transaction_failures_total[5m]) > 0` | `1m` | `warning` | MongoDB payment tx aborts |
| `IRAHighEventLoopDelay` | `ira_event_loop_delay_p95_ms > 50` | `2m` | `warning` | Event-loop lag p95 > 50 ms |
| `IRABackupMissed` | `(time() - ira_backup_last_success_timestamp_seconds) > 93600` | `5m` | `critical` | No verified backup checksum > 26 h |
| `IRAMemoryHigh` | `ira_memory_rss_mb > 1024` | `5m` | `warning` | Backend RSS > 1 GiB |

## 2. Metrics Exposition Security Note

- Standard Prometheus supports `Authorization: Bearer ...` natively; because IRA intentionally uses the custom header `X-Internal-Metrics-Key`, production scrapers should inject that header via a private VPC sidecar/relay (or scrape via a collector supporting custom headers such as OpenTelemetry Collector / Grafana Alloy / VictoriaMetrics).
- Zero credentials, PII, user IDs, emails, phone numbers, or database URIs appear in `/api/internal/metrics` or `/api/internal/metrics/prom`.
- **No external public access:** Nginx template returns `403` on `^~ /api/internal/`.

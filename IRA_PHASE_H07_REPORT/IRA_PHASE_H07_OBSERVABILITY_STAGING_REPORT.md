# IRA — Phase H-07 Observability & Alerting Staging Report

**Date:** 2026-12-22

---

## 1. Custom-Header Problem Solved (`X-Internal-Metrics-Key`)

Phase H-06 left a placeholder `authorization: type: Bearer credentials: unused-header-used-below` inside `infra/monitoring/prometheus.yml` because standard Prometheus cannot cleanly inject arbitrary custom headers such as `X-Internal-Metrics-Key` without exposing credentials in config.

### Solution Implemented in Phase H-07
- Created [`infra/monitoring/nginx-metrics-relay.conf.template`](file:///<workspace>/infra/monitoring/nginx-metrics-relay.conf.template):
  - Lightweight private-VPC-only Nginx sidecar (`nginx:1.27-alpine`, port `9100`, strict RFC1918/loopback `allow`/`deny all` ACLs).
  - Renders `${INTERNAL_METRICS_KEY}` at startup from KMS / Secrets Manager and injects `X-Internal-Metrics-Key` server-side when proxying `/metrics/node-a` and `/metrics/node-b` to `/api/internal/metrics/prom`.
  - Never exposed to the public internet; `backend/routes/internal.js` continues enforcing timing-safe `X-Internal-Metrics-Key` and fail-closed `404` when unset.
- Updated [`infra/monitoring/prometheus.yml`](file:///<workspace>/infra/monitoring/prometheus.yml):
  - Removed the broken Bearer placeholder.
  - Configured clean per-instance scrape jobs (`ira-backend-node-a`, `ira-backend-node-b`) with `backend_node` labels targeting `ira-metrics-relay:9100`.
  - Zero secret values inside `prometheus.yml`.

---

## 2. Metrics & Alert Coverage

| Metric / Alert | Exposed By | Status |
|---|---|---|
| Per-instance availability (`ira_up`) | `/api/internal/metrics/prom` | **Implemented & Verified** |
| MongoDB connected & writable primary (`IRAMongoNoPrimary`) | `/api/internal/metrics/prom` + `ira_alerts.yml` | **Implemented & Verified** |
| Cache Redis readiness (`IRARedisUnavailable`) | `/api/internal/metrics/prom` + `ira_alerts.yml` | **Implemented & Verified** |
| Rate-limit Redis mode/readiness & degraded alert (`IRARateLimitDegraded`) | `/api/internal/metrics/prom` + `ira_alerts.yml` | **Implemented & Verified** |
| HTTP requests, 5xx spike (`IRAPersistent5xxSpike`), `p95` latency | `/api/internal/metrics/prom` + `ira_alerts.yml` | **Implemented & Verified** |
| Transaction failures (`IRAPaymentTransactionFailures`) | `/api/internal/metrics/prom` + `ira_alerts.yml` | **Implemented & Verified** |
| Event-loop delay p95 (`IRAHighEventLoopDelay`) & RSS (`IRAMemoryHigh`) | `/api/internal/metrics/prom` + `ira_alerts.yml` | **Implemented & Verified** |
| Active Socket.IO clients & adapter mode | `/api/internal/metrics/prom` | **Implemented & Verified** |
| Backup freshness alert (`IRABackupMissed`) | `ira_alerts.yml` | **Rule Validated (H-06); Exporter Required in Staging** |
| `promtool check config` on updated `prometheus.yml` | Requires Docker | **Blocked (Docker Desktop offline in H-07)** |
| Live Alertmanager routing (PagerDuty/Slack/Email) | Cloud monitoring | **External Owner Action Required** |

*(All 8 rules in `infra/monitoring/ira_alerts.yml` passed `prom/prometheus:v3.2.1 promtool check rules` in Phase H-06; `ira_alerts.yml` was not modified in H-07.)*

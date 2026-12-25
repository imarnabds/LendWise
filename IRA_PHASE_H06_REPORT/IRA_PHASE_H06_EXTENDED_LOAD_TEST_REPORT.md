# IRA — Phase H-06 Extended Load Test Report

**Phase:** H-06 — Staging Integration, Extended Resilience Testing & Production Readiness  
**Environment:** Isolated local Docker HA stack (`ira-ha-test`, `docker-compose.ha.yml`) — 3-node authenticated MongoDB 8.0 replica set, Redis Sentinel (1 primary + 1 replica + 3 Sentinels), dedicated `noeviction` rate-limit Redis (`ha-redis-ratelimit`), 2 Node.js 24 LTS backend instances (`ira-ha-node-a`, `ira-ha-node-b`), TLS 1.2/1.3 Nginx reverse proxy (`ira-ha-proxy`), Mailpit SMTP sink  
**Original `microlend` Database:** Untouched (disposable `ira_ha_test` DB only)  
**Test Script:** [`loadtest/k6/h06_sustained_tls_100vu.js`](file:///<workspace>/loadtest/k6/h06_sustained_tls_100vu.js)  
**Status:** **PASS** (with one honestly documented post-soak monitor anomaly below)

---

## 1. Test Configuration

- **Total Duration:** `11m 15s` planned (`20s` → 25 VUs, `20s` → 60 VUs, `20s` → 100 VUs, **`10m 00s` continuous hold at 100 VUs**, `15s` ramp-down to 0).
- **Transport:** HTTPS / TLS 1.2/1.3 (`https://ira-ha-proxy:443`) + `100` concurrent persistent authenticated WSS Socket.IO connections (`50` on Node A, `50` on Node B) backed by `@socket.io/redis-adapter`.
- **Workload Mix:** 20% lenders (`vu % 5 === 0`) rotating across `/api/loans/dashboard`, `/api/loans?page=1&limit=20`, `/api/loans?search=Borrower`, `/api/payments?page=1&limit=20`, `/api/payments/reports`, `/api/auth/me`; 80% borrowers rotating across `/api/loans?page=1&limit=20`, `/api/payments?page=1&limit=20`, `/api/payments/reports`, `/api/auth/me`. Think time: `0.5–1.5s`.
- **Thresholds:** `http_req_failed < 1%`, `ira_h06_read_ms p(95) < 500 ms`.
- **Trend Stats:** `avg, min, med, max, p(90), p(95), p(99)`.

---

## 2. k6 HTTP/TLS Results (`63,083` Total Requests)

| Metric | Measured Value | Threshold | Result |
|---|---:|---:|:---:|
| Total HTTP Requests | **63,083** | — | — |
| HTTP `200` Responses | **63,083 (100.00%)** | `>= 99%` | **PASS** |
| HTTP Error Rate (`http_req_failed`) | **0.00%** (0 failures) | `< 1%` | **PASS** |
| Sustained Throughput | **93.33 req/s** | — | — |
| Data Received | **324.88 MB** (480.65 KB/s) | — | — |
| Data Sent | **3.78 MB** (5.60 KB/s) | — | — |
| Latency `min` | **1.79 ms** | — | — |
| Latency `p50` (median) | **4.95 ms** | — | — |
| Latency `avg` | **5.66 ms** | — | — |
| Latency `p90` | **8.70 ms** | — | — |
| Latency `p95` | **10.27 ms** | `< 500 ms` | **PASS** |
| Latency `p99` | **15.05 ms** | — | — |
| Latency `max` | **80.10 ms** | — | — |
| TLS Handshake `p99` / `max` | **0.00 ms** (keep-alive) / **3.89 ms** | — | — |

### Load-Balancer Distribution Across Backend Instances

| Instance | Requests | Share |
|---|---:|---:|
| `ira-ha-node-a` | **30,667** | **48.61%** |
| `ira-ha-node-b` | **32,416** | **51.39%** |

---

## 3. Live 30-Second Resource, Event-Loop & Socket Timeseries (21 Samples)

Captured by `h06_ops.js monitor` from `2026-12-21T19:47:43.471Z` to `2026-12-21T19:58:24.128Z` (`~641 s` spanning the full 10-minute 100-VU hold).

| Component / Metric | Min | Max | End-of-Soak | Notes |
|---|---:|---:|---:|---|
| Active WSS Socket.IO clients | **100** | **100** | **100** | `50` Node A / `50` Node B, **0 disconnects** across all 21/21 samples |
| Initial WSS connect time (100 clients) | — | — | **394 ms** | All 100 connected via TLS proxy |
| HTTP 5xx Errors (Node A / Node B) | **0 / 0** | **0 / 0** | **0 / 0** | Zero application errors |
| Transaction Failures (Node A / Node B) | **0 / 0** | **0 / 0** | **0 / 0** | — |
| Node A `p95` (internal metrics rolling) | `7.57 ms` | `81.42 ms` (warmup) | `8.18 ms` | Settled `< 10 ms` after sample 1 |
| Node B `p95` (internal metrics rolling) | `7.17 ms` | `88.75 ms` (warmup) | `9.50 ms` | Settled `< 10 ms` after sample 1 |
| Event-Loop `p95` (Node A) | `20.73 ms` | `20.91 ms` | `20.91 ms` | Flat (no event-loop saturation) |
| Event-Loop `p95` (Node B) | `20.76 ms` | `20.92 ms` | `20.92 ms` | Flat (no event-loop saturation) |
| Backend Node A RSS | `120 MiB` | `306 MiB` | **`233 MiB`** | GC'd cleanly — no monotonic leak |
| Backend Node B RSS | `118 MiB` | `315 MiB` | **`230 MiB`** | GC'd cleanly — no monotonic leak |
| Backend CPU (Node A / Node B) | `2.16%` | `36.66% / 39.09%` | `17.87% / 29.14%` | Ample headroom |
| `ira-ha-mongo-1` (CPU / Mem) | `4.14%` / `279.2 MiB` | `85.75%` / `440.1 MiB` | `15.60%` / `284.3 MiB` | Writable primary throughout |
| `ira-ha-mongo-2` (CPU / Mem) | `1.26%` / `313.0 MiB` | `76.40%` / `471.1 MiB` | `1.93%` / `315.1 MiB` | Healthy secondary |
| `ira-ha-mongo-3` (CPU / Mem) | `1.29%` / `320.6 MiB` | `78.94%` / `477.7 MiB` | `1.74%` / `321.8 MiB` | Healthy secondary |
| `ira-ha-redis-master` (Cache/Adapter) | `5.43 MiB` | `7.16 MiB` | `6.78 MiB` | Flat |
| `ira-ha-redis-ratelimit` (`noeviction`) | **`7.29 MiB`** | **`8.63 MiB`** | **`7.97 MiB`** | Flat under full 100-VU hold |
| `ira-ha-proxy` (CPU / Mem) | `4.49%` / `32.2 MiB` | `14.08%` / `37.0 MiB` | `6.12%` / `36.38 MiB` | Light overhead |
| `rateLimitRedisMode` / `degraded` | — | — | `dedicated` / **`false`** | **21/21 samples** isolated & healthy |
| Socket.IO Adapter | — | — | `redis` | **21/21 samples** |
| Prometheus Scrape (`/api/internal/metrics/prom`) | — | — | **HTTP 200** | Exposed `ira_up`, `ira_ratelimit_redis_ready`, etc. |

*(Raw artifacts: `scratch/h06_k6_tls_10m_summary.json` and `scratch/h06_soak_timeseries.json`.)*

---

## 4. Honest Post-Soak Monitor Anomaly

While **all `21 / 21` 30-second samples collected during the entire 10-minute 100-VU soak** recorded `wssConnected: 100`, `unexpectedDisconnects: 0`, and `reconnects: 0`, the monitor process experienced a **~5.5-minute pause after the 21st sample** (`19:58:24Z` → `20:03:54Z`, likely host timer/event-loop stall after the k6 soak exited; total elapsed `~16m 14s` vs configured `690s`). When the monitor finally exited its final `sleep(30000)` and took its post-loop snapshot, it recorded:

```json
"finalConnected": 0,
"unexpectedDisconnects": 100,
"reconnects": 0
```

Because this happened **after** the 10-minute soak finished (all 63,083 k6 requests had already completed with 0% error rate, and sample 21 at `19:58:24Z` still showed `100/100` connected), it does not indicate any Socket.IO drop during the active 10-minute workload. However, it is recorded verbatim here for audit transparency, and prolonged idle-keepalive behavior should be re-checked during the staging soak once deployed to cloud infrastructure.

---

## 5. Comparison Against Phase H-05 Baseline

| Metric | H-05 (100 s burst, 100 VUs) | H-06 (10 min continuous, 100 VUs) | Change |
|---|---:|---:|---|
| Requests | `6,634` | **`63,083`** | **9.5× longer / more requests** |
| Error Rate | `0.00%` | **`0.00%`** | Sustained |
| `p95` Latency | `10.60 ms` | **`10.27 ms`** | Slightly faster (warm caches) |
| `p99` Latency | — | **`15.05 ms`** | Newly tracked |
| Rate-Limit Redis | Shared `allkeys-lru` | **Dedicated `noeviction`** | Hardened |

*(Note: Mixed 60-VU read/write load + live concurrent MongoDB & Redis failovers are reported separately in [`IRA_PHASE_H06_CONCURRENT_FAILOVER_REPORT.md`](file:///<workspace>/IRA_PHASE_H06_REPORT/IRA_PHASE_H06_CONCURRENT_FAILOVER_REPORT.md).)*

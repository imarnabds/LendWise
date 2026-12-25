# IRA Phase H-02 — Sustained 10-Minute 100-VU `k6` Load-Test Results

**Date:** 2026-12-21  
**Scope:** Workstream H02-05 — Sustained 10-minute steady-state certification at 100 VUs using `grafana/k6:0.55.2`  
**Target Stack:** Two Dockerized `node:20-alpine` backends (`ira-node-a`, `ira-node-b`, `bcrypt@6.0.0`, `UV_THREADPOOL_SIZE=8`, Redis rate-limit store & Socket.IO adapter) behind Nginx (`ira-lt-proxy:80`), MongoDB 8.0 single-node RS (`ira_loadtest`, `REQUIRE_TRANSACTIONS=true`), Redis 7.  
**Synthetic Dataset:** `25` lenders, `100` borrowers, `1,000` loans, `5,000` payments.

> [!IMPORTANT]
> **Raw Data Source:** `scratch/h02_k6_sustained_summary.json` (exported directly by `grafana/k6:0.55.2`). **Single-node replica set note:** enables genuine ACID transaction execution; it does NOT represent production multi-node high availability.

---

## 1. Execution Summary

| Metric | Value | Threshold | Result |
|---|---:|---|---|
| Total Duration | `11m55.7s` (incl. `10m` hold at `100` VUs) | `11m55s` scheduled | **PASS** |
| Max Active VUs | `100` (`min=1`, `max=99` sampled at 1s ticks; `vus_max=100`) | `100` VUs | **PASS** |
| Completed Iterations | **`55,104`** (`0` interrupted) | — | **PASS** |
| Total HTTP Requests | **`55,104`** | — | **PASS** |
| Sustained Request Rate | **`76.99 req/s`** (with `0.5–1.5 s` think time) | — | **PASS** |
| Checks Passed | **`110,208 / 110,208` (`100.00%`)** | — | **PASS** |
| `http_req_failed` | **`0 / 55,104` (`0.00%`)** | `rate < 0.01` | **PASS** |
| `ira_unexpected_errors` | **`0`** | `count == 0` | **PASS** |
| Data Received | `347,015,258` bytes (`484.86 kB/s`) | — | — |
| Data Sent | `18,981,107` bytes (`26.52 kB/s`) | — | — |

---

## 2. Latency Distribution (`http_req_duration` / `ira_read_latency_ms`)

| Metric | Min | Median (p50) | Average | p90 | p95 | Max |
|---|---:|---:|---:|---:|---:|---:|
| **`http_req_duration`** | `2.20 ms` | **`7.12 ms`** | `7.95 ms` | `12.22 ms` | **`14.62 ms`** | **`95.51 ms`** |
| `http_req_waiting` (TTFB) | `2.13 ms` | `6.92 ms` | `7.78 ms` | `12.02 ms` | `14.40 ms` | `95.37 ms` |
| `http_req_receiving` | `0.018 ms` | `0.128 ms` | `0.138 ms` | `0.202 ms` | `0.228 ms` | `9.42 ms` |
| `http_req_sending` | `0.005 ms` | `0.033 ms` | `0.038 ms` | `0.064 ms` | `0.076 ms` | `5.22 ms` |
| `http_req_connecting` | `0 ms` | `0 ms` | `0.0009 ms` | `0 ms` | `0 ms` | `9.43 ms` |
| `http_req_blocked` | `0.002 ms` | `0.008 ms` | `0.010 ms` | `0.013 ms` | `0.015 ms` | `9.58 ms` |
| `iteration_duration` (incl. think time) | `504.39 ms` | `1,006.95 ms` | `1,007.63 ms` | `1,407.83 ms` | `1,458.69 ms` | `1,541.39 ms` |

- `ira_read_latency_ms` threshold `p(95) < 500 ms`: **`14.62 ms` → PASS (`34×` headroom!)**
- Note: `k6`'s `--summary-export` reports `min`, `med`, `avg`, `p(90)`, `p(95)`, and `max` (not `p(99)` by default).

---

## 3. Load-Balancer Distribution (`X-Instance-Id`)

| Backend Instance | Requests Served | Share | Rate |
|---|---:|---:|---:|
| `ira-node-a` | **`27,086`** | `49.15%` | `37.85 req/s` |
| `ira-node-b` | **`28,018`** | `50.85%` | `39.15 req/s` |
| **Total** | **`55,104`** | **`100.00%`** | **`76.99 req/s`** |

Traffic distributed evenly across both instances with zero failed handoffs or dropped keep-alive connections.

---

## 4. Comparison with Phase H-01 Baseline (Honest Workload Labeling)

| Test | Tool & Profile | Duration | RPS | p95 Latency | Errors |
|---|---|---:|---:|---:|---:|
| Phase H-01 Peak Burst | Node harness, **zero think time** | `20 s` @ 100 VUs | `759.5 req/s` | `184.73 ms` | `0%` |
| **Phase H-02 Sustained Soak** | **`grafana/k6:0.55.2`, `0.5–1.5 s` think time** | **`10 m` @ 100 VUs** (`11m55.7s` total) | `76.99 req/s` | **`14.62 ms`** | **`0.00%`** |
| **Phase H-02 Auth Burst** | `grafana/k6:0.55.2`, `20` VUs × `2` logins | `0.2 s` (`40` logins) | `~200 logins/s` | **`104.96 ms`** | **`0.00%`** |

These tests answer complementary questions: H-01 measured maximum zero-think-time saturation ceiling (`759.5 RPS`), while H-02 certifies **10-minute sustained stability** under realistic human pacing alongside 100 persistent Socket.IO clients with **`0.00%` errors** and **`14.62 ms` p95** latency.

---

## 5. Limits & Production Caveats

- Load test ran on a single local host (`Docker Engine 29.6.2`) over loopback bridge networking; WAN/TLS latency, CDN overhead, and multi-AZ replica-set replication lag will add overhead in production.
- Production deployments should validate with external synthetic traffic and TLS termination enabled against a 3-node MongoDB replica set (or Atlas) and managed Redis.

# IRA Phase H-05 — Load & Failover Benchmark Report

**Date:** 2026-12-22  
**Tool:** `grafana/k6:0.55.2` (inside Docker bridge `ira-ha-net`)  
**Target Stack:** TLS 1.2/1.3 Nginx (`https://ira-ha-proxy:443`) → 2× `node:24-alpine` backends (`UV_THREADPOOL_SIZE=8`, `REQUIRE_TRANSACTIONS=true`, Redis Sentinel adapter) → 3-node authenticated MongoDB 8.0 RS (`ira-ha-rs0`) + Redis 7 Primary/Replica/3 Sentinels.  
**Synthetic Dataset:** `25` lenders, `100` borrowers, `500` loans, `2,000` initial payments (`2,744` total after failover + mixed RW tests).

---

## 1. Benchmark Results Matrix

| Workload | Duration | Requests | RPS | Error Rate | p50 Latency | p95 Latency | Max Latency | Distribution / Notes |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **H-02 Baseline** (HTTP, single-node RS, standalone Redis, `10m` hold) | `11m55.7s` | `55,104` | `76.99/s` | `0.00%` | `7.12 ms` | `14.62 ms` | `95.51 ms` | `27,086 / 28,018` (`49.15% / 50.85%`), 100 persistent WS |
| **H-05 Read-Heavy 100-VU** (TLS 1.2/1.3, 3-node RS, Sentinel — run 1, before token refresh) | `1m40.6s` | `6,671` | `66.34/s` | `2.87%` (`192` stale revoked JWTs)* | `5.61 ms` | `11.98 ms` | `56.46 ms` | * Borrowers `[2, 4]` had rotated passwords during revocation tests! |
| **H-05 Read-Heavy 100-VU** (**TLS 1.2/1.3, fresh tokens**) | `1m40.5s` | **`6,634`** | **`65.99/s`** | **`0.00%`** | **`5.22 ms`** | **`10.60 ms`** | **`30.67 ms`** | **`3,302 / 3,332` (`49.77% / 50.23%`)** |
| **H-05 Mixed Read/Write** (60 VUs, 85% GET / 15% `w=majority` ACID POST) | `1m10.2s` | **`4,978`** | **`70.87/s`** | **`0.00%`** | Read **`4.69 ms`** / Write **`23.16 ms`** | Read **`11.05 ms`** / Write **`32.21 ms`** | Read `57.19 ms` / Write `73.51 ms` | **`738 / 738` ACID writes (`10.51 writes/s`), `0` errors, `0` conflicts** |

> [!NOTE]
> **Workload Comparison Caveat:** H-05 used a shorter duration (`1m40s` read-heavy + `1m10s` mixed RW) over a 500-loan dataset with TLS termination, compared to H-02's 10-minute hold over 1,000 loans without TLS. Raw latency numbers reflect the smaller dataset & shorter run, while confirming TLS 1.2/1.3 + 3-node MongoDB `w=majority` replication + Sentinel overhead stays comfortably sub-35 ms at p95 even for ACID writes.

---

## 2. Failover Timings & Impact Summary

| Failure Event | Election / Failover Time | Backend Recovery | Errors Observed | Data Integrity |
|---|---:|---:|---|---|
| MongoDB secondary down (`ira-ha-mongo-2`) | N/A | Immediate | `0` (`201 Created`) | Exact |
| **MongoDB primary down** (`ira-ha-mongo-1`) | **`11,888 ms`** | **`11,968 ms`** (driver queued) | `0 / 40` reads failed (latency paused during election) | Exact (`201` + `200 idempotentReplay`) |
| **Redis primary down** (Sentinel, numeric IP) | **`3,864 ms`** | **`11,953 ms`** | `alerts.rateLimitDegraded: true` during outage; `2` fallback activations, `2` recoveries | `synced-ok` survived; cross-node Socket.IO & revocation verified post-fix |

---

## 3. Final Post-Load & Post-Failover Financial Reconciliation

Executed across **ALL `500` loans and `2,744` payments** on `ira_ha_test`:

```json
{
  "primary": "ira-ha-mongo-1",
  "loansChecked": 500,
  "paymentCount": 2744,
  "invariantFails": 0,
  "ledgerFails": 0,
  "passed": true
}
```

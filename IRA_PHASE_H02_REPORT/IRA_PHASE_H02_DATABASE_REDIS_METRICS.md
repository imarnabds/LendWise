# IRA Phase H-02 — Database, Redis & Container Metrics Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-07 — Continuous 30-second telemetry during the 10-minute sustained 100-VU `k6` soak + 100 persistent Socket.IO clients  
**Raw Data Source:** `scratch/h02_soak_timeseries.json` (`23` samples over `12m18s`)

---

## 1. Container Resource Stability (Sample 1 → Peak → Final Sample 23)

Host allocation per container: `7.4 GiB` RAM ceiling (`Docker Engine 29.6.2`).

| Container | Initial Mem (`16:22:30Z`) | Peak Mem | Final Mem (`16:34:15Z`) | CPU Range (Steady State) | Assessment |
|---|---:|---:|---:|---:|---|
| `ira-lt-backend-a` | `69.90 MiB` | `113.40 MiB` | `107.50 MiB` | `14.67% – 34.33%` (idle end: `1.56%`) | **STABLE — Zero memory leak** |
| `ira-lt-backend-b` | `67.37 MiB` | `108.10 MiB` | `104.80 MiB` | `17.44% – 44.68%` (idle end: `1.45%`) | **STABLE — Zero memory leak** |
| `ira-lt-mongo` | `134.90 MiB` | `304.00 MiB` (`16:25:43Z`) | `137.50 MiB` | `10.85% – 101.69%` (checkpoint spikes; idle end: `1.36%`) | **STABLE — Bounded cache** |
| `ira-lt-redis` | `6.11 MiB` | `7.55 MiB` | `6.89 MiB` | `1.63% – 6.56%` (idle end: `0.47%`) | **STABLE — Flat RSS** |
| `ira-lt-proxy` | `18.98 MiB` | `20.90 MiB` | `19.88 MiB` | `1.99% – 7.93%` (idle end: `0.26%`) | **STABLE — Flat RSS** |

Both Node.js backend instances warmed from ~`68 MiB` to a flat ~`106–108 MiB` plateau within the first 90 seconds and showed **zero upward memory drift** across the entire 10-minute 100-VU hold.

---

## 2. Redis Telemetry (`INFO stats`, `INFO memory`, `INFO clients`)

| Metric | Initial (`16:22:30Z`) | Final (`16:34:15Z`) | Delta / Ratio |
|---|---:|---:|---:|
| `used_memory_human` | `1.46M` | `2.25M` (peak `2.46M`) | `+0.79M` (flat plateau after `16:24:06Z`) |
| `connected_clients` | `7` | `7` | Constant (`0` connection leaks) |
| `keyspace_hits` | `594` | `83,031` | `+82,437` hits |
| `keyspace_misses` | `4` | `2,124` | `+2,120` misses |
| **Cache Hit Ratio (during soak delta)** | — | — | **`97.49%`** (`97.51%` cumulative) |
| `evicted_keys` | `0` | `0` | **`0` evictions** |

*(Note: `maxmemory 256mb` with `allkeys-lru` was configured; peak usage stayed below `1%` of budget.)*

---

## 3. MongoDB Telemetry (`serverStatus`)

| Metric | Initial (`16:22:30Z`) | Final (`16:34:15Z`) | Delta |
|---|---:|---:|---:|
| `connections.current` | `22` | `24` (range `22–24`) | `+2` (pool steady; well under `40 × 2` cap) |
| `opcounters.query` | `371` | `128,059` | **`+127,688` queries served** |
| `transactions.totalCommitted` | `0` | `1` (mid-soak heartbeat payment at `16:29:27Z`) | `+1` |
| `transactions.totalAborted` | `0` | `0` | `0` |

> [!NOTE]
> The 10-way concurrent full-payoff race check (`1 × 201`, `9 × 409`, `0 × 500`) executed immediately **after** the `k6` soak completed, so its transaction counters are outside the 23-sample read-heavy soak window above.

---

## 4. Operational Notes

- Periodic MongoDB CPU spikes (`88.99%` at `16:25:43Z`, `88.21%` at `16:27:19Z`, `101.69%` at `16:29:59Z`) correspond to background WiredTiger/cache work or unindexed regex search load (`/api/loans?search=Borrower`) — yet client-facing `k6` p95 remained `14.62 ms` (max `95.51 ms`).
- **Recommendation:** Monitor MongoDB CPU on 1,000+ loan datasets and review text/prefix indexing for loan search if collections grow beyond tens of thousands of loans.

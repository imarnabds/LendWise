# IRA Phase H-02 — Event-Loop Performance Benchmark Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-02 — `bcryptjs` vs native `bcrypt@6.0.0` (`UV_THREADPOOL_SIZE=4` vs `8`)  
**Benchmark Script:** `scratch/h02_bcrypt_bench.js` (isolated disposable DB `microlend_h02_bench`, `NODE_ENV=test`, cost factor `10`, interleaved `/api/health` probe every `25 ms`)

---

## 1. Measurement Methodology

Each configuration seeded `50` synthetic users and executed four concurrent login bursts (`5`, `10`, `20`, `50` simultaneous `POST /api/auth/login` requests via `Promise.all`), measuring:
- `perf_hooks.monitorEventLoopDelay({ resolution: 10 })` (mean, p50, p95, p99, max)
- `perf_hooks.eventLoopUtilization()` (ELU)
- `process.cpuUsage()` (user + system ms)
- Resident Set Size (`process.memoryUsage().rss`)
- Concurrent `/api/health` probe p95 and max latency

---

## 2. Verbatim Benchmark Results

### A. Before — `bcryptjs@3.0.3` (`UV_THREADPOOL_SIZE=4` default)

| Concurrency | OK / 429 / Fail | Burst (ms) | EL Mean (ms) | EL p50 (ms) | EL p95 (ms) | EL Max (ms) | ELU | CPU u/s (ms) | RSS (MB) | Health Probes | Health p95 / Max (ms) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 5 | 5 / 0 / 0 | 551.2 | 132.16 | 34.01 | 374.87 | 374.87 | **1.000** | 563 / 47 | 107 | 2 | 397.13 / 397.13 |
| 10 | 10 / 0 / 0 | 952.9 | 309.40 | 193.46 | 709.36 | 709.36 | **1.000** | 984 / 31 | 115 | 1 | 729.37 / 729.37 |
| 20 | 20 / 0 / 0 | 1,859.9 | 455.05 | 17.47 | 1,610.61 | 1,610.61 | **1.000** | 1,766 / 94 | 116 | 1 | 724.25 / 724.25 |
| 50 | 50 / 0 / 0 | **4,538.1** | **1,112.29** | 35.32 | 4,211.08 | **4,211.08** | **1.000** | 4,343 / 235 | 133 | 2 | 4,247.17 / **4,247.17** |

### B. After — Native `bcrypt@6.0.0` (`UV_THREADPOOL_SIZE=4`)

| Concurrency | OK / 429 / Fail | Burst (ms) | EL Mean (ms) | EL p50 (ms) | EL p95 (ms) | EL Max (ms) | ELU | CPU u/s (ms) | RSS (MB) | Health Probes | Health p95 / Max (ms) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 5 | 5 / 0 / 0 | 139.1 | 13.54 | 12.71 | 23.36 | 23.36 | 0.568 | 265 / 62 | 109 | 4 | 15.87 / 15.87 |
| 10 | 10 / 0 / 0 | 166.8 | 15.55 | 15.82 | 21.82 | 21.82 | 0.290 | 532 / 31 | 110 | 4 | 6.61 / 6.61 |
| 20 | 20 / 0 / 0 | 289.4 | 15.07 | 14.30 | 18.83 | 20.40 | 0.303 | 1,047 / 16 | 111 | 9 | 9.62 / 9.62 |
| 50 | 50 / 0 / 0 | 1,152.6 | 15.12 | 14.40 | 20.71 | 23.61 | 0.296 | 4,250 / 266 | 112 | 35 | 28.63 / 48.51 |

### C. After — Native `bcrypt@6.0.0` (`UV_THREADPOOL_SIZE=8`)

| Concurrency | OK / 429 / Fail | Burst (ms) | EL Mean (ms) | EL p50 (ms) | EL p95 (ms) | EL Max (ms) | ELU | CPU u/s (ms) | RSS (MB) | Health Probes | Health p95 / Max (ms) |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 5 | 5 / 0 / 0 | 170.9 | 16.44 | 14.16 | 40.50 | 40.50 | 0.693 | 578 / 78 | 110 | 4 | 22.95 / 22.95 |
| 10 | 10 / 0 / 0 | 194.2 | 15.80 | 16.91 | 18.48 | 21.10 | 0.348 | 812 / 16 | 111 | 6 | 8.20 / 8.20 |
| 20 | 20 / 0 / 0 | 296.4 | 14.81 | 13.84 | 20.46 | 25.26 | 0.380 | 1,672 / 62 | 111 | 9 | 23.51 / 23.51 |
| 50 | 50 / 0 / 0 | **681.1** | **14.42** | 13.71 | 19.38 | **19.69** | **0.389** | 4,250 / 125 | 113 | 21 | 31.36 / **43.15** |

---

## 3. Key Improvements (50 Concurrent Logins: `bcryptjs` → `bcrypt` + `UV_THREADPOOL_SIZE=8`)

- **Max Event-Loop Delay:** `4,211.08 ms` → **`19.69 ms`** (**~214× reduction**)
- **Mean Event-Loop Delay:** `1,112.29 ms` → **`14.42 ms`** (**~77× reduction**)
- **Event-Loop Utilization (ELU):** `1.000` (saturated) → **`0.389`** (61% headroom)
- **Interleaved `/api/health` Max Latency:** `4,247.17 ms` → **`43.15 ms`** (**~98× reduction**)
- **Total 50-Login Burst Duration:** `4,538.1 ms` → **`681.1 ms`** (**~6.7× faster**; `pool=4` took `1,152.6 ms`, showing libuv worker-pool sizing directly unlocks multi-core throughput at 50-login concurrency)
- **Memory Overhead:** RSS dropped from `133 MB` → `113 MB` (`-20 MB` under burst)

## 4. `UV_THREADPOOL_SIZE` Guidance

- At low bursts (`5–20`), `pool=4` and `pool=8` perform comparably (`139–296 ms`); `pool=8` shows slight scheduling overhead at `5` logins (`170.9 ms` vs `139.1 ms`).
- At `50` concurrent logins, `pool=8` cuts burst wall time nearly in half (`681.1 ms` vs `1,152.6 ms`) by utilizing more cores without stalling the event loop.
- **Recommended production setting:** `UV_THREADPOOL_SIZE=8` on multi-vCPU containers (do **not** set arbitrarily high values on 1–2 vCPU containers; match roughly `1–2×` available vCPUs, capped at `8–16`, to avoid excessive context switching and starving libuv DNS/fs tasks).

## 5. Caveat on 100-User Login Ramp
A standalone `100`-login simultaneous burst was not executed in `h02_bcrypt_bench.js` (capped at `50` concurrent logins per Node process), whereas the multi-instance Docker stack with `k6` ran `40` concurrent logins in `0.2 s` (`p95 = 104.96 ms`, `0` errors).

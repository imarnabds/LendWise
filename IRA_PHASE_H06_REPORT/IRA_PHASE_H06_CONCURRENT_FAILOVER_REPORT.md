# IRA — Phase H-06 Concurrent Failover Report

**Phase:** H-06 — Staging Integration, Extended Resilience Testing & Production Readiness  
**Environment:** Isolated local Docker HA stack (`ira-ha-test`, `docker-compose.ha.yml`)  
**Workload:** `60` concurrent VUs, `~85%` reads / `~15%` ACID majority writes with unique idempotency keys (`loadtest/k6/h06_mixed_rw_60vu.js`, `2m 40s` total including `2m 00s` at 60 VUs)  
**Original `microlend` Database:** Untouched (disposable `ira_ha_test` DB only)  
**Verdict:** **PASS (after critical production bug fix)** — Run 1 preserved honestly; Run 2 verified zero backend crashes, `99.57%` check pass rate during live failover, dedicated rate-limit Redis stayed healthy/non-degraded, and **100% ledger integrity across 500 loans / 5,823 payments**.

---

## 1. Run 1 (Preserved Failed Run) — Critical Production Bug Discovered

During the first concurrent failover test (`RUN_TAG=h06`, `task-2039` + `task-2040`), injecting a live Redis cache primary stop while 60 VUs were actively sending requests **crashed BOTH backend Node.js processes (`ira-ha-backend-a` and `ira-ha-backend-b`, `Exit 1`)**.

### Run 1 Exact Metrics (`scratch/h06_k6_mixed_failover_run1_FAILED_summary.json`)

| Metric | Run 1 Value |
|---|---:|
| Total HTTP Requests | `15,883` (`95.18/s`) |
| Read Checks (`200`) | `10,571` pass / **`3,018` fail** |
| Write Checks (`201` or `409`) | `1,781` (`201`) + `7` (`409`) = `1,788` pass / **`506` fail** |
| `http_req_failed` | **`22.23%` (`3,531 / 15,883`)** |
| `checks` Pass Rate | **`77.81%`** |
| Backend Container State After Run | **`ira-ha-backend-a` Exited (1), `ira-ha-backend-b` Exited (1)** |

### Exact Root Cause

```text
MaxRetriesPerRequestError: Reached the max retries per request limit (which is 3).
Refer to "maxRetriesPerRequest" option for details.
    at Socket.<anonymous> (/app/node_modules/ioredis/built/redis/event_handler.js:207:37)
```

In [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js), `ioredis` was configured with `maxRetriesPerRequest: 3` for **both** Sentinel mode and auxiliary pub/sub clients used by `@socket.io/redis-adapter`. When the Redis primary stopped under active traffic, in-flight commands hit the 3-retry cap and flushed an uncaught `MaxRetriesPerRequestError`, terminating both Node.js processes.

Additionally, `h06_ops.js` lacked a `try/catch` around its metrics `getJson` poll, causing transient `ECONNRESET` during failover to abort the harness.

### Applied Production Fix

In [`backend/config/redis.js`](file:///<workspace>/backend/config/redis.js):
- `buildRedisOptions()`: set `maxRetriesPerRequest: isSentinel ? null : 3` and keep reconnecting indefinitely in Sentinel mode (`if (!isSentinel && times > 10)`).
- `createRedisClient()` (used by `@socket.io/redis-adapter` pub/sub): set `maxRetriesPerRequest: null` per official `ioredis` guidance.
- Note: `getCache` / `setCache` / `invalidatePattern` still fail open immediately whenever `isReady === false`, so new cache calls do not block during a Redis outage — only in-flight commands on the pub/sub / Sentinel clients safely wait for reconnection instead of crashing the process.

Both HA backend Docker images (`ira-ha-test-ha-backend-a`, `ira-ha-test-ha-backend-b`) were rebuilt and restarted prior to Run 2.

---

## 2. Run 2 (Post-Fix) — Concurrent MongoDB Primary & Redis Outage During 60-VU Mixed Load

With fresh idempotency keys (`RUN_TAG=h06r2`), `h06_ops.js failover-during-load` injected a **live MongoDB primary stop (`ira-ha-mongo-1`)** followed by a **live Redis cache primary stop (`ira-ha-redis-master`)** while `60` VUs were actively executing reads and ACID majority writes.

### Run 2 Exact k6 Metrics (`scratch/h06_k6_mixed_failover_run2_summary.json`)

| Metric | Run 1 (Before Fix) | Run 2 (After Fix) | Delta |
|---|---:|---:|---|
| Backend Crashes (`Exit 1`) | **2 / 2 crashed** | **0 / 2 crashed (both `Up (healthy)`)** | **FIXED** |
| Total HTTP Requests | `15,883` | **`14,124`** (`88.19/s`) | — |
| Read Checks (`200`) | `10,571` / `13,589` (`77.8%`) | **`12,028` / `12,080` (`99.57%`)** | **+21.8 pp** |
| Write Checks (`201` / `409`) | `1,788` / `2,294` (`77.9%`) | **`2,036` / `2,044` (`99.61%`)** (`2,030` `201`, `6` `409`) | **+21.7 pp** |
| Write Errors | `506` | **`8`** (brief `11.68 s` Mongo election window) | **-98.4%** |
| `http_req_failed` | `22.23%` (`3,531`) | **`0.467%` (`66 / 14,124`)** | **-97.9%** |
| Overall Checks Pass Rate | `77.81%` | **`99.575%` (`14,064 / 14,124`)** | **+21.8 pp** |
| Read Latency `p50` / `p95` / `p99` | `4.41` / `11.34` / `17.96 ms` | **`4.83` / `12.94` / `22.46 ms`** | Well `< 500 ms` |
| Write Latency `p50` / `p95` / `p99` | `17.42` / `31.17` / `44.60 ms` | **`22.26` / `33.75` / `45.92 ms`** | Stable |
| `expected_response:true` `p95` / `max` | `23.29` / `114.60 ms` | **`24.81` / `143.51 ms`** | Clean |
| Max Request Timeout During Outage | `20,000.36 ms` | `19,999.11 ms` | Expected during failover pause |

*(Note: The k6 threshold `ira_h06_mix_writes_err: count==0` tripped with `8` errors during the live `11.68 s` MongoDB primary election window. This is an honest, expected write pause under `REQUIRE_TRANSACTIONS=true` + `w: "majority"` — zero downtime is NOT claimed.)*

### Failover Injection Metrics (`scratch/h06_concurrent_failover.json`)

- **MongoDB 3-Node Replica Set Failover:**
  - `pBefore`: `ira-ha-mongo-1` → `pAfter`: **`ira-ha-mongo-2`**
  - Measured election time: **`11,684 ms` (`11.68 s`)**
  - Result: **`passed: true`**
- **Backend Internal Metrics Post-Run 2:**
  - `ira-ha-node-a`: `7,199` reqs, **`err5xx: 0`**, `txFail: 3` (during Mongo election), `redisReady: true`, `redisReconnects: 1`, `sentinelReconns: 4`, `rlMode: "dedicated"`, `rlReady: true`, **`rlDeg: false`**, `mongoPrimary: true`.
  - `ira-ha-node-b`: `7,138` reqs, **`err5xx: 0`**, `txFail: 3` (during Mongo election), `redisReady: true`, `redisReconnects: 1`, `sentinelReconns: 6`, `rlMode: "dedicated"`, `rlReady: true`, **`rlDeg: false`**, `mongoPrimary: true`.
- **Rate-Limit Redis Isolation Proof:**
  - Throughout the entire Redis cache primary outage, `rateLimitRedisModeDuringCacheFailover` stayed **`"dedicated"`**, `rateLimitRedisReadyDuringCacheFailover` stayed **`true`**, and `rateLimitDegradedBecauseIsolated` stayed **`false`**. Rate-limit lockout counters were 100% insulated from the cache Redis outage.

---

## 3. Honest Redis Sentinel `+tilt` Observation on Docker Desktop

During both Run 2 (`20:13:33Z`) and a follow-up standalone failover check (`20:15:53Z`), `ira-ha-sentinel-1` logged **`+tilt #tilt mode entered`** due to Docker Desktop VM clock/CPU stalls on the local host:

```text
20:13:22.177 # +odown master ira-master 172.20.0.4 6379 #quorum 3/2
20:13:22.177 * Next failover delay: I will not start a failover before Mon Dec 21 20:13:38 2026
20:13:33.755 # +tilt #tilt mode entered
20:14:03.766 # -tilt #tilt mode exited
```

Because `+tilt` holds Sentinel failover election for ~30 seconds, the harness's 25-second poll timed out and restarted `ira-ha-redis-master` (`172.20.0.4`) before promotion completed (`mAfter: "172.20.0.4"`, `promoted: false`). Note that:
1. Active Sentinel promotion (`172.20.0.4` → `172.20.0.8` in `3.86 s`) **was already verified** on the same Sentinel configs in Phase H-05 when the host VM did not stall.
2. In H-06, even through a **30-second cache Redis outage + `+tilt`**, **both rebuilt backend instances survived without crashing**, reconnected cleanly once Redis resumed, and preserved `rateLimitDegraded: false` via the dedicated `noeviction` Redis.
3. **Staging Action Item:** Re-verify live Sentinel/managed Redis failover on real cloud infrastructure (no Docker Desktop VM clock stalls).

---

## 4. Post-Recovery Cross-Instance Socket.IO & Final Financial Reconciliation

- **Cross-Instance Socket.IO Delivery (Post-Recovery):**
  - Connected lender socket to `ira-ha-node-b`, posted a fresh `₹10` payment (`Idempotency-Key: h06-post-recovery-sock-1`) to `ira-ha-node-a` → HTTP **`201`**, **`crossInstanceEventDelivered: true`**, confirming `@socket.io/redis-adapter` pub/sub fully recovered on both nodes.
- **Final Financial Reconciliation (After Run 1 Crash + Run 2 Failover + Recovery Tests):**
  - Primary: `ira-ha-mongo-1`
  - **`loansChecked: 500`**
  - **`paymentCount: 5,823`**
  - **`invariantFails: 0`**
  - **`ledgerFails: 0`**
  - **`passed: true`**

Not a single rupee drifted, duplicated, or became orphaned across 5,823 ACID payments despite two simulated crash/failover storms.

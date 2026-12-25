# IRA Phase H-01 — Capacity & Bottleneck Analysis

**Date:** 2026-12-21  
**Workstream:** `H01-09`

---

## 1. Observed Sustainable Throughput Ceiling

Across the 2-node Docker stack on this Windows/WSL2 host, read throughput scaled strongly from 5 → 100 VUs and plateaued cleanly at **`~759.5 RPS`** (`p95 = 184.73 ms`, `p99 = 215.61 ms`, `0%` errors) — **comfortably beating the proposed `<= 500 ms` p95 target at 100 VUs** without crashing or spiking memory.

---

## 2. Top Evidence-Backed Bottlenecks

| Rank | Bottleneck | Observed Evidence | Impact at 100 VUs | Proposed Remediation | Complexity / Risk |
|---:|---|---|---|---|---|
| **1** | **Pure-JS `bcryptjs` blocks the event loop during login bursts** | 20 concurrent logins: `EL mean = 191.4 ms`, `max = 602.93 ms`, `/api/health max = 940.96 ms` (even after converting `*Sync` → `async`!) | Severe latency spikes during simultaneous logins (e.g., shift change / morning burst) | Replace `bcryptjs` with **native C++ `bcrypt`** or Node `crypto.scrypt` / `argon2` (offloaded to libuv threadpool) with progressive rehash | Medium / Low (requires Alpine build & hash-compat test) |
| **2** | **Single-node MongoDB CPU saturation (~43%)** | Throughput curve flattened `700 → 742 → 751 → 759 RPS` from 25 → 100 VUs while `ira-lt-mongo` hit `42.94%` CPU (`102,759` queries — driven primarily by uncached per-request `auth.js` `User.findById` lookups!) | Primary ceiling on max RPS above ~760 RPS | Expected security trade-off for immediate Phase F-03 revocation; for higher scale (500+ VUs), consider Redis-backed revocable session hash or read-preference secondary scaling (never stale un-invalidated cache!) | Medium / Medium |
| **3** | **WiredTiger `WriteConflict` (`TransientTransactionError`) on hot-loan concurrent writes** | *Before fix:* 10-way race on same loan produced `1×201, 1×400, 8×500`. *After `errorHandler.js` fix:* **`1×201, 4×400, 5×409, 0×500`**. | Cleanly handled as `409 Conflict` now; high-contention retry UX benefits from client retry or bounded server retry loop | Already fixed to `409`; optionally add `1–2` bounded jittered retries on `TransientTransactionError` inside `recordPayment()` if hot-loan contention occurs | Low / Low |
| **4** | **Nginx Keep-Alive + `least_conn` Minor Skew** | `ira-lt-backend-a` hit `213.2 MiB` vs `backend-b` `130.9 MiB` (though request counts stayed balanced `49.4% / 50.6%`) | Negligible at 100 VUs (`213 MiB` vs `7.4 GiB` limit) | Monitor RSS across a full 10–30 minute soak test in staging | Low / Low |
| **5** | **Unverified 10-Minute Steady-State Soak & Native `k6`** | Local `100 VU` stage ran `20 s` via Node.js keep-alive harness (`k6` not installed) | Does not yet prove zero slow memory leaks over multi-hour runtime | Run `k6` 10–30 min soak in staging CI before public launch | Low / Low |

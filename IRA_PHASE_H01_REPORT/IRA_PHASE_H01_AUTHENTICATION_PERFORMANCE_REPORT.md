# IRA Phase H-01 — Authentication Performance & Rate-Limiting Report

**Date:** 2026-12-21  
**Workstreams:** `H01-03` & `H01-04`

---

## 1. Sync vs Async `bcryptjs` Event-Loop Benchmark (20 Concurrent Logins)

**Method:** `scratch/h01_bcrypt_bench.js` against isolated `microlend_h01_bcrypt_bench` DB (dropped cleanly after each run), `monitorEventLoopDelay({ resolution: 10 })`, interleaved `/api/health` probes every `40 ms`.

| Mode | `okCount` | `statuses` | Total Burst | EL Mean Delay | EL p50 | EL p95 / Max | Max `/api/health` |
|---|---:|---|---:|---:|---:|---:|---:|
| **Sync (default IP `authLimiter=5`)** | `5` | `200, 429` | `369.1 ms` | `67.94 ms` | `63.08 ms` | `114.49 ms` | `192.93 ms` |
| **Sync (`NODE_ENV=test`, all 20)** | `20` | `200` | `1,188.8 ms` | `193.65 ms` | `64.88 ms` | `449.05 ms` | `1,005.91 ms` |
| **Async `bcryptjs` (`NODE_ENV=test`, all 20)** | `20` | `200` | `1,175.6 ms` | `191.40 ms` | `61.60 ms` | `602.93 ms` | `940.96 ms` |

### Critical Honest Finding
Converting `User.js` from `*Sync` to `async` `bcryptjs` (`genSalt`/`hash`/`compare`) keeps code non-blocking-style and preserves 100% `$2*` hash compatibility — **HOWEVER, because `bcryptjs` is pure JavaScript**, its async API yields between rounds on the **same single Node.js event-loop thread**. Under 20 concurrent logins, total burst time (`1,175.6 ms` vs `1,188.8 ms`) and mean event-loop delay (`191.4 ms` vs `193.65 ms`) remain CPU-bound on the main thread.
- **Confirmed root remediation (deferred — requires native build / hash decision):** Replace `bcryptjs` with **native C++ `bcrypt`** (or Node's built-in `crypto.scrypt` / `argon2` with progressive rehash on login) so hashing runs on the **libuv threadpool** off the main event loop.

---

## 2. Shared-IP Rate-Limiter Hardening (`H01-03`)

- **File:** [`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js)
- **Observation confirmed:** Default IP-based `authLimiter` (`5 / 15m`) rejected **15 of 20** legitimate concurrent users behind the same IP in the first benchmark run (`429`).
- **Implemented:**
  - `verifiedUserOrIpKey(req)`: verifies Bearer JWT signature (`jwt.verify`). Valid authenticated requests key global `rateLimiter` and `aiLimiter` by **`user:<subId>`** (preventing noisy-neighbor lockouts behind shared NAT/LB IPs). Invalid/forged/missing tokens **always fall back to `ip:<req.ip>`** (zero spoofing bypass!).
  - Enabled `app.set('trust proxy', 1)` in `server.js` for Nginx `X-Forwarded-For` accuracy.
  - Unauthenticated `authLimiter`, `passwordResetRequestLimiter`, and `passwordResetConfirmLimiter` remain IP-based with configurable env overrides keeping strict production defaults (`5`, `10`, `10`).
- **Verified:** `phaseH01Scaling.test.js` proves valid JWTs key by `user:<id>` and forged tokens fall back strictly to `ip:<addr>`.

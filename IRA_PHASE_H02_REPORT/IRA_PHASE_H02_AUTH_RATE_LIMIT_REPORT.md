# IRA Phase H-02 — Distributed Fair Auth Rate-Limiting Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-03 — Layered, Redis-backed, NAT-fair, PII-safe login rate limiting  
**Status:** **COMPLETE & LIVE-VERIFIED**

---

## 1. Problem Statement

Before Phase H-02:
1. `express-rate-limit@7.5.0` used process-local in-memory `MemoryStore`, so `backend-a` and `backend-b` tracked independent counters (attackers could effectively double their budget by hitting both nodes).
2. `POST /api/auth/login` shared the strict IP-based `authLimiter` (`5 / 15m`), blocking `15` of `20` legitimate users sharing one corporate, office, hostel, or mobile carrier NAT IP.

---

## 2. Implementation Architecture

### A. Atomic Redis Store ([`backend/middleware/redisRateLimitStore.js`](file:///<workspace>/backend/middleware/redisRateLimitStore.js))
- Zero new npm dependencies — uses the existing `ioredis` client from `backend/config/redis.js`.
- Atomic Lua script executes `INCR`, conditional `PEXPIRE`, and `PTTL` repair in a single Redis round trip (race-free across multiple backend instances).
- Implements `init`, `increment`, `decrement` (needed by `skipSuccessfulRequests: true`), and `resetKey`.
- Falls back to a bounded in-memory `FallbackMemoryWindow` (opportunistic sweep above `10,000` keys) when `REDIS_URL` is unset or Redis returns a transient runtime error — rate limiting never fails open silently.

### B. Layered Login Protection ([`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js) & [`backend/routes/auth.js`](file:///<workspace>/backend/routes/auth.js))

| Limiter | Redis Prefix | Default Limit | Key Strategy | Notes |
|---|---|---|---|---|
| `loginIpLimiter` | `rl:login-ip:` | `60 / 15m` (`LOGIN_IP_RATE_LIMIT_MAX`) | `ip:<req.ip>` | Shared-NAT friendly ceiling to stop credential spraying across accounts. |
| `loginAccountLimiter` | `rl:login-acct:` | `5 / 15m` (`LOGIN_ACCOUNT_RATE_LIMIT_MAX`) | `acct:<HMAC-SHA256>` | **`skipSuccessfulRequests: true`** — valid logins never consume failure budget. Zero raw email/phone PII in Redis. |
| `authLimiter` | `rl:auth:` | `5 / 15m` (`AUTH_RATE_LIMIT_MAX`) | `ip:<req.ip>` | Distributed across nodes for signup / activation / Firebase auth routes. |
| `rateLimiter` (global) | `rl:global:` | `100 / 15m` (`GLOBAL_RATE_LIMIT_MAX`) | Verified JWT `sub` or IP fallback | Forged tokens always fall back to `ip:<req.ip>`. |
| `aiLimiter` | `rl:ai:` | `20 / 15m` (`AI_RATE_LIMIT_MAX`) | Verified JWT `sub` or IP fallback | Distributed across nodes. |
| `passwordResetRequestLimiter` | `rl:pwreset-req:` | `10 / 15m` | `ip:<req.ip>` | Preserves enumeration-safe response. |
| `passwordResetConfirmLimiter` | `rl:pwreset-cfm:` | `10 / 15m` | `ip:<req.ip>` | Distributed across nodes. |

### C. PII Protection & Key Normalization
- `normalizeAccountIdentifier()` trims, lowercases emails, and normalizes phone numbers to their trailing 10 digits (so `+91 98765-43210` and `9876543210` share one bucket).
- `hashAccountKey()` computes `HMAC-SHA256(getOtpSecret(), "login-acct:<normalized>")`. Raw email addresses and phone numbers are never stored in Redis keys.
- In `docker-compose.loadtest.yml` only, `LOGIN_IP_RATE_LIMIT_MAX` is raised to `250` to allow the single-container load generator to authenticate 125+ test accounts while keeping `LOGIN_ACCOUNT_RATE_LIMIT_MAX` strict at **`5`**.

---

## 3. Live Multi-Instance Verification Results (`h02_ops.js prep`)

Executed against live two-node stack (`ira-lt-backend-a:5101`, `ira-lt-backend-b:5102`, `ira-lt-proxy:8088`, shared `ira-lt-redis`):

| Check | Result | Pass? |
|---|---|---|
| **20 distinct legitimate logins concurrently from 1 IP** | `20 / 20` HTTP `200`, `0` HTTP `429` | **PASS** |
| **Per-account lockout alternating Node A → Node B** (6 wrong passwords) | A:`401`, B:`401`, A:`401`, B:`401`, A:`401`, **B:`429`** (`lockedOn6thAcrossNodes: true`) | **PASS** |
| **Bystander legitimate login from the exact same IP** | HTTP `200` | **PASS** |
| **Redis key PII scan (`SCAN rl:*`)** | `5` keys inspected; sample `rl:login-acct:acct:68902ff96f1f9d7f97ae6fbbe711108a7058b59539db6d7864969ae245589c5c`; `zeroPiiLeaked: true` | **PASS** |

---

## 4. `k6` Auth-Burst Verification (`loadtest/k6/auth_burst.js`)

Run with official `grafana/k6:0.55.2` (`20` VUs × `2` iterations = `40` concurrent logins against `http://ira-lt-proxy:80`):
- **Completed:** `40 / 40` in **`0.2 s`**, `0` interrupted iterations
- **`http_req_failed`:** `0 / 40` (`0.00%`)
- **`ira_login_unexpected_err`:** **`0`** (threshold `count==0`: **PASS**)
- **`ira_login_latency_ms`:** min `53.83 ms` | **p50 `70.61 ms`** | avg `76.25 ms` | p90 `102.99 ms` | **p95 `104.96 ms`** | max `110.55 ms` (threshold `p(95)<1500`: **PASS**)

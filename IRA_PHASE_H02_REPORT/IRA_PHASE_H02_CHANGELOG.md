# IRA Phase H-02 — Complete Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`; all prior uncommitted work preserved)

---

## 1. Application & Test Source Changes

| File | Action | Description |
|---|---|---|
| [`backend/package.json`](file:///<workspace>/backend/package.json) | Modified | Added native `bcrypt@^6.0.0` (retains `bcryptjs@^3.0.3` temporarily for legacy hash fixture test in `phaseH01Scaling.test.js`). |
| [`backend/package-lock.json`](file:///<workspace>/backend/package-lock.json) | Modified | Updated lockfile for `bcrypt@6.0.0`. |
| [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) | Modified | Switched `require('bcryptjs')` → `require('bcrypt')`; async `genSalt(10)`/`hash`/`compare` now run on libuv worker threads. |
| [`backend/middleware/redisRateLimitStore.js`](file:///<workspace>/backend/middleware/redisRateLimitStore.js) | **Created** | Atomic Lua-based Redis store (`INCR`/`PEXPIRE`/`PTTL`, `decrement`, `resetKey`) for `express-rate-limit` v7 with bounded local-memory fallback. |
| [`backend/middleware/rateLimiter.js`](file:///<workspace>/backend/middleware/rateLimiter.js) | Modified | Wired all limiters to `createRateLimitStore`; added NAT-fair `loginIpLimiter` (`60/15m`) and HMAC-keyed `loginAccountLimiter` (`5` failed/`15m`, `skipSuccessfulRequests: true`, zero raw PII in Redis keys). |
| [`backend/routes/auth.js`](file:///<workspace>/backend/routes/auth.js) | Modified | Mounted `loginIpLimiter, loginAccountLimiter` on `POST /api/auth/login`. |
| [`docker-compose.loadtest.yml`](file:///<workspace>/docker-compose.loadtest.yml) | Modified | Configured `UV_THREADPOOL_SIZE: "8"`, `LOGIN_IP_RATE_LIMIT_MAX: "250"` (load-generator NAT ceiling), and strict `LOGIN_ACCOUNT_RATE_LIMIT_MAX: "5"`. |
| [`backend/tests/phaseH01Scaling.test.js`](file:///<workspace>/backend/tests/phaseH01Scaling.test.js) | Modified | Added native `bcrypt` vs legacy `bcryptjs` `$2b$`/`$2a$` hash comparison assertions and `hashAccountKey()` PII-free HMAC test (`229` total backend tests). |

## 2. Reusable `k6` Scripts Added

| File | Action | Description |
|---|---|---|
| [`loadtest/k6/sustained_100vu.js`](file:///<workspace>/loadtest/k6/sustained_100vu.js) | **Created** | 7-stage `k6` script with realistic `0.5–1.5 s` think time and mandatory `10m` sustained `100`-VU hold. |
| [`loadtest/k6/auth_burst.js`](file:///<workspace>/loadtest/k6/auth_burst.js) | **Created** | Isolated `20` VUs × `2` iterations (`40` concurrent logins) authentication burst script. |

*(Temporary credential files `loadtest/k6/tokens.json` and `loadtest/k6/auth_users.json` were deleted after completion.)*

## 3. Deliverables Created in `IRA_PHASE_H02_REPORT/`

1. [`IRA_PHASE_H02_PRE_IMPLEMENTATION_AUDIT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_PRE_IMPLEMENTATION_AUDIT.md)
2. [`IRA_PHASE_H02_PASSWORD_HASHING_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_PASSWORD_HASHING_REPORT.md)
3. [`IRA_PHASE_H02_AUTH_RATE_LIMIT_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_AUTH_RATE_LIMIT_REPORT.md)
4. [`IRA_PHASE_H02_EVENT_LOOP_PERFORMANCE_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_EVENT_LOOP_PERFORMANCE_REPORT.md)
5. [`IRA_PHASE_H02_K6_CONFIGURATION_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_K6_CONFIGURATION_REPORT.md)
6. [`IRA_PHASE_H02_SUSTAINED_LOAD_RESULTS.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_SUSTAINED_LOAD_RESULTS.md)
7. [`IRA_PHASE_H02_DATABASE_REDIS_METRICS.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_DATABASE_REDIS_METRICS.md)
8. [`IRA_PHASE_H02_SOCKET_STABILITY_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_SOCKET_STABILITY_REPORT.md)
9. [`IRA_PHASE_H02_FINANCIAL_INTEGRITY_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_FINANCIAL_INTEGRITY_REPORT.md)
10. [`IRA_PHASE_H02_SECURITY_REVIEW.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_SECURITY_REVIEW.md)
11. [`IRA_PHASE_H02_REGRESSION_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_REGRESSION_REPORT.md)
12. [`IRA_PHASE_H02_CHANGELOG.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_CHANGELOG.md)
13. [`IRA_PHASE_H02_REMAINING_ISSUES.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_REMAINING_ISSUES.md)

## 4. Safety Guarantees Confirmed

- Zero destructive Git operations (`reset`/`clean` never used).
- Zero writes or migrations on the original `microlend` database.
- Zero blanket `npm audit fix` or `--force` upgrades.
- Zero deployments executed.

# IRA Phase H-03 — Redis Rate-Limit Store Failure-Injection Report

**Date:** 2026-12-21  
**Implementation:** [`backend/middleware/redisRateLimitStore.js`](file:///<workspace>/backend/middleware/redisRateLimitStore.js)  
**Test Suite:** [`backend/tests/phaseH03RedisRateLimitFallback.test.js`](file:///<workspace>/backend/tests/phaseH03RedisRateLimitFallback.test.js)  
**Status:** **ALL 8 / 8 SCENARIOS PASS (`0.715 s`)**

---

## 1. Degraded-Mode Observability Enhancements

- Added explicit degraded state tracking on `RedisRateLimitStore`:
  - `getStatus()` returns `{ prefix, mode, degraded, fallbackKeys, maxFallbackKeys, redisOps, redisErrors, fallbackOps, fallbackActivations, recoveries, lastDegradedAt, lastRecoveredAt }`.
  - Exported `getRateLimitStoreMetrics()` returning status snapshots for all active limiter stores (suitable for health/Prometheus alerting hooks).
- **Transition-only, PII-free structured logging:**
  - On first failure entering fallback: logs `WARN [RATE_LIMIT_DEGRADED] store=<prefix> mode=local-memory reason=<code_only> (cross-instance lockout unavailable until Redis recovers)`. Never logs emails, phone numbers, raw keys, or raw Redis error messages that may echo keys.
  - On recovery (next successful Redis operation): logs `INFO [RATE_LIMIT_RECOVERED] store=<prefix> mode=redis`.
- **Hard-bounded fallback memory:** `FallbackMemoryWindow` accepts `maxFallbackKeys` (default `10000`). When at capacity, it sweeps expired entries first and then evicts oldest entries so memory cannot grow unbounded during prolonged Redis outages.

> [!IMPORTANT]
> **Explicit Multi-Instance Limitation:** During a Redis outage, local-memory fallback prevents failing open on each individual Node.js process, **but it does NOT provide shared distributed counters or cross-instance lockout across multiple backend processes**. Operational alerts should monitor `degraded === true` / `[RATE_LIMIT_DEGRADED]`.

---

## 2. Automated Failure-Injection Results

| # | Scenario | Result |
|---:|---|---|
| 1 | Normal Redis operation (`eval`, `decr`, `del`, `redisOps === 3`, `degraded === false`) | **PASS** |
| 2 | Redis `eval()` rejection activates local fallback (`1, 2, 3`), transition logged **once**, `mode: 'local-memory-degraded'` | **PASS** |
| 3 | Redis disconnection (`client === null` and `isReady() === false`) falls back safely without failing open | **PASS** |
| 4 | Redis recovery after fallback clears `degraded`, increments `recoveries === 1`, emits `[RATE_LIMIT_RECOVERED]` | **PASS** |
| 5 | Fallback counters expire accurately after `windowMs` and reset to `1` | **PASS** |
| 6 | Fallback `increment`, `decrement` (floor at `0`), and `resetKey` behave accurately | **PASS** |
| 7 | Bounded memory cap (`maxFallbackKeys: 50` tested with `200` unique keys stays `<= 50`; post-expiry sweep reclaims down to `1`) | **PASS** |
| 8 | Degraded logs exclude emails, phone numbers, raw keys, and secret strings from simulated Redis errors | **PASS** |

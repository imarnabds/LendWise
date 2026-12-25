# IRA Phase F-03 — Redis Report Cache Invalidation Report

**Date:** 2026-12-21  
**Workstream:** `F03-06`

---

## 1. Change Summary

- **File:** [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js#L339-L341)
- Replaced:
  ```js
  await redisConfig.invalidatePattern(`reports:${loan.lenderId}*`);
  await redisConfig.invalidatePattern(`reports:${loan.borrowerId}*`);
  ```
- With direct exact-key `DEL`:
  ```js
  await redisConfig.invalidateKey(`reports:${loan.lenderId}:LENDER`);
  await redisConfig.invalidateKey(`reports:${loan.borrowerId}:BORROWER`);
  ```
- Preserved: exact cache key format, `120 s` TTL, role-key isolation, analytics aggregations, and Redis error fallback to MongoDB. Zero new dependencies introduced.

---

## 2. Repository-Wide `KEYS` Audit After Fix

`Select-String` across `backend/**/*.js` (excluding `node_modules`, tests, scripts):
- **`reports:*` `KEYS` usages:** **`0` remaining.**
- **Only remaining `client.keys()`:** `backend/config/redis.js:79` inside `invalidatePattern()`, used exclusively by unrelated `loans:*` and `dashboard:*` invalidation calls (left untouched per F03-06 scope).

---

## 3. Verification Evidence

- **`backend/tests/phaseF02CacheInvalidation.test.js` (4/4 PASS — real `ioredis` over TCP RESP2 harness):**
  - Explicitly asserts `reportKeysCmds.length === 0` (zero `KEYS` commands matching `reports:`).
  - Explicitly asserts `DEL` issued for `reports:${actorLA.id}:LENDER` and `reports:${actorBA.id}:BORROWER` only.
  - Confirms unrelated Lender B / Borrower B keys stay intact and return cached totals with `0` extra DB aggregations.
  - Confirms forced `-ERR` failures on `GET`/`SETEX`/`KEYS`/`DEL` fall back safely to MongoDB with zero cross-user leakage.
- **`backend/tests/payments.test.js` (PASS):** Updated spy assertion to verify `invalidateKey` is called with both exact report keys.
- **Native `redis-server` daemon:** **Environment Blocked** (`REDIS_URL` unset locally, port `6379` closed).

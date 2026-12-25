# IRA Phase F-02 — Redis Report Cache Invalidation Report

**Date:** 2026-12-21  
**Workstream:** `F02-03`  
**Production TTL:** `120 seconds` (unchanged)

---

## 1. Status Matrix

| Check | Status |
|---|---|
| Real `backend/config/redis.js` + `ioredis` TCP integration (via local RESP2 test server) | **Automated-Test Verified (PASS — 4/4)** |
| Live native `redis-server` daemon test | **Environment Blocked** (`REDIS_URL` unset in `backend/.env`; `redis-server` not installed; port `6379` closed) |
| Production code change required in `paymentService.js` or `redis.js` | **None** — existing invalidation logic verified working reliably |

---

## 2. Exact Cache Keys & Invalidation Logic Verified

- **Cache Read/Write (`paymentService.getReports`):**
  - Key: `` `reports:${actorId}:${normalizedRole}` ``
  - Command: `SETEX <key> 120 <json>`
- **Cache Invalidation (`paymentService.recordPayment`):**
  - Patterns: `` `reports:${loan.lenderId}*` `` and `` `reports:${loan.borrowerId}*` ``
  - Commands: `KEYS <pattern>` → `DEL <matched keys>`
  - Because MongoDB ObjectIds are fixed 24-hex-character strings, `reports:${id}*` matches only `reports:${id}:LENDER` and `reports:${id}:BORROWER` — never unrelated user IDs.

---

## 3. Automated Integration Test Evidence (`backend/tests/phaseF02CacheInvalidation.test.js`)

Executed unmodified `backend/config/redis.js` (`ioredis`) and `backend/services/paymentService.js` against an in-process RESP TCP server on `127.0.0.1` (ephemeral port), reloading only `redis.js` and `paymentService.js` so they shared the live connected `mongoose` instance:

| Test Name | Result | Key Assertions |
|---|---|---|
| `Caches lender & borrower reports (120s TTL), invalidates BOTH on payment creation, and isolates unrelated accounts` | **PASS** | Initial 4-role fetch runs `8` aggregations, issues `SETEX` with TTL `'120'`; repeat reads for A run `0` extra aggregations (cache HIT); `recordPayment` deletes both `reports:${lenderA}:LENDER` & `reports:${borrowerA}:BORROWER` while leaving `lenderB`/`borrowerB` keys intact; re-fetch before 120s reflects new totals (`principalCollected: 6500`, `interestEarned: 1500`, `2` txns, `+4` aggs only); B remains cache HIT (`1800` principal, `0` extra aggs). |
| `Prevents cache key collision between LENDER and BORROWER roles for the same user ID` | **PASS** | `reports:${dualId}:LENDER` (`1` txn) and `reports:${dualId}:BORROWER` (`0` txns) stored distinctly and never overwrite each other. |
| `Caches empty reports cleanly and reflects the first payment immediately after recording` | **PASS** | Empty array cached under `reports:${emptyBorrower}:BORROWER`, invalidated on first payment, and immediately reflects `principalCollected: 1000`, `interestEarned: 200`. |
| `Falls back safely to MongoDB without cross-user leakage when Redis commands throw` | **PASS** | Forced `-ERR` on `GET`, `SETEX`, `KEYS`, `DEL` — `getReports` safely returned exact MongoDB results (`4000` for Lender A, `1800` for Borrower B). |

---

## 4. Operational Note for Production Scale

`backend/config/redis.js` currently uses `KEYS <pattern>` for pattern invalidation. While functionally exact and verified here, `KEYS` blocks single-threaded Redis at large keyspaces; replacing `KEYS` with cursor-based `SCAN` (or explicit `DEL` of `:LENDER` and `:BORROWER` keys directly) is recommended when deploying Redis in production (tracked in `IRA_PHASE_F02_REMAINING_ISSUES.md`).

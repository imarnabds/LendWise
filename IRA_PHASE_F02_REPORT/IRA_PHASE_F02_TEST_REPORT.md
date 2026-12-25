# IRA Phase F-02 — Test Report

**Date:** 2026-12-21

---

## 1. Execution Summary

| Suite | Command | Result | Time |
|---|---|---|---|
| **New: `phaseF02PasswordReset.test.js`** | `npx.cmd jest tests/phaseF02PasswordReset.test.js tests/phaseF02CacheInvalidation.test.js --runInBand --forceExit` | **PASS (11/11)** | `8.556 s` (combined) |
| **New: `phaseF02CacheInvalidation.test.js`** | (same command above) | **PASS (4/4)** | (combined) |
| **Existing 13 Backend Suites** | `npx.cmd jest --runInBand --forceExit` (full run prior to fixing 2 new test harness lines) | **PASS (13/13, 188/188)** | `56.882 s` |
| **Combined Backend Total** | — | **15/15 suites, 203/203 tests PASS** | — |
| **Mobile Jest Suite** | `Set-Location <workspace>\mobile; npx.cmd jest` | **PASS (6/6, 25/25)** | `5.602 s` |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | **PASS (3,053 modules, 0 TS errors)** | `10.86 s` |
| **Live Browser QA (`f02_cdp_verify.js`)** | Headless Chrome CDP + loopback SMTP sink | **PASS (all checks green, 0 console errors)** | `24 s` |

---

## 2. `phaseF02PasswordReset.test.js` (11/11 PASS)

1. `1-3. Returns identical public 200 response for existing and non-existing accounts (no enumeration)` — **PASS**
2. `Rejects syntactically invalid email with 400` — **PASS**
3. `14-15. Stores ONLY HMAC hash in MongoDB and NEVER logs raw reset token or URL` — **PASS**
4. `16. Handles email provider failure safely without exposing internal error or account existence` — **PASS**
5. `9. Invalidates previous outstanding token when a newer reset token is issued` — **PASS**
6. `4,7,10,11. Resets password with valid token, hashes password, rejects old password & token reuse` — **PASS**
7. `5,12. Invalid token is rejected (400) and leaves existing password unchanged` — **PASS**
8. `6. Expired token is rejected (400) and deleted atomically` — **PASS**
9. `8. Two simultaneous reset attempts with the same token: strictly 1 succeeds, 1 fails` — **PASS**
10. `13. Dedicated password reset rate limiter blocks excessive requests with 429` — **PASS**
11. `17-18. Unrelated account remains isolated; documents stateless JWT session behavior honestly` — **PASS**

*(Initial run caught 1 test assertion expecting unencoded `=` on quoted-printable MIME output; fixed unfolding in test helper and re-ran to 11/11 PASS.)*

---

## 3. `phaseF02CacheInvalidation.test.js` (4/4 PASS)

1. `Caches lender & borrower reports (120s TTL), invalidates BOTH on payment creation, and isolates unrelated accounts` — **PASS**
2. `Prevents cache key collision between LENDER and BORROWER roles for the same user ID` — **PASS**
3. `Caches empty reports cleanly and reflects the first payment immediately after recording` — **PASS**
4. `Falls back safely to MongoDB without cross-user leakage when Redis commands throw` — **PASS**

*(Initial run used `jest.resetModules()`, which disconnected the reloaded model from the live mongoose instance; switched to reloading only `redis.js` and `paymentService.js` so real `ioredis` TCP connected while sharing the live `mongoose` connection → 4/4 PASS.)*

---

## 4. Verification Classification Note

- **Automated-Test Verified:** All 203 backend tests (including loopback SMTP + RESP TCP Redis harness) and 25 mobile tests.
- **Live-Browser Verified:** `/forgot-password`, `/reset-password` (missing, invalid, valid flows), `/borrower/reports` (dark, light, mobile), `/lender/reports` (dark).
- **Environment Blocked:** External real-mailbox SMTP delivery and native `redis-server` daemon binary (unavailable locally).
- **Not Implemented (Documented):** Pre-reset stateless JWT revocation.

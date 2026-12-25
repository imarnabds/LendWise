# IRA Phase F-02 — Remaining Issues & Known Limitations

**Date:** 2026-12-21

---

## 1. Phase F-02 Limitations / Environment Blocks

| ID | Status | Description | Recommended Follow-up |
|---|---|---|---|
| **F02-LIM-1** | **Not Implemented (Documented)** | **Stateless JWT revocation after password reset:** Existing auth uses stateless JWTs (`7d` default expiry) with no `tokenVersion`/`passwordChangedAt` check or Redis denylist. Old **passwords** fail immediately (`401`), but pre-reset JWTs remain valid until `exp`. | Add `tokenVersion` on `User` (incremented on password change/reset) verified in `middleware/auth.js` and `socket/socketAuth.js` in a dedicated auth-hardening phase. |
| **F02-ENV-1** | **Environment Blocked** | **Real-mailbox SMTP delivery:** All 6 `SMTP_*` keys exist in `backend/.env`, but no dedicated disposable external test inbox was provided. Wire delivery was verified end-to-end via an ephemeral `127.0.0.1` loopback SMTP sink (automated + live QA). | Verify 1 reset message against a designated staging/test inbox before production launch. |
| **F02-ENV-2** | **Environment Blocked** | **Live native `redis-server` daemon:** `REDIS_URL` is unset locally and port `6379` is closed. Cache behavior was verified using unmodified `ioredis` against an in-process RESP2 TCP server (`4/4 PASS`). | Run smoke check against the real staging/production Redis instance once deployed. |
| **F02-PERF-1** | **Recommended Improvement** | `redis.js` `invalidatePattern()` currently uses `KEYS <pattern>`. Safe functionally, but blocks single-threaded Redis at large keyspaces. | Replace with cursor-based `SCAN` or explicit `DEL` of `reports:${id}:LENDER` and `reports:${id}:BORROWER` before 100+ user production scale. |
| **F02-NOTE-1** | **Recommended Config** | `FRONTEND_URL` is not explicitly set in `backend/.env` (defaults to `http://localhost:5173`). | Set explicit `FRONTEND_URL` per staging/production environment so password reset and invite links use the correct HTTPS origin. |
| **F02-NOTE-2** | **Minor Visual Observation** | On `f02-borrower-reports-mobile.png`, Recharts entrance animation was mid-draw at screenshot capture time (`1000 ms`). | Purely a screenshot timing artifact; optionally disable Recharts animation under `prefers-reduced-motion`. |

---

## 2. Pre-Existing Open / Blocked Items (Carried Forward — Out of F-02 Scope)

| ID | Status | Description |
|---|---|---|
| **A-02 (RS ACID Test)** | **BLOCKED (Environment)** | Local MongoDB is standalone (`setName: null`). Full replica-set commit/abort verification awaits a disposable replica-set environment. |
| **A-03 (Prod DB `syncIndexes`)** | **APPROVAL REQUIRED** | Original `microlend` DB has not been re-indexed without an approved backup and migration plan. |
| **A-04 (`₹2,000` Ledger Discrepancy)** | **APPROVAL REQUIRED** | Historical loan `6a9d345a75596161d6701f44` in `microlend` remains untouched pending owner decision. |
| **10 Pre-Existing Frontend ESLint Errors** | **OUT OF SCOPE** | Located solely in untouched files (`src/api.ts`, `useFirebaseOtp.ts`, `useGoogleAuth.ts`, `PhoneLogin.tsx`, `Signup.tsx`, `AddBorrower.tsx`, `services/auth.ts`). `0` errors in Phase F-02 files. |
| **Unreferenced Legacy Assets** | **OUT OF SCOPE** | `frontend/src/pages/logoBase64.ts` (~2.97 MB) and unreferenced `frontend/public/` PNGs (~9.4 MB) remain untouched pending approval. |
| **INP / Field Core Web Vitals & Load Testing** | **NOT STARTED** | Deferred to staging / Phase H (`k6` 100-concurrent-user certification). |

# IRA Phase F-03 — Remaining Issues & Known Limitations

**Date:** 2026-12-21

---

## 1. Phase F-03 Scoped Limitations / Deferred Items

| ID | Status | Description | Recommended Follow-up |
|---|---|---|---|
| **F03-LIM-1** | **Not Implemented (Single-Instance)** | Socket.IO operates in-memory without `@socket.io/redis-adapter`. `disconnectUserSockets()` disconnects all sockets on the current instance; multi-node horizontal revocation requires the Redis adapter. | Install and wire `@socket.io/redis-adapter` during horizontal scaling / Phase H. |
| **F03-LIM-2** | **Out of Scope (Unrelated Redis)** | `loans:*` and `dashboard:*` invalidation in `loanService.js` and `paymentService.js` still call `invalidatePattern()` (which uses `KEYS` in `redis.js:79`). `reports:*` uses exact `DEL` (`0` `KEYS` calls). | Replace `KEYS` inside `invalidatePattern()` with cursor-based `SCAN` before large-scale production Redis deployment. |
| **F03-NOTE-1** | **Not Re-run in Browser** | Settings password-change logout UX (`Settings.tsx`) was verified by TypeScript build, Vite bundle, ESLint (`0` errors), and backend revocation tests — not clicked through in a fresh headless Chrome session during F-03. | Include in staging pre-release manual/E2E smoke check. |
| **F03-NOTE-2** | **Resolved from F-02** | ~~`F02-LIM-1` (stateless JWT revocation after password reset)~~ and ~~`reports:*` `KEYS` scan~~ are **CLOSED** by Phase F-03. | — |

---

## 2. Pre-Existing Open / Blocked Items (Carried Forward — Out of F-03 Scope)

| ID | Status | Description |
|---|---|---|
| **F02-ENV-1** | **Environment Blocked** | External real-mailbox SMTP delivery (verified via local loopback SMTP wire sink only). |
| **F02-ENV-2** | **Environment Blocked** | Native `redis-server` daemon check (verified via real `ioredis` against in-process RESP2 TCP server). |
| **F02-NOTE-1** | **Config Required** | Set explicit HTTPS `FRONTEND_URL` in staging/production `.env`. |
| **A-02 (RS ACID Test)** | **Environment Blocked** | Local MongoDB is standalone (`setName: null`). |
| **A-03 (Prod DB `syncIndexes`)** | **Approval Required** | Original `microlend` DB untouched pending backup/migration approval. |
| **A-04 (`₹2,000` Ledger Discrepancy)** | **Approval Required** | Historical loan `6a9d345a75596161d6701f44` untouched pending owner decision. |
| **10 Pre-Existing Frontend ESLint Errors** | **Out of Scope** | Located solely in untouched files (`src/api.ts`, `useFirebaseOtp.ts`, `useGoogleAuth.ts`, `PhoneLogin.tsx`, `Signup.tsx`, `AddBorrower.tsx`, `services/auth.ts`). `0` introduced in F-03. |
| **Unreferenced Legacy Assets** | **Out of Scope** | `frontend/src/pages/logoBase64.ts` (~2.97 MB) and unreferenced `frontend/public/` PNGs (~9.4 MB) remain untouched pending owner approval. |
| **Phase H Load Testing** | **Not Started** | Full 100-concurrent-user `k6` certification & Core Web Vitals field monitoring. |

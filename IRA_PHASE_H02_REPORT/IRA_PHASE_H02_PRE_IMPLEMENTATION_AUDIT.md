# IRA Phase H-02 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Working Tree Entries:** `146` modified/untracked entries (all preserved; checkpoint backed up to `scratch/pre_phase_h02_backup/`)

---

## 1. Existing Implementation Findings

- **Password Hashing:** `bcryptjs@3.0.3` (pure JavaScript) used exclusively in [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) (cost factor `10`, `$2b$`/`$2a$` hashes). Only 1 test file (`phaseH01Scaling.test.js`) imports `bcryptjs`.
- **Measured `bcryptjs` Baseline (`5 / 10 / 20 / 50` concurrent logins, `UV_THREADPOOL_SIZE=4`):**
  - `5` logins: `551.2 ms` burst | `EL mean: 132.16 ms` | **`ELU: 1.000`** | `/api/health max: 397.13 ms`
  - `10` logins: `952.9 ms` burst | `EL mean: 309.40 ms` | **`ELU: 1.000`** | `/api/health max: 729.37 ms`
  - `20` logins: `1,859.9 ms` burst | `EL mean: 455.05 ms` | **`ELU: 1.000`** | `/api/health max: 724.25 ms`
  - `50` logins: `4,538.1 ms` burst | `EL mean: 1,112.29 ms` | **`ELU: 1.000`** | `/api/health max: 4,247.17 ms`
- **Rate-Limit Store:** `express-rate-limit@7.5.0` using **process-local in-memory `MemoryStore`** (Backend A and Backend B maintained independent counters!). Default `authLimiter` (`5 / 15m` per IP) blocked `15 / 20` legitimate users sharing one NAT IP.
- **`k6` Availability:** Pinned official Docker image **`grafana/k6:0.55.2`** pulled cleanly (`sha256:3cd0ae83b47a29b273193eb998740c3b0e219fc34cdf579b90a8fc1698f5c025`).
- **Node.js `UV_THREADPOOL_SIZE`:** Unset (defaults to `4` worker threads).
- **Read-Only `npm audit` Snapshot:**
  - Production (`--omit=dev`): **`26` vulnerabilities** (`15` moderate, `7` high, `4` critical; `5` direct: `firebase-admin`, `mongoose`, `morgan`, `nodemailer`, `swagger-jsdoc`; `21` transitive).
  - All (`dev` included): **`45` vulnerabilities** (`32` moderate, `8` high, `5` critical). Zero blanket `npm audit fix` run.

---

## 2. Phase H-02 Implementation Plan

1. Replace `bcryptjs` with native **`bcrypt`** (keeping cost factor `10` and full `$2a$`/`$2b$` compatibility), verify `node:20-alpine` Docker build, and benchmark `5/10/20/50` concurrent logins at `UV_THREADPOOL_SIZE=4` and `UV_THREADPOOL_SIZE=8`.
2. Implement atomic, zero-dependency Redis rate-limit store (`backend/middleware/redisRateLimitStore.js`) with Lua `INCR`/`PEXPIRE` and local fallback on runtime Redis failure.
3. Layer login rate limiting:
   - `loginIpLimiter` (`60 / 15m` per IP, shared via Redis — friendly to shared office/hostel NAT while blocking spray attacks).
   - `loginAccountLimiter` (`5` **failed** attempts per `15m` per HMAC-SHA256-keyed normalized email/phone, `skipSuccessfulRequests: true`, shared via Redis — zero raw PII in Redis keys!).
   - Share `passwordResetRequestLimiter` (`10 / 15m`) and `passwordResetConfirmLimiter` (`10 / 15m`) across nodes via Redis.
4. Author reusable `loadtest/k6/sustained_100vu.js` (with realistic think times + **full 10-minute steady-state hold at 100 VUs**) and `loadtest/k6/auth_burst.js`, while running a continuous sidecar sampler (Docker stats, Redis `INFO`, MongoDB `serverStatus`, **100 persistent real Socket.IO clients**).
5. Verify financial invariants across all `1,000` loans, tear down cleanly, run full backend/mobile/frontend regressions, and generate all 13 reports.

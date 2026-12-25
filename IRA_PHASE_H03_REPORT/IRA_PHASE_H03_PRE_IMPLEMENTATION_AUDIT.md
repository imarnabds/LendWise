# IRA Phase H-03 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Pre-H-03 Working Tree Entries:** `148` modified/untracked entries (all preserved; checkpoint created at `scratch/pre_phase_h03_backup/` with `branch.txt`, `head.txt`, `git_status.txt`, `timestamp.txt`, `backend_package.json`, and `backend_package-lock.json`).

---

## 1. Fresh Pre-Remediation Audit Baseline

Executed with `npm audit --json`, `npm audit --omit=dev --json`, and `npm ls --depth=0 --json` inside `<workspace>\backend`:

| Scope | Info | Low | Moderate | High | Critical | Total |
|---|---:|---:|---:|---:|---:|---:|
| **Production (`--omit=dev`)** | 0 | 0 | 15 | 7 | 4 | **26** |
| **All (incl. `devDependencies`)** | 0 | 0 | 32 | 8 | 5 | **45** |

Raw JSON captures saved to:
- `scratch/h03_audit/audit_prod_before.json`
- `scratch/h03_audit/audit_all_before.json`
- `scratch/h03_audit/ls_depth0_before.json`

### Key Difference vs H-02 Snapshot
- Fresh audit explicitly surfaced **`websocket-driver@0.7.5`** (**critical**, transitive via `firebase-admin → @firebase/database-compat → @firebase/database → faye-websocket`), **`ws@8.21.3`** (**high**), **`socket.io-adapter@2.5.8`** (**high**), **`semver@7.7.4`** (**moderate**), **`uuid@9.0.1`** (**moderate**), **`teeny-request@9.0.0`** (**moderate**), and dev-only **`engine.io-client@6.6.6`** (**high**).

---

## 2. `bcryptjs` Usage Discovery

Repository-wide scan across all `backend/**/*.js` (excluding `node_modules`) found exactly **2** imports:

1. `backend/tests/phaseH01Scaling.test.js:8` — generates legacy `$2b$` and `$2a$` fixture hashes to verify native `bcrypt` backward compatibility.
2. `backend/reset_pass.js:3` — standalone one-off developer script (zero imports anywhere in the application; note it also contains a latent double-hashing bug because it calls `bcrypt.hashSync(...)` before `lender.save()`, which re-hashes via `User.js`'s `pre('save')` hook).

**Zero production runtime modules import `bcryptjs`.**

---

## 3. Selective Remediation Plan (Small, Verified Groups)

1. **Group 1 — Database:** `mongoose` `9.9.5` → `9.13.6` (pulls `mongodb` `7.5.0` → `~7.9`). Run DB/loan/payment/concurrency/transaction tests.
2. **Group 2 — Express HTTP Stack:** `morgan` `1.12.0` → `1.12.1`; update `proxy-addr` (`2.0.7` → `2.0.8`), `body-parser` (`2.3.0` → `2.4.0`), `qs` (`6.16.0` → `6.17.2`). Run security/auth/rate-limit tests.
3. **Group 3 — Socket.IO / Realtime:** `socket.io` `4.8.3` → `4.8.4`, `socket.io-client` `4.8.3` → `4.8.4`; update `engine.io` (`6.6.13`), `ws` (`8.23.4`). Run socket/session-revocation tests.
4. **Group 4 — Email & Compatible Transitives:** `nodemailer` `10.0.16` → `10.6.10`; update `websocket-driver` (`0.8.3`), `@fastify/busboy` (`3.2.7`), `@grpc/grpc-js` (`1.14.7`), `fast-xml-parser` (`5.12.1`), `semver` (`7.8.6`), `brace-expansion` (`1.1.22`), and dev-only `cross-spawn` (`7.1.2`). Run full suite.
5. **Group 5 — Remove `bcryptjs`:** Replace generated fixture in `phaseH01Scaling.test.js` with static known `$2b$10$` / `$2a$10$` hashes, update `reset_pass.js` to stop importing `bcryptjs`, and remove `bcryptjs` from `backend/package.json`.
6. **Hold (No Major Upgrade / No Downgrade):**
   - `firebase-admin@13.10.0` (evaluate `@14.7.0` separately; no Firestore/Storage/RTDB used).
   - `swagger-jsdoc@6.2.8` (do **not** downgrade to `1.2.1`).
   - `jest@29.7.0` (do **not** downgrade to `19.0.2`).
7. **Redis Rate-Limit Store Resilience:** Make fallback degraded-mode observable (structured warning + state/counter getter, zero PII) and add comprehensive automated failure-injection Jest suite.

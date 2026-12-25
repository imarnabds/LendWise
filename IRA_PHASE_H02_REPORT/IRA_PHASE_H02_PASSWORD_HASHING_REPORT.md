# IRA Phase H-02 — Password Hashing Migration Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-01 — Replace CPU-bound pure-JS `bcryptjs` with native `bcrypt`  
**Status:** **COMPLETE & VERIFIED**

---

## 1. Root Cause & Objective

In Phase H-01, the login burst benchmark revealed that `bcryptjs@3.0.3` executes Blowfish key expansion and hashing synchronously on the JavaScript main thread even when using its asynchronous API (`genSalt` / `hash` / `compare`), driving event-loop utilization (ELU) to `1.000` and stalling health probes during login bursts.

Objective: move password hashing and verification off the JavaScript event loop onto Node.js libuv worker threads via native `bcrypt`, while keeping **100% compatibility** with existing `$2a$` / `$2b$` password hashes, cost factor `10`, and zero forced password resets.

---

## 2. Changes Applied

| File | Change |
|---|---|
| [`backend/package.json`](file:///<workspace>/backend/package.json) | Added native `bcrypt@^6.0.0` (`dependencies`). |
| [`backend/models/User.js`](file:///<workspace>/backend/models/User.js) | Replaced `require('bcryptjs')` with `require('bcrypt')` in `pre('save')` (`bcrypt.genSalt(10)` + `bcrypt.hash`) and `comparePassword()` (`bcrypt.compare`). |
| [`docker-compose.loadtest.yml`](file:///<workspace>/docker-compose.loadtest.yml) | Set `UV_THREADPOOL_SIZE: "8"` on `backend-a` and `backend-b`. |
| [`backend/tests/phaseH01Scaling.test.js`](file:///<workspace>/backend/tests/phaseH01Scaling.test.js) | Verified native `bcrypt` compares both legacy `$2b$` and `$2a$` hashes produced by `bcryptjs` accurately. |

> [!NOTE]
> `bcryptjs@^3.0.3` remains in [`backend/package.json`](file:///<workspace>/backend/package.json) `dependencies` because [`phaseH01Scaling.test.js`](file:///<workspace>/backend/tests/phaseH01Scaling.test.js) imports it to generate legacy fixture hashes. Moving it to `devDependencies` (or replacing it with static fixture hashes and removing it) is documented in `IRA_PHASE_H02_REMAINING_ISSUES.md`.

---

## 3. Alpine Docker Build Compatibility (`node:20-alpine`)

- `backend/Dockerfile` uses `node:20-alpine` (musl libc) with **no** `python3`, `make`, or `g++` installed.
- `bcrypt@6.0.0` ships prebuilt N-API binaries compatible with Alpine musl, so `docker compose -f docker-compose.loadtest.yml build` succeeded cleanly **without** adding any native compiler toolchain to the production image.
- Both `ira-lt-backend-a` and `ira-lt-backend-b` started healthy and served live logins against the synthetic database.

---

## 4. Compatibility Verification

- **New password hashing (`$2b$10$`):** Verified via `User.save()` in `phaseH01Scaling.test.js` and live seeded accounts (`25` lenders, `100` borrowers).
- **Legacy `bcryptjs` `$2b$` hash comparison:** Verified in `phaseH01Scaling.test.js` (correct password returns `true`, wrong password returns `false`).
- **Legacy `$2a$` hash comparison:** Verified in `phaseH01Scaling.test.js` (`$2b$` prefix replaced with `$2a$`, returns `true`).
- **Cost factor:** Preserved at `10` — no mass rehash of existing User documents was performed, and no existing user is required to reset their password.
- **Session-version revocation:** Unchanged (`tokenVersion` increment on password change/reset remains intact; verified in full Jest regression).
- **Outdated cost-factor strategy:** All IRA accounts created with `User.js` use cost `10`. If future policy raises the cost factor (e.g., to `12`), a progressive rehash-on-successful-login check using `bcrypt.getRounds(hash)` can upgrade hashes transparently without a batch migration.

---

## 5. Summary

Switching from pure-JS `bcryptjs` to native `bcrypt@6.0.0` preserves full hash and security compatibility, keeps `node:20-alpine` builds clean without extra build dependencies, and eliminates main-thread event-loop stalls during concurrent authentication (quantified in [`IRA_PHASE_H02_EVENT_LOOP_PERFORMANCE_REPORT.md`](file:///<workspace>/IRA_PHASE_H02_REPORT/IRA_PHASE_H02_EVENT_LOOP_PERFORMANCE_REPORT.md)).

# IRA — Phase H-08 Final Regression Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Host Node.js Runtime:** `v24.18.0`  
**Overall Automated Regression Result:** **PASS (`100%` — freshly executed in H-08)**

---

## 1. Fresh Phase H-08 Execution Results

| Suite | Exact Command | Suites | Tests / Modules | Duration | Status |
|---|---|---:|---:|---:|:---:|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`23 / 23`** | **`266 / 266` PASS** | **`49.74 s`** | **PASS** |
| **Mobile Jest** | `npx.cmd jest` | **`7 / 7`** | **`29 / 29` PASS** | **`6.623 s`** | **PASS** |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | — | **`3,054` modules, `0` errors** | **`12.97 s`** | **PASS** |
| **Backup Crypto CLI** | `node infra/scripts/backup_crypto.js` (12 checks) | — | **`12 / 12` PASS** | `< 2 s` | **PASS** |
| **Content Secret Scan** | `node scratch/h08_secret_scan.js` (`407` files) | — | **`0` prod secrets, `2` test-only flags** | `< 3 s` | **PASS** |

## 2. Notable Output Warnings

- Jest emitted the standard `--forceExit` reminder (`Have you considered using --detectOpenHandles...`) — unchanged from prior phases.
- `dotenv@17.3.1` loaded test `.env` variables across backend suites without printing any secret values.
- Frontend `vite build` completed with `0` TypeScript or bundler errors.

## 3. Not Executed / Blocked in H-08

- All Docker-dependent acceptance checks (`mongodump`/restore container cycle, `ha-redis-ratelimit` container kill, `promtool check config`, live replica-set primary election re-test): **Blocked** (Docker Desktop Linux engine unavailable).
- Live user-signed Firebase ID token, dedicated transactional SMTP delivery, cloud provisioning: **Blocked (External Owner Action Required)**.

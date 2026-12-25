# IRA — Phase H-09 Final Regression Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Host Node.js Runtime:** `v24.18.0` | **Docker Engine:** `29.6.2`  
**Overall Automated Regression Result:** **PASS (`100%` — freshly executed in H-09)**

---

## 1. Fresh Phase H-09 Suite Results

| Suite | Exact Command | Suites | Tests / Modules | Duration | Status |
|---|---|---:|---:|---:|:---:|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`24 / 24`** | **`273 / 273` PASS** | **`54.094 s`** | **PASS** |
| **Mobile Jest** | `npx.cmd jest` | **`8 / 8`** | **`33 / 33` PASS** | **`9.083 s`** | **PASS** |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | — | **`3,054` modules, `0` errors** | **`10.93 s`** | **PASS** |
| **Content Secret Scan** | `node scratch/h08_secret_scan.js` | — | **`420` scanned, `0` `.env`, `0` hits** (`41` binary/large skipped) | `< 3 s` | **PASS** |
| **Docker 8A (GCM Backup/Restore)** | `node scratch/h09_docker_acceptance.js all` | — | `PASS` (index + balance parity, tamper cleanup) | `~12 s` | **PASS** |
| **Docker 8B (Dedicated Redis Outage)** | `node scratch/h09_docker_acceptance.js redis` | — | `PASS` (`noeviction`, fallback, auto-recovery) | `~6 s` | **PASS** |
| **Docker 8C (promtool + nginx relay)** | `promtool check config/rules` + `nginx -t` | — | `PASS` (config valid, 8 rules, relay syntax ok) | `~10 s` | **PASS** |

## 2. Warnings & Skipped / Not-Run Notes

- Standard Jest `--forceExit` reminder displayed (unchanged).
- `dotenv@17.3.1` loaded test `.env` without printing secret values.
- `skipped`: `0` Jest tests skipped; `41` binary/lock/large files skipped by content secret scan.
- `Not Tested Freshly in H-09`: Live 3-node MongoDB primary election (H-06 evidence), interactive React Native screen-render E2E test, and external staging checks (Firebase live token, transactional SMTP, cloud infrastructure).

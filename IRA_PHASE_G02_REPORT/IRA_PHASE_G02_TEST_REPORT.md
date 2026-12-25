# IRA Phase G-02 — Test Report

**Date:** 2026-12-21

---

## 1. Execution Summary

| Check | Exact Command | Result | Evidence |
|---|---|---|---|
| **Docker `mongo:8.0` Replica Set Startup** | `docker compose -f docker-compose.replica-set.yml up -d --wait` | **PASS** | `ira-rs-dev-mongo Healthy` (`13 s`) |
| **Live RS ACID + `mongodump`/`mongorestore` Drill** | `node scratch/g02_docker_rs_and_backup_verify.js` | **PASS** | `8.0.40`, `ira-rs0`, `supportsTransactions: true`, commit & abort PASS; dump `135 ms`, restore `538 ms`, `5/5` collections & indexes match, financial & ref checks PASS |
| **Hardened Migration Safety Suite (12/12)** | `phaseG02IndexMigration.test.js` (inside full Jest run) | **PASS** | All 12 safety scenarios PASS |
| **Full Backend Jest Suite (Single Execution)** | `Set-Location <workspace>\backend; npx.cmd jest --runInBand --forceExit` | **PASS (`17/17`, `225/225`)** | `40.895 s`, `0` failed, `0` skipped |
| **Mobile Jest Suite** | `Set-Location <workspace>\mobile; npx.cmd jest` | **PASS (`6/6`, `25/25`)** | `5.728 s`, `0` failed, `0` skipped |
| **Frontend TypeScript + Vite Build** | `Set-Location <workspace>\frontend; npm.cmd run build` | **PASS** | `3,053` modules, `9.42 s`, `0` TS errors |
| **`microlend` Read-Only Verification** | `node scratch/g01_readonly_audit.js` | **PASS** | Counts, indexes, `0` duplicates, and `6a9d345a75596161d6701f44` untouched |

---

## 2. Classification Summary

- **Verified through actual database operation:** Docker `mongo:8.0` RS health/primary/hello/commit/abort; real `mongodump --gzip` + `mongorestore --nsFrom --nsTo` (`100.20.1`); read-only `microlend` index/duplicate check; disposable migration script apply/idempotency/conflict/duplicate checks.
- **Verified through automated test:** All 225 backend Jest tests and 25 mobile Jest tests.
- **Source-inspected:** `docker-compose.yml`, all 6 Mongoose model schemas, `g01_safe_index_migration.js`.
- **Approval required:** Production retention/RPO/RTO policy sign-off, 6 legacy index drops, and `6a9d345a75596161d6701f44` ledger discrepancy.

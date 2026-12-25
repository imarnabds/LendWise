# IRA Phase G-01 — Test Report

**Date:** 2026-12-21

---

## 1. Execution Summary

| Check | Exact Command / Script | Result | Details |
|---|---|---|---|
| **Disposable RS ACID Suite (`g01rs`, MongoDB 8.3.4)** | `node scratch/g01_rs_acid_test.js` | **PASS (6/6)** | Raw commit, raw abort, app payment commit (`transactional: true`), app forced mid-tx abort rollback, concurrent overpayment (`1` fulfilled / `4` rejected), `supportsTransactions() === true` |
| **Migration Script Dry-Run** | `node backend/scripts/g01_safe_index_migration.js` | **PASS** | `6` `[OK]`, `2` `[DRY-RUN WOULD CREATE]` (`passwordresettokens`), `0` writes |
| **Migration Script Safety Guard** | `node backend/scripts/g01_safe_index_migration.js --apply` | **PASS (Refused as designed)** | Exit `1`: `REFUSED: --apply is strictly blocked against protected database "microlend".` |
| **Full Backend Jest Suite** | `Set-Location <workspace>\backend; npx.cmd jest --runInBand --forceExit` | **PASS (16/16, 213/213)** | `49.631 s`, `0` failed, `0` skipped |
| **Mobile Jest Suite** | `Set-Location <workspace>\mobile; npx.cmd jest` | **PASS (6/6, 25/25)** | `5.696 s`, `0` failed, `0` skipped |
| **Frontend Build (`tsc -b && vite build`)** | `Set-Location <workspace>\frontend; npm.cmd run build` | **PASS** | `3,053` modules, `11.65 s`, `0` TS errors |
| **`mongodump` / `mongorestore` Drill** | Tool probe | **BLOCKED (Environment)** | Binaries not installed; Docker daemon not running |

---

## 2. Verification Classification Distinction

- **Verified through actual database operation:** G-01 disposable replica-set ACID commit/abort/rollback/concurrency tests; read-only `microlend` topology, index inventory, duplicate preflight, and `6a9d345a75596161d6701f44` forensic check.
- **Verified by automated test:** All 213 backend Jest tests (including standalone `REQUIRE_TRANSACTIONS=true` `503` guard, idempotency, interest model, auth/session revocation, reports, sockets) and 25 mobile Jest tests.
- **Verified through source inspection:** `docker-compose.yml` standalone MongoDB config, all 6 Mongoose model schemas, `db.js`, `reconcile_audit.js`.
- **Environment blocked:** `mongodump`/`mongorestore` live backup/restore verification.
- **Approval required:** Production `passwordresettokens` index creation, legacy 6-index cleanup, and Phase A-04 `₹2,000` discrepancy disposition.

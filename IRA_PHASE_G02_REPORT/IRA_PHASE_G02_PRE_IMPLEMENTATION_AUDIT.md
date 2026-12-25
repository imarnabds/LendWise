# IRA Phase G-02 — Pre-Implementation Audit

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Branch:** `main`  
**HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Working Tree Entries:** `137` modified/untracked entries (all preserved; checkpoint backed up to `scratch/pre_phase_g02_backup/`)

---

## 1. Environment & Tooling Discovery

| Tool / Component | Status | Details |
|---|---|---|
| **Local MongoDB Server** | **Installed** | `C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe` (`v8.3.4`, existing standalone service on port `27017` — **untouched**) |
| **MongoDB Node Driver / Mongoose** | **Installed** | Driver `7.5.0` / Mongoose `9.9.5` |
| **Docker Engine** | **Live & Running** | Server version **`29.6.2`** *(accessible outside sandbox; sandbox blocks named pipe)* |
| **Host `mongodump` / `mongorestore` / `mongosh`** | **NOT installed on host** | Checked `PATH` and standard `Program Files` paths; **available inside official `mongo` Docker images** |
| **Existing `docker-compose.yml`** | **Source-inspected** | Standalone `mongo:7` service (`container_name: lendwise-mongo`, port `27017`, volumes `mongo-data`/`mongo-config`). Will **NOT** be modified. |
| **Existing Migration Script** | **Source-inspected** | [`backend/scripts/g01_safe_index_migration.js`](file:///<workspace>/backend/scripts/g01_safe_index_migration.js) — dry-run default, blocks `microlend` only by name; needs allowlist, `NODE_ENV=production` block, explicit env acknowledgement, and connected-vs-expected DB match verification. |

---

## 2. Phase G-02 Execution Plan

1. **G02-01 (Backup/Restore):** Run real `mongodump --gzip` and `mongorestore --nsFrom --nsTo` using an isolated ephemeral official `mongo` Docker container on synthetic databases `ira_backup_src` → `ira_backup_dst` (never touching `microlend`).
2. **G02-02 (Isolated Replica-Set Compose):** Author `docker-compose.replica-set.yml` (separate project name `ira-rs-dev`, dedicated port `27020`, dedicated volumes `ira-rs-mongo-data`/`ira-rs-mongo-config`, deterministic init, primary healthcheck), start it, verify `hello`, `setName`, `isWritablePrimary`, `supportsTransactions()`, commit, abort, and shut down cleanly.
3. **G02-03 (Harden Migration Script):** Upgrade `g01_safe_index_migration.js` with strict allowlist, `NODE_ENV=production` block, explicit acknowledgement flag, connected-DB verification, duplicate preflight gate, conflict refusal, zero `syncIndexes()`, zero auto-drop — plus automated Jest suite `backend/tests/phaseG02IndexMigration.test.js` covering all 12 safety cases.
4. **G02-04 & G02-05 (Schema/Index Verification & `microlend` Read-Only Check):** Verify all 6 Mongoose model index definitions including `PasswordResetToken` on an isolated DB and confirm `microlend` remains unchanged read-only.
5. **G02-06 (Ledger Status):** Carry forward `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) strictly as `UNRESOLVED — OWNER DECISION REQUIRED`.
6. **G02-07 (Recovery Runbook):** Author practical Windows PowerShell + production DR runbook.
7. **Full Regression:** Single fresh run of backend Jest, mobile Jest, frontend build, and ESLint.

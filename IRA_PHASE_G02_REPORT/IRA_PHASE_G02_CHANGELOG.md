# IRA Phase G-02 — Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`; all prior uncommitted work preserved)

---

## Created Files

| File | Purpose |
|---|---|
| [`docker-compose.replica-set.yml`](file:///<workspace>/docker-compose.replica-set.yml) | Isolated `ira-rs-dev` single-node `mongo:8.0` replica set on `127.0.0.1:27020` with dedicated volumes and deterministic self-initiating healthcheck. |
| [`backend/tests/phaseG02IndexMigration.test.js`](file:///<workspace>/backend/tests/phaseG02IndexMigration.test.js) | 12 automated safety tests for the hardened index migration script. |
| `IRA_PHASE_G02_REPORT/*.md` | All 11 mandatory Phase G-02 deliverable reports. |

## Modified Files

| File | Change Summary |
|---|---|
| [`backend/scripts/g01_safe_index_migration.js`](file:///<workspace>/backend/scripts/g01_safe_index_migration.js) | Hardened with `NODE_ENV=production` block, `--confirm-non-prod`, `--target-db`, `--allowlist`, connected-DB verification, protected DB blocklist (`microlend`, `lendwise`, `admin`, `local`, `config`), `PasswordResetToken` indexes, and exported pure `validateMigrationPolicy()` / `runMigrationOnDb()` helpers. |

## Unchanged Files / Databases

- `docker-compose.yml` (existing standalone MongoDB config untouched).
- All application runtime code (`backend/services/*`, `backend/models/*`, `frontend/*`, `mobile/*`).
- Original `microlend` database (read-only verified).

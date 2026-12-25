# IRA Phase G-01 — Backup & Restore Readiness Report

**Date:** 2026-12-21  
**Workstream:** `G01-05`  
**Status:** **`ENVIRONMENT BLOCKED`** (`mongodump` and `mongorestore` binaries are not installed on this Windows host, and the Docker Desktop daemon is not running)

---

## 1. Existing Backup Mechanisms Inspected

| Mechanism | Source | Current State |
|---|---|---|
| `mongodump` CLI | Host `PATH` & `C:\Program Files\MongoDB` | **NOT_FOUND** |
| `mongorestore` CLI | Host `PATH` & `C:\Program Files\MongoDB` | **NOT_FOUND** |
| `mongosh` CLI | Host `PATH` & `C:\Program Files\MongoDB` | **NOT_FOUND** |
| Docker daemon (`mongo:7` tools) | `docker info` | **Daemon not running** (`docker_engine` pipe missing) |
| Docker volumes | [`docker-compose.yml`](file:///<workspace>/docker-compose.yml) | Named local volumes `mongo-data` & `mongo-config` (no automated dump service or cron) |
| Scheduled backup scripts | Repository root / `backend/scripts/` | **Not implemented** (only manual runbook commands in `README.md`) |
| Encryption / retention config | Repository | **Not implemented** |

*(No dump/restore cycle was fabricated or claimed as verified.)*

---

## 2. Ready-to-Execute Operational Procedure (Once MongoDB Database Tools Are Installed)

1. Install **MongoDB Database Tools** (`mongodump`, `mongorestore`) or start Docker Desktop / use MongoDB Atlas automated backups.
2. **Disposable Verification Cycle (Never point at live `microlend` first):**
   ```powershell
   # 1. Seed synthetic disposable database `ira_backup_src`
   # 2. Dump
   mongodump --uri="mongodb://127.0.0.1:27017/ira_backup_src" --out="<temp_dir>" --gzip
   # 3. Restore to a DIFFERENT disposable database `ira_backup_dst`
   mongorestore --uri="mongodb://127.0.0.1:27017/ira_backup_dst" --nsFrom="ira_backup_src.*" --nsTo="ira_backup_dst.*" "<temp_dir>\ira_backup_src" --gzip
   # 4. Verify collection counts, document sums, indexes, and elapsed duration
   # 5. Drop ONLY `ira_backup_src` and `ira_backup_dst`, and delete `<temp_dir>`
   ```
3. **Production Backup Best Practices:**
   - Encrypt backups at rest (AES-256 / cloud KMS) and restrict storage IAM access.
   - Retain daily backups for at least 30 days (point-in-time recovery on Atlas M10+ recommended).
   - Run automated restore drills monthly to a disposable staging database and verify with `node backend/reconcile_audit.js`.
   - Note: `README.md` backup examples still reference legacy `/lendwise` DB name; update when finalizing production deployment docs.

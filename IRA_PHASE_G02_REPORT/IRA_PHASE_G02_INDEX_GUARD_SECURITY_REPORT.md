# IRA Phase G-02 — Index Migration Guard Security Report

**Date:** 2026-12-21  
**Workstream:** `G02-03`  
**Script:** [`backend/scripts/g01_safe_index_migration.js`](file:///<workspace>/backend/scripts/g01_safe_index_migration.js)  
**Test Suite:** [`backend/tests/phaseG02IndexMigration.test.js`](file:///<workspace>/backend/tests/phaseG02IndexMigration.test.js) (**12/12 PASS**)

---

## 1. Hardened Safety Gates

1. **Dry-run default:** Zero writes unless `--apply` is explicitly supplied.
2. **Production hard block:** Refuses `--apply` when `NODE_ENV=production`.
3. **Explicit non-production acknowledgement:** Requires `--confirm-non-prod`.
4. **Protected DB blocklist:** Hard-refuses `microlend`, `lendwise`, `admin`, `local`, `config` even if placed in allowlist.
5. **Explicit target & allowlist match:** Requires both `--target-db=<name>` AND `--allowlist=<db1,db2>`; refuses missing allowlist, unapproved targets, and any mismatch between expected target and actual `db.databaseName`.
6. **Duplicate preflight gate:** Refuses unique index creation if duplicate groups exist.
7. **Conflict refusal:** Refuses to alter, replace, or drop conflicting index definitions.
8. **Zero destructive APIs:** Static test verifies executable code NEVER calls `.syncIndexes()`, `.dropIndex()`, or `.dropIndexes()`.
9. **PasswordResetToken coverage:** Includes `tokenHash_1`, `expiresAt_1`, and `userId_1`.

---

## 2. Automated Verification (`phaseG02IndexMigration.test.js` — 12/12 PASS)

1. Default dry-run (`0` writes) — **PASS**
2. `microlend` apply rejection — **PASS**
3. `NODE_ENV=production` apply rejection — **PASS**
4. Missing/empty allowlist rejection — **PASS**
5. Unapproved target rejection — **PASS**
6. Connected DB mismatch / missing DB / missing `--confirm-non-prod` rejection — **PASS**
7. Duplicate preflight blocks unique index creation — **PASS**
8. Conflicting index definition preserved & flagged `CONFLICT` — **PASS**
9. Approved disposable dry-run performs `0` writes — **PASS**
10. Approved disposable `--apply` creates all target indexes (incl. `passwordresettokens`) and is idempotent on repeat run — **PASS**
11. Unrelated existing index (`legacy_custom_idx`) never dropped — **PASS**
12. Static code check confirms zero `syncIndexes()` or `dropIndex(es)()` calls — **PASS**

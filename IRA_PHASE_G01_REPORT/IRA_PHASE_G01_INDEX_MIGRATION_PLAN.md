# IRA Phase G-01 — Non-Destructive Production Index Migration Plan

**Date:** 2026-12-21  
**Workstream:** `G01-03`  
**Script:** [`backend/scripts/g01_safe_index_migration.js`](file:///<workspace>/backend/scripts/g01_safe_index_migration.js) (**dry-run default; hard-refuses `--apply` against `microlend`**)  
**Status:** **Implemented (dry-run verified) — Apply NOT executed (Approval Required)**

---

## 1. Index Classification

| Category | Indexes | Action |
|---|---|---|
| **Already Present & Valid on `microlend`** | `users.{phone_1, email_1, firebaseUid_1}`, `payments.lenderId_1_idempotencyKey_1`, `borrowerinvites.{expiresAt_1, tokenHash_1}` | No change required |
| **Safe Additive Missing Indexes** | `passwordresettokens.expiresAt_1` (TTL 0), `passwordresettokens.tokenHash_1` (unique) | Created automatically on first password-reset write or via approved additive script |
| **Requires Duplicate Remediation** | None (`0` duplicates across all 6 constraints on `microlend`) | Preflight gate kept in script |
| **Conflicting Definitions** | None | Script aborts rather than replacing |
| **Legacy Index Removal (Approval Required)** | `loans.{lender_1_status_1_createdAt_-1, lender_1_deletedAt_-1, lender_1_borrowerName_1}`, `payments.{lender_1_paymentDate_-1, loan_1_paymentDate_-1, lender_1_status_1_paymentDate_-1}` | Separate future owner-approved `dropIndex` step after backup |

---

## 2. Dry-Run Verification Output (Against `microlend`)

```text
Target database: microlend
Mode: DRY-RUN (no writes)
[OK] users.phone_1 already matches target definition.
[OK] users.email_1 already matches target definition.
[OK] users.firebaseUid_1 already matches target definition.
[OK] payments.lenderId_1_idempotencyKey_1 already matches target definition.
[OK] borrowerinvites.expiresAt_1 already matches target definition.
[OK] borrowerinvites.tokenHash_1 already matches target definition.
[DRY-RUN WOULD CREATE] passwordresettokens.expiresAt_1 key={"expiresAt":1} options={"expireAfterSeconds":0}
[DRY-RUN WOULD CREATE] passwordresettokens.tokenHash_1 key={"tokenHash":1} options={"unique":true}
```

### Hard Safety Guard Verification
Running `node scripts/g01_safe_index_migration.js --apply` against `microlend` exited with code `1` and printed:
```text
REFUSED: --apply is strictly blocked against protected database "microlend".
```

---

## 3. Recommended Production Rollout Sequence (When Approved)

1. Take a verified `mongodump --gzip` backup of the target database.
2. Confirm no active `syncIndexes()` is triggered manually.
3. Run `node scripts/g01_safe_index_migration.js` in dry-run mode against staging/target DB and review every `[OK]`, `[DRY-RUN WOULD CREATE]`, `[CONFLICT]`, and `[BLOCKED]` line.
4. For any non-protected target database, execute `--apply` during a low-traffic window; MongoDB 4.2+/8.x builds indexes non-blockingly using the optimized hybrid build.
5. Verify index creation and run `reconcile_audit.js`.
6. **Rollback:** Newly added additive indexes can be dropped individually via `db.<collection>.dropIndex('<name>')` without affecting documents or legacy indexes. Never run `syncIndexes()`.

# IRA Phase G-01 — Remaining Issues & Open Approvals

**Date:** 2026-12-21

---

## 1. Phase G-01 Blocked / Approval-Required Items

| ID | Status | Description | Action Required |
|---|---|---|---|
| **G01-BLK-1** | **Environment Blocked** | `mongodump`, `mongorestore`, and `mongosh` are not installed on this Windows host, and Docker Desktop daemon is not running. | Install MongoDB Database Tools (or use Atlas backups / running Docker) and execute one disposable backup/restore drill before production launch. |
| **G01-APR-1** | **Approval Required (`UNRESOLVED`)** | Historical loan `6a9d345a75596161d6701f44` (`principalAmount: 10000`, `amountPaid: 2000`, `remainingBalance: 9200`, `emi: 0`, `createdAt === updatedAt`, `0` linked payments). Strong circumstantial evidence of direct/seed insert, but unproven without `2026-09-06` audit/payment receipts. | Owner chooses Option A (archive/remove), B (annotated verified payment), or C (reset balance with audit entry). |
| **G01-APR-2** | **Approval Required** | 6 legacy/unused indexes on `microlend` (`loans.lender_*` ×3, `payments.{lender,loan}_*` ×3). | Drop individually via approved maintenance command after backup. |
| **G01-APR-3** | **Informational / Future** | `passwordresettokens` collection & its 2 indexes (`expiresAt_1`, `tokenHash_1`) do not exist yet on `microlend`. | Created cleanly via `g01_safe_index_migration.js --apply` on approved non-protected target DBs (or automatically on first password-reset write). |
| **G01-INFRA-1** | **Configuration Note** | `docker-compose.yml` configures `mongodb` (`mongo:7`) in **standalone** mode (no `--replSet`). | Configure a replica set (or managed MongoDB Atlas cluster) before enabling `REQUIRE_TRANSACTIONS=true` in production. |
| **G01-DOC-1** | **Documentation Note** | `README.md` `mongodump`/`mongorestore` example still uses legacy `/lendwise` DB name. | Update DB name placeholder when finalizing production deployment runbooks. |

---

## 2. Resolved by Phase G-01

- ~~**A-02 (Live Replica-Set ACID Commit/Abort Verification):**~~ **CLOSED** on disposable MongoDB `8.3.4` single-node replica set `g01rs` (`5/5` real ACID tests + `supportsTransactions()` PASS). *(Note: multi-node HA failover still requires a 3-node replica set / Atlas.)*
- ~~**A-03 (Live `microlend` Unique Index State):**~~ Confirmed read-only that `users.{phone_1, email_1, firebaseUid_1}`, `payments.lenderId_1_idempotencyKey_1`, and `borrowerinvites.{expiresAt_1, tokenHash_1}` already exist on `microlend` with exact partial filters and **`0` duplicate groups**.

---

## 3. Carried Forward (Out of G-01 Scope)

- **F02-ENV-1:** External real-mailbox SMTP verification.
- **F02-ENV-2:** Live native `redis-server` daemon check.
- **F03-LIM-1:** `@socket.io/redis-adapter` for multi-instance socket revocation.
- **F03-LIM-2:** Replace `KEYS` inside `redis.js` `invalidatePattern()` (used for `loans:*` / `dashboard:*`) with `SCAN`.
- **Pre-existing 10 Frontend ESLint errors** (untouched files) and **unreferenced legacy assets** (`logoBase64.ts`, `public/` PNGs).
- **Phase H:** Full 100-concurrent-user `k6` load test & field Core Web Vitals.

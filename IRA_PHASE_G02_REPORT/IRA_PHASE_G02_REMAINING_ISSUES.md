# IRA Phase G-02 — Remaining Issues & Open Approvals

**Date:** 2026-12-21

---

## 1. Closed by Phase G-02

- ~~**`G01-BLK-1` (Backup/Restore Verification):**~~ **CLOSED** via official `mongo:8.0` Docker image (`mongodump`/`mongorestore` `100.20.1`). Real `--gzip` dump (`135 ms`) & namespace-remapped restore (`538 ms`) verified across all 5 collections, indexes, financial sums, and references.
- ~~**Isolated Replica-Set Compose Config:**~~ **CLOSED** via [`docker-compose.replica-set.yml`](file:///<workspace>/docker-compose.replica-set.yml) (live verified healthy, `setName: "ira-rs0"`, commit & abort PASS, cleaned up).
- ~~**Index Migration Safety Gaps:**~~ **CLOSED** with production block, allowlist, connected-DB match check, `--confirm-non-prod`, and 12/12 passing Jest safety tests.

---

## 2. Open / Approval-Required Items

| ID | Status | Description |
|---|---|---|
| **G02-APR-1** | **Approval Required (`UNRESOLVED`)** | Historical loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy, `0` linked payments, `emi: 0`). Requires external receipt or owner confirmation of synthetic seed origin. |
| **G02-APR-2** | **Approval Required** | 6 legacy/unused indexes on `microlend` (`loans.lender_*` ×3, `payments.{lender,loan}_*` ×3). |
| **G02-APR-3** | **Proposal (Approval Required)** | Production backup encryption, KMS key rotation, retention (`30d/12w/12m`), and RPO/RTO policy sign-off. |
| **G02-INFRA-1** | **Production Architecture** | Production requires a **3-member replica set or managed MongoDB Atlas** (not the single-node dev/staging `docker-compose.replica-set.yml` or standalone `docker-compose.yml`). |
| **G02-ENV-1** | **Minor Host Note** | `mongodump`, `mongorestore`, and `mongosh` are not installed natively on the Windows host (accessible cleanly via official `mongo:8.0` Docker container). |
| **F02-ENV-1 / F02-ENV-2** | **Environment Blocked** | External real-mailbox SMTP check & native `redis-server` daemon check. |
| **F03-LIM-1 / F03-LIM-2** | **Deferred Scaling** | `@socket.io/redis-adapter` for multi-instance socket revocation & replacing `KEYS` in `redis.js` `invalidatePattern()` (used by `loans:*`/`dashboard:*`) with `SCAN`. |
| **Pre-existing** | **Out of Scope** | 10 pre-existing frontend ESLint errors in untouched files, unreferenced legacy assets (`logoBase64.ts`, `public/` PNGs), `README.md` `/lendwise` example URI, and Phase H 100-user `k6` load testing. |

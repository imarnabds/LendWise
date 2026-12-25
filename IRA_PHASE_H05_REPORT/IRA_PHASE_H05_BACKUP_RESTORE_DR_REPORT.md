# IRA Phase H-05 — Backup, Restore & Disaster Recovery Report

**Date:** 2026-12-22  
**Scope:** Live backup & restore drill executed against the isolated **3-node authenticated MongoDB 8.0 replica set (`ira-ha-rs0`)**.  
**Safety:** Zero access to original `microlend` DB. No claim is made that production customer data has been backed up.

---

## 1. Live 3-Node Authenticated DR Drill (`scratch/h05_ha_tests.js test-dr`)

| Metric | Measured Value |
|---|---|
| Source DB | `ira_ha_test` (3-node keyfile-authenticated `ira-ha-rs0`, primary `ira-ha-mongo-1`) |
| Restore Target | Disposable `ira_ha_restore_test` (dropped immediately after verification) |
| Command | `mongodump --archive=... --gzip` → `mongorestore --archive=... --gzip --drop --nsFrom=ira_ha_test.* --nsTo=ira_ha_restore_test.*` |
| **Dump Time** | **`219 ms`** |
| **Compressed Archive Size** | **`42,954 bytes`** (~`42 KB` for 125 users, 500 loans, 2,000 payments) |
| **Restore Time** | **`834 ms`** |
| **Total Drill Time (Dump + Restore)** | **`1.05 s`** |

### Parity Verification

| Check | Source (`ira_ha_test`) | Restored (`ira_ha_restore_test`) | Match? |
|---|---:|---:|---|
| `users` count / indexes | `125` / `4` | `125` / `4` | **EXACT** |
| `loans` count / indexes | `500` / `5` | `500` / `5` | **EXACT** |
| `payments` count / indexes | `2,000` / `6` | `2,000` / `6` | **EXACT** |
| Completed Payments Sum | **`₹2,000,000`** | **`₹2,000,000`** | **EXACT** |
| Loans `amountPaid` Sum | **`₹2,000,000`** | **`₹2,000,000`** | **EXACT** |

---

## 2. Production Backup & DR Strategy (Proposed — Requires Owner Approval)

| Policy Item | Recommended Target *(PROPOSAL)* |
|---|---|
| **RPO (Recovery Point Objective)** | `<= 5 minutes` (Atlas continuous PITR) or `<= 1 hour` (self-managed oplog shipping / cron dumps) |
| **RTO (Recovery Time Objective)** | `<= 30 minutes` (managed Atlas restore + cutover) or `<= 2 hours` (self-managed cluster rebuild) |
| **Schedule** | Continuous PITR + daily full snapshot + weekly verified restore drill into disposable env |
| **Encryption** | AES-256 at rest (cloud KMS / GPG-encrypted offsite archive) + TLS 1.2+ in transit |
| **Retention** | 30 days daily, 12 weeks weekly, 12 months monthly (immutable/WORM bucket lock where feasible) |
| **Access Control** | Separate IAM backup role (least privilege, MFA required for deletion, zero app-server delete perms) |
| **Integrity Verification** | SHA-256 checksum recorded alongside archive + automated monthly restore count/ledger check |
| **Alerting** | Alert on missed backup >26 h, failed checksum, or failed automated restore drill |

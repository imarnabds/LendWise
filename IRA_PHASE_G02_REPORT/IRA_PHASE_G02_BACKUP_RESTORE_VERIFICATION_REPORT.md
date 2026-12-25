# IRA Phase G-02 — Backup & Restore Verification Report

**Date:** 2026-12-21  
**Workstream:** `G02-01`  
**Status:** **`VERIFIED THROUGH ACTUAL DATABASE OPERATION (PASS)`** *(via official `mongo:8.0` Docker image containing Database Tools `100.20.1`)*  
**Original `microlend` Database:** **Untouched** (zero dumps/restores/writes against `microlend`)

---

## 1. Tool Availability

| Tool | Host OS | Official `mongo:8.0` Docker Container |
|---|---|---|
| `mongodump` | NOT_FOUND on host | **`100.20.1`** (verified) |
| `mongorestore` | NOT_FOUND on host | **`100.20.1`** (verified) |
| `mongosh` | NOT_FOUND on host | Present & verified |
| Docker Engine | Running (`29.6.2`) | Used with isolated project `ira-rs-dev` |

---

## 2. Live Disposable Backup/Restore Drill Results

- **Source DB:** `ira_backup_src`
- **Target DB:** `ira_backup_dst` (namespace-remapped via `--nsFrom=ira_backup_src.* --nsTo=ira_backup_dst.*`)
- **Backup Format:** `mongodump --gzip`
- **Dump Duration:** **`135 ms`**
- **Restore Duration:** **`538 ms`**

### Verified `.bson.gz` & `.metadata.json.gz` Artifacts
- `users.bson.gz` (`435 B`) + `users.metadata.json.gz` (`243 B`)
- `loans.bson.gz` (`379 B`) + `loans.metadata.json.gz` (`238 B`)
- `payments.bson.gz` (`361 B`) + `payments.metadata.json.gz` (`291 B`)
- `borrowerinvites.bson.gz` (`135 B`) + `borrowerinvites.metadata.json.gz` (`227 B`)
- `passwordresettokens.bson.gz` (`121 B`) + `passwordresettokens.metadata.json.gz` (`229 B`)
- `prelude.json.gz` (`76 B`)

### Collection Count & Index Parity Verification
| Collection | Source Count | Restored Count | Match | Indexes (Src/Dst) | Match |
|---|---:|---:|---|---:|---|
| `users` | `2` | `2` | **PASS** | `4 / 4` (`_id_`, `email_1`, `firebaseUid_1`, `phone_1`) | **PASS** |
| `loans` | `1` | `1` | **PASS** | `5 / 5` | **PASS** |
| `payments` | `2` | `2` | **PASS** | `6 / 6` (incl. `lenderId_1_idempotencyKey_1`) | **PASS** |
| `borrowerinvites` | `1` | `1` | **PASS** | `4 / 4` (incl. `tokenHash_1`, `expiresAt_1`) | **PASS** |
| `passwordresettokens` | `1` | `1` | **PASS** | `4 / 4` (incl. `tokenHash_1`, `expiresAt_1`) | **PASS** |

### Financial & Relationship Integrity Check (Post-Restore)
- `principalAmount`: `50000`, `totalPayable`: `56000`, `amountPaid`: `10000`, `remainingBalance`: `46000`
- `completedPaymentsSum`: `10000` (matches `amountPaid`) | `processingPaymentsSum`: `5000` (correctly excluded from `amountPaid`)
- `idempotencyKeyPreserved`: **`true`** (`syn-idem-001`)
- `invariantHolds`: **`true`** (`56000 - 10000 === 46000`)
- `lenderRefValid`: **`true`**, `borrowerRefValid`: **`true`**, `paymentLoanRefValid`: **`true`**

### Cleanup Confirmation
- Dropped `ira_backup_src` and `ira_backup_dst`.
- Deleted `/tmp/ira_g02_dump` inside container.
- Removed `ira-rs-dev` container, network, and dedicated volumes cleanly.

---

## 3. Production Encryption, Retention & RPO/RTO Proposals (Owner Approval Required)

| Control | Proposed Policy *(Not Yet Implemented — Proposal Only)* |
|---|---|
| Encryption at rest | AES-256 / cloud KMS-managed bucket encryption (SSE-KMS) |
| Key management | Cloud KMS / Secrets Manager with annual rotation; never in Git or CLI flags |
| Access control | Least-privilege IAM; write-once (object lock) backup bucket; audit logging |
| Retention | Daily snapshots `30 days`, weekly `12 weeks`, monthly `12 months` |
| Integrity checks | SHA-256 manifest + automated `--gzip` restore drill monthly to disposable staging DB |
| Proposed RPO | `<= 24 hours` (self-hosted daily dump) or `<= 5 minutes` (Atlas continuous backup) — *awaiting owner sign-off* |
| Proposed RTO | `<= 2 hours` (self-hosted) or `<= 30 minutes` (Atlas PITR) — *awaiting owner sign-off* |
| Failure alerts | Webhook/email alert on missed backup, non-zero exit code, or failed checksum |

# IRA Phase H-06 — Backup Encryption, Integrity & DR Security Report

**Date:** 2026-12-22  
**Script Created:** [`infra/scripts/backup_encrypt_verify.sh`](file:///<workspace>/infra/scripts/backup_encrypt_verify.sh)  
**Safety:** Tested strictly with disposable generated keys and synthetic archives. **No production backup, PITR, or offsite retention is claimed active until provisioned.**

---

## 1. Encryption, Checksum & Tamper-Detection Drill Results

Executed inside an ephemeral `alpine:latest` container with OpenSSL + GNU `coreutils`:

| Step | Result | Output |
|---|---|---|
| Create gzip synthetic archive (`test.archive.gz`) | **PASS** | — |
| Encrypt with **AES-256-CBC + PBKDF2 + random salt** (`openssl enc`) | **PASS** | `test.archive.gz.enc` |
| Generate & verify **SHA-256 checksum** (`sha256sum -c`) | **PASS** | `/bk/test.archive.gz.enc: OK` |
| Decrypt & byte-for-byte compare (`cmp`) | **PASS** | Exact match |
| **Tamper simulation** (append 1 byte `X` to `.enc`) | **PASS** | `sha256sum: WARNING: 1 computed checksum did NOT match` → **`TAMPER_DETECTED_OK`** |
| Cleanup temporary artifacts | **PASS** | `rm -f /bk/*` |

*(Combined with H-05's live 3-node authenticated `mongodump --gzip` / `mongorestore` drill: `219 ms` dump, `834 ms` restore, exact `users 125`, `loans 500`, `payments 2,000`, index, and `₹2,000,000` ledger parity.)*

---

## 2. Proposed Production Backup & DR Targets *(FOR OWNER APPROVAL — NOT YET APPROVED)*

| Architecture | Proposed RPO | Proposed RTO | Recommended Mechanism |
|---|---|---|---|
| **MongoDB Atlas M10+** *(Recommended)* | **`<= 5 minutes`** | **`<= 30 minutes`** | Cloud continuous PITR + encrypted daily snapshots + automated weekly restore verification |
| Self-Managed 3-Node RS *(Alternative)* | `<= 1 hour` | `<= 2 hours` | Hourly oplog / daily `backup_encrypt_verify.sh` → KMS-encrypted S3/R2 bucket with Object Lock (WORM) |

## 3. Offsite Architecture, Retention & Alerting

- **Retention policy:** 30 daily, 12 weekly, 12 monthly encrypted archives (implemented as `RETENTION_DAYS` local prune + cloud lifecycle rule offsite).
- **Least-privilege access:** App servers have zero backup-delete rights; backup decryption keys live in KMS/secrets manager separate from database host.
- **Alert hook:** Emit `ira_backup_last_success_timestamp_seconds` on successful checksum verification; Prometheus rule `IRABackupMissed` fires critical if `>26 h` elapsed (`>93600 s`).

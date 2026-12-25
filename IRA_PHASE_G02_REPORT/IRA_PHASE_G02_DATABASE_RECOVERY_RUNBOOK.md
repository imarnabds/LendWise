# IRA Phase G-02 — Database Backup & Recovery Runbook

**Date:** 2026-12-21  
**Workstream:** `G02-07`  
**Audience:** Local development operators and production SRE/database administrators.  
*(Use environment variables or a secret manager for credentials — NEVER paste credentials directly on the command line or into Git.)*

---

## 1. Local Development — Disposable Replica Set & Backup Drill (Windows PowerShell)

### Start Isolated Replica Set (`127.0.0.1:27020`)
```powershell
docker compose -f docker-compose.replica-set.yml up -d --wait
```
Host URI (disposable DB):
```text
mongodb://127.0.0.1:27020/ira_rs_dev?replicaSet=ira-rs0&directConnection=true
```

### Backup a Disposable Database (Inside `ira-rs-dev-mongo`)
```powershell
docker exec ira-rs-dev-mongo mongodump `
  --uri="mongodb://127.0.0.1:27017/<SOURCE_DISPOSABLE_DB>" `
  --out="/tmp/ira_backup" `
  --gzip
```

### Restore Into a Different Disposable Database (Namespace Remapping)
```powershell
docker exec ira-rs-dev-mongo mongorestore `
  --uri="mongodb://127.0.0.1:27017" `
  --nsFrom="<SOURCE_DISPOSABLE_DB>.*" `
  --nsTo="<TARGET_DISPOSABLE_DB>.*" `
  --gzip `
  "/tmp/ira_backup"
```

### Stop & Remove Only the Isolated Stack
```powershell
docker compose -f docker-compose.replica-set.yml down -v
```

---

## 2. Production Disaster-Recovery Runbook (Template — Secrets Externalized)

### Backup Procedure
1. Read `MONGO_URI_BACKUP` from your secrets manager / protected environment (least-privilege `backup` role).
2. Execute compressed dump with timestamped target path:
   ```powershell
   $stamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
   $outDir = "<ENCRYPTED_BACKUP_ROOT>\ira_$stamp"
   mongodump --uri="$env:MONGO_URI_BACKUP" --out="$outDir" --gzip
   Get-ChildItem "$outDir" -Recurse -File | Get-FileHash -Algorithm SHA256 | Export-Csv "$outDir\SHA256SUMS.csv" -NoTypeInformation
   ```
3. Upload `$outDir` to an encrypted, access-restricted, object-locked cloud bucket (SSE-KMS / AES-256).

### Restore Verification Checklist
1. **Never** overwrite the live database during a drill — restore into a fresh isolated recovery database.
2. Verify archive SHA-256 checksums against `SHA256SUMS.csv`.
3. Restore with `--gzip` and namespace remapping into `<RECOVERY_DB>`.
4. Verify **collection counts** match source snapshot (`users`, `loans`, `payments`, `otps`, `borrowerinvites`, `passwordresettokens`).
5. Verify **indexes** exist with exact `unique`, `partialFilterExpression`, and `expireAfterSeconds` options.
6. Run read-only financial reconciliation:
   ```powershell
   $env:MONGO_URI = $env:MONGO_URI_RECOVERY
   node backend/reconcile_audit.js
   ```
7. Spot-check relationships (`loan.lenderId`, `loan.borrowerId`, `payment.loanId`) and completed vs non-completed payment sums.
8. Record dump size, restore elapsed time, and pass/fail status.

### Encryption, Retention & Recovery Governance Proposals
- **Encryption:** AES-256 at rest (cloud KMS-managed keys); TLS 1.2+ in transit.
- **Access Control:** Dedicated backup service account; human access behind MFA + break-glass audit log.
- **Retention *(proposed)*:** Daily `30 days`, weekly `12 weeks`, monthly `12 months`.
- **RPO / RTO *(proposed — requires owner sign-off)*:** Atlas continuous backup (`RPO <= 5 min`, `RTO <= 30 min`) or self-hosted daily dump (`RPO <= 24 h`, `RTO <= 2 h`).
- **Drill Cadence:** Monthly automated restore drill to disposable staging DB; alert immediately on checksum or reconciliation failure.

# IRA — Phase H-09 Backup Freshness Metric Report

**Date:** 2026-12-22  
**Evidence Label:** **Implemented & Verified** *(integration point ready; scheduled backup executor still requires owner provisioning in staging)*

---

## 1. Operational Boundary Implemented

- **Writer ([`infra/scripts/backup_encrypt_verify.sh`](file:///<workspace>/infra/scripts/backup_encrypt_verify.sh)):**
  - Executes sequentially with `set -eu`: (1) `mongodump`, (2) strict `AES-256-GCM` + `HMAC` encrypt, (3) authenticated `verify`, (4) optional `BACKUP_UPLOAD_CMD` offsite transfer.
  - Writes `BACKUP_STATUS_FILE` atomically (`tmp.$$` → `mv -f`) containing `ira_backup_last_success_timestamp_seconds <epoch>` **ONLY after all steps succeed**.
  - Any failure in dump, encryption, verification, or offsite upload exits non-zero **before** updating `BACKUP_STATUS_FILE`.
- **Reader / Exporter ([`backend/routes/internal.js`](file:///<workspace>/backend/routes/internal.js)):**
  - Reads optional `BACKUP_STATUS_FILE` on `GET /api/internal/metrics/prom` (same timing-safe `X-Internal-Metrics-Key` auth, blocked publicly by Nginx `403`, zero PII/secrets).
  - **Never invents synthetic timestamps:** if `BACKUP_STATUS_FILE` is unset, missing, or malformed, the metric is **omitted** cleanly.

## 2. Automated Verification (`phaseH09Hardening.test.js`)

| Scenario | Result | Status |
|---|:---:|---|
| Metric omitted when `BACKUP_STATUS_FILE` unset | `PASS` | Implemented & Verified |
| Metric omitted when status file missing | `PASS` | Implemented & Verified |
| Unauthenticated scrape rejected (`401`) | `PASS` | Implemented & Verified |
| Valid status file emits exact timestamp privately (`200`) | `PASS` | Implemented & Verified |
| Alert rule `IRABackupMissed` syntax (`promtool check rules`) | `PASS` (`8` rules valid) | Implemented & Verified (H-09 fresh Docker run) |
| Live scheduled backup cron/executor in cloud staging | **External Owner Action Required** | Not provisioned yet |

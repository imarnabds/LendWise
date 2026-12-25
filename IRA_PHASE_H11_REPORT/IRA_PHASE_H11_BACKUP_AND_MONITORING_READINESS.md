# IRA — Phase H-11 Backup & Monitoring Readiness Review

**Date:** 2026-12-22

---

## 1. Strict Production Backup Policy Status

| Requirement | Code Status | Operational / Cloud Status | Evidence Label |
|---|---|---|---|
| Independent 32B+ encryption & HMAC keys | Enforced (`backup_crypto.js`, `strict=true`) | Keys not yet in KMS | Implemented & Verified (code) / Owner Action Required (KMS) |
| Explicit non-default versioned `BACKUP_KEY_ID` | Enforced (rejects `default`/`test`/etc.) | Registry pending owner KMS setup | Implemented & Verified |
| `AES-256-GCM` (`IRA1` v1) + `HMAC-SHA256` verify | Verified live in Docker `node:24-alpine` (H-09) | — | Locally Tested Only |
| Mandatory `BACKUP_UPLOAD_CMD` offsite transfer | Enforced in strict mode (H-10: `5/5` PASS) | Bucket / Object Lock not provisioned | Implemented & Verified (code) / Owner Action Required (bucket) |
| Atomic `BACKUP_STATUS_FILE` write with `scope` label | Enforced (`scope="offsite_verified"` vs `"local_only"`) | Scheduler / cron not provisioned | Implemented & Verified |
| Reject local-only mode in normal production | **Policy Gap Note:** `BACKUP_ALLOW_LOCAL_ONLY=true` currently exists as an explicit opt-in flag — treat strictly as an **owner-approved emergency break-glass** triggering an alert when `scope="local_only"` is observed! | Documented; add alert rule for `scope="local_only"` when deploying monitoring | Owner Action Required |
| Scheduled backup retention (`30` days+) & restore drill | Local script supports `RETENTION_DAYS=30` | Cloud schedule + PITR unverified | Owner Action Required |

## 2. Monitoring Readiness Status

- **Ready in repo (validated locally in H-09):** `infra/monitoring/prometheus.yml`, `infra/monitoring/ira_alerts.yml` (8 rules), `infra/monitoring/nginx-metrics-relay.conf.template`, `backend/routes/internal.js` (`/metrics` & `/metrics/prom` preserving `scope` label).
- **Owner Action Required:** Deploy private Prometheus + Alertmanager + `nginx-metrics-relay` sidecar inside VPC, add alert routing (PagerDuty/Slack/Email), add alert firing on `ira_backup_last_success_timestamp_seconds{scope="local_only"}` in production, and verify both staging backends are scraped privately only.

# IRA — Phase H-11 Owner Provisioning Status Matrix

**Date:** 2026-12-22  
**Inspection Method:** Safe read-only metadata check of `backend/.env` and `frontend/.env*` **key names & class labels only** (zero secret values read into output or printed).

---

## 1. Required Staging Infrastructure Status

| # | Requirement | Status | Observed Metadata (Zero Values Printed) | Evidence Label |
|---|---|---|---|---|
| 1 | MongoDB Atlas 8.x M10+ (3-node RS) | **`INVALID` (Local Only)** | `MONGO_URI`: `LOCAL_ONLY`, `REQUIRE_TRANSACTIONS`: `MISSING` | Owner Action Required |
| 2 | Managed HA cache/Socket.IO Redis | **`MISSING`** | `REDIS_URL`, `REDIS_SENTINELS`, `REDIS_TLS`: all `MISSING` | Owner Action Required |
| 3 | Separate `noeviction` rate-limit Redis | **`MISSING`** | `RATELIMIT_REDIS_URL`, `RATELIMIT_REDIS_TLS`: all `MISSING` | Owner Action Required |
| 4 | ≥ 2 backend application instances | **`MISSING`** | `NODE_ENV`, `INSTANCE_ID`, `TRUST_PROXY_HOPS`: all `MISSING` | Owner Action Required |
| 5 | TLS / WSS load balancer | **`MISSING`** | No staging ingress or CA-issued cert provisioned | Owner Action Required |
| 6 | Frontend CDN / staging API origin | **`INVALID` (Local Only)** | `VITE_API_URL`: `LOCAL_ONLY` | Owner Action Required |
| 7 | KMS / Secrets Manager | **`MISSING`** | Local `backend/.env` used; `JWT_SECRET` is **`SET_SHORT_LT_32`**, `OTP_SECRET` & `INTERNAL_METRICS_KEY` `MISSING` | Owner Action Required |
| 8 | Dedicated staging Firebase project | **`INCOMPLETE`** | `FIREBASE_SERVICE_ACCOUNT_PATH`: `SET_FILE_EXISTS` (local file — NOT verified as dedicated staging project; `VITE_FIREBASE_*` keys present locally) | Owner Action Required |
| 9 | Dedicated transactional SMTP (SPF/DKIM/DMARC) | **`INVALID` (Personal Gmail)** | `SMTP_HOST` & `SMTP_FROM`: `PERSONAL_GMAIL_PROHIBITED` (intentionally NOT invoked) | Owner Action Required |
| 10 | Private Prometheus / Alertmanager | **`MISSING`** | Repo configs validated locally in H-09; no cloud scraper/Alertmanager provisioned | Owner Action Required |
| 11 | Scheduled encrypted backup & offsite object storage | **`MISSING`** | `BACKUP_KEY_FILE`, `BACKUP_MAC_KEY_FILE`, `BACKUP_KEY_ID`, `BACKUP_UPLOAD_CMD`, `BACKUP_STATUS_FILE`: all `MISSING` | Owner Action Required |

**Local HA env file check:** `.env.ha-test` is `false` (only placeholder template `.env.ha-test.example` exists in repo).

*Do not infer cloud readiness from passing local Docker acceptance tests (H-05 through H-10).*

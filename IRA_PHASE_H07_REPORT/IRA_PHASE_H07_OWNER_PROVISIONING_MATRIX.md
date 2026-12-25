# IRA — Phase H-07 Owner Provisioning Matrix

**Date:** 2026-12-22  
**Deployment Status:** **NO cloud resources provisioned; NO deployment executed.**  
*(Local Docker HA verification in H-05/H-06 does NOT mark external cloud resources ready.)*

---

## 1. Staging Infrastructure Checklist

| Domain | Resource / Requirement | Status | Notes / Owner Action |
|---|---|---|---|
| **MongoDB** | Managed Atlas M10+ (3-node MongoDB 8.x RS) | **Requires Owner Provisioning** | Enable TLS, private IP allowlist / VPC peering, continuous backup/PITR. |
| **MongoDB** | Least-privilege application DB user | **Requires Owner Provisioning** | Grant `readWrite` on staging DB only (no `dbAdminAnyDatabase`). |
| **MongoDB** | Transaction support (`REQUIRE_TRANSACTIONS=true`) | **Locally Tested Only** | Re-verify `hello.setName != null` and commit/abort after Atlas provisioning. |
| **Redis** | Managed HA Redis (cache + Socket.IO adapter, `allkeys-lru`) | **Requires Owner Provisioning** | Enable TLS, AUTH, memory/failover alerts. |
| **Redis** | Separate dedicated `noeviction` Redis (rate limits) | **Requires Owner Provisioning** | Isolate lockout counters from LRU cache eviction; enable TLS & AUTH. |
| **Redis** | Separate client routing & metrics in code | **Implemented & Verified** | `RATELIMIT_REDIS_URL` routed cleanly in `redis.js` + `redisRateLimitStore.js`. |
| **App Hosting** | ≥ 2 stateless backend instances (`node:24-alpine`) | **Requires Owner Provisioning** | Inject `INSTANCE_ID`, `UV_THREADPOOL_SIZE=8`, secrets from KMS. |
| **App Hosting** | Managed L7 LB / Nginx TLS 1.2/1.3 (HTTPS + WSS) | **Requires Owner Provisioning** | CA-issued TLS cert, block `/api/internal/*` publicly, `TRUST_PROXY_HOPS=1`. |
| **App Hosting** | Static frontend hosting / CDN (`frontend/dist`) | **Requires Owner Provisioning** | Configure `VITE_API_URL` to staging HTTPS API origin. |
| **Auth** | Dedicated staging Firebase project + service account | **Requires Owner Provisioning** | Store service account in secrets manager; add authorized staging domains. |
| **Auth** | `firebase-admin@14.7.0` modular integration | **Implemented & Verified** | Unit-tested with mocks; **live user-signed token BLOCKED** until staging project exists. |
| **Email** | Dedicated transactional SMTP (SES/Postmark/Resend/Brevo/SendGrid) | **Requires Owner Provisioning** | Do NOT use personal `smtp.gmail.com`. |
| **Email** | IRA-owned domain SPF, DKIM, DMARC + staging test inbox | **Requires Owner Provisioning** | Verify raw message headers return `PASS`. |
| **Monitoring** | Private Prometheus + Alertmanager + `nginx-metrics-relay` sidecar | **Already Configured (Repo)** / **Requires Owner Provisioning (Cloud)** | Repo configs ready; deploy inside private VPC subnet only. |
| **Monitoring** | Backup freshness & failure alert (`IRABackupMissed`) | **Already Configured (Rules)** / **Requires Owner Provisioning (Exporter)** | Alert rule validated in H-06; emit `ira_backup_last_success_timestamp_seconds` from backup job. |
| **Operations** | Cloud KMS / Secrets Manager | **Requires Owner Provisioning** | Store `JWT_SECRET`, `INTERNAL_METRICS_KEY`, `BACKUP_KEY_FILE`, `BACKUP_MAC_KEY_FILE`, SMTP, Firebase. |
| **Operations** | Immutable image registry + rollback pathway | **Requires Owner Provisioning** | Tag by Git SHA digest; retain previous release tag for instant rollback. |

---

## 2. Open Owner Decisions

| ID | Decision Required | Status |
|---|---|---|
| **DEC-01** | Historical `microlend` loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) | **`UNRESOLVED — OWNER DECISION REQUIRED`** |
| **DEC-02** | Approve proposed Atlas RPO (`≤ 5 min`) & RTO (`≤ 30 min`) targets | **Proposal Pending Owner Approval** |
| **DEC-03** | Authorize staging cloud provider, budget, and explicit staging deploy window | **Pending Owner Authorization** |

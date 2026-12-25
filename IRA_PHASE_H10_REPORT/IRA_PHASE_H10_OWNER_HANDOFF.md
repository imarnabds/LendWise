# IRA — Phase H-10 Owner Handoff Checklist

**Date:** 2026-12-22  
**Status:** **NOT PROVISIONED — NO PAID CLOUD RESOURCES CREATED**

---

- [ ] **1. MongoDB Atlas M10+ (3-node MongoDB 8.x RS):** TLS enforced, VPC peering/private IP allowlist, least-privilege app user, PITR continuous backup enabled.
- [ ] **2. Managed HA Cache / Socket.IO Redis:** `allkeys-lru`, TLS, AUTH, failover & memory alerts.
- [ ] **3. Dedicated `noeviction` Rate-Limit Redis:** Separate instance isolated from LRU cache, TLS, AUTH, alerts.
- [ ] **4. Application Hosting (≥ 2 backend instances):** `node:24-alpine` immutable SHA digest images, `INSTANCE_ID`, `UV_THREADPOOL_SIZE=8`, `REQUIRE_TRANSACTIONS=true`, `NODE_ENV=production`, `TRUST_PROXY_HOPS=1`.
- [ ] **5. TLS / WSS Load Balancer & Frontend CDN:** CA-issued TLS 1.2/1.3 cert, block `/api/internal/*` (`403`), publish `frontend/dist`, configure Google Cloud HTTP-referrer restriction on public Firebase Web API key.
- [ ] **6. KMS / Secrets Manager:** Store `JWT_SECRET`, `OTP_SECRET`, `INTERNAL_METRICS_KEY`, `BACKUP_KEY_FILE` (≥ 32B), independent `BACKUP_MAC_KEY_FILE` (≥ 32B), versioned `BACKUP_KEY_ID` registry, Firebase service account, SMTP creds.
- [ ] **7. Staging Firebase Project:** Authorized staging domains + interactive Google/Phone sign-in test → verify real user-signed ID token accepted & expired/revoked rejected.
- [ ] **8. Dedicated Transactional SMTP:** SES / Postmark / Resend / Brevo / SendGrid on IRA-owned domain with verified `SPF`, `DKIM`, `DMARC` (`PASS`). Do **NOT** use personal Gmail.
- [ ] **9. Private Prometheus / Alertmanager:** Deploy `nginx-metrics-relay` sidecar inside private VPC + `prometheus.yml` + `ira_alerts.yml` (8 rules) + alert routing (PagerDuty/Slack/Email).
- [ ] **10. Scheduled Encrypted Backup & Offsite Storage:** Run `backup_encrypt_verify.sh` with `BACKUP_STRICT=true`, `BACKUP_UPLOAD_CMD` targeting immutable offsite bucket (Object Lock), and `BACKUP_STATUS_FILE` exported to backend/node-exporter.
- [ ] **11. Staging Atlas Failover Acceptance:** Run Atlas Test Failover against staging cluster and verify `503 DB_ELECTION_UNAVAILABLE` → safe same-key retry.
- [ ] **12. Approve/Revise RPO & RTO Targets:** Proposed Atlas `RPO ≤ 5 min` / `RTO ≤ 30 min` remain unapproved proposals.
- [ ] **13. Historical `₹2,000` Discrepancy Decision:** Review original `microlend` loan `6a9d345a75596161d6701f44` and authorize auditable adjustment (DB untouched).
- [ ] **14. PR 1–5 Review & Commit Authorization:** Review [`IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md`](file:///<workspace>/IRA_PHASE_H10_REPORT/IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md) before committing/tagging release SHA.
- [ ] **15. Written Staging Deployment Authorization:** Hard gate before executing the H-07 staging runbook.
- [ ] **16. Mobile Device QA:** Run interactive payment submit/retry QA on Android emulator/physical device prior to mobile store release.

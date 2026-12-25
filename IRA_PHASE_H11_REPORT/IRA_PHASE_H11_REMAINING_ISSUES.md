# IRA — Phase H-11 Remaining Issues & Exact Owner-Action Checklist

**Date:** 2026-12-22  
**Technical Verdict:** **`PARTIAL PASS`** | **Staging Entry Decision:** **`NO-GO`**

---

## 1. Preserved Pending Owner Decisions

1. **RPO / RTO Approval:** Approve or revise proposed Atlas targets (`RPO ≤ 5 min`, `RTO ≤ 30 min` — currently unapproved proposals).
2. **Historical `₹2,000` Discrepancy:** Decide auditable resolution for `microlend` loan `6a9d345a75596161d6701f44` (original DB untouched).
3. **PR 1–5 Review & Commit Authorization:** Review [`IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md`](file:///<workspace>/IRA_PHASE_H10_REPORT/IRA_PHASE_H10_RELEASE_GROUP_REVIEW.md) and approve splitting/committing to produce an immutable RC SHA.
4. **Cloud Provider, Budget & Deployment Window:** Authorize staging Atlas, Redis, hosting, LB/CDN, KMS, Firebase, SMTP, and monitoring spend.
5. **Written Staging Deployment Approval:** Explicit sign-off after G1–G6 pass.

## 2. Exact Owner-Action Checklist to Move From `NO-GO` → `GO (Staging)`

- [ ] Provision Atlas M10+ (3-node MongoDB 8.x RS, TLS, VPC peering, PITR) and least-privilege app user.
- [ ] Provision managed HA cache Redis (`allkeys-lru`) and separate dedicated `noeviction` rate-limit Redis (TLS + AUTH).
- [ ] Provision KMS/Secrets Manager storing CSPRNG `JWT_SECRET` (`>= 32B` — replacing short local value), `OTP_SECRET`, `INTERNAL_METRICS_KEY`, `BACKUP_KEY_FILE` (`>= 32B`), independent `BACKUP_MAC_KEY_FILE` (`>= 32B`), Firebase service account, and SMTP credentials.
- [ ] Provision dedicated staging Firebase project, add authorized staging domains, apply Google Cloud HTTP-referrer & API restrictions to `VITE_FIREBASE_API_KEY`, and verify a genuine interactive user-signed ID token.
- [ ] Provision dedicated transactional SMTP (SES/Postmark/Resend/Brevo/SendGrid) with verified `SPF`, `DKIM`, and `DMARC` (`PASS`) — do **NOT** use personal Gmail.
- [ ] Provision ≥ 2 `node:24-alpine` backend hosts, TLS/WSS L7 LB (blocking `/api/internal/*` with `403`), and static CDN hosting `frontend/dist`.
- [ ] Deploy private Prometheus + Alertmanager + `nginx-metrics-relay` sidecar; configure alert firing if `ira_backup_last_success_timestamp_seconds{scope="local_only"}` appears in production.
- [ ] Provision immutable offsite backup bucket (Object Lock), schedule daily `backup_encrypt_verify.sh` (`BACKUP_STRICT=true`, `BACKUP_UPLOAD_CMD`), and verify `scope="offsite_verified"` freshness metric.
- [ ] Complete PR 1–5 commit review, tag immutable image/build SHA, verify rollback plan, and run interactive mobile device QA before mobile store release.
- [ ] Issue written staging deployment authorization.

*(No commits, pushes, provisioning, deployments, or `microlend` DB modifications performed. Phase H-12 NOT started.)*

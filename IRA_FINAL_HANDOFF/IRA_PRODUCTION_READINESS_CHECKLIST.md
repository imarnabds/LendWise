# IRA — Production Readiness Checklist & Operational Runbooks

**Date:** 2026-12-22  
**Production Deployment Status:** **`NO-GO — STRICTLY PROHIBITED WITHOUT SEPARATE OWNER APPROVAL`**

---

## 1. Pre-Production Checklist

- [ ] **Staging Accepted:** All checks in [`IRA_FINAL_STAGING_ACCEPTANCE.md`](file:///<workspace>/IRA_FINAL_HANDOFF/IRA_FINAL_STAGING_ACCEPTANCE.md) passed with evidence.
- [ ] **Frontend Prod Advisories Resolved:** `11` advisories from `npm audit --omit=dev` remediated and regression-tested (backend is already **`0`**!).
- [ ] **Independent Production Config & KMS Secrets:** Separate prod Atlas cluster, prod Redis pair, CSPRNG `JWT_SECRET` (`>= 32B`), `OTP_SECRET`, `INTERNAL_METRICS_KEY`, distinct `32B+` backup enc/MAC keys + versioned `BACKUP_KEY_ID`, `REQUIRE_TRANSACTIONS=true`, `NODE_ENV=production`, `TRUST_PROXY_HOPS=1`.
- [ ] **Firebase Production Restrictions:** Separate prod Firebase project; Google Cloud HTTP-referrer restriction to prod domain only; API restrictions enabled.
- [ ] **Transactional Email Domain:** Dedicated prod SES/Postmark/Resend/Brevo/SendGrid with verified `SPF`, `DKIM`, `DMARC` (`p=quarantine`/`reject`).
- [ ] **Backup, PITR & Alerting:** Daily `backup_encrypt_verify.sh` (`BACKUP_STRICT=true`, mandatory `BACKUP_UPLOAD_CMD`, immutable Object Lock), Atlas PITR enabled, Alertmanager routing active for all **`9`** rules (incl. `IRABackupMissed` & `IRABackupLocalOnlyBreakGlass`).
- [ ] **Finance Sign-Off:** Historical `₹2,000` discrepancy (`6a9d345a75596161d6701f44`) resolved with auditable approval; RPO/RTO SLAs formally approved.
- [ ] **Security & Legal Sign-Off:** Data retention policy, incident response contacts, access control (least-privilege IAM/DB roles), audit logging reviewed.
- [ ] **Mobile Store Prep:** `mobile/eas.json` updated to prod domains; interactive Android/iOS device QA completed.
- [ ] **Explicit Written Production Deployment Approval.**

## 2. Concise Operational Runbooks

- **Deployment:** Deploy immutable SHA backend images rolling one node at a time → verify `/api/health` (`200`) & private `/api/internal/metrics/prom` → publish CDN frontend build → execute smoke checklist.
- **Rollback:** Route L7 LB back to prior immutable backend SHA digest and restore prior CDN frontend version; never drop indexes or reverse ledger entries without verified backup restore.
- **Incident Response:** Check Alertmanager firing rule → inspect redacted Winston logs & private `/api/internal/metrics` → if `IRARateLimitDegraded`, investigate dedicated Redis (note per-instance memory fallback only) → if `IRAMongoNoPrimary`, pause non-critical writes (clients safely retain `Idempotency-Key` for `503` retry) → if `IRABackupLocalOnlyBreakGlass`, immediately restore offsite upload path.
- **Backup / Restore:** Verify `keyId` via `node backup_crypto.js inspect` → retrieve matching archived enc & MAC keys from KMS → `decrypt` & verify GCM+HMAC → `mongorestore` to **isolated recovery DB** → reconcile counts, indexes & financial invariants before cutover.

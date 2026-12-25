# IRA — Phase H-08 Remaining Issues & Next Actions

**Date:** 2026-12-22  
**Final H-08 Verdict:** **`PARTIAL PASS`** *(Release-candidate **NO-GO** for staging deployment until external owner gates and local Docker/commit checks clear)*

---

## 1. Local Technical Issues Identified in H-08

| ID | Issue | Priority | Recommended Action |
|---|---|---|---|
| **H08-TECH-01** | Legacy `mobile/src/screens/Lender/RecordPaymentScreen.tsx` does **not** pass `idempotencyKey` or use `apiRecordPaymentWithRetry` | Medium | Migrate screen to `mobile/packages/shared` (or wire idempotency key + retry helper) before mobile release. |
| **H08-TECH-02** | `redactSensitive()` in `backend/config/security.js` does not redact `email`, `phone`, or `mobileOrEmail` in 5xx error logs | Medium | Add PII fields to `SENSITIVE_KEY_PATTERN` in a dedicated security hardening PR. |
| **H08-TECH-03** | `BACKUP_MAC_KEY_FILE` is optional in `backup_encrypt_verify.sh` and `backup_crypto.js` allows `>= 16B` keys / default `keyId` | Medium | Enforce mandatory independent MAC key, `>= 32B` keys, and explicit `keyId` when running in staging/production mode. |
| **H08-TECH-04** | `errorHandler.js` evaluates `TransientTransactionError` (`409`) before `TRANSIENT_MONGO_CODES` (`503`) | Low | Both are `retryable: true` with `Retry-After: 2`; reorder only if strict `503` is preferred when both labels appear. |
| **H08-TECH-05** | `ira_backup_last_success_timestamp_seconds` exporter not yet implemented | Low | Emit from the scheduled staging backup job to satisfy `IRABackupMissed`. |
| **H08-TECH-06** | `docker-compose.ha.yml` contains 2 disposable loopback-only test credentials flagged by content scan | Low | Acceptable for isolated local Docker only; replace with env-file references or keep excluded from production deployments. |
| **H08-TECH-07** | No cross-instance lockout while dedicated rate-limit Redis is down (falls back to per-instance memory) | Known Tradeoff | Mitigated by `IRARateLimitDegraded` alert (`15 s`); documented transparently. |

## 2. Blocked Local Environment Checks

- **H08-LOC-01:** Docker Desktop Linux engine was offline — re-run Sections 2A–2D once Docker is started (or execute directly in staging).

## 3. External Owner Hard Gates (What Must Happen Next)

1. **Review & split PR 1–PR 5** from the preserved `170` working-tree entries (see [`IRA_PHASE_H08_GIT_RELEASE_CONSOLIDATION.md`](file:///<workspace>/IRA_PHASE_H08_REPORT/IRA_PHASE_H08_GIT_RELEASE_CONSOLIDATION.md)).
2. **Provision staging cloud infrastructure** (MongoDB Atlas M10+ 3-node 8.x RS, managed HA Redis + dedicated `noeviction` Redis, TLS/WSS L7 LB, KMS/Secrets Manager, ≥ 2 backends, CDN frontend, private Prometheus/Alertmanager).
3. **Provision staging Firebase project** and verify a genuine interactive user-signed ID token.
4. **Provision dedicated transactional SMTP** (SES/Postmark/Resend/Brevo/SendGrid) with verified SPF/DKIM/DMARC (do NOT use personal Gmail).
5. **Approve or revise proposed Atlas RPO/RTO** (`≤ 5 min` / `≤ 30 min`) and **issue decision on historical `₹2,000` discrepancy** (loan `6a9d345a75596161d6701f44`, `microlend` DB untouched).
6. **Issue written authorization** before executing the H-07 staging deployment runbook.

*(Phase H-09 NOT started; no commits, pushes, deployments, or cloud provisioning performed.)*

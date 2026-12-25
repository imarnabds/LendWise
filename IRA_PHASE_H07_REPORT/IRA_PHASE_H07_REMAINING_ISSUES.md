# IRA — Phase H-07 Remaining Issues & Final Verdict

**Date:** 2026-12-22  
**Overall Phase H-07 Verdict:** **`PARTIAL PASS`**

All engineering, cryptographic backup hardening, payment failover retry/idempotency handling, Redis isolation verification (code + unit), Prometheus custom-header relay configuration, Git inventory/hygiene audit, staging runbook, and full automated regressions (`266/266` backend, `29/29` mobile, `3,054`-module frontend build) completed cleanly. The verdict is honestly **`PARTIAL PASS`** because external owner provisioning, live Firebase user-signed tokens, dedicated transactional SMTP, and Docker daemon-dependent re-checks remain pending.

---

## 1. Externally Blocked / Owner Action Required

| ID | Issue | Status | Required Action |
|---|---|---|---|
| **H07-EXT-01** | Cloud staging infrastructure not yet provisioned | **External Owner Action Required** | Provision Atlas M10+ (3-node 8.x RS), managed HA Redis (`allkeys-lru`), dedicated `noeviction` Redis, L7 LB/TLS, KMS/Secrets Manager, ≥ 2 `node:24-alpine` backends, CDN frontend host. |
| **H07-EXT-02** | Live user-signed Firebase ID token unverified | **Blocked (External)** | Create staging Firebase project, add authorized staging domain, sign in interactively, and run steps in [`IRA_PHASE_H07_FIREBASE_STAGING_REPORT.md`](file:///<workspace>/IRA_PHASE_H07_REPORT/IRA_PHASE_H07_FIREBASE_STAGING_REPORT.md). |
| **H07-EXT-03** | Dedicated transactional SMTP unverified | **Blocked (External)** | Provision SES/Postmark/Resend/Brevo/SendGrid with SPF/DKIM/DMARC on IRA-owned domain; verify real inbox headers (do NOT use personal Gmail). |
| **H07-EXT-04** | Historical `₹2,000` discrepancy (`microlend` loan `6a9d345a75596161d6701f44`) | **`UNRESOLVED — OWNER DECISION REQUIRED`** | Finance/product owner must review original records and authorize any auditable adjustment. **Database untouched.** |
| **H07-EXT-05** | Proposed Atlas RPO (`≤ 5 min`) & RTO (`≤ 30 min`) | **Proposal Pending Owner Approval** | Validate against chosen Atlas tier and staging restore drill before formally committing SLAs. |

## 2. Local Environment / Non-Blocking Follow-Ups

| ID | Issue | Status | Notes |
|---|---|---|---|
| **H07-LOC-01** | Docker Desktop daemon offline after server restart | **Blocked (Local Daemon)** | Re-run `promtool check config` on updated `prometheus.yml`, containerized `backup_encrypt_verify.sh`, and live `ha-redis-ratelimit` container kill once Docker Desktop is running (or directly in staging). |
| **H07-LOC-02** | Docker Desktop Redis Sentinel `+tilt` observation (from H-06) | **Documented (Unchanged)** | Re-verify real failover election timing on staging cloud VMs / managed Redis. |
| **H07-LOC-03** | No cross-instance account lockout while dedicated rate-limit Redis is down | **Known Architectural Tradeoff** | Falls back to per-instance bounded memory (`10,000` keys max) and raises `IRARateLimitDegraded` critical alert within `15 s`. |
| **H07-LOC-04** | Synchronous single-attempt Nodemailer delivery | **Future Enhancement** | Plan durable email queue/worker with retries & dead-letter queue post-staging. |
| **H07-LOC-05** | Accumulated `169` working-tree entries on `main` | **Owner Review Pending** | Split into the 5 logical PRs outlined in [`IRA_PHASE_H07_GIT_RELEASE_READINESS.md`](file:///<workspace>/IRA_PHASE_H07_REPORT/IRA_PHASE_H07_GIT_RELEASE_READINESS.md) before tagging staging release candidate. |

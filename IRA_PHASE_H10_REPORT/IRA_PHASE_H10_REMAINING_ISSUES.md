# IRA — Phase H-10 Remaining Issues & Final Summary

**Date:** 2026-12-22  
**Engineering Verdict:** **`PARTIAL PASS`** | **Staging Decision:** **`NO-GO`**

---

## 1. Remaining Open Gates (External Owner Action Required)

1. Provision staging cloud stack (Atlas M10+ 3-node 8.x RS, managed HA + dedicated `noeviction` Redis, TLS/WSS LB, CDN, KMS/Secrets Manager, ≥ 2 `node:24-alpine` backends, private Prometheus/Alertmanager, scheduled encrypted offsite backup cron).
2. Provision staging Firebase project + complete live user-signed ID token check.
3. Configure Google Cloud HTTP-referrer restriction on the public `VITE_FIREBASE_API_KEY` bundled in `frontend/dist/assets/GoogleAuthModal-*.js`.
4. Provision dedicated transactional SMTP (SES/Postmark/Resend/Brevo/SendGrid) with verified SPF/DKIM/DMARC (do NOT use personal Gmail).
5. Approve/revise proposed Atlas RPO (`≤ 5 min`) & RTO (`≤ 30 min`) targets.
6. Issue finance/product decision on historical `microlend` loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy — untouched).
7. Review & authorize PR 1–5 commits from the preserved working tree, then issue written staging deployment authorization.

## 2. Local / Non-Blocking Items

- **Interactive Mobile E2E:** Blocked locally (`NO_ADB_IN_PATH`, `NO_EMULATOR_IN_PATH`); run on emulator/device before mobile store release.
- **Unmounted Legacy File:** `backend/routes/dial2verify.js` uses `console.log` with raw phone numbers — confirmed NOT mounted in `server.js`; remove or route through Winston in a cleanup PR.
- **Known Redis Fallback Tradeoff:** Cross-instance lockout is unavailable during dedicated rate-limit Redis outage (falls back to per-instance memory + `IRARateLimitDegraded` critical alert).
- **Synchronous Nodemailer Delivery:** Single-attempt synchronous sends; durable email queue recommended post-staging.
- **Local Docker Desktop Sentinel `+tilt` (H-06):** Re-verify real managed Redis failover timing on staging cloud infrastructure.

*(No commits, pushes, cloud provisioning, deployments, or `microlend` writes performed. Phase H-11 NOT started.)*

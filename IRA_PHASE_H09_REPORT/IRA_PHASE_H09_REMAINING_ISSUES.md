# IRA — Phase H-09 Remaining Issues & Open Gates

**Date:** 2026-12-22  
**Verdict:** **`PARTIAL PASS`** | **Staging Decision:** **`NO-GO`** *(all local technical blockers closed; only external owner gates & optional staging re-verifications remain)*

---

## 1. Closed Technical Blockers (From H-08 → Closed in H-09)

- `H08-TECH-01` Legacy `mobile/src/screens/Lender/RecordPaymentScreen.tsx` idempotency & retry → **CLOSED** (`8/8` mobile suites, `33/33` tests PASS).
- `H08-TECH-02` `redactSensitive()` missing `email`/`phone`/`mobileOrEmail` & inline strings → **CLOSED** (`phaseH09Hardening.test.js` PASS).
- `H08-TECH-03` Strict backup crypto policy (independent MAC key, `>= 32B`, non-default `keyId`) → **CLOSED** (Jest + live Docker `node:24-alpine` PASS).
- `H08-TECH-04` `errorHandler.js` precedence (`503 DB_ELECTION_UNAVAILABLE` > `409 TRANSACTION_CONFLICT`) → **CLOSED** (`phaseH09Hardening.test.js` PASS).
- `H08-TECH-05` `ira_backup_last_success_timestamp_seconds` metric writer + private exporter → **CLOSED** (`internal.js` + `backup_encrypt_verify.sh` + Jest PASS).
- `H08-TECH-06` Hardcoded disposable test creds in `docker-compose.ha.yml` → **CLOSED** (externalized via `.env.ha-test.example`; content scan **`contentHits: []`**).
- `H08-LOC-01` Docker Desktop acceptance tests 8A, 8B, 8C → **CLOSED** (live Docker `29.6.2` PASS).

## 2. Open External Owner Gates

1. Provision staging cloud infrastructure (MongoDB Atlas M10+ 3-node 8.x RS, managed HA + dedicated `noeviction` Redis, TLS/WSS L7 LB, KMS/Secrets Manager, ≥ 2 `node:24-alpine` backends, CDN frontend).
2. Provision staging Firebase project and run live user-signed ID token verification.
3. Provision dedicated transactional SMTP (SES/Postmark/Resend/Brevo/SendGrid) with verified SPF/DKIM/DMARC (do NOT use personal Gmail).
4. Provision private Prometheus/Alertmanager + scheduled staging backup cron emitting `BACKUP_STATUS_FILE`.
5. Approve/revise proposed Atlas RPO (`≤ 5 min`) & RTO (`≤ 30 min`) targets.
6. Resolve historical `₹2,000` discrepancy on `microlend` loan `6a9d345a75596161d6701f44` (DB untouched).
7. Review and commit PR 1–PR 5 from the preserved working tree, then grant written authorization before staging deploy.

## 3. Known Architectural / Non-Blocking Tradeoffs

- No cross-instance lockout consistency while dedicated rate-limit Redis itself is down (falls back to per-instance bounded memory + `IRARateLimitDegraded` alert).
- Synchronous single-attempt Nodemailer delivery (future durable email queue recommended post-staging).
- Untested logging paths outside Winston (`nginx` access logs, third-party SDK debug logs, non-email/phone free-text fields).
- Docker 8D (live 3-node MongoDB election re-run) was not re-executed in H-09 (covered by H-06 evidence + H-09 unit tests); re-run against real Atlas failover in staging.
- Interactive React Native screen-render E2E test not run in CLI environment.

*(Phase H-10 NOT started; no commits, pushes, deployments, or cloud provisioning performed.)*

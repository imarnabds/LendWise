# IRA — Phase H-07 Controlled Staging Deployment Runbook

**Date:** 2026-12-22  
**Status:** **NOT EXECUTED — AWAITING EXPLICIT OWNER PROVISIONING & STAGING DEPLOY AUTHORIZATION**  
**Production Deployment:** **STRICTLY PROHIBITED IN PHASE H-07**

---

## Pre-Conditions (Hard Gate)
1. Owner has provisioned MongoDB Atlas M10+ (3-node 8.x RS), managed HA Redis (`allkeys-lru`), dedicated `noeviction` rate-limit Redis, TLS cert + DNS, Secrets Manager/KMS, staging Firebase project, dedicated transactional SMTP (SPF/DKIM/DMARC), and private monitoring VPC.
2. Working tree reviewed and committed to a tagged staging release candidate SHA.
3. Explicit written owner authorization for staging deployment received.

## Controlled 17-Step Staging Execution Sequence

1. **Verify Environment Variables:** Confirm all names from [`IRA_PHASE_H06_STAGING_DEPLOYMENT_READINESS.md`](file:///<workspace>/IRA_PHASE_H06_REPORT/IRA_PHASE_H06_STAGING_DEPLOYMENT_READINESS.md) are set with zero placeholders (`REQUIRE_TRANSACTIONS=true`, `NODE_ENV=production`, `TRUST_PROXY_HOPS=1`).
2. **Verify Secret Injection:** Confirm `JWT_SECRET`, `INTERNAL_METRICS_KEY`, `BACKUP_KEY_FILE`, `BACKUP_MAC_KEY_FILE`, Firebase JSON, and SMTP creds mount from KMS/Secrets Manager (zero plaintext `.env` in image).
3. **Verify MongoDB Connection & Transactions:** Confirm TLS connection, `hello.setName != null`, `isWritablePrimary === true`, and dry-run `g01_safe_index_migration.js` on the staging DB.
4. **Verify Redis Topology:** Confirm cache/adapter Redis (`allkeys-lru`, TLS, AUTH) and dedicated rate-limit Redis (`noeviction`, TLS, AUTH) report separate healthy readiness.
5. **Verify Firebase Admin Init:** Confirm startup log reports `Firebase Admin SDK (modular v14) initialized successfully` against the staging project.
6. **Verify Transactional SMTP:** Confirm TLS handshake and auth against staging SES/Postmark/Resend/Brevo/SendGrid (never personal Gmail).
7. **Build Immutable Backend Images:** Build `backend/Dockerfile` (`node:24-alpine`) tagged with immutable Git SHA digest (never `:latest`).
8. **Deploy Two Staging Backend Instances:** Start `ira-backend-a` and `ira-backend-b` with unique `INSTANCE_ID` and `UV_THREADPOOL_SIZE=8`.
9. **Verify TLS, WSS, Proxy Trust & Rate Limits:** Confirm HTTPS/WSS over CA cert, `/api/internal/*` returns **`403`** externally, `X-Forwarded-For` trust holds, and rate limits respond properly.
10. **Deploy Staging Frontend:** Build `frontend/dist` with staging `VITE_API_URL` and publish to static CDN/host.
11. **Verify Private Internal Metrics:** Start `nginx-metrics-relay` sidecar + Prometheus + Alertmanager in private subnet; confirm both backends scraped (`ira_up == 1`, `ira_ratelimit_degraded == 0`).
12. **Run Business Workflow Smoke Tests:** Signup/login, Flat Monthly Simple loan preview & creation, borrower history/reports, PDF/Excel exports, theme/language toggle.
13. **Run Payment Idempotency & Failover Test:** Confirm duplicate `Idempotency-Key` returns `200 idempotentReplay: true`, payload mismatch returns `409 IDEMPOTENCY_CONFLICT`, and Atlas failover surfaces retryable `503 DB_ELECTION_UNAVAILABLE` with safe retry preserving key.
14. **Run Cross-Instance Session Revocation:** Change/reset password on Node A → confirm prior JWT rejected on Node B (REST + Socket.IO).
15. **Run Live Firebase Authentication:** Interactive staging Google/Phone sign-in → verify genuine ID token accepted, expired/revoked token rejected.
16. **Run Real SMTP Delivery Verification:** Trigger staging password reset → verify inbox delivery & raw headers (`spf=pass`, `dkim=pass`, `dmarc=pass`, no secrets in logs).
17. **Run Staging Load & Idle-WSS Validation:** Repeat 10-min 100-VU TLS soak + post-soak idle WebSocket check + live managed-Redis failover timing.

## Rollback Procedure
Re-point L7 load balancer / container orchestrator to the previous immutable backend image SHA digest and previous CDN frontend build. Keep schema/index changes additive and backward-compatible; never auto-drop indexes or alter financial ledger records without a verified backup restore plan.

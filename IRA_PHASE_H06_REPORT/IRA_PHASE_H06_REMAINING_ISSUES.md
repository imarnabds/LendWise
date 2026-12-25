# IRA — Phase H-06 Remaining Issues & External Owner Actions

**Phase:** H-06 — Staging Integration, Extended Resilience Testing & Production Readiness  
**Overall Phase H-06 Verdict:** **`PARTIAL PASS`** *(all software, resilience, isolation, observability, encryption, and regression gates verified locally; external cloud, real Firebase user-signed token, and dedicated transactional SMTP actions remain with the product owner)*

---

## 1. External Owner Actions Blocking Full Production Sign-Off

| ID | Area | Current Status | Owner Action Required |
|---|---|---|---|
| **EXT-01** | **Live Firebase User-Signed ID Token Verification** | `firebase-admin@14.7.0` modular API verified with mocks + unit tests; no real client-signed token available | Authenticate a disposable test user in the staging frontend/mobile client and verify end-to-end `POST /api/auth/phone-login` / `POST /api/auth/google` against staging Firebase credentials. |
| **EXT-02** | **Dedicated Transactional Staging SMTP** | Password-reset email pipeline verified against isolated Mailpit (`100%` captured, enumeration-safe). Local `backend/.env` uses personal `smtp.gmail.com` (intentionally NOT invoked) | Provision a dedicated transactional email provider (e.g., SES, Postmark, Resend, SendGrid) with verified **SPF, DKIM, and DMARC** records on an IRA-owned domain; rotate staging SMTP secrets into the secret manager. |
| **EXT-03** | **Cloud Infrastructure Provisioning & Staging Deploy** | Validated locally in 13-container isolated Docker HA stack (`docker-compose.ha.yml`); **no cloud resources provisioned and no deploy executed** | Provision managed 3-node MongoDB 8.x replica set (e.g., Atlas), managed HA Redis (separate `noeviction` instance/DB for rate limits + LRU cache), TLS termination with CA-issued certs, secret manager, and 2+ backend instances. |
| **EXT-04** | **Staging Redis Failover Re-Test** | Run 2 confirmed zero backend crashes & `rateLimitDegraded: false`, but local Docker Desktop VM clock stalls triggered Redis Sentinel **`+tilt` mode** (~30 s pause) during two H-06 tests (H-05 previously verified `3.86 s` promotion) | Re-verify live failover and recovery timing on staging managed Redis / cloud VMs (no Docker Desktop VM clock jitter). |
| **EXT-05** | **Staging Post-Soak Idle WSS Check** | All `21/21` 30-s samples during the 10-min 100-VU soak showed `100/100` WSS connected (`0` disconnects), followed by a 5.5-min post-soak monitor timer pause recording `finalConnected: 0` | Re-run a sustained soak with a post-soak idle hold on staging to verify long-lived WebSocket keepalives and proxy `proxy_read_timeout` behavior. |
| **EXT-06** | **Historical `₹2,000` Ledger Discrepancy** | Loan `6a9d345a75596161d6701f44` in original `microlend` DB remains **untouched** (`UNRESOLVED — OWNER DECISION REQUIRED`) | Product/finance owner must review historical records and formally approve an auditable reconciliation adjustment (do NOT auto-modify). |

---

## 2. Tracked Technical / Maintenance Items (Non-Blocking for Staging)

| ID | Item | Status / Recommendation |
|---|---|---|
| **TECH-01** | **Residual `2` Moderate Production Advisories** | `0` critical, `0` high production advisories remain after H-03 & H-04. Track upstream releases periodically. |
| **TECH-02** | **Jest `29.7.0` vs `30.5.2`** | Evaluated disposable `jest@30.5.2` during H-06: still pulls vulnerable `glob@13.0.7` & `glob@10.5.0` (**`18` moderate dev advisories** vs `17` on Jest 29) and still fails to load pure-ESM `jose@6` in `firebase-admin/auth` without stub/transform/`--experimental-vm-modules`. **Decision: STAY on Jest `29.7.0`** and re-evaluate on future major releases. |
| **TECH-03** | **Node.js Runtime Lifecycle** | Currently on **`node:24-alpine`** (Node.js 24 LTS, EOL **`2028-04-30`**). Plan evaluation of Node.js 26 Active LTS (EOL `2029-04-30`) in 2027. |
| **TECH-04** | **Internal Metrics Key Rotation & Network ACLs** | `/api/internal/metrics` and `/api/internal/metrics/prom` are proxy-blocked and gated by timing-safe `X-Internal-Metrics-Key`. In staging/production, restrict access to private VPC/scrape subnet and store the key in a secret manager. |
| **TECH-05** | **Backup Encryption Key Management** | `infra/scripts/backup_encrypt_verify.sh` (AES-256-CBC PBKDF2 + SHA-256 + 30-day retention) verified locally with a disposable key. In staging/production, supply the encryption key from KMS/Secret Manager (never commit or reuse test keys) and schedule automated restore drills. |
| **TECH-06** | **Expected Write Errors During MongoDB Election** | During the `11.68 s` MongoDB primary election under 60-VU load, `8 / 2,044` ACID writes failed (`txFail: 3` per backend) due to `REQUIRE_TRANSACTIONS=true` + `w: "majority"`. Clients/UI should surface clean retry guidance (preserving the same `Idempotency-Key`!) during rare primary elections. |
| **TECH-07** | **Pre-Existing Uncommitted Repository Changes** | Working tree preserves `167` pre-existing/phase-accumulated modified and untracked entries on branch `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`). Review and commit cleanly into logical PRs before tagging a staging release. |

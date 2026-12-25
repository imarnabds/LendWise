# IRA Phase H-06 — Staging Deployment Readiness Package

**Date:** 2026-12-22  
**Status:** **READY FOR OWNER PROVISIONING — DO NOT DEPLOY TO PRODUCTION YET**

---

## 1. Environment Variable Inventory (Names Only — Zero Secret Values)

| Variable | Required? | Purpose / Constraints |
|---|---|---|
| `NODE_ENV` | Yes | `production` (enforces strict secret length & disables simulated email) |
| `PORT` / `INSTANCE_ID` | Yes | e.g., `5000`, `ira-stg-node-a` / `ira-stg-node-b` |
| `UV_THREADPOOL_SIZE` | Recommended | `8` (matches multi-vCPU native `bcrypt` throughput benchmark) |
| `MONGO_URI` | Yes | `mongodb+srv://...` (Atlas 3-node RS) with `retryWrites=true&w=majority` |
| `MONGO_MAX_POOL_SIZE` / `MIN_POOL_SIZE` | Recommended | `40` / `5` |
| `REQUIRE_TRANSACTIONS` | **Yes** | **`true`** (fail-closed guard for financial writes) |
| `JWT_SECRET` | Yes | CSPRNG `>= 32` chars stored in secrets manager (blocks placeholders in prod) |
| `JWT_EXPIRES_IN` | Recommended | e.g., `2h` or `1d` |
| `OTP_SECRET` | Recommended | Dedicated CSPRNG `>= 16` chars (otherwise HMAC-derived from `JWT_SECRET`) |
| `REDIS_URL` *OR* `REDIS_SENTINELS` + `REDIS_SENTINEL_NAME` + `REDIS_PASSWORD` + `REDIS_TLS` | Yes (HA) | Cache + Socket.IO Redis adapter (`allkeys-lru`) |
| `RATELIMIT_REDIS_URL` (+ `RATELIMIT_REDIS_PASSWORD`, `RATELIMIT_REDIS_TLS`) | Recommended | Dedicated `noeviction` Redis instance isolating lockout counters from cache eviction |
| `INTERNAL_METRICS_KEY` | Yes (obs) | CSPRNG `>= 16` chars (fail-closed `404` when unset; header `X-Internal-Metrics-Key`) |
| `TRUST_PROXY_HOPS` | Yes | `1` behind single L7 LB / Nginx overwriting `X-Forwarded-For` |
| `FRONTEND_URL` / `CORS_ORIGINS` | Yes | Exact HTTPS staging origin(s) — no wildcards |
| `LOGIN_IP_RATE_LIMIT_MAX` / `LOGIN_ACCOUNT_RATE_LIMIT_MAX` | Optional | Defaults `60` / `5` failed per `15m` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` (or `_PATH`) | Yes (if FB auth) | Staging Firebase project service account (RSA `>= 2048`-bit) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Yes (email) | Dedicated transactional SMTP over TLS (`587` or `465`) |

## 2. External Owner Provisioning Checklist

- [ ] **MongoDB Atlas M10+ (3-node RS, MongoDB 8.x)** — private VPC peering/allowlist, TLS, PITR backups enabled.
- [ ] **Managed HA Redis (cache/adapter)** + optional **dedicated `noeviction` Redis** for rate limits (TLS + AUTH).
- [ ] **TLS Certificate & DNS** — managed cert (Let's Encrypt / ACM / Cloudflare Origin CA), staging subdomain, A/AAAA/CNAME records.
- [ ] **Secrets Manager** — inject all secret env vars securely (never commit `.env` or service accounts).
- [ ] **Staging Firebase Project** — interactive sign-in test + authorized domain configured.
- [ ] **Transactional SMTP Provider** — SPF, DKIM, DMARC records verified (`PASS`).
- [ ] **Private Monitoring Stack** — Prometheus + Alertmanager scraping `/api/internal/metrics/prom` over private VPC only (never public proxy).
- [ ] **Owner Decisions:**
  - Historical `microlend` DB loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy — remains **UNRESOLVED**).
  - Approve proposed RPO/RTO targets (`<=5 min` / `<=30 min` Atlas).

## 3. Controlled Deployment Sequence & Rollback

1. Provision MongoDB, Redis, SMTP, Firebase, DNS, and Secrets Manager.
2. Run **non-destructive index preflight** (`g01_safe_index_migration.js` dry-run first!) against the **empty/staging** DB.
3. Deploy 2 stateless `node:24-alpine` backend instances behind [`infra/nginx.production.conf`](file:///<workspace>/infra/nginx.production.conf) (or managed L7 ingress).
4. Verify `/api/health` returns `200`, `database: "connected"`, `redis: "connected"`, `socketAdapter: "redis"`.
5. Verify `/api/internal/metrics` returns **`403`** externally, **`200`** from private VPC scraper (`alerts.rateLimitDegraded: false`, `mongo.isWritablePrimary: true`, `redis.rateLimitRedisMode`).
6. Deploy frontend static build (`vite build` → CDN) pointing to staging HTTPS API origin.
7. Run **post-deployment smoke checklist**: signup/login, Flat Monthly Simple loan preview & create, payment + idempotent replay, borrower reports/history, password reset email (SPF/DKIM/DMARC `PASS`), interactive Google/Phone Firebase login, WSS real-time update, and password-change cross-node revocation.
8. **Rollback Procedure:** Shift ingress traffic back to prior immutable container tag/image digest; database changes remain additive/backward-compatible (never auto-drop indexes or reverse financial records without verified backup restore).

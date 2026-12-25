# IRA — Final Architecture Overview

**Date:** 2026-12-22

---

## 1. System Topology

```mermaid
flowchart TB
  Web["Web SPA (React 18 + Vite + TS, CDN)"] --> LB["TLS 1.2/1.3 L7 LB / Nginx\n(blocks /api/internal/* -> 403)"]
  Mob["Mobile (Expo / RN: Borrower + Lender)"] --> LB
  LB --> BE1["IRA Backend Node A\n(Node.js 24 LTS, Express 5, Socket.IO)"]
  LB --> BE2["IRA Backend Node B\n(Node.js 24 LTS, Express 5, Socket.IO)"]
  BE1 --> Mongo["MongoDB 8.x 3-Node RS\n(REQUIRE_TRANSACTIONS=true, w=majority)"]
  BE2 --> Mongo
  BE1 --> RedisCache["HA Cache & Socket.IO Redis\n(allkeys-lru, Sentinel/Managed)"]
  BE2 --> RedisCache
  BE1 --> RedisRL["Dedicated Rate-Limit Redis\n(noeviction, atomic Lua counters)"]
  BE2 --> RedisRL
  BE1 --> FB["Firebase Admin v14\n(Modular ID-Token Verify)"]
  BE2 --> SMTP["Transactional SMTP\n(TLS, SPF/DKIM/DMARC)"]
  Prom["Private Prometheus + Alertmanager\n(9 alert rules)"] --> Relay["Private Nginx Metrics Relay\n(injects X-Internal-Metrics-Key)"]
  Relay --> BE1
  Relay --> BE2
  Bkp["Scheduled Backup Job\n(mongodump -> AES-256-GCM + HMAC -> Offsite)"] --> S3["Immutable Offsite Storage\n(Object Lock, >= 30d)"]
  Bkp --> Status["BACKUP_STATUS_FILE\n(scope=offsite_verified|local_only)"]
  Status --> BE1
```

## 2. Core Architectural Contracts

- **Canonical Interest Model:** `FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH` (`totalInterest = principalAmount * (interestRate / 100) * durationMonths`); legacy records resolve to `LEGACY_STORED_VALUES`.
- **Session Revocation:** Numeric `tokenVersion` on `User` verified on **every** REST request and Socket.IO handshake against MongoDB; incremented atomically on password change/reset.
- **Horizontal Scaling:** Stateless backends, `@socket.io/redis-adapter` (`maxRetriesPerRequest: null`), cursor-based Redis `SCAN` invalidation (no blocking `KEYS`).
- **Rate Limiting:** Layered NAT-friendly IP cap + per-account failed-login lockout keyed by HMAC-SHA256 (zero raw PII in Redis) on dedicated `noeviction` Redis; bounded process-local fallback with `IRARateLimitDegraded` alert.
- **Observability:** Protected `/api/internal/metrics` & `/api/internal/metrics/prom` (timing-safe `X-Internal-Metrics-Key`, fail-closed `404` when unset, blocked publicly with `403`).
- **Mobile Architecture:** `mobile/packages/shared/` + actively routed `mobile/src/screens/Lender/RecordPaymentScreen.tsx` (both now enforce `Idempotency-Key` & safe retry). *(Note: `mobile/eas.json` still references legacy Render URL `[legacy LendWise hostname redacted]` — update prior to staging/production mobile builds.)*

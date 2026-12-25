# IRA Phase H-05 — Production Infrastructure Architecture

**Date:** 2026-12-22  
**Target Capacity:** 100+ concurrent active users (horizontally scalable to 500–1,000+ with node/tier scaling)  
**Scope:** Architecture specification & tradeoffs (no paid cloud resources provisioned; no deployment performed)

---

## 1. Recommended Production Architecture Diagram

```mermaid
flowchart TB
    Users["Web & Mobile Clients (HTTPS / WSS)"] --> Edge["Managed Edge / LB / TLS 1.2+ Termination\n(HSTS, WAF, DDoS, strict X-Forwarded-For)"]
    Edge -->|"Internal HTTP, 1 trusted hop"| API_A["IRA Backend A\nnode:24-alpine, non-root"]
    Edge -->|"Internal HTTP, 1 trusted hop"| API_B["IRA Backend B\nnode:24-alpine, non-root"]
    Edge -->|"Static SPA / CDN"| FE["Frontend Build (Vite dist)"]

    API_A --> Mongo[("MongoDB 8.x 3-Node Replica Set\n(Atlas M10+ Recommended / Self-Managed)\nREQUIRE_TRANSACTIONS=true")]
    API_B --> Mongo

    API_A --> Redis[("Redis 7 HA\n(Managed HA / Primary + Replica + 3 Sentinels)\nCache + Rate Limits + Socket.IO Adapter")]
    API_B --> Redis

    API_A --> SMTP["Managed Transactional SMTP (TLS 587/465)\nPassword Reset & OTP"]
    API_B --> SMTP

    API_A --> FB["Firebase Admin v14\nID-Token Verification (RSA-2048+)"]
    API_B --> FB

    Prom["Internal Metrics Scraper\n(Private VPC only + X-Internal-Metrics-Key)"] -.->|"/api/internal/metrics"| API_A
    Prom -.->|"/api/internal/metrics"| API_B

    Mongo --> Backup["Encrypted Automated Backups\n(PITR / Daily Snapshots + Offsite Copy)"]
```

---

## 2. Hosting Option Comparisons

### A. Database (MongoDB 8.x Three-Node Replica Set)

| Criterion | **MongoDB Atlas (3-Node RS, M10+)** — *Recommended* | Self-Managed 3-Node RS (Docker/VMs) |
|---|---|---|
| High Availability & Failover | Automated multi-AZ election, patched OS/engine | Manual keyfile, TLS certs, upgrades, quorum & disk mgmt |
| Multi-Document ACID | Native (`REQUIRE_TRANSACTIONS=true`) | Native (`REQUIRE_TRANSACTIONS=true`) |
| Backups & PITR | Continuous cloud backup, encrypted at rest, 1-click PITR | Cron `mongodump --gzip` + KMS encryption + offsite S3 + drill |
| Operational Complexity | **Low** | **High** (DBA on-call required) |
| Cost Drivers | Cluster tier (`M10+`), storage IOPS, snapshot retention, egress | 3× compute VMs, 3× SSD volumes, backup storage, engineering time |
| Security Defaults | SCRAM/X.509, TLS required, IP allowlist/VPC peering, audit logs | Must harden keyfile, firewall, TLS, log rotation manually |

### B. Redis (Caching, Distributed Rate Limits & Socket.IO Adapter)

| Criterion | **Managed HA Redis (Primary + Standby + Auto-Failover)** — *Recommended* | Self-Managed Primary + Replica + 3 Sentinels |
|---|---|---|
| Failover | Automatic, managed TLS & auth | Requires 3 odd-count Sentinel voters + client Sentinel config |
| Latency & Blast Radius | Low intra-region VPC latency | Good intra-VPC; higher ops burden |
| Cost Drivers | Memory tier (`256 MB – 1 GB` ample for 100–500 users), HA replica | 3–5 small VMs/containers + monitoring |
| Rate-Limit Degraded Mode | Rare; still falls back locally on transient outage | Same local fallback limitation (no cross-instance lockout during outage) |

### C. Application & Frontend Hosting

| Layer | Recommended Pattern | Key Requirements |
|---|---|---|
| **Backend API (`2+` instances)** | Stateless `node:24-alpine` containers behind L7 LB | `UV_THREADPOOL_SIZE=8`, `TRUST_PROXY_HOPS=1`, `REQUIRE_TRANSACTIONS=true`, `INTERNAL_METRICS_KEY` (private scraper only), `NODE_ENV=production`, `JWT_SECRET >= 32 chars` |
| **Reverse Proxy / Ingress** | Managed LB or Nginx (TLS 1.2/1.3) | HTTP→HTTPS 301, HSTS, WSS `/socket.io/`, `client_max_body_size 1m`, block `/api/internal/*` externally |
| **Frontend SPA** | Static CDN (Vercel / Cloudflare / S3+CloudFront) | Immutable hashed asset caching, SPA fallback to `index.html`, CSP headers |

---

## 3. Recommended Production Stack

- **Database:** MongoDB Atlas M10+ (3-node multi-AZ replica set, MongoDB 8.x, TLS enforced, private peering/IP allowlist, continuous backup/PITR).
- **Redis:** Managed HA Redis 7 (TLS + AUTH enabled, `maxmemory-policy allkeys-lru` for cache — or **separate** Redis logical DB/instance with `noeviction` for strict rate-limit/session durability as traffic scales).
- **Compute:** 2+ stateless `node:24-alpine` backend containers (2 vCPU / 1–2 GB RAM each easily handles 100+ concurrent users based on H-02's ~107 MiB steady-state RSS).
- **Frontend:** Existing Vite production build hosted on static CDN edge.
- **Email & Auth:** Managed transactional SMTP (SES / Postmark / SendGrid over TLS 587) + Firebase Auth (production service account stored in secrets manager, RSA `>=2048`-bit).
- **Observability:** Prometheus / Grafana (or cloud equivalent) scraping `/api/internal/metrics` **over private network only** with `X-Internal-Metrics-Key`, alerting on `[RATE_LIMIT_DEGRADED]`, Mongo non-primary state, elevated 5xx rate, transaction failures, and event-loop p95 > 50 ms.

> [!NOTE]
> **Critical Redis Eviction Note:** For Phase H-05 and small-scale launch, `allkeys-lru` prevents OOM under cache growth; however, under heavy memory pressure it could evict rate-limit keys early. Using a dedicated rate-limit Redis instance (or `volatile-lru` with TTL on caches and strict `maxmemory` headroom — H-02 peaked at only `2.46 MiB`) avoids evicting active lockout counters.

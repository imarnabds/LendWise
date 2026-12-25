# IRA — Zero-Cost (\$0/mo) Architecture & Honest Trade-Offs

**Date:** 2026-12-22  
**Cost Ceiling:** **`$0.00 / month`**  
**Target Classification:** **Free-Tier Pilot Ready (NOT Production-Grade Multi-AZ HA)**

---

## 1. Architecture Diagram (Strictly \$0/Month)

```mermaid
flowchart TB
  User["Users (Web / Mobile)"] --> CF["Cloudflare Pages Free\n(*.pages.dev, $0, No Card, Unlimited Static BW)"]
  User --> Edge["HTTPS Tunnel / Nginx TLS\n(Cloudflare Tunnel Free or Free VM Nginx)"]
  Edge --> BE["IRA Backend (1× Node.js 24 / Express 5)\n(Oracle Always Free ARM 2 OCPU/12GB OR Local HW)"]
  BE --> Atlas["MongoDB Atlas M0 Free\n(512 MB, 100 ops/s, ACID tx, No Native Backups)"]
  BE --> RCache["Self-Hosted Redis Cache\n(128 MB, allkeys-lru)"]
  BE --> RRL["Self-Hosted Redis Rate Limit\n(64 MB, noeviction)"]
  BE --> FB["Firebase Spark Free\n(Google + Email/Password ONLY — NO SMS OTP)"]
  BE --> Brevo["Brevo Free SMTP\n(300 emails/day hard cap)"]
  Prom["Self-Hosted Prometheus\n(14d / 1 GB cap, 9 rules)"] --> Relay["Private Nginx Metrics Relay"]
  Relay --> BE
  Prom -.->|"Optional, no PII"| GC["Grafana Cloud Free\n(10k series, 14d, No Card)"]
  Bkp["Daily backup_encrypt_verify.sh\n(AES-256-GCM + HMAC, 30d local retention)"] --> Disk["Free Volume / Owner Sync\n(scope=local_only until offsite verified)"]
```

## 2. Honest Trade-Offs vs. Earlier Paid M10+ / Managed-HA Design

| Property | Earlier Paid M10+ Design *(Superseded)* | Strict \$0 Free-Tier Architecture *(Active)* |
|---|---|---|
| Monthly Cost | Paid (multi-hundred \$/mo) | **`$0.00 / month`** |
| Backend Availability | 2+ instances, multi-AZ | **1 instance — single point of failure** |
| Redis HA | Managed multi-zone HA | **2 processes on 1 VM (eviction isolation ONLY, NO HA)** |
| Database Capacity | Atlas M10+, PITR, custom backup | **Atlas M0: `512 MB`, `100 ops/sec`, pauses at 30d idle, NO PITR** |
| Email Quota | Unlimited paid transactional | **Brevo Free: `300/day` hard cap + footer badge** |
| Phone SMS OTP | Paid Blaze SMS | **Disabled (replaced by Google + Email/Password + IRA email OTP)** |
| Offsite Backups | Immutable Object Lock bucket | **Local encrypted + manual/free owner sync (`R2` excluded — requires card)** |
| Uptime SLA | Formal cloud SLA | **None** |
| Classification | Production-ready candidate | **Free-Tier Pilot Ready (NOT production-grade)** |

## 3. Preserved Application Core (Zero Rewrite Needed)

- Canonical **`FLAT_MONTHLY_SIMPLE`** / `PERCENT_PER_MONTH` interest model & `LEGACY_STORED_VALUES`.
- MongoDB ACID transactions (`REQUIRE_TRANSACTIONS=true`, works on Atlas M0 Free!).
- Payment idempotency, `503 DB_ELECTION_UNAVAILABLE > 409 TRANSACTION_CONFLICT`, web/shared/legacy mobile safe retry.
- `tokenVersion` revocation across REST + Socket.IO, native `bcrypt@6.0.0`, PII-safe Winston redaction, `AES-256-GCM` + independent `HMAC-SHA256` backups.
- **No architecture rewrite required:** Express 5 + Node.js 24 runs unchanged via [`docker-compose.free.yml`](file:///<workspace>/docker-compose.free.yml).

## 4. Lifecycle Readiness Distinction

| Tier | IRA Status Under \$0 Policy |
|---|---|
| **Development Ready** | **Yes** |
| **Free-Tier Pilot Ready** | **Config Ready** (awaiting owner free-tier sign-ups + PR 1–5 commit + frontend `11` advisory fix) |
| **Staging Validated** | **No** (not deployed yet) |
| **Production Ready** | **No** (free-tier single-node pilot MUST NOT be declared production-grade) |

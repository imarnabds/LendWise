# IRA — Final Staging Acceptance Report

**Date:** 2026-12-22  
**Staging Deployment Status:** **`NO-GO — NOT DEPLOYED`**

---

## 1. Seven Hard Staging Entry Gates

| Gate | Requirement | Status |
|---|---|---|
| **G1** | Cloud staging infrastructure provisioned & verified (Atlas, HA + `noeviction` Redis, ≥ 2 backends, TLS/WSS LB, CDN, KMS, VPC, Prometheus/Alertmanager, Object Lock backup bucket) | **`BLOCKED — Owner Action Required`** |
| **G2** | Live staging Firebase user-signed token & dedicated transactional SMTP (SPF/DKIM/DMARC) verified | **`BLOCKED — Owner Action Required`** |
| **G3** | Release candidate PR 1–5 reviewed & committed | **`BLOCKED — Owner Action Required`** |
| **G4** | Immutable backend container SHA & frontend CDN build identifiers | **`BLOCKED — Owner Action Required`** |
| **G5** | Verified staging rollback mechanism | **`NOT TESTED — No evidence`** (design documented) |
| **G6** | Staging backup/restore strategy verified (KMS + offsite Object Lock + scheduler) | **`NOT TESTED — No evidence`** (local Docker PASS) |
| **G7** | Explicit written owner authorization for staging deployment | **`BLOCKED — Owner Action Required`** |

## 2. Post-Provisioning Staging Acceptance Tests (Execute Only After G1–G7 Clear)

- Read-only `hello: 1` check on Atlas (`setName != null`, TLS, `isWritablePrimary: true`).
- Separate Redis cache (`allkeys-lru`) & rate-limit (`noeviction`) readiness checks over TLS+AUTH.
- `/api/internal/metrics/prom` returns `403` publicly, `200` privately via `nginx-metrics-relay`, scrapes both nodes, emits `scope="offsite_verified"`.
- End-to-end business smoke: signup/login, `FLAT_MONTHLY_SIMPLE` loan preview/create, payment + idempotent replay + changed-payload `409`, borrower history/reports, PDF/Excel exports, password reset email (`spf=pass`, `dkim=pass`, `dmarc=pass`), live Google/Phone Firebase sign-in, cross-instance password-change revocation, cross-instance Socket.IO delivery.
- Atlas Test Failover (`503 DB_ELECTION_UNAVAILABLE` → same-key retry), managed Redis failover, scheduled encrypted backup + restore drill, 10-min 100-VU TLS soak + post-soak idle WSS hold, and rollback rehearsal.

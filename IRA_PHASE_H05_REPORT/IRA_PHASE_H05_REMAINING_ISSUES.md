# IRA Phase H-05 — Remaining Issues & Pre-Launch Checklist

**Date:** 2026-12-22  
**Status:** Open items carried forward transparently after Phase H-05.

---

| ID | Priority | Item | Notes |
|---|---|---|---|
| `H05-REM-01` | **P0 (Pre-Prod)** | Provision **real managed cloud infrastructure** (MongoDB Atlas M10+ 3-node RS, Managed HA Redis, TLS cert, Managed SMTP, Secrets Manager) | Phase H-05 built and verified the isolated local equivalents only; zero paid resources provisioned, zero deployment performed. |
| `H05-REM-02` | **P1** | Original `microlend` DB loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) | Remains **`UNRESOLVED — OWNER DECISION REQUIRED`**. Never auto-corrected. |
| `H05-REM-03` | **P2** | End-to-end live **user-signed Firebase ID token** verification in staging | Procedure documented in `IRA_PHASE_H05_TLS_NETWORK_SECURITY_REPORT.md`; remains **UNVERIFIED** pending interactive client auth session. |
| `H05-REM-04` | **P2** | Real production SMTP provider delivery + SPF/DKIM/DMARC verification | Verified locally against `axllent/mailpit:v1.22.3` sink only; configure real provider credentials for staging/prod. |
| `H05-REM-05` | **P2** | Separate Redis eviction policy for rate-limit keys vs cache (`noeviction` vs `allkeys-lru`) | At small scale (`<10 MiB` used) `allkeys-lru` has massive headroom; split instances or use `volatile-lru` when scaling beyond 500+ active users. |
| `H05-REM-06` | **P2** | Avoid Sentinel hostname `+tilt` trap in self-managed Docker/VM setups | Monitor Redis by stable numeric IP (documented in `IRA_PHASE_H05_REDIS_HA_REPORT.md`), or prefer managed HA Redis. |
| `H05-REM-07` | **P2** | Note on Redis outage rate-limit degraded mode | Local-memory fallback prevents failing open per process, **but does NOT share lockout counters across backend instances during an outage**. Alert on `alerts.rateLimitDegraded === true`. |
| `H05-REM-08` | **P3** | `swagger-jsdoc@6.2.8` / `glob@7.1.6` (2 moderate prod) & `jest@29.7.0` / `glob@7.1.6` (17 moderate dev-only) | Inherited from H-04; zero critical/high vulnerabilities anywhere. Plan Jest 30+ upgrade to remove `jose` CJS stub. |
| `H05-REM-09` | **P3** | Confirm `k6` failover runs *concurrently* during active mid-run MongoDB/Redis kill | H-05 ran dedicated failover probe loops (`40/40` reads across 11.9 s Mongo election, live Sentinel failover) separately from the `k6` 100-VU TLS read & mixed RW runs. |
| `H05-REM-10` | **P3** | Owner approval of proposed RPO/RTO targets (`<=5 min` / `<=30 min` Atlas) | Documented as proposals in `IRA_PHASE_H05_BACKUP_RESTORE_DR_REPORT.md`. |

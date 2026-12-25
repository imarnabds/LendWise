# IRA Phase H-03 — Remaining Issues & Deferred Items

**Date:** 2026-12-21  
**Status:** Open items carried forward transparently after Phase H-03.

---

| ID | Priority | Item | Reason Deferred / Recommended Next Step |
|---|---|---|---|
| `H03-REM-01` | **P2** | Upgrade runtime **`node:20-alpine` → `node:22-alpine`** + evaluate **`firebase-admin@13.10.0 → 14.7.0`** | Closes 8 of the 10 remaining moderate prod advisories (`uuid@9` chain). Blocked on Node 20 EOL/22 migration and real Firebase credentials for regression testing. |
| `H03-REM-02` | **P3** | `swagger-jsdoc@6.2.8` / `glob@7.1.6` (2 moderate prod advisories) | Upstream has no non-downgrade fix yet. Revisit when `swagger-jsdoc` ships a release using `glob >= 14.0.6`. Do NOT downgrade to `1.2.1`. |
| `H03-REM-03` | **P3** | `jest@29.7.0` / `glob@7.1.6` (17 moderate dev-only advisories) | Evaluate upgrading to Jest 30+ in a dedicated test-tooling phase (note: Jest 30 may also simplify ESM/dynamic-import handling for `mongodb@7.9+`). Do NOT downgrade to `19.0.2`. |
| `H03-REM-04` | **P2** | Expose `getRateLimitStoreMetrics()` on an authenticated internal/admin health or metrics endpoint | Currently exported from `redisRateLimitStore.js` and verified in unit tests; wire to Prometheus/alerting endpoint during observability phase (keep unauthenticated `/api/health` minimal). |
| `H03-REM-05` | **P0 (Pre-Prod)** | 3-node MongoDB replica set (or Atlas) + HA Redis + TLS + real SMTP verification | Inherited from H-02; single-node RS proves ACID, not failover. |
| `H03-REM-06` | **P1** | Original `microlend` DB loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) | Remains **`UNRESOLVED — OWNER DECISION REQUIRED`**. Never auto-corrected. |
| `H03-REM-07` | **P3** | Multi-instance Redis outage drill (documented behavior) | Automated failure-injection tests prove single-process degraded fallback; remember local memory does **not** share lockout counters across nodes during an outage. |

# IRA Phase H-04 — Remaining Issues & Deferred Items

**Date:** 2026-12-21  
**Status:** Open items carried forward transparently after Phase H-04.

---

| ID | Priority | Item | Notes |
|---|---|---|---|
| `H04-REM-01` | **P3** | `swagger-jsdoc@6.2.8` / `glob@7.1.6` (2 moderate prod advisories) | No non-downgrade fix upstream yet. Startup-only static globs; zero user input. Do NOT downgrade to `1.2.1`. |
| `H04-REM-02` | **P3** | `jest@29.7.0` / `glob@7.1.6` (17 moderate dev-only) + `jest.config.js` `jose` stub | Upgrade to **Jest 30+** in a future test-tooling phase to eliminate both the 17 dev-only moderates AND the `jose@6` ESM stub (plus verify `mongodb@7.9+` dynamic import handling). Do NOT downgrade to `19.0.2`. |
| `H04-REM-03` | **P2** | End-to-end live **user-signed** Firebase ID token check | Real `firebase-admin@14.7.0` initialized against configured credentials (`rsaBits: 2048`) and rejected malformed token with `auth/argument-error`; full happy-path live token verification requires an interactive client Firebase Auth session (staging QA). |
| `H04-REM-04` | **P2** | Wire `getRateLimitStoreMetrics()` to authenticated admin/internal metrics endpoint | Inherited from H-03; avoid exposing limiter internals on public `/api/health`. |
| `H04-REM-05` | **P0 (Pre-Prod)** | 3-node MongoDB replica set (or Atlas) + HA Redis + TLS + real SMTP verification | Inherited from H-02/H-03; single-node RS proves ACID only, not failover. |
| `H04-REM-06` | **P1** | Original `microlend` DB loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) | Remains **`UNRESOLVED — OWNER DECISION REQUIRED`**. Never auto-corrected. |
| `H04-REM-07` | **P3** | Plan future **Node.js 26 Active LTS** check (EOL `2029-04-30`) | Node 24 LTS is supported through `2028-04-30`; revisit in 2027. |

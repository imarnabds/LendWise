# IRA Phase H-02 — Remaining Issues & Production Follow-Ups

**Date:** 2026-12-21  
**Status:** Open items carried forward honestly after Phase H-02 (zero fabrication)

---

## 1. Security & Dependency Remediation (Selective Patching Required)

| ID | Priority | Item | Notes |
|---|---|---|---|
| `H02-REM-01` | **P1** | `backend` `npm audit`: **`26` prod vulnerabilities** (`4` critical, `7` high, `15` moderate) / `45` total | Do **NOT** run blanket `npm audit fix --force` (would downgrade `jest@29→25` and `swagger-jsdoc@6→1`). Plan selective upgrades targeting `mongoose`/`mongodb`, `proxy-addr`, `engine.io`, `body-parser`, `morgan`, and `nodemailer`, plus evaluate `firebase-admin@14`. |
| `H02-REM-02` | **P3** | Move `bcryptjs` from `dependencies` to `devDependencies` (or replace with static fixture hashes) | Currently retained in `backend/package.json` solely so `phaseH01Scaling.test.js` can generate legacy `$2b$`/`$2a$` test hashes. |

## 2. Database & Infrastructure Readiness

| ID | Priority | Item | Notes |
|---|---|---|---|
| `H02-REM-03` | **P0 (Pre-Prod)** | Provision **3-node MongoDB replica set** (or MongoDB Atlas) + managed HA Redis | Load tests ran on a single-node replica set (`lt-rs0`); this proves ACID transactions, NOT multi-node failover/HA. |
| `H02-REM-04` | **P1** | Historical `microlend` DB loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy) | Remains **`UNRESOLVED — OWNER DECISION REQUIRED`**. Never auto-corrected. |
| `H02-REM-05` | **P2** | Loan search query indexing (`/api/loans?search=...`) | Periodic MongoDB CPU spikes (`88–102%`) occurred during the 10-min soak under regex search; evaluate anchored prefix/text/Atlas Search indexing as loan counts scale beyond `10k+`. |
| `H02-REM-06` | **P2** | Validate TLS, WAN latency, and production reverse-proxy `TRUST_PROXY_HOPS` | Load test ran over loopback Docker bridge HTTP without TLS termination. |

## 3. Observability & Test Coverage Gaps

| ID | Priority | Item | Notes |
|---|---|---|---|
| `H02-REM-07` | **P2** | Automated unit/fault-injection test for `RedisRateLimitStore` fallback on live Redis drop | Currently verified in live healthy Redis mode; adding a Jest test mocking `client.eval` rejection will lock down fallback behavior in CI. |
| `H02-REM-08` | **P3** | `100`-login simultaneous single-process burst & `k6` `p(99)` summary percentile | Single-process benchmark covered `5 / 10 / 20 / 50` concurrent logins; `k6` `--summary-export` reports `p(90)` / `p(95)` / `max` (add `--summary-trend-stats="avg,min,med,max,p(90),p(95),p(99)"` in future runs). |
| `H02-REM-09` | **P3** | Real SMTP delivery check & `backend` `package.json` internal name (`lendwise-api`) | Internal package/DB names intentionally preserved for compatibility; SMTP reset email requires production credentials before go-live. |
| `H02-REM-10` | **P3** | Write-heavy sustained `k6` soak | Phase H-02 certified read-heavy sustained 100-VU traffic (`55,104` GETs) + 1 mid-soak payment + separate 10-way concurrent race + 40-login `auth_burst`. A dedicated sustained mixed read/write `k6` script is recommended before peak-volume launch. |

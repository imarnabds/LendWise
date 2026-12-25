# IRA Phase H-02 — `k6` Configuration & Workload Report

**Date:** 2026-12-21  
**Scope:** Workstream H02-04 — Pinned `k6` Docker tooling & reusable load-test scripts  
**Status:** **CONFIGURED & EXECUTED**

---

## 1. Tool Selection & Pinning

- **Image:** `grafana/k6:0.55.2` (official Grafana release, pinned tag — no `:latest`)
- **Digest:** `sha256:3cd0ae83b47a29b273193eb998740c3b0e219fc34cdf579b90a8fc1698f5c025`
- **Network:** Runs directly inside isolated Docker bridge network `ira-lt-net` targeting `http://ira-lt-proxy:80` (Nginx load balancer distributing across `ira-node-a` and `ira-node-b`).
- **Safety:** Never targets production or the original `microlend` database; mounts `/scripts` read-only (`:ro`) and exports summary JSON to a scratch directory outside Git.

---

## 2. Reusable Scripts ([`loadtest/k6/`](file:///<workspace>/loadtest/k6/))

### A. `sustained_100vu.js` (Primary 10-Minute Sustained 100-VU Certification)
- **Executor:** `stages` ramping load model
- **Profile (`11m55s` total):**
  1. `20s` → `5` VUs (smoke)
  2. `20s` → `10` VUs (baseline)
  3. `20s` → `25` VUs (load tier 1)
  4. `20s` → `50` VUs (load tier 2)
  5. `20s` → `75` VUs (load tier 3)
  6. **`10m` → `100` VUs (mandatory sustained steady-state hold)**
  7. `15s` → `0` VUs (ramp-down & recovery)
- **Role mix:** `20%` Lenders (`vu % 5 === 0`, 25 accounts), `80%` Borrowers (100 accounts)
- **Route mix:**
  - Lender: `/api/loans/dashboard`, `/api/loans?page=1&limit=20`, `/api/loans?search=Borrower`, `/api/payments?page=1&limit=20`, `/api/payments/reports`, `/api/auth/me`
  - Borrower: `/api/loans?page=1&limit=20`, `/api/payments?page=1&limit=20`, `/api/payments/reports`, `/api/auth/me`
- **Think time:** `sleep(0.5 + Math.random())` (`0.5 s – 1.5 s`, realistic human pacing)
- **Custom metrics & pass/fail thresholds:**
  - `http_req_failed`: `rate<0.01`
  - `ira_read_latency_ms`: `p(95)<500`
  - `ira_unexpected_errors`: `count==0`
  - `ira_node_a_hits` / `ira_node_b_hits` (tracks `X-Instance-Id` distribution)

> [!IMPORTANT]
> **Workload Comparison Caveat:** This `k6` profile simulates realistic concurrent users with `0.5–1.5 s` think time over ~12 minutes. It is **not** directly comparable in raw RPS to Phase H-01's 20-second Node harness zero-think-time burst (`759.5 RPS`), which intentionally saturated throughput without user pacing.

### B. `auth_burst.js` (Isolated Authentication Burst Scenario)
- **Executor:** `per-vu-iterations` (`20` VUs × `2` iterations = `40` concurrent logins, `maxDuration: 30s`)
- **Custom metrics & thresholds:**
  - `ira_login_unexpected_err`: `count==0`
  - `ira_login_latency_ms`: `p(95)<1500`
  - Separate counters for `ira_login_ok` (`200`) and `ira_login_429` (`429`)

---

## 3. Ephemeral Token & Credential Files

Before running `k6`, `scratch/h02_ops.js prep` generates two temporary files inside `loadtest/k6/`:
- `tokens.json` (25 lender + 100 borrower disposable JWTs)
- `auth_users.json` (40 disposable borrower email/password pairs)

Both files contain **disposable load-test credentials only** and are deleted immediately after the soak completes.

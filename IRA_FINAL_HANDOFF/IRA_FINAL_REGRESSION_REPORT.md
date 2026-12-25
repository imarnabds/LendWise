# IRA — Final Regression Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**Host Node.js:** `v24.18.0` | **Docker Engine:** `29.6.2`

---

## 1. Fresh Master-Completion Suite Results

| Suite / Check | Exact Command | Result | Duration | Evidence Label |
|---|---|---:|---:|---|
| **Backend Jest** | `npx.cmd jest --runInBand --forceExit` | **`25 / 25` suites, `275 / 275` tests PASS** (`0` failed, `0` skipped) | **`54.544 s`** | `PASS — Implemented & Verified` |
| **Mobile Jest** | `npx.cmd jest` | **`8 / 8` suites, `33 / 33` tests PASS** (`0` failed, `0` skipped) | **`7.277 s`** | `PASS — Implemented & Verified` |
| **Frontend Build** | `npm.cmd run build` (`tsc -b && vite build`) | **`3,054` modules, `0` errors** | **`12.78 s`** | `PASS — Implemented & Verified` |
| **Prometheus Config & Alert Rules** | `promtool check config` / `check rules` (`prom/prometheus:v3.2.1`) | **`prometheus.yml` valid + `9` rules valid** | `< 5 s` | `PASS — Locally Tested Only` |
| **Docker Compose Validation** | `docker compose -f <file> config --quiet` | **`4 / 4` valid** (`docker-compose.yml` fails closed without `JWT_SECRET`, passes with env) | `< 3 s` | `PASS — Locally Tested Only` |
| **Backend Prod Audit** | `npm.cmd audit --omit=dev --json` | **`0` vulnerabilities** | `< 10 s` | `PASS — Implemented & Verified` |
| **Frontend Prod Audit** | `npm.cmd audit --omit=dev --json` | **`11` advisories** (`1` crit, `8` high, `2` mod) | `< 10 s` | **`FAIL — Advisories Found`** |

## 2. Historical Local Infrastructure / Load Benchmarks (Earlier Phases — Not Re-Run Today)

| Test | Measured Result | Phase | Evidence Label |
|---|---|---|---|
| 10-min 100-VU TLS 1.2/1.3 soak (`h06_sustained_tls_100vu.js`) | `63,083 / 63,083` HTTP `200` (`0%` err), `p50=4.95 ms`, `p95=10.27 ms`, `p99=15.05 ms`, `100/100` WSS (21/21 samples) | H-06 | `PASS — Locally Tested Only` |
| 60-VU mixed RW + live failover reconciliation | `500` loans, `5,823` payments, `0` invariant fails, `0` ledger fails | H-06 | `PASS — Locally Tested Only` |
| Live 3-node MongoDB 8.0 election + retry (`8D`) | `1,032 ms` election, `503 DB_ELECTION_UNAVAILABLE`, `1/10` race accepted, `0` dups/fails | H-10 | `PASS — Locally Tested Only` |
| Live `mongodump → strict GCM+HMAC → restore` (`8A`) | Exact bytes + index & balance parity + tamper cleanup | H-09 | `PASS — Locally Tested Only` |
| Offsite backup strict policy (`5/5`) | Missing/fail/success/local-only/partial cleanup | H-10 | `PASS — Locally Tested Only` |
| Live dedicated `noeviction` Redis outage/recovery (`8B`) | Fallback `degraded: true` → auto-recovery `degraded: false, recoveries: 1` | H-09 | `PASS — Locally Tested Only` |

## 3. Not Tested / Blocked

- Interactive Android/iOS mobile device QA: `BLOCKED — Environment Unavailable` (`NO_ADB_IN_PATH`, `NO_EMULATOR_IN_PATH`).
- Staging live Firebase token, dedicated transactional SMTP, cloud infrastructure, Atlas failover, and staging load test: `BLOCKED — Owner Action Required` / `NOT TESTED — No evidence`.

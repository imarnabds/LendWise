# IRA — Final Remaining Issues & Risks

**Date:** 2026-12-22

---

## 1. Open Technical Issues

| ID | Issue | Severity | Status / Plan |
|---|---|---|---|
| **FIN-TECH-01** | **Frontend `npm audit --omit=dev` has `11` advisories** (`1` critical `websocket-driver`, `8` high incl. `zod`, `react-router`, `engine.io-client`, `ws`, `firebase`, `@grpc/grpc-js`, `2` moderate `i18next`, `react-router-dom`) | **High** | **`FAIL — Advisories Found`** *(backend is **`0`**!)* — Remediate in a scoped, regression-tested frontend upgrade PR before staging/prod deploy. |
| **FIN-TECH-02** | `mobile/eas.json` points to legacy Render URL (`[legacy LendWise hostname redacted]`) | Medium | Update to owner-provisioned IRA staging/prod domains before EAS builds. |
| **FIN-TECH-03** | Unmounted legacy `backend/routes/dial2verify.js` logs raw phone numbers via `console.log` | Low | Confirmed NOT mounted in `server.js`; delete or migrate to Winston in cleanup PR. |
| **FIN-TECH-04** | `docker-compose.yml` has obsolete `version` attribute warning | Low | Remove `version` key in cleanup PR. |
| **FIN-TECH-05** | Single-attempt synchronous Nodemailer delivery | Medium (Post-Staging) | Plan durable email queue/worker with retries & DLQ post-staging. |
| **FIN-TECH-06** | Cross-instance lockout unavailable while dedicated rate-limit Redis itself is down | Known Tradeoff | Safe per-instance bounded fallback (`10,000` keys) + `IRARateLimitDegraded` alert (`15 s`). |

## 2. Blocked / Untested Items

- **Interactive Mobile Device E2E:** `BLOCKED — Environment Unavailable` (`NO_ADB_IN_PATH`, `NO_EMULATOR_IN_PATH`).
- **Cloud Staging Infra, Live Firebase Token, Dedicated Transactional SMTP, Scheduled Offsite Backup:** `BLOCKED — Owner Action Required`.
- **Atlas Failover, Managed Redis Failover (without Docker Desktop `+tilt`), Post-Soak Idle WSS, Staging Rollback Drill:** `NOT TESTED — No evidence` (must execute post-provisioning).
- **Historical `microlend` `₹2,000` Discrepancy (`6a9d345a75596161d6701f44`):** `BLOCKED — Owner Action Required` (original DB untouched).

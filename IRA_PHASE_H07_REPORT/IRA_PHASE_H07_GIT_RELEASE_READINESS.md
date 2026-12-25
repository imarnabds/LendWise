# IRA — Phase H-07 Git & Release Readiness Report

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**No automatic commits, stashes, resets, or pushes performed.**

---

## 1. Working-Tree Inventory (Grouped by Area)

| Bucket | Count | Contents |
|---|---:|---|
| `backend_core` | `44` | Models, services, controllers, middleware, routes, Redis/Firebase/SMTP configs, Dockerfile, lockfiles |
| `backend_tests` | `23` | Full Jest test suites (Phases A through H-07) |
| `backend_scripts` | `2` | Non-destructive index migration & helper scripts |
| `frontend_src` | `66` | IRA Dark Glassmorphism UI, `FLAT_MONTHLY_SIMPLE`, password reset, payment retry, locales |
| `frontend_other` | `4` | Vite/TS/HTML/package metadata |
| `mobile` | `9` | Shared API client, payment retry & types, tests, app metadata |
| `infra_docker` | `4` | `docker-compose.replica-set.yml`, `docker-compose.loadtest.yml`, `docker-compose.ha.yml`, `infra/` (`nginx`, `monitoring`, `scripts`) |
| `loadtest` | `1` | `loadtest/k6/` scripts (`ha_tokens.json` confirmed deleted) |
| `reports` | `15` | All phase audit/engineering report directories (`IRA_PHASE_*`, `MICROLEND_AUDIT_REPORT`) |
| `root_other` | `1` | `README.md` |
| **Total entries** | **`169`** | *(Pre-H-07: `167`; H-07 added `backend/tests/phaseH07Resilience.test.js` & `frontend/src/utils/paymentRetry.ts`; `infra/` & `mobile/.../__tests__/` already untracked dirs)* |

### Secret & Hygiene Scan
- **Tracked/untracked `.env`, `.key`, `.pem`, `.p12`, `.pfx`, `serviceAccount`, or `ha_tokens.json` hits:** **`0`** (`potentialSecretFiles: []`).

---

## 2. Recommended Logical Commit / PR Grouping (Do Not Commit Until Owner Reviews)

1. **PR 1 — Financial Integrity & Security Core (Phases A, A-01, F-01–F-03):** `backend/utils/money.js`, `models/`, `services/`, `controllers/`, `middleware/auth.js`, `socket/`, `tests/phaseA*`, `interestModel*`, `phaseF*`.
2. **PR 2 — Brand Migration & Glassmorphism Web UI (Phase E / E-09):** `frontend/` components, pages, styles, locales, `README.md`.
3. **PR 3 — Scalability, Runtime Modernization & HA Infrastructure (Phases G–H-06):** `backend/Dockerfile`, `package*.json`, `config/redis.js`, `config/firebase.js`, `middleware/redisRateLimitStore.js`, `middleware/metrics.js`, `routes/internal.js`, `docker-compose.*.yml`, `infra/`, `loadtest/k6/`.
4. **PR 4 — Phase H-07 Hardening:** `infra/scripts/backup_crypto.js`, `infra/scripts/backup_encrypt_verify.sh`, `infra/monitoring/nginx-metrics-relay.conf.template`, `infra/monitoring/prometheus.yml`, `backend/middleware/errorHandler.js`, `backend/services/paymentService.js`, `frontend/src/api.ts`, `frontend/src/utils/paymentRetry.ts`, `frontend/src/pages/Lender/RecordPayment.tsx`, `mobile/packages/shared/src/api/*`, `mobile/packages/shared/src/types/payments.ts`, `backend/tests/phaseH07Resilience.test.js`, `mobile/packages/shared/src/__tests__/paymentRetry.test.ts`.
5. **PR 5 — Engineering & Audit Documentation:** `IRA_PHASE_*_REPORT/` directories (or keep archived in a dedicated docs branch/release artifact).

*(Run full `backend`, `mobile`, and `frontend` regressions after splitting each PR.)*

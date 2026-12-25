# IRA — Final Security Audit

**Date:** 2026-12-22

---

## 1. Live Dependency Vulnerability Audits (Executed Fresh Today)

| Package | Total | Critical | High | Moderate | Low | Info | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| **`backend` (`--omit=dev`)** | **`0`** | `0` | `0` | `0` | `0` | `0` | **`PASS — Implemented & Verified`** |
| **`frontend` (`--omit=dev`)** | **`11`** | **`1`** | **`8`** | **`2`** | `0` | `0` | **`FAIL — Advisories Found`** |

### Frontend Production Advisories Detail (No Blind `--force` Upgrades Executed)

| Package | Severity | Direct? | Fix Path | Reachability Note |
|---|---|:---:|---|---|
| `websocket-driver` | **Critical** | No | Non-major fix available | Transitive server-side WS parser (via Firebase SDK); not run as server in browser SPA, still upgrade! |
| `zod` | **High** | **Yes** | Non-major fix available | Direct validation dep — prioritize patch! |
| `react-router` | **High** | No | Non-major fix available | SSR/manifest advisories; SPA uses client routing, still patch! |
| `engine.io-client` / `ws` | **High** | No | Non-major fix available | Patch Socket.IO client lockfile. |
| `firebase` / `@firebase/firestore*` / `@grpc/grpc-js` | **High** | `firebase` Yes | `firebase@13.5.1` (**major**) | Requires separate regression-tested major upgrade; IRA frontend uses Firebase Auth only (not Firestore). |
| `react-router-dom` | **Moderate** | **Yes** | Non-major fix available | Patch with `react-router`. |
| `i18next` | **Moderate** | **Yes** | `i18next@27.2.16` (**major**) | Requires regression check of EN/BN locales. |

## 2. Application Security Controls Matrix

| Control | Status | Evidence |
|---|---|---|
| Native `bcrypt@6.0.0` password hashing + legacy hash compat | `PASS — Implemented & Verified` | H-02 benchmark + Jest |
| JWT hardening (`>= 32B` in prod, fail-closed, no hardcoded fallback) | `PASS — Implemented & Verified` | `backend/config/security.js`, `validateEnv.js` |
| `tokenVersion` revocation across REST + Socket.IO + password reset/change | `PASS — Implemented & Verified` | `phaseF03SessionRevocation.test.js` |
| RBAC & tenant isolation (lender-only payments, borrower history/reports scoped) | `PASS — Implemented & Verified` | `phaseA.test.js`, `phaseF01.test.js`, `security.test.js` |
| Payment idempotency + payload hash conflict `409` | `PASS — Implemented & Verified` | `concurrency.test.js`, H-10 live 3-node RS |
| 5xx Winston PII redaction (`email`/`phone`/`mobileOrEmail`/inline/circular) | `PASS — Implemented & Verified` | `phaseH09Hardening.test.js` |
| Rate-limit HMAC-SHA256 Redis keys + `noeviction` isolation + fallback | `PASS — Implemented & Verified` | `rateLimiter.js`, H-09 Docker `8B` |
| Protected internal metrics (timing-safe key, fail-closed `404`, Nginx `403`) | `PASS — Implemented & Verified` | `phaseH05Observability`, `phaseH06Integration`, `phaseH10OffsiteScope` |
| Content-level secret scan (`473/473` paths accounted, `0` `.env`, `0` source hits) | `PASS — Implemented & Verified` | H-10 reconciliation |
| Public Firebase Web Client API key referrer/API restriction | `BLOCKED — Owner Action Required` | Must configure in Google Cloud Console separately for staging/prod |
| Local `backend/.env` `JWT_SECRET` length (`SET_SHORT_LT_32`) & personal Gmail | `BLOCKED — Owner Action Required` | Replace in KMS before staging |
| Unmounted legacy `backend/routes/dial2verify.js` (`console.log` raw phone) | Open Low Cleanup | Confirmed NOT mounted in `server.js` |
| Staging Firebase live user token & transactional SMTP SPF/DKIM/DMARC | `BLOCKED — Owner Action Required` | External verification pending |

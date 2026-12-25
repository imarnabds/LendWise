# IRA Phase H-03 — Final Post-Remediation Security Audit

**Date:** 2026-12-21  
**Source Captures:** `scratch/h03_audit/audit_prod_after.json`, `scratch/h03_audit/audit_all_after.json`, `scratch/h03_audit/ls_depth0_after.json`.

---

## 1. Before vs After Vulnerability Summary (`backend/`)

| Scope | Severity | Before H-03 | After H-03 | Change |
|---|---|---:|---:|---:|
| **Production (`--omit=dev`)** | **Critical** | 4 | **`0`** | **-100%** |
| **Production (`--omit=dev`)** | **High** | 7 | **`0`** | **-100%** |
| **Production (`--omit=dev`)** | Moderate | 15 | `10` | -33% |
| **Production (`--omit=dev`)** | Low / Info | 0 / 0 | 0 / 0 | — |
| **Production Total** | — | **`26`** | **`10`** | **`-61.5%`** |
| **All (incl. `devDependencies`)** | **Critical** | 5 | **`0`** | **-100%** |
| **All (incl. `devDependencies`)** | **High** | 8 | **`0`** | **-100%** |
| **All (incl. `devDependencies`)** | Moderate | 32 | `27` | -16% |
| **All Total** | — | **`45`** | **`27`** | **`-40.0%`** |

---

## 2. All Critical & High Vulnerabilities Closed (13 Packages Fixed)

- **Critical (`5 → 0`):** `mongoose` (`9.13.6`), `mongodb` (`7.9.1`), `proxy-addr` (`2.0.8`), `websocket-driver` (`0.8.3`), dev-only `cross-spawn` (`7.1.2`).
- **High (`8 → 0`):** `@fastify/busboy` (`3.2.7`), `@grpc/grpc-js` (`1.14.7`), `body-parser` (`2.4.0`), `brace-expansion` (`1.1.22`), `engine.io` (`6.6.13`), `socket.io-adapter` (`2.5.9`), `ws` (`8.23.4`), dev-only `engine.io-client` (`6.6.9`).
- **Moderate direct packages fixed:** `morgan` (`1.12.1`), `nodemailer` (`10.6.10`), plus transitive `fast-xml-parser` (`5.12.1`), `qs` (`6.17.2`), `semver` (`6.3.2, 7.8.6`).
- **Unnecessary dependency eliminated:** `bcryptjs` completely removed from `backend/package.json` (`0` imports remain anywhere in `backend/`).

---

## 3. Residual Moderate Findings (10 Prod / 17 Dev-Only — Zero Release Blockers)

### A. Production Moderate (10 — All Non-Reachable or Non-Downgradeable)

| Cluster | Packages | Advisory | Why Held | Exposure & Mitigation | Release Blocker? |
|---|---|---|---|---|---|
| **Firebase Admin SDK (`13.10.0`)** | `firebase-admin`, `@google-cloud/firestore`, `@google-cloud/storage`, `google-gax`, `retry-request`, `teeny-request`, `gaxios`, `uuid@9.0.1` (8 packages) | `GHSA-w5hq-g745-h8pq` (`uuid <11.1.1` v3/v5/v6 buffer bounds check) | **`firebase-admin@14.7.0` requires Node `>=22`** (`npm view firebase-admin@14.7.0 engines`), incompatible with current `node:20-alpine` image! | **Not demonstrably reachable:** IRA only calls `admin.auth().verifyIdToken()`. Firestore, Storage, and RTDB are unused. Plan alongside Node 22 upgrade. | **No** (moderate, not reachable) |
| **Swagger OpenAPI 3.0 (`6.2.8`)** | `swagger-jsdoc`, `glob@7.1.6` (2 packages) | `GHSA-c6wh-w8c3-cv3g` (brace in absolute `ignore` path) | `npm audit` suggests **downgrading** `swagger-jsdoc` `6.2.8 → 1.2.1` (**breaks OpenAPI 3.0**). | **Startup-only:** Static repo paths hardcoded in `backend/docs/swagger.js`; zero user-controlled glob input. | **No** (moderate, startup-only) |

### B. Dev-Only Moderate (17 — Zero Production Exposure)
- `jest@29.7.0` and 16 `@jest/*` / `babel-jest` / `jest-*` / `babel-plugin-istanbul` / `test-exclude` packages all propagate `glob@7.1.6` (`GHSA-c6wh-w8c3-cv3g`). `npm audit` suggests **downgrading** `jest` `29.7.0 → 19.0.2` (**prohibited**). Zero runtime impact.

---

## 4. Security & Preservation Attestations

- **Zero PII in logs/fallback alerts:** Confirmed by `phaseH03RedisRateLimitFallback.test.js` test #8 and Phase H-02 Redis key HMAC scan.
- **No secrets altered or exposed:** Auth policies, JWT signing, `tokenVersion` revocation, and RBAC preserved untouched.
- **Git state preserved:** Branch `main`, HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`, all pre-existing `148` entries intact (now `152` with new H-03 files and report folder). Backup saved in `scratch/pre_phase_h03_backup/`.
- **Original `microlend` DB (`27017`):** Untouched (loan `6a9d345a75596161d6701f44` `₹2,000` discrepancy remains `UNRESOLVED — OWNER DECISION REQUIRED`).
- **No deployment performed.**

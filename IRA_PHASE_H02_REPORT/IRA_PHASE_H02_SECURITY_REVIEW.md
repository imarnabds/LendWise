# IRA Phase H-02 — Security & Dependency Audit Report

**Date:** 2026-12-21  
**Scope:** Read-only `npm audit` inventory (direct vs transitive, prod vs dev) + Phase H-02 auth/rate-limit security review  
**Policy:** **No blanket `npm audit fix` or `--force` executed.**

---

## 1. Read-Only `backend` `npm audit` Summary

Raw snapshots saved to `scratch/h02_npm_audit_prod.json` and `scratch/h02_npm_audit_all.json`.

| Scope | Info | Low | Moderate | High | Critical | Total | Direct | Transitive |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Production (`--omit=dev`)** | 0 | 0 | 15 | 7 | 4 | **26** | 5 | 21 |
| **All (incl. `devDependencies`)** | 0 | 0 | 32 | 8 | 5 | **45** | 6 | 39 |

### A. Direct Vulnerable Packages

| Package | Scope | Severity | Affected Range | `npm audit` Fix Hint |
|---|---|---|---|---|
| `mongoose` | prod | **critical** | `0.0.3 - 0.0.6 \|\| 5.7.6 - 9.12.1` | `fixAvailable: true` (verify Mongoose 9.x patch compatibility before upgrading) |
| `firebase-admin` | prod | moderate | `7.0.0 - 8.2.0 \|\| 11.0.0 - 14.3.0` | `firebase-admin@14.7.0` (**major**) |
| `morgan` | prod | moderate | `<1.12.1` | `fixAvailable: true` |
| `nodemailer` | prod | moderate | `3.0.0 - 10.1.3` | `fixAvailable: true` |
| `swagger-jsdoc` | prod | moderate | `>=1.3.0` | `swagger-jsdoc@1.2.1` (**major downgrade** — do NOT run `--force`!) |
| `jest` | dev | moderate | `>=19.1.0-alpha.eed82034` | `jest@25.0.0` (**major downgrade** — do NOT run `--force`!) |

### B. Notable Transitive Packages (`--omit=dev`, top 15 of 21)

| Package | Severity | Range | Parent / Fix Path |
|---|---|---|---|
| `mongodb` | **critical** | `3.3.3 - 7.9.0-dev...` | Transitive via `mongoose` (`fixAvailable: true`) |
| `proxy-addr` | **critical** | `1.1.0 - 2.0.7` | Transitive via `express` (`fixAvailable: true`) |
| `@fastify/busboy` | high | `<=3.2.1` | `fixAvailable: true` |
| `@grpc/grpc-js` | high | `1.14.0 - 1.14.4` | `fixAvailable: true` |
| `body-parser` | high | `2.0.0 - 2.3.0` | `fixAvailable: true` |
| `brace-expansion` | high | `<=1.1.20` | `fixAvailable: true` |
| `engine.io` | high | `<=6.6.12` | Transitive via `socket.io` (`fixAvailable: true`) |
| `fast-xml-parser` | moderate | `<=5.12.0` | `fixAvailable: true` |
| `gaxios` | moderate | `6.4.0 - 6.7.1` | `fixAvailable: true` |
| `qs` | moderate | `6.7.0 - 6.16.0` | `fixAvailable: true` |
| `@google-cloud/firestore` | moderate | `7.5.0-pre.0 \|\| 7.6.0 - 7.11.6` | `firebase-admin@14.7.0` (major) |
| `@google-cloud/storage` | moderate | `2.2.0 - 2.5.0 \|\| 5.19.0 - 8.0.0` | `firebase-admin@14.7.0` (major) |
| `google-gax` | moderate | `4.0.5-experimental - 4.6.1` | `firebase-admin@14.7.0` (major) |
| `retry-request` | moderate | `7.0.0 - 7.0.2` | `firebase-admin@14.7.0` (major) |
| `glob` | moderate | `<=14.0.5` | `swagger-jsdoc@1.2.1` (major downgrade hint) |

*(Additional dev-only critical: `cross-spawn` `7.0.0 - 7.1.0`, transitive via test tooling.)*

> [!WARNING]
> **Why blanket `npm audit fix --force` is dangerous:** npm recommends **downgrading** `jest` (`29 → 25`) and `swagger-jsdoc` (`6 → 1`), which would break the test suite and OpenAPI 3.0 generation. Remediate selectively in a dedicated dependency-patch phase with full regression testing (prioritize non-breaking patches for `mongoose`, `mongodb`, `proxy-addr`, `engine.io`, `body-parser`, `morgan`, and `nodemailer`).

---

## 2. Phase H-02 Security Control Review

| Control | Status | Verification Evidence |
|---|---|---|
| Native `bcrypt` password hashing (cost `10`) | **PASS** | Async off-loop hashing; `$2a$` & `$2b$` legacy hashes verified. |
| Zero raw PII in Redis rate-limit keys | **PASS** | `HMAC-SHA256` with `getOtpSecret()`; live Redis `SCAN rl:*` confirmed `zeroPiiLeaked: true`. |
| Distributed per-account brute-force lockout | **PASS** | Alternating Node A/B attacks locked on 6th attempt (`429`); same-IP bystander got `200`. |
| NAT-friendly IP spray ceiling | **PASS** | `20/20` distinct users from 1 IP succeeded; `loginIpLimiter` still caps total IP login bursts. |
| Spoof-resistant authenticated rate-limit keying | **PASS** | `verifiedUserOrIpKey` verifies JWT signature; forged tokens fall back to `ip:<req.ip>`. |
| Fail-safe rate-limit fallback on Redis outage | **IMPLEMENTED** | `FallbackMemoryWindow` activates automatically if Redis disconnects or throws (unit/failure-injection test still recommended as follow-up). |
| Non-root container execution | **PASS** | `backend/Dockerfile` runs as `USER node`. |
| Secrets hygiene | **PASS** | No production secrets committed; load-test secrets strictly marked disposable; temporary `loadtest/k6/tokens.json` & `auth_users.json` scheduled for deletion immediately after soak completes. |
| Unchanged security boundaries | **PASS** | Phase A/F-03 `tokenVersion` revocation, RBAC, `REQUIRE_TRANSACTIONS=true`, and payment idempotency untouched. |

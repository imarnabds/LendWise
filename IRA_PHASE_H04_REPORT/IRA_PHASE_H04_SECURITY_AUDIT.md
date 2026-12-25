# IRA Phase H-04 — Post-Upgrade Security Audit

**Date:** 2026-12-21  
**Source Captures:** `scratch/h04_audit/audit_prod_after.json`, `scratch/h04_audit/audit_all_after.json`, `scratch/h04_audit/ls_depth0_after.json`.  
**Policy:** Zero `npm audit fix`, zero `--force`, zero overrides, zero Swagger/Jest downgrades.

---

## 1. Security Progression: H-02 → H-03 → H-04

| Scope | Severity | H-02 Baseline | H-03 After | **H-04 After** | Total Reduction |
|---|---|---:|---:|---:|---:|
| **Production (`--omit=dev`)** | Critical | 4 | 0 | **`0`** | **-100%** |
| **Production (`--omit=dev`)** | High | 7 | 0 | **`0`** | **-100%** |
| **Production (`--omit=dev`)** | Moderate | 15 | 10 | **`2`** | **-86.7%** |
| **Production Total** | — | **`26`** | **`10`** | **`2`** | **`-92.3%`** |
| **All (incl. `devDependencies`)** | Critical | 5 | 0 | **`0`** | **-100%** |
| **All (incl. `devDependencies`)** | High | 8 | 0 | **`0`** | **-100%** |
| **All (incl. `devDependencies`)** | Moderate | 32 | 27 | **`19`** | **-40.6%** |
| **All Total** | — | **`45`** | **`27`** | **`19`** | **`-57.8%`** |

---

## 2. Firebase 8-Package Vulnerability Cluster: **100% RESOLVED**

All 8 residual H-03 Firebase/Google Cloud packages (`firebase-admin`, `@google-cloud/firestore`, `@google-cloud/storage`, `google-gax`, `retry-request`, `teeny-request`, `gaxios`, `uuid@9.0.1`) were **completely eliminated** by upgrading to `firebase-admin@14.7.0`.

---

## 3. Residual Findings (2 Prod Moderate / 17 Dev-Only Moderate)

| Scope | Package(s) | Advisory | Exposure Assessment | Why Held |
|---|---|---|---|---|
| **Prod (2)** | `swagger-jsdoc@6.2.8`, `glob@7.1.6` | `GHSA-c6wh-w8c3-cv3g` (moderate) | **Startup-only.** Hardcoded static glob patterns in `backend/docs/swagger.js`; zero user-controlled input. | `npm audit` suggests **downgrading** `swagger-jsdoc` `6.2.8 → 1.2.1` (breaks OpenAPI 3.0 — **prohibited**). |
| **Dev-only (17)** | `jest@29.7.0` + 16 `@jest/*` / `babel-jest` / `jest-*` / `babel-plugin-istanbul` / `test-exclude` | `GHSA-c6wh-w8c3-cv3g` via `glob@7.1.6` (moderate) | **Zero production runtime exposure.** | `npm audit` suggests **downgrading** `jest` `29.7.0 → 19.0.2` (**prohibited**). |

**Zero critical, zero high vulnerabilities exist anywhere in `backend/` (production or development).**

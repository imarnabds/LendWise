# IRA — Phase H-10 Backup Offsite-Upload Policy Report

**Date:** 2026-12-22  
**Evidence Label:** **Implemented & Verified** (Docker `node:24-alpine` shell acceptance + Jest)

---

## 1. Policy Hardening Implemented

Updated [`infra/scripts/backup_encrypt_verify.sh`](file:///<workspace>/infra/scripts/backup_encrypt_verify.sh) and [`backend/routes/internal.js`](file:///<workspace>/backend/routes/internal.js):

- **Strict mode (`BACKUP_STRICT=true` or `NODE_ENV=staging|production`):**
  - **Requires** `BACKUP_UPLOAD_CMD` for offsite transfer **unless** the operator explicitly opts in with `BACKUP_ALLOW_LOCAL_ONLY=true`.
  - Emits an explicit Prometheus `scope` label on `ira_backup_last_success_timestamp_seconds`:
    - `scope="offsite_verified"` **only** when dump + strict encrypt + verify + offsite upload command all exit `0`.
    - `scope="local_only"` when `BACKUP_ALLOW_LOCAL_ONLY=true` is explicitly chosen (never misrepresented as an offsite backup).
  - Atomic `tmp.$$ → mv -f` write happens strictly **after** all preceding steps pass.
- **`internal.js` parser:** Supports both `{scope="..."}` labeled lines and legacy unlabeled lines, preserving the exact `scope` label privately on `/api/internal/metrics/prom`.
- **Legacy CBC restore guidance:** Zero retained `.archive.gz`/`.enc` archives exist inside the workspace; external legacy H-05/H-06 CBC archives remain restorable via OpenSSL `aes-256-cbc -pbkdf2` until owner approves retirement.
- **`IRA1` v1 format:** Unchanged (`AES-256-GCM`, `scrypt`, random salt/nonce, 16B tag, AAD header, independent `HMAC-SHA256`).

## 2. Automated Docker Test Results (`scratch/h10_offsite_policy_test.js`)

| # | Scenario | Exit Code | Status File Written? | Result |
|---|---|---:|:---:|:---:|
| 1 | Missing `BACKUP_UPLOAD_CMD` in strict mode | `1` | **No** | **`PASS`** |
| 2 | `BACKUP_UPLOAD_CMD` fails (`exit 2`) | `2` | **No** | **`PASS`** |
| 3 | `BACKUP_UPLOAD_CMD` succeeds | `0` | **Yes** (`scope="offsite_verified"`) | **`PASS`** |
| 4 | Explicit `BACKUP_ALLOW_LOCAL_ONLY=true` | `0` | **Yes** (`scope="local_only"`) | **`PASS`** |
| 5 | Partial `mongodump` failure (`exit 9`) | `9` | **No** (`leftoverGz: []`) | **`PASS`** |

*(Jest scope-label parsing verified in [`backend/tests/phaseH10OffsiteScope.test.js`](file:///<workspace>/backend/tests/phaseH10OffsiteScope.test.js).)*

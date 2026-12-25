# IRA — Phase H-09 Backup Cryptographic Policy Report

**Date:** 2026-12-22  
**Evidence Label:** **Implemented & Verified** (host tests + live Docker `mongo:8.0` / `node:24-alpine` pipeline)

---

## 1. Strict Staging/Production Policy Implemented

Updated [`infra/scripts/backup_crypto.js`](file:///<workspace>/infra/scripts/backup_crypto.js) and [`infra/scripts/backup_encrypt_verify.sh`](file:///<workspace>/infra/scripts/backup_encrypt_verify.sh):

- Strict mode activates automatically when `BACKUP_STRICT=true` OR `NODE_ENV=staging|production` (cannot be bypassed accidentally in staging/production).
- Enforces:
  1. Required `BACKUP_KEY_FILE` (`>= 32` random bytes, hex or raw).
  2. Required **separate** `BACKUP_MAC_KEY_FILE` (`>= 32` random bytes, hex or raw).
  3. Rejects identical encryption & MAC keys using `crypto.timingSafeEqual()`.
  4. Requires explicit non-empty versioned `BACKUP_KEY_ID` — rejects `""`, `default`, `test`, `dev`, `local`, `changeme`, `placeholder`.
  5. Zero key material on CLI args or in stdout/stderr; zeroed derived buffers (`fill(0)`).
  6. Preserves `IRA1` v1 `AES-256-GCM` authenticated envelope (`scrypt N=32768, r=8, p=1`, random `32B` salt, `12B` nonce, `16B` tag, AAD header) + independent `HMAC-SHA256` manifest.
  7. Preserves `EXIT`/`INT`/`TERM` cleanup traps and `safeUnlink()` on failed decrypt.

## 2. Automated Policy Tests (`phaseH09Hardening.test.js`)

All strict rejections verified: missing MAC key, short encryption key (`16B`), short MAC key (`16B`), identical encryption/MAC keys, and all 7 disallowed `keyId` values. Positive test confirmed distinct 32-byte keys + `keyId: "kms-2026-q4"` encrypt & verify with `strictPolicy: true, hmacEnabled: true`.

## 3. Backward Compatibility & Retained Archives

- Workspace scan found **`0`** retained `.archive.gz` or `.enc` files inside `<workspace>`.
- Do **not** generate new `AES-256-CBC` archives.
- If any legacy H-05/H-06 CBC archive exists externally, restore it using OpenSSL `aes-256-cbc -pbkdf2` outside this script (requires owner approval before retiring external legacy archives).

## 4. Key Rotation & Retention Procedure

- Every `IRA1` archive stores its non-secret `keyId` inside AAD (e.g., `kms-2026-q4`).
- Map `keyId` → archived KMS key versions (read-only) for the full retention period (`>= 30 days` + legal/audit hold).
- On rotation: create new 32-byte encryption + independent 32-byte MAC keys under a new `keyId` (`kms-2027-q1`); never overwrite old keys until all backups referencing the old `keyId` have expired and retirement is owner-approved.

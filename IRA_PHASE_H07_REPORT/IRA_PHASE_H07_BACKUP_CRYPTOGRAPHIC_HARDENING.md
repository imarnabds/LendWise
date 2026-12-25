# IRA — Phase H-07 Backup Cryptographic Hardening Report

**Date:** 2026-12-22  
**Files Changed:**
- [`infra/scripts/backup_crypto.js`](file:///<workspace>/infra/scripts/backup_crypto.js) *(new, zero external deps)*
- [`infra/scripts/backup_encrypt_verify.sh`](file:///<workspace>/infra/scripts/backup_encrypt_verify.sh) *(upgraded from CBC to GCM + HMAC)*
- [`backend/tests/phaseH07Resilience.test.js`](file:///<workspace>/backend/tests/phaseH07Resilience.test.js) *(7 cryptographic test cases)*

---

## 1. Security Gap Fixed (H-06 → H-07)

| Property | Phase H-06 (Superseded) | Phase H-07 (Current) |
|---|---|---|
| Cipher | `AES-256-CBC` (unauthenticated) | **`AES-256-GCM` (authenticated, NIST SP 800-38D)** |
| KDF | `PBKDF2` | **`scrypt` (`N=32768, r=8, p=1`, memory-hard)** |
| Salt / Nonce | OpenSSL default | **CSPRNG `32`-byte salt + `12`-byte GCM nonce per archive** |
| Auth Tag | None | **`16`-byte GCM tag + AAD binding (`magic\|\|version\|\|keyId\|\|salt`)** |
| Manifest Integrity | Unkeyed `SHA-256` only | **`SHA-256` + optional independent-key `HMAC-SHA256` (Encrypt-then-MAC)** |
| Key Rotation | None | **Non-secret `keyId` envelope header (1–64 UTF-8 bytes) bound into AAD** |
| Partial Output Safety | Manual `rm` | **`safeUnlink()` on decryption failure + shell `trap cleanup EXIT INT TERM`** |
| Container Pinning | Tested with `alpine:latest` | **Comment/standard pins `node:24-alpine` & `mongo:8.0` (never `alpine:latest`)** |

## 2. Envelope Format (`IRA1` v1)

```text
[4B magic="IRA1"][1B version=0x01][1B keyIdLen][keyId][32B salt][12B nonce][16B gcmTag][ciphertext]
```

AAD = `magic || version || keyIdLen || keyId || salt`. Tampering with **any** byte of the header, `keyId`, salt, nonce, tag, or ciphertext causes authenticated decryption to abort and delete any partial output file.

## 3. Automated Test Verification (`phaseH07Resilience.test.js`)

| # | Test Case | Status |
|---|---|---|
| 1 | AES-256-GCM encrypt/decrypt round-trip + `keyId` + SHA-256 + HMAC-SHA256 | **Implemented & Verified** |
| 2 | Wrong encryption key rejected + no plaintext file left behind | **Implemented & Verified** |
| 3 | 1-byte ciphertext modification detected (even without MAC file) | **Implemented & Verified** |
| 4 | Truncated archive rejected immediately | **Implemented & Verified** |
| 5 | Invalid 16-byte GCM authentication tag rejected | **Implemented & Verified** |
| 6 | Replaced archive + forged SHA-256 still rejected by independent HMAC key (and wrong MAC key rejected) | **Implemented & Verified** |
| 7 | 1-byte AAD header (`keyId`) modification detected by GCM tag | **Implemented & Verified** |

## 4. Boundaries & Remaining Actions

- **Implemented & Verified:** Node.js `backup_crypto.js` cryptographic logic & unit tests (executed on host Node.js `v24.18.0` with disposable CSPRNG test keys).
- **Blocked (Local Docker):** End-to-end containerized `backup_encrypt_verify.sh` execution with `mongodump` inside pinned `node:24-alpine`/`mongo:8.0` was not re-run in H-07 because Docker Desktop daemon was offline after restart.
- **External Owner Action Required:** Store `BACKUP_KEY_FILE` and independent `BACKUP_MAC_KEY_FILE` in Cloud KMS / Secrets Manager, configure encrypted offsite bucket lifecycle (e.g., S3/GCS Object Lock), schedule daily jobs, emit `ira_backup_last_success_timestamp_seconds`, and execute a real staging restore drill. Proposed targets remain **RPO ≤ 5 min / RTO ≤ 30 min (owner proposal, NOT approved)**.

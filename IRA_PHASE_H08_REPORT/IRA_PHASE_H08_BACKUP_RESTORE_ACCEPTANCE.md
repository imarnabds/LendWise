# IRA — Phase H-08 Backup & Restore Acceptance Report

**Date:** 2026-12-22  
**Files Inspected:** [`infra/scripts/backup_crypto.js`](file:///<workspace>/infra/scripts/backup_crypto.js), [`infra/scripts/backup_encrypt_verify.sh`](file:///<workspace>/infra/scripts/backup_encrypt_verify.sh), [`backend/tests/phaseH07Resilience.test.js`](file:///<workspace>/backend/tests/phaseH07Resilience.test.js)

---

## 1. Host-Side CLI Acceptance Results (`node infra/scripts/backup_crypto.js`)

Executed on host Node.js `v24.18.0` with disposable CSPRNG 32-byte encryption and independent MAC keys against a 4,096-byte synthetic payload:

| # | Test | Exit Code | Result | Evidence Label |
|---|---|---:|:---:|---|
| 1 | `encrypt` (AES-256-GCM, `scrypt-N32768-r8-p1`, `keyId=kms-2026-h08`, HMAC) | `0` | `PASS` (`4,174` encrypted bytes) | Implemented & Verified |
| 2 | `inspect` envelope metadata (`salt=32B`, `nonce=12B`, `tag=16B`, `keyId`) | `0` | `PASS` | Implemented & Verified |
| 3 | `decrypt` exact byte restoration | `0` | `PASS` (`exactBytes: true`) | Implemented & Verified |
| 4 | Wrong encryption key rejected + partial plaintext removed | `1` | `PASS` (`dstRemoved: true`) | Implemented & Verified |
| 5 | 1-byte `keyId` tamper rejected | `1` | `PASS` | Implemented & Verified |
| 6 | 1-byte `salt` tamper rejected | `1` | `PASS` | Implemented & Verified |
| 7 | 1-byte `nonce` tamper rejected | `1` | `PASS` | Implemented & Verified |
| 8 | 1-byte `tag` tamper rejected | `1` | `PASS` | Implemented & Verified |
| 9 | 1-byte `ciphertext` tamper rejected | `1` | `PASS` | Implemented & Verified |
| 10 | Truncated archive (`18B < 67B`) rejected | `1` | `PASS` | Implemented & Verified |
| 11 | Swapped archive + forged SHA-256 rejected by independent HMAC key | `1` | `PASS` | Implemented & Verified |
| 12 | Temp directory cleaned & zero key material in stdout/stderr | — | `PASS` (`tmpCleaned: true`, `keyNeverInOutput: true`) | Implemented & Verified |

## 2. Containerized MongoDB Dump/Restore Acceptance

| Check | Status | Notes |
|---|---|---|
| Synthetic `mongodump` → `backup_encrypt_verify.sh` → `mongorestore` & index check | **Blocked** | Docker Desktop Linux engine unavailable in H-08. *(Prior H-05 3-node DR drill verified `219 ms` dump / `834 ms` restore before GCM upgrade.)* |

## 3. Cryptographic Policy & Key Rotation Notes

- **Authenticated Encryption:** `AES-256-GCM` with `scrypt` KDF and AAD binding (`magic||version||keyIdLen||keyId||salt`) is verified intact. No cryptographic format redesign was performed.
- **Independent HMAC Policy Gap:** In `backup_encrypt_verify.sh`, `BACKUP_MAC_KEY_FILE` is currently optional. **Recommendation for production:** enforce mandatory `BACKUP_MAC_KEY_FILE` (independent KMS secret from `BACKUP_KEY_FILE`) and minimum 32-byte key length.
- **Key Rotation & Historical Restore Procedure:** Every archive embeds its non-secret `keyId` (e.g., `kms-2026-q4`). Maintain a read-only KMS versioned key map (`keyId` → archived decryption/MAC key) for the full backup retention period (+ legal hold) so rotating to a new `keyId` never strands older backups. Never delete retired decryption keys while backups referencing that `keyId` remain within retention.
- **RPO / RTO:** Proposed Atlas targets (`RPO ≤ 5 min`, `RTO ≤ 30 min`) remain **unapproved owner proposals**.

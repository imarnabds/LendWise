# IRA — Final Backup & Disaster Recovery Report

**Date:** 2026-12-22

---

## 1. Cryptographic & Policy Standard

- **Envelope:** `IRA1` v1 — `[4B "IRA1"][1B 0x01][1B keyIdLen][keyId][32B salt][12B nonce][16B gcmTag][ciphertext]`.
- **Encryption:** `AES-256-GCM` (NIST SP 800-38D) with `scrypt` (`N=32768, r=8, p=1`), AAD-bound header.
- **Integrity:** Independent `HMAC-SHA256` Encrypt-then-MAC manifest (`BACKUP_MAC_KEY_FILE` must differ from `BACKUP_KEY_FILE`; both `>= 32` random bytes in strict mode) + SHA-256 archive checksum.
- **Key Rotation:** Explicit versioned non-default `BACKUP_KEY_ID` stored in AAD; retain retired decryption/MAC keys read-only in KMS for full retention (`>= 30 days` + legal hold).
- **Offsite Policy (`infra/scripts/backup_encrypt_verify.sh`):**
  - `BACKUP_STRICT=true` (auto-enabled for `NODE_ENV=staging|production`) mandates `BACKUP_UPLOAD_CMD` unless `BACKUP_ALLOW_LOCAL_ONLY=true` break-glass is explicitly set.
  - Emits `ira_backup_last_success_timestamp_seconds{scope="offsite_verified"}` **only** after dump + encrypt + verify + offsite upload succeed.
  - Emits `{scope="local_only"}` on break-glass — **immediately fires critical alert `IRABackupLocalOnlyBreakGlass` (newly added & `promtool`-validated in Master Completion!)**.
  - Atomic `tmp.$$ → mv -f` write; `EXIT`/`INT`/`TERM` traps delete partial plaintext archives.
- **Legacy CBC Archives:** `0` retained `.archive.gz`/`.enc` files inside workspace. External H-05/H-06 CBC archives remain restorable via OpenSSL `aes-256-cbc -pbkdf2` until owner approves retirement.

## 2. Verification Evidence

- `PASS — Implemented & Verified`: `phaseH07Resilience.test.js` (7 GCM/HMAC tests), `phaseH09Hardening.test.js` (strict policy + freshness metric), `phaseH10OffsiteScope.test.js` (`scope` labels).
- `PASS — Locally Tested Only`: H-09 live Docker `mongodump → strict GCM+HMAC → verify → tamper rejected+cleaned → decrypt exact bytes → mongorestore → index & balance parity`; H-10 `5/5` offsite-upload scenarios; Master Completion `promtool check rules` (**`9` rules valid** incl. `IRABackupMissed` & `IRABackupLocalOnlyBreakGlass`).
- `BLOCKED — Owner Action Required`: KMS key storage, immutable offsite Object Lock bucket, scheduled daily executor, Atlas PITR, real staging restore drill, and formal approval of proposed **`RPO ≤ 5 min` / `RTO ≤ 30 min`** (NOT approved SLAs).

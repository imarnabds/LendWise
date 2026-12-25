# IRA — Phase H-08 Pre-Implementation Audit

**Date:** 2026-12-22  
**Branch / HEAD:** `main` @ `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`  
**External Checkpoint:** `scratch/pre_phase_h08_backup_20261222_115557/` (`git_status_short.txt`, `git_diff_stat.txt`, `git_status_uall.txt`)

---

## 1. Repository Baseline Comparison (H-07 → H-08)

| Metric | H-07 Reported | H-08 Actual | Explanation |
|---|---:|---:|---|
| Branch / HEAD | `main` @ `798fc1bb...` | `main` @ `798fc1bb...` | Identical (no commits/resets) |
| `git status --short` entries | `169` (pre-report write) | **`170`** | `+1` untracked directory `IRA_PHASE_H07_REPORT/` (12 reports) |
| `git status -uall` files | — | **`449`** | Full expanded file count |
| Modified tracked | — | **`110`** | Preserved intact |
| Untracked short entries | — | **`60`** | Preserved intact |
| Deleted files | `0` | **`0`** | None |

---

## 2. Environment Check

| Dependency | Status | Evidence |
|---|---|---|
| Host Node.js | **Implemented & Verified** | `v24.18.0` |
| Docker Desktop Linux engine | **Blocked** | `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.` |
| Original `microlend` DB (`27017`) | **Untouched** | Zero commands run against `microlend` |
| Personal Gmail SMTP (`backend/.env`) | **Not Invoked** | Zero external mail sent |
| Approved interest model (`FLAT_MONTHLY_SIMPLE`) | **Preserved** | Zero modifications |

---

## 3. Source-vs-Report Audit Findings (Real Gaps Caught)

| # | Area | Finding | Severity | Evidence Label |
|---|---|---|---|---|
| 1 | **Legacy Mobile Screen** | `mobile/src/screens/Lender/RecordPaymentScreen.tsx` calls legacy `apiRecordPayment(...)` **without** `idempotencyKey` or `apiRecordPaymentWithRetry` (only `mobile/packages/shared/src/api/endpoints.ts` has the H-07 retry helper). | Medium | Implemented & Verified (source inspection) |
| 2 | **`errorHandler.js` Precedence** | `TransientTransactionError` check (`409 TRANSACTION_CONFLICT`) runs **before** `TRANSIENT_MONGO_CODES` (`503 DB_ELECTION_UNAVAILABLE`). If Mongo throws `10107 NotWritablePrimary` with `TransientTransactionError` label, clients receive `409 TRANSACTION_CONFLICT` (`retryable: true`, `Retry-After: 2`) instead of `503`. Both are safely retryable. | Low | Implemented & Verified (source inspection) |
| 3 | **`errorHandler.js` 5xx Body Redaction** | `redactSensitive()` in `backend/config/security.js` redacts passwords/tokens/OTPs/secrets, **not** `email`, `phone`, or `mobileOrEmail`. Avoid claiming zero PII in 5xx error logs. | Medium | Implemented & Verified (source inspection) |
| 4 | **`backup_encrypt_verify.sh` MAC Policy** | `BACKUP_MAC_KEY_FILE` is currently optional (`if [ -n "${BACKUP_MAC_KEY_FILE:-}" ]`). Production backup policy should enforce mandatory independent HMAC key + `keyId` mapping registry. | Medium | Implemented & Verified (source inspection) |
| 5 | **`docker-compose.ha.yml` Test Secrets** | Contains disposable loopback-only test credentials (flagged by content scan). Clearly marked test-only; never reuse outside isolated local Docker. | Low | Implemented & Verified (content scan) |
| 6 | **Non-Secret Backup Key Length Floor** | `backup_crypto.js` accepts key files `>= 16` bytes (`default` `keyId`). Production policy should require 32 CSPRNG bytes and explicit versioned `keyId`. | Low | Implemented & Verified (source inspection) |

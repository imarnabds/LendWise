# IRA — PHASE A EXECUTION REPORT

**Execution Date:** 2026-12-21  
**Branch / Git State:** Pre-existing working tree on `main` (`HEAD 798fc1b chore: configure Vercel SPA routing`) with `28` modified files and `10` untracked items was **fully backed up** to scratch prior to any edits (`unstaged.patch`, `staged.patch`, `git_status.txt`, `untracked/`). Creating nested branch `phase-a/ira-remediation` was blocked by sandbox `.git/refs/heads/` permissions, so all edits were applied cleanly on the backed-up working tree without discarding or overwriting any prior work.  
**Original `microlend` Database:** **100% untouched** (verified read-only via `reconcile_audit.js`).

---

## 1. Executive Summary

Phase A remediated the highest-severity **financial integrity, security, reliability, and branding defects** uncovered during the master audit while strictly respecting all safety boundaries:

- **Customer-facing Brand Migration → IRA:** Completed across web UI, `index.html` title & SVG favicon, email OTP/invite templates, PDF & Excel report content/filenames, Swagger docs, AI assistant replies, English & Bengali translations, mobile `app.json` display names & screens, and READMEs. Internal identifiers (DB names, API URLs, env keys, package names, bundle IDs) were intentionally preserved.
- **Security Hardening (A-06, A-07):** Eliminated plaintext OTP logging, hardcoded/mismatched JWT & HMAC fallback secrets, silent borrower→lender privilege escalation, borrower self-confirmation of `Completed` payments, predictable borrower auto-registration passwords, and unredacted error-body logging. Added timing-safe HMAC verification, honest SMTP error propagation (`502`), and secure one-time borrower activation invites (`BorrowerInvite` model + `ActivateAccount.tsx`).
- **Database & Transaction Safety (A-02, A-03):** Replaced removed `client.topology.hasReplicaSet()` (undefined in MongoDB driver `7.5.0`) with `hello`-command replica-set detection and `REQUIRE_TRANSACTIONS=true` fail-closed mode. Repaired `User.js` partial unique indexes (`{ $type: 'string', $gt: '' }`) across `phone`, `email`, and `firebaseUid`, added `updateProfile` duplicate checks (`409`), and added `E11000` → `409` handling in `errorHandler.js`.
- **Payment Integrity & Guards (A-05):** Rejected negative/non-finite payment allocations, added `Idempotency-Key` deduplication with payload-hash mismatch protection (`409`) and unique sparse index, fixed `RecordPayment.tsx` double-counting & `limit: 1000`→`20` truncation bug, escaped regex search metacharacters, capped `limit` cleanly at `100`, and guarded dashboard `$divide` by `durationMonths === 0`.
- **Frontend Runtime & Mobile Contracts (A-08, A-09):** Fixed `DashboardLayout.tsx` React Rules-of-Hooks violation, added global recoverable `ErrorBoundary`, removed `/borrower/add-borrower` & unguarded `/add-borrower` routes, and aligned mobile Socket.IO (`payment.created`, `loan.created/updated/deleted`) & REST (`{ payments }`) contracts.
- **Intentionally Blocked / Pending Owner Decisions:**
  1. **Phase A-01 (Interest Calculation Formula) — SUBSEQUENTLY APPROVED & COMPLETED:** Product owner approved **`FLAT_MONTHLY_SIMPLE` (`PERCENT_PER_MONTH`)** in Phase A-01; see `IRA_PHASE_A01_INTEREST_MODEL_REPORT/`. Historical loans remain `LEGACY_STORED_VALUES`.
  2. **Phase A-02 Live Replica-Set Commit/Rollback Run:** Local MongoDB `8.3.4` is standalone (`setName: null`). Driver v7 detection and `REQUIRE_TRANSACTIONS=true` guard are verified; full multi-doc commit/abort test awaits an isolated replica-set environment.
  3. **Phase A-04 Ledger Discrepancy (`diff: 2000` on `6a9d345a75596161d6701f44`):** Forensic analysis completed read-only; record preserved untouched awaiting explicit approval.

---

## 2. Task Completion Matrix

| Task ID | Description | Status | Verification Evidence |
|---|---|---|---|
| **Brand** | Customer-facing migration `LendWise`/`MicroLend` → **IRA** | **COMPLETED** | `brand_scan.js` before/after (103 → 85 internal-only files) |
| **A-01** | Standardize financial interest calculation | **COMPLETED (Phase A-01)** | Approved `FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH`; see `IRA_PHASE_A01_INTEREST_MODEL_REPORT/` |
| **A-02** | Restore MongoDB ACID transactions (driver v7) | **PARTIALLY VERIFIED** | `hello` detection + `503` guard PASS; live RS commit/rollback blocked (local standalone DB) |
| **A-03** | Repair `User` unique indexes & `409` conflicts | **COMPLETED** | `User.syncIndexes()` PASS on isolated `microlend_test`; dup email/phone return `409` |
| **A-04** | Financial ledger reconciliation (`diff: 2000`) | **INVESTIGATED (READ-ONLY)** | Confirmed direct insert (`createdAt === updatedAt`, 0 logs); awaiting approval |
| **A-05** | Payment security, idempotency, `RecordPayment`, dashboard guard | **COMPLETED** | All Phase A tests PASS; 165/165 backend Jest tests green |
| **A-06** | Eliminate role escalation & predictable borrower passwords | **COMPLETED** | Borrower `POST /api/loans` → `403`; invite/activate single-use flow verified |
| **A-07** | Secure OTP, JWT, error logging & honest SMTP | **COMPLETED** | Zero plaintext OTP logged; no hardcoded fallbacks; `redactSensitive` verified |
| **A-08** | Frontend `DashboardLayout` hook fix + `ErrorBoundary` | **COMPLETED** | `0` `rules-of-hooks` ESLint errors; `ErrorBoundary` wraps root |
| **A-09** | Mobile ↔ Backend REST & Socket.IO contract consistency | **COMPLETED** | Backend emits `payment.created`/`loan.*`; mobile consumes canonical envelope |

---

## 3. Baseline vs. Post-Phase A Verification

| Check | Pre-Phase A Baseline | Post-Phase A Result |
|---|---|---|
| Backend Jest suite | `143/143` (10 suites) | **`165/165` (11 suites, `--runInBand`) PASS** |
| Mobile shared Jest suite | `22/22` (5 suites) | **`22/22` (5 suites) PASS** (updated to canonical `payment.created` & `IRA`) |
| Frontend ESLint | `41 errors, 11 warnings` | **`35 errors, 11 warnings`** (`0` `rules-of-hooks` errors; `0` errors in edited files except 1 pre-existing `any` in `AddBorrower.tsx:60`) |
| Original `microlend` DB reconciliation | FAIL (`diff: 2000`) | FAIL (`diff: 2000`) — **intentionally untouched** |
| Security probes (OTP log, escalation, self-pay, neg alloc, dupes, regex 500, div-0 500) | Multiple CRITICAL/HIGH failures | **All fixed & covered in `backend/tests/phaseA.test.js`** |

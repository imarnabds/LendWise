# IRA Phase F-01 — Implementation Report

**Date:** 2026-12-21  
**Project:** IRA (Loan Management & Financial Operations Platform)  
**Scope:** Backend API Contract & Borrower Analytics Remediation (`F01-01` & `F01-02`)  
**Deployment Status:** Not deployed (stopped after verification and reporting)  
**Original `microlend` Database:** Untouched (all automated and live QA checks ran on isolated disposable databases)

---

## 1. Executive Summary

Both backend defects discovered during Phase E-09 live browser QA have been fixed, tested via automated integration suites, verified in a live headless Chrome session against an isolated QA database (`microlend_e09_qa`, dropped afterward), and confirmed free of regressions across backend, mobile, and frontend builds.

| Defect ID | Summary | Status | Evidence |
|---|---|---|---|
| **F01-01** | Borrower Payment History displayed borrower's own name under `LENDER NAME` | **PASS (Verified Live + Automated)** | `backend/tests/phaseF01.test.js` (6 tests), live API, and screenshot `19-borrower-payment-history-desktop.png` |
| **F01-02** | Borrower Reports analytics returned empty datasets because aggregations filtered solely on `{ lenderId }` | **PASS (Verified Live + Automated)** | `backend/tests/phaseF01.test.js` (4 tests), live API, and screenshot `20-borrower-reports-desktop.png` |
| **Exports** | PDF and Excel report exports for both roles | **PASS (Preserved & Verified)** | `backend/tests/phaseF01.test.js` (2 tests) + live `200 OK` binary/XML checks |

---

## 2. F01-01 Implementation Details (`getPayments`)

- **File:** [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js#L406-L476)
- **Root Cause:**
  - Query used `$or: [{ lenderId: actorId }, { borrowerId: actorId }]` instead of explicit role scoping.
  - `Payment` does not store `lenderName`; `getPayments` did not populate `lenderId` or `borrowerId`.
  - Mapper unconditionally set `relatedParty: p.borrowerName`.
  - Search filter matched `borrowerName` even for borrower actors.
- **Remediation:**
  - Imported `User` model (`require('../models/User')`).
  - Scoped query strictly from authenticated server-side `actor.role`: `isBorrower ? { borrowerId: actorId } : { lenderId: actorId }`.
  - For borrower search queries, matched lender IDs via `User.find({ name: safeRegex, role: 'LENDER' }).select('_id').lean()`, plus `reference` and `type` (using regex-escaped input).
  - Added `.populate('lenderId', 'name')` and `.populate('borrowerId', 'name')`.
  - Safely resolved:
    - `resolvedLenderName`: populated `lenderDoc.name`, fallback `'Unknown Lender'` (never substitutes borrower name).
    - `resolvedBorrowerName`: snapshot `p.borrowerName`, else populated `borrowerDoc.name`, fallback `'Unknown Borrower'`.
  - Returned `relatedParty: isBorrower ? resolvedLenderName : resolvedBorrowerName`, plus explicit backward-compatible optional fields `lenderName` and `borrowerName`.

---

## 3. F01-02 Implementation Details (`getReports`)

- **File:** [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js#L478-L598)
- **Root Cause:**
  - All three queries (`revenueAgg`, `consistencyAgg`, `recentPayments`) hardcoded `{ lenderId: actorObjId, status: 'Completed' }`.
  - Cache key `reports:${actorId}` omitted role.
  - `recentTransactions` mapped `borrower: p.borrowerName` without resolving lender name for borrowers.
- **Remediation:**
  - Included normalized role in cache key: `reports:${actorId}:${normalizedRole}`. Existing invalidation patterns (`reports:${loan.lenderId}*` and `reports:${loan.borrowerId}*`) continue to match and invalidate cleanly.
  - Introduced `roleScope = isBorrower ? { borrowerId: actorObjId } : { lenderId: actorObjId }` and applied it identically across `revenueAgg`, `consistencyAgg`, and `recentPayments`.
  - Aggregations sum strictly from the `Payment` collection (`status: 'Completed'`) — never adding loan-level `amountPaid`, preserving exact principal/interest split and preventing double counting.
  - Populated `lenderId` (`'name'`) on `recentPayments` and added `lenderName` and `relatedParty` while preserving `borrower` for backward compatibility.

---

## 4. Minimal Frontend Compatibility Update

- **File:** [`frontend/src/pages/Lender/Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx)
  - Extended `Transaction` interface with optional `lenderName?: string; relatedParty?: string;`.
  - Updated `Recent Transactions Report` column header to `{isBorrower ? 'Lender' : t('reports.borrower')}` and cell value to `{row.relatedParty || row.borrower}`.
  - Removed the now-obsolete amber borrower limitation banner (`role="note"`) and unused `Info` icon import **only after** backend tests passed.
  - Updated borrower page subtitle to `'Your repayment trends, consistency, and downloadable statements'`.
- **File:** [`frontend/src/pages/Shared/PaymentHistory.tsx`](file:///<workspace>/frontend/src/pages/Shared/PaymentHistory.tsx) — **No edits required.** Already renders `row.relatedParty` and displays the `LENDER NAME` header for borrowers.

---

## 5. Documentation Updates

- [`README.md`](file:///<workspace>/README.md): Updated interest calculation description to `FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH` with preserved `LEGACY_STORED_VALUES`, and updated test counts (`188 backend + 25 mobile automated tests`).
- [`IRA_PHASE_A_REPORT/IRA_PHASE_A_REMAINING_TASKS.md`](file:///<workspace>/IRA_PHASE_A_REPORT/IRA_PHASE_A_REMAINING_TASKS.md) & [`IRA_PHASE_A_REPORT/IRA_PHASE_A_EXECUTION_REPORT.md`](file:///<workspace>/IRA_PHASE_A_REPORT/IRA_PHASE_A_EXECUTION_REPORT.md): Updated Phase A-01 status from `DECISION PENDING` to `COMPLETED (Phase A-01)` referencing `IRA_PHASE_A01_INTEREST_MODEL_REPORT/`.

---

## 6. Preserved System Boundaries

No modifications were made to:
- Interest calculation formulas (`FLAT_MONTHLY_SIMPLE` / `LEGACY_STORED_VALUES`)
- Historical loan records or the Phase A-04 `₹2,000` discrepancy record
- Payment recording, allocation validation, idempotency, or lender-only confirmation rules
- Authentication, JWT, RBAC, or password-hashing logic
- MongoDB schemas or indexes
- PDF/Excel export formats (`backend/services/reportService.js`)
- Mobile source code
- Legacy unused assets (`logoBase64.ts`, unreferenced `public/` PNGs)

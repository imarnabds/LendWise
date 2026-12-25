# IRA Phase F-01 — Pre-Implementation Audit

## 1. Repository State Checkpoint

- **Branch:** `main`
- **HEAD Commit:** `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`
- **Working Tree:** `123` modified/untracked entries preserved from Phase A, Phase A-01, Phase E, and Phase E-09.
- **Checkpoint Backup:** Saved to `<private-checkpoint>/pre_phase_f01_backup\` (`git_status.txt`, `staged.patch`).

## 2. Files Inspected

- [`backend/models/Payment.js`](file:///<workspace>/backend/models/Payment.js)
- [`backend/controllers/paymentController.js`](file:///<workspace>/backend/controllers/paymentController.js)
- [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js)
- [`backend/controllers/reportController.js`](file:///<workspace>/backend/controllers/reportController.js)
- [`backend/services/reportService.js`](file:///<workspace>/backend/services/reportService.js)
- [`backend/routes/payments.js`](file:///<workspace>/backend/routes/payments.js)
- [`backend/routes/reports.js`](file:///<workspace>/backend/routes/reports.js)
- [`frontend/src/pages/Shared/PaymentHistory.tsx`](file:///<workspace>/frontend/src/pages/Shared/PaymentHistory.tsx)
- [`frontend/src/pages/Lender/Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx)

## 3. Verified Data Model Relationships

`Payment` documents store:
- `loanId`: required `ObjectId` ref `'Loan'`
- `lenderId`: required `ObjectId` ref `'User'`
- `borrowerId`: required `ObjectId` ref `'User'`
- `borrowerName`: required historical snapshot `String`
- **`lenderName` is NOT stored on `Payment`.** It must be resolved via `.populate('lenderId', 'name')`.

## 4. Confirmed Root Causes

### F01-01 — Borrower Payment History Displays Borrower Name Under `LENDER NAME`
- **File:** [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js) (`getPayments`)
- **Root Cause:**
  1. Query used `$or: [{ lenderId: actorId }, { borrowerId: actorId }]` rather than explicit role scoping.
  2. Query did not `.populate('lenderId', 'name')` or `.populate('borrowerId', 'name')`.
  3. Mapper unconditionally returned `relatedParty: p.borrowerName`.
  4. `filters.search` matched `borrowerName` even for borrower actors.
- **Proposed Minimal Fix:**
  - Scope query strictly by authenticated server-side `actor.role`: `isBorrower ? { borrowerId: actorId } : { lenderId: actorId }`.
  - Populate `lenderId` (`'name'`) and `borrowerId` (`'name'`).
  - Resolve `lenderName` safely (fallback `'Unknown Lender'`, never borrower name) and `borrowerName` safely (fallback `'Unknown Borrower'`).
  - Return `relatedParty: isBorrower ? lenderName : borrowerName`, plus explicit backward-compatible optional fields `lenderName` and `borrowerName`.
  - For borrower search, match lender IDs whose `User.name` matches the escaped regex, plus `reference` and `type`.

### F01-02 — Borrower Reports Analytics Always Empty
- **File:** [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js) (`getReports`)
- **Root Cause:**
  1. All 3 database queries (`revenueAgg`, `consistencyAgg`, `recentPayments`) hardcoded `{ lenderId: actorObjId, status: 'Completed' }`.
  2. Cache key `reports:${actorId}` omitted role.
  3. `recentTransactions` mapped `borrower: p.borrowerName` unconditionally without resolving `lenderName` for borrowers.
- **Proposed Minimal Fix:**
  - Include role in cache key: `reports:${actorId}:${normalizedRole}`.
  - Apply `roleScope = isBorrower ? { borrowerId: actorObjId } : { lenderId: actorObjId }` consistently across `revenueAgg`, `consistencyAgg`, and `recentPayments`.
  - Populate `lenderId` (`'name'`) on `recentPayments`; keep `borrower` field for backward compatibility and add `relatedParty` + `lenderName`.
  - Do NOT alter PDF/Excel export logic (`reportService.js` already scopes correctly by `role`).
  - Update `frontend/src/pages/Lender/Reports.tsx` only after verifying live borrower analytics: change table column header to `Lender` for borrowers, display `row.relatedParty || row.borrower`, and remove the now-obsolete amber borrower notice banner.

## 5. Preserved Constraints

- Zero changes to interest calculations (`FLAT_MONTHLY_SIMPLE` / `LEGACY_STORED_VALUES`).
- Zero changes to payment recording, allocation, idempotency, RBAC, JWT, or DB schemas.
- Zero writes to original `microlend` DB.

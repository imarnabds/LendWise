# IRA Phase A-01 Changelog

Checkpoint backup saved before edits to:
`<private-checkpoint>/pre_phase_a01_backup\`
(`git_status.txt`, `git_head.txt`, `unstaged.patch`, `staged.patch`, HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6` on `main`).

## Backend

| File | Action | Purpose |
|---|---|---|
| `backend/utils/money.js` | Modified | Canonical `FLAT_MONTHLY_SIMPLE` engine, constants, `resolveLoanInterestModel`, strict validation, read-only diagnostic helper |
| `backend/models/Loan.js` | Modified | Added optional `interestModel` & `interestRateUnit` with **no default**; safe `pre('save')` guard |
| `backend/validators/loanValidator.js` | Modified | Strict finite, non-negative, positive-integer validation |
| `backend/services/loanService.js` | Modified | Authoritative `FLAT_MONTHLY_SIMPLE` origination, legacy preservation in reads/pending/dashboard aggregation, API metadata fields |
| `backend/services/reportService.js` | Modified | PDF & Excel accurately display `Interest Model` and `Rate Basis` (no hardcoded `APR:`) |
| `backend/services/aiService.js` | Modified | Updated EMI example from `12% APR` to `2% per month` Flat Monthly Simple |
| `backend/docs/swagger.js` | Modified | OpenAPI 3.0 docs updated to `FLAT_MONTHLY_SIMPLE` & lender-only idempotent payments |
| `backend/scripts/audit_legacy_interest_models.js` | Created | Strictly read-only diagnostic script for historical loans |
| `backend/tests/interestModel.test.js` | Created | Dedicated 11-test suite covering Tests 1–9 |
| `backend/tests/loans.test.js` | Modified | Updated `POST /api/loans` test to approved `FLAT_MONTHLY_SIMPLE` contract |

## Web Frontend

| File | Action | Purpose |
|---|---|---|
| `frontend/src/utils/interest.ts` | Created | Shared preview calculator & legacy display label helper |
| `frontend/src/pages/Lender/AddBorrower.tsx` | Modified | Reuses canonical preview helper, exact paise EMI, `Flat Monthly Simple` subtitle (Phase A invite flow untouched) |
| `frontend/src/pages/Lender/BorrowerList.tsx` | Modified | Uses `formatInterestRateLabel` + maps `interestModel` metadata |
| `frontend/src/pages/Lender/BorrowerHistory.tsx` | Modified | Uses `formatInterestRateLabel` for archived loans |
| `frontend/src/pages/Borrower/BorrowerDashboard.tsx` | Modified | Removed hardcoded `% / year`; added `Total Interest`, `Total Payable`, `Interest Model` tiles |
| `frontend/src/pages/Borrower/BorrowerMyLoans.tsx` | Modified | Removed hardcoded `% APR`; added `Interest Model` modal row |
| `frontend/src/locales/en.json` | Modified | Added `legacyRateBasis`, `flatMonthlySimple`, `totalInterest`, `totalPayable`, `flatMonthlyNote` |
| `frontend/src/locales/bn.json` | Modified | Matching Bengali translations |

## Mobile

| File | Action | Purpose |
|---|---|---|
| `mobile/packages/shared/src/utils/interest.ts` | Created | Shared `FLAT_MONTHLY_SIMPLE` engine & legacy label resolver |
| `mobile/packages/shared/src/index.ts` | Modified | Exported interest utilities |
| `mobile/packages/shared/src/types/loans.ts` | Modified | Added optional `interestModel`, `interestRateUnit`, `isLegacyInterestModel`, `interestRateLabel` |
| `mobile/apps/lender/src/screens/Lender/AddBorrowerScreen.tsx` | Modified | Replaced APR formula with `calculateFlatMonthlyInterest`, default `2% / month`, `6` months |
| `mobile/apps/lender/src/screens/Lender/DashboardScreen.tsx` | Modified | Uses `formatInterestRateLabel(loan)` |
| `mobile/apps/lender/src/screens/Lender/ActiveLoansScreen.tsx` | Modified | Uses `formatInterestRateLabel(loan)` & `totalPayable ?? totalAmount` |
| `mobile/apps/borrower/src/screens/Borrower/DashboardScreen.tsx` | Modified | Uses `formatInterestRateLabel(loan)` |
| `mobile/apps/borrower/src/screens/Borrower/MyLoansScreen.tsx` | Modified | Uses `formatInterestRateLabel(loan)` & `totalPayable ?? totalAmount` |
| `mobile/packages/shared/src/__tests__/interest.test.ts` | Created | Test 10 mobile parity & legacy resolution tests |

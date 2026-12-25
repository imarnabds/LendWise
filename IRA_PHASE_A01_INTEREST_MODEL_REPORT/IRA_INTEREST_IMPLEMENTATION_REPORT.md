# IRA Interest Model Implementation Report (Phase A-01)

## 1. Backend Changes

- **Canonical Engine:** [`backend/utils/money.js`](file:///<workspace>/backend/utils/money.js)
  - Defined `INTEREST_MODELS` (`FLAT_MONTHLY_SIMPLE`, `LEGACY_STORED_VALUES`), `INTEREST_RATE_UNITS` (`PERCENT_PER_MONTH`), `LEGACY_RATE_LABEL`.
  - Added strict `calculateFlatMonthlyInterest` (validates positive finite principal, non-negative finite rate, positive integer duration, overflow guards, `roundMoney` paise precision).
  - Added `resolveLoanInterestModel` (missing `interestModel` strictly resolves to `LEGACY_STORED_VALUES`, never `FLAT_MONTHLY_SIMPLE`).
  - Added read-only diagnostic helper `calculateLegacyAprDiagnostic` (strictly for diagnostic script; never used for writes).
- **Schema Versioning:** [`backend/models/Loan.js`](file:///<workspace>/backend/models/Loan.js)
  - Added optional `interestModel` and `interestRateUnit` fields with **no Mongoose default** to protect legacy documents.
- **Validation:** [`backend/validators/loanValidator.js`](file:///<workspace>/backend/validators/loanValidator.js)
  - Rejects booleans, empty strings, `NaN`, `Infinity`, negative rates/principals, and non-integer/zero durations.
- **Loan Service:** [`backend/services/loanService.js`](file:///<workspace>/backend/services/loanService.js)
  - `createLoan` authoritatively persists `interestModel: 'FLAT_MONTHLY_SIMPLE'` and `interestRateUnit: 'PERCENT_PER_MONTH'` using `calculateFlatMonthlyInterest`, ignoring spoofed client fields.
  - `computeInterestFields` preserves stored financial values verbatim for legacy loans.
  - `getDashboardStats` aggregation branches on `$eq: ['$interestModel', 'FLAT_MONTHLY_SIMPLE']` (exact monthly interest vs stored `totalInterest / durationMonths` for legacy loans).
  - `getPendingPayments` uses `computeInterestFields` instead of unconditionally computing APR.
  - `getLoans`, `getLoanById`, and `getBorrowerHistory` expose `interestModel`, `interestRateUnit`, `isLegacyInterestModel`, and `interestRateLabel`.
  - `updateLoan` keeps `interestModel`, `interestRateUnit`, and all monetary fields strictly immutable.
- **Reports, AI & Swagger:**
  - [`backend/services/reportService.js`](file:///<workspace>/backend/services/reportService.js): Removed hardcoded `APR:` label; PDF & Excel now show `Interest Model` and `Rate Basis` (legacy loans print `Legacy loan — historical rate basis`).
  - [`backend/services/aiService.js`](file:///<workspace>/backend/services/aiService.js): Updated EMI example to ₹50,000 @ `2% per month` over 6 months (₹6,000 interest, ₹56,000 payable, ₹9,333.33 EMI).
  - [`backend/docs/swagger.js`](file:///<workspace>/backend/docs/swagger.js): Updated OpenAPI description, `Loan` schema, `POST /api/loans`, and `POST /api/payments` docs (also reflecting lender-only idempotent payment policy).

## 2. Web Frontend Changes

- **Shared Helper:** [`frontend/src/utils/interest.ts`](file:///<workspace>/frontend/src/utils/interest.ts) (`calculateFlatMonthlyPreview`, `isLegacyLoanModel`, `formatInterestRateLabel`, `roundMoney`).
- **Loan Origination:** [`frontend/src/pages/Lender/AddBorrower.tsx`](file:///<workspace>/frontend/src/pages/Lender/AddBorrower.tsx) uses `calculateFlatMonthlyPreview`, shows exact paise EMI (`₹9,333.33`) and `Flat Monthly Simple (rate% / month)` subtitle while keeping the Phase A secure invite modal intact.
- **Display Screens:**
  - [`frontend/src/pages/Lender/BorrowerList.tsx`](file:///<workspace>/frontend/src/pages/Lender/BorrowerList.tsx)
  - [`frontend/src/pages/Lender/BorrowerHistory.tsx`](file:///<workspace>/frontend/src/pages/Lender/BorrowerHistory.tsx)
  - [`frontend/src/pages/Borrower/BorrowerDashboard.tsx`](file:///<workspace>/frontend/src/pages/Borrower/BorrowerDashboard.tsx) (fixed hardcoded `% / year`; added `Total Interest`, `Total Payable`, and `Interest Model` display tiles)
  - [`frontend/src/pages/Borrower/BorrowerMyLoans.tsx`](file:///<workspace>/frontend/src/pages/Borrower/BorrowerMyLoans.tsx) (fixed hardcoded `% APR`; added `Interest Model` modal row)
- **Localization:** [`frontend/src/locales/en.json`](file:///<workspace>/frontend/src/locales/en.json) & [`frontend/src/locales/bn.json`](file:///<workspace>/frontend/src/locales/bn.json) updated with `legacyRateBasis`, `flatMonthlySimple`, `totalInterest`, `totalPayable`, `flatMonthlyNote`.

## 3. Mobile Changes

- **Shared Utility & Types:** [`mobile/packages/shared/src/utils/interest.ts`](file:///<workspace>/mobile/packages/shared/src/utils/interest.ts), exported in `index.ts`, optional fields added to `types/loans.ts`.
- **Lender Origination:** [`mobile/apps/lender/src/screens/Lender/AddBorrowerScreen.tsx`](file:///<workspace>/mobile/apps/lender/src/screens/Lender/AddBorrowerScreen.tsx) replaced APR formula (`tenureNum / 12`) with `calculateFlatMonthlyInterest`, updated default rate `10 → 2`, default tenure `12 → 6`, label `Interest Rate (% per month) *`.
- **Display Screens:** `mobile/apps/lender/src/screens/Lender/{DashboardScreen,ActiveLoansScreen}.tsx` and `mobile/apps/borrower/src/screens/Borrower/{DashboardScreen,MyLoansScreen}.tsx` now use `formatInterestRateLabel(loan)` and `loan.totalPayable ?? loan.totalAmount`.

## 4. Verification of Stale APR Labels

Codebase scan across `backend/services`, `backend/docs`, `frontend/src`, `mobile/apps`, and `mobile/packages` returned **zero** stale customer-facing `APR` or `% per year` strings (only month name `'Apr'`, one comment in `interest.ts`, and a negative assertion in `interest.test.ts`).

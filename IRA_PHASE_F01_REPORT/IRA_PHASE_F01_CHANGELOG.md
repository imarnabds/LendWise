# IRA Phase F-01 — Changelog

**Date:** 2026-12-21  
**Branch:** `main` (HEAD `798fc1bb3a2d44e4839d2d3291b4eea4ee3157d6`, pre-existing uncommitted work fully preserved)

---

## Modified Files

| File | Change Summary |
|---|---|
| [`backend/services/paymentService.js`](file:///<workspace>/backend/services/paymentService.js) | Added `User` import; fixed `getPayments` role scoping, borrower lender-name search, `lenderId`/`borrowerId` population, safe fallbacks (`'Unknown Lender'` / `'Unknown Borrower'`), and additive `lenderName`/`borrowerName` fields; fixed `getReports` role-aware cache key (`reports:${actorId}:${normalizedRole}`), role-scoped aggregations (`revenueAgg`, `consistencyAgg`, `recentPayments`), and `recentTransactions` lender resolution. |
| [`frontend/src/pages/Lender/Reports.tsx`](file:///<workspace>/frontend/src/pages/Lender/Reports.tsx) | Added optional `lenderName`/`relatedParty` to `Transaction`; rendered `Lender` header and `row.relatedParty \|\| row.borrower` for borrowers; removed obsolete amber borrower notice banner & unused `Info` import; updated borrower subtitle. |
| [`README.md`](file:///<workspace>/README.md) | Updated interest model description to `FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH` (`LEGACY_STORED_VALUES` preserved) and test count (`188 backend + 25 mobile`). |
| [`IRA_PHASE_A_REPORT/IRA_PHASE_A_REMAINING_TASKS.md`](file:///<workspace>/IRA_PHASE_A_REPORT/IRA_PHASE_A_REMAINING_TASKS.md) | Updated Phase A-01 row from `DECISION PENDING` to `COMPLETED (Phase A-01)`. |
| [`IRA_PHASE_A_REPORT/IRA_PHASE_A_EXECUTION_REPORT.md`](file:///<workspace>/IRA_PHASE_A_REPORT/IRA_PHASE_A_EXECUTION_REPORT.md) | Updated Phase A-01 status references to `COMPLETED (Phase A-01)`. |

## Created Files

| File | Purpose |
|---|---|
| [`backend/tests/phaseF01.test.js`](file:///<workspace>/backend/tests/phaseF01.test.js) | 12 integration tests covering F01-01, F01-02, orphan handling, isolation, and PDF/Excel export regressions. |
| `IRA_PHASE_F01_REPORT/*.md` | All 8 mandatory Phase F-01 reports. |

## Updated Visual QA Artifacts

| File | Purpose |
|---|---|
| [`19-borrower-payment-history-desktop.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/19-borrower-payment-history-desktop.png) | Fresh post-fix screenshot confirming `QA Lender One` under `LENDER NAME`. |
| [`20-borrower-reports-desktop.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/20-borrower-reports-desktop.png) | Fresh post-fix screenshot confirming populated borrower charts, `QA Lender One` in Recent Transactions, and removed amber notice. |

## Verified Unchanged Files

- `frontend/src/pages/Shared/PaymentHistory.tsx` (already consumed `relatedParty` and displayed `LENDER NAME` for borrowers).
- `backend/services/reportService.js` (PDF/Excel exports already properly role-scoped).
- `backend/utils/money.js`, `backend/models/*`, `backend/services/loanService.js`, `backend/services/authService.js`, and all mobile source files.

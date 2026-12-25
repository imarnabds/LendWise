# IRA UI Remaining Issues & Documentation Corrections (Phase E-09)

## 1. Real Backend / API Contract Gaps Observed Live (Out of E-09 Frontend-Only Scope)

| ID | Issue | Evidence | Recommended Fix (Separate Backend Pass) |
|---|---|---|---|
| **UI-GAP-01** | Borrower Payment History **`LENDER NAME`** column shows the **borrower's own name** | `19-borrower-payment-history-desktop.png` shows `QA Borrower One` under `LENDER NAME` because `paymentService.getPayments()` maps `relatedParty: p.borrowerName` unconditionally | Populate `lenderId` (`name`) in `paymentService.getPayments()` and return `relatedParty = actor.role === 'BORROWER' ? lenderName : p.borrowerName` |
| **UI-GAP-02** | Borrower Reports live analytics charts are **always empty** | `paymentService.getReports()` matches `{ lenderId: actorObjId }` only (`20-borrower-reports-desktop.png`). Honest amber notice banner added in E-09 pointing borrowers to working **Export PDF / Export Excel** buttons | Branch `getReports` match filter on `actor.role === 'BORROWER' ? { borrowerId: actorObjId } : { lenderId: actorObjId }` |
| **UI-GAP-03** | Borrower My Loans table omits rate/model badge until opening detail modal | `17-borrower-my-loans-desktop.png` keeps table uncluttered (10 cols); detail modal shows `Interest Rate` and `Interest Model` verbatim (`FLAT_MONTHLY_SIMPLE` vs `Legacy loan — historical rate basis`) | Optional: add subtle tooltip/chip inside `Lender` cell if product owner wants inline visibility |
| **UI-GAP-04** | Self-service password reset email dispatch not implemented | `/forgot-password` displays honest guidance pointing users to Google/OTP login + Settings password update | Implement signed, short-lived reset token email flow in a future auth task |

## 2. Outdated Report Statements Corrected

- **Phase A-01 Status:** Previously marked *"awaiting owner decision"* in earlier Phase A / UI reports — **Phase A-01 (`FLAT_MONTHLY_SIMPLE`) is now COMPLETE and verified** (`12/12` backend suites / `176/176` tests, `6/6` mobile suites / `25/25` tests, see [`IRA_PHASE_A01_INTEREST_MODEL_REPORT/`](file:///<workspace>/IRA_PHASE_A01_INTEREST_MODEL_REPORT/IRA_INTEREST_MODEL_DECISION.md)).
- **Borrower Reports Claim:** Explicitly corrected — live analytics charts are **lender-scoped** in the backend API; PDF & Excel exports work for **both** lenders and borrowers.
- **Unreferenced Legacy Assets:** `frontend/src/pages/logoBase64.ts` (`~2.97 MB`) and `frontend/public/` legacy PNGs (`~9.4 MB`) have **0 code references** and can be deleted after owner approval.

## 3. Environment / QA Gaps Still Open

- **Attached Reference Image:** No reference image file was attached during session — side-by-side pixel comparison remains unverified.
- **Cold-Cache Lighthouse CLI:** Lighthouse is not installed locally; lab vitals were collected via headless Chrome CDP `PerformanceObserver`.
- **Replica-Set ACID Test & Phase A-04 `₹2,000` Ledger Discrepancy:** Carried forward from Phase A (local MongoDB is standalone; original `microlend` DB remains untouched).

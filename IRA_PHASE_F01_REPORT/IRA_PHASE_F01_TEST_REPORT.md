# IRA Phase F-01 — Test & Live Verification Report

**Date:** 2026-12-21  
**Verification Categories:** Clearly separated into **(A) Automated Integration Tests**, **(B) Live API Checks**, and **(C) Live Headless Browser Verification**.

---

## A. Automated Test Suite — `backend/tests/phaseF01.test.js`

- **Command:** `Set-Location <workspace>\backend; npx.cmd jest --runInBand --forceExit`
- **Database:** Isolated test database via `backend/tests/setup.js`
- **Suite Result:** `PASS tests/phaseF01.test.js` (**12/12 tests passed**)
- **Full Backend Result:** **13/13 suites, 188/188 tests passed** (`21.539 s`)

| Group | Test Name | Result |
|---|---|---|
| F01-01 | `Lender A sees borrower name ("Asha Borrower") and never Beta/Bharat records` | **PASS** |
| F01-01 | `Borrower A sees lender name ("Alpha Lender") — NOT their own name` | **PASS** |
| F01-01 | `Borrower search by lender name matches accurately` | **PASS** |
| F01-01 | `Handles orphaned/missing lenderId and borrowerId safely without crashing or leaking` | **PASS** |
| F01-01 | `Rejects unauthenticated requests with 401` | **PASS** |
| F01-01 | `Borrower B and Lender B remain strictly isolated from Alpha/Asha records` | **PASS** |
| F01-02 | `Lender A reports aggregate ONLY Alpha Lender payments (12,000 principal + 3,000 interest = 15,000)` | **PASS** |
| F01-02 | `Borrower A reports are non-empty and match Asha Borrower payments accurately (no cross-contamination)` | **PASS** |
| F01-02 | `Borrower B and Lender B receive only their own 7,000 total (6,500 principal + 500 interest)` | **PASS** |
| F01-02 | `Borrower with zero payments receives clean empty-state response` | **PASS** |
| Export | `Borrower A PDF & Excel exports contain only Asha Borrower records (never Bharat/Beta)` | **PASS** |
| Export | `Lender A PDF & Excel exports contain only Alpha Lender records (never Bharat/Beta)` | **PASS** |

### Independent Arithmetic Verification (Loan AA)
- Seeded Completed payments for Loan AA:
  - `F01-AA-1`: `₹5,000` (`₹4,000` principal + `₹1,000` interest, day `4` → `On Time`)
  - `F01-AA-2`: `₹10,000` (`₹8,000` principal + `₹2,000` interest, day `10` → `Late (1-7 days)`)
- Expected independent totals:
  - `principalCollected` = `4,000 + 8,000 = ₹12,000` (actual: **`12000`**)
  - `interestEarned` = `1,000 + 2,000 = ₹3,000` (actual: **`3000`**)
  - Combined = `₹15,000` (no double counting against `loanAA.amountPaid`)
  - Consistency = `On Time: 1, Late (1-7 days): 1, Overdue (7+ days): 0`
- Loan BB (`₹7,000` = `₹6,500` principal + `₹500` interest, day `20` → `Overdue (7+ days)`) excluded completely from Alpha Lender and Asha Borrower.

---

## B. Live API Verification (`microlend_e09_qa` — Dropped After Run)

- **Seeded QA Payments:** `QA-TXN-101` (`₹5,000` = `₹4,000`P + `₹1,000`I, `2026-10-05`), `QA-TXN-102` (`₹5,000` = `₹4,000`P + `₹1,000`I, `2026-11-05`), `QA-TXN-103` (`₹2,000` = `₹1,800`P + `₹200`I, `2026-09-12`).
- **Expected Totals:** `Sep: 1800/200`, `Oct: 4000/1000`, `Nov: 4000/1000`; `On Time: 2`, `Late (1-7 days): 1`, `Overdue (7+ days): 0`.
- **Actual Live Response:** Exact match for both Borrower (`relatedParty: "QA Lender One"`) and Lender (`relatedParty: "QA Borrower One"`).
- **Exports:** Borrower PDF `200` (`3,458 B`, `%PDF-`), Borrower Excel `200` (`6,458 B`, XML), Lender PDF `200` (`3,865 B`, `%PDF-`), Lender Excel `200` (`7,126 B`, XML).

---

## C. Live Headless Browser Verification (Google Chrome CDP, `1440×900`)

| Route | Key Checks | Console Errors | Failed Requests | Screenshot | Result |
|---|---|---|---|---|---|
| `/borrower/payment-history` | `LENDER NAME` header; 3 rows showing **`QA Lender One`**; `hasOwnInCol3: false` | `0` | `0` | [`19-borrower-payment-history-desktop.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/19-borrower-payment-history-desktop.png) | **PASS** |
| `/borrower/reports` | `rechartsSvgs: 4`; `hasAmberBanner: false`; `hasNoRevenueEmptyState: false`; `hasNoConsistencyEmptyState: false`; `LENDER` header showing **`QA Lender One`** on 3 rows | `0` | `0` | [`20-borrower-reports-desktop.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/20-borrower-reports-desktop.png) | **PASS** |
| `/lender/history` | `BORROWER NAME` header; 3 rows showing **`QA Borrower One`** | `0` | `0` | Verified via DOM assertion | **PASS** |
| `/lender/reports` | `rechartsSvgs: 4`; `BORROWER` header showing **`QA Borrower One`** on 3 rows | `0` | `0` | Verified via DOM assertion | **PASS** |

- **QA Database Cleanup:** `node scratch/e09_seed_qa.js drop` → `DROPPED microlend_e09_qa cleanly.`
- **Background Servers:** Both QA backend (`task-898`) and Vite frontend (`task-899`) stopped cleanly.
- **Visual Check:** Both refreshed screenshots inspected directly — dark glassmorphism layout, mint/coral Recharts curves, horizontal bar chart, tabular INR figures, and zero clipping or banners confirmed.

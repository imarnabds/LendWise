# IRA Phase F-02 — UI Verification Report

**Date:** 2026-12-21  
**Method:** Live Headless Google Chrome (`1440×900` Desktop Dark/Light + `390×844` Mobile Dark) via Chrome DevTools Protocol (`f02_cdp_verify.js`) against isolated `microlend_e09_qa` (dropped cleanly afterward) and loopback SMTP sink (`127.0.0.1:2525`).

---

## 1. Live Browser Check Matrix

| Screen / Flow | Key Checks | Console Errors | Status | Screenshot |
|---|---|---|---|---|
| `/forgot-password` | Real API call; displays enumeration-safe `"If an account exists for this email, password reset instructions will be sent."` + 15-minute expiry notice; SMTP message captured | `0` | **Live-Browser Verified (PASS)** | [`f02-forgot-password-confirmation.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-forgot-password-confirmation.png) |
| `/reset-password` (missing token) | Renders `"Reset Link Unavailable"` with CTA back to `/forgot-password` | `0` | **Live-Browser Verified (PASS)** | Verified via DOM assertion |
| `/reset-password?token=<invalid>` | Strips `?token=` from URL bar immediately (`location.search === ''`); submits and renders invalid/used error state + error toast | `0` (expected `400`) | **Live-Browser Verified (PASS)** | [`f02-reset-invalid-token.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-reset-invalid-token.png) |
| `/reset-password?token=<valid>` | Strips `?token=` (`urlClean: true`); absent from `localStorage` & `sessionStorage` (`notInStorage: true`); mismatch validation shown; valid reset updates password (`Password Updated`), old password returns `401`, new password returns `200` | `0` | **Live-Browser Verified (PASS)** | [`f02-reset-password-success.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-reset-password-success.png) |
| `/borrower/reports` (Dark Desktop) | Shows **`Repayment Trend`**, **`Principal Paid`**, **`Interest Paid`**, **`Your repayment day distribution`**, **`LENDER`** header; zero lender-perspective wording (`Revenue Collection Trend`/`Interest Earned`: `false`); `rechartsSvgs: 4`; `overflowX: false` | `0` | **Live-Browser Verified (PASS)** | [`f02-borrower-reports-dark.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-borrower-reports-dark.png) |
| `/borrower/reports` (Light Desktop) | Crisp light surfaces, CSS-token gridlines/ticks/tooltips, readable table and badges | `0` | **Live-Browser Verified (PASS)** | [`f02-borrower-reports-light.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-borrower-reports-light.png) |
| `/borrower/reports` (Mobile `390×844`) | `overflowX: false`; readable `Repayment Trend` chart and bottom nav bar | `0` | **Live-Browser Verified (PASS)** | [`f02-borrower-reports-mobile.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-borrower-reports-mobile.png) |
| `/lender/reports` (Dark Desktop) | Retains **`Revenue Collection Trend`**, **`Principal Collected`**, **`Interest Earned`**, **`BORROWER`** header; `rechartsSvgs: 4` | `0` | **Live-Browser Verified (PASS)** | [`f02-lender-reports-dark.png`](file:///<workspace>/IRA_UI_TRANSFORMATION_REPORT/IRA_SCREENSHOT_GALLERY/f02-lender-reports-dark.png) |

---

## 2. Workstream F02-02 Terminology Alignment

| Location | Lender Label | Borrower Label |
|---|---|---|
| Page subtitle | `Revenue trends, repayment consistency, and downloadable summaries` | `Your repayment trends, consistency, and downloadable statements` |
| Area chart title | `Revenue Collection Trend` | `Repayment Trend` |
| Area chart subtitle | `Principal collected vs interest earned` | `Principal paid vs interest paid` |
| Primary series / legend | `Principal Collected` | `Principal Paid` |
| Secondary series / legend | `Interest Earned` | `Interest Paid` |
| Consistency subtitle | `Repayment day distribution` | `Your repayment day distribution` |
| Recent transactions header | `Borrower` | `Lender` |
| Empty-state title | `No revenue trend yet` | `No repayment trend yet` |

Both **English (`en.json`)** and **Bengali (`bn.json`)** translations were added. API field names (`revenueTrend`, `principalCollected`, `interestEarned`) and underlying aggregations remain unchanged.

*(Minor visual observation: on `f02-borrower-reports-mobile.png`, captured `1000 ms` after resize/theme switch, Recharts' entrance animation was mid-draw across the `Nov` tick — purely an animation timing artifact on the screenshot.)*

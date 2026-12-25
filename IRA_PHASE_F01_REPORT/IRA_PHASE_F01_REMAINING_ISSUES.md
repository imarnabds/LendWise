# IRA Phase F-01 — Remaining Issues & Known Limitations

**Date:** 2026-12-21

---

## 1. Non-Blocking Copy Observation (New — Optional Future Polish)

| ID | Area | Observation | Recommended Action |
|---|---|---|---|
| **F01-NOTE-1** | Borrower Reports labels (`Reports.tsx`) | On `/borrower/reports`, chart headings still read *"Revenue Collection Trend"*, *"Principal collected vs interest earned"*, and legend *"Interest Earned"* / *"Principal Collected"*, which are lender-perspective labels even though the values accurately show the borrower's own repayments. | Update chart titles/labels conditionally when `isBorrower` (e.g., *"Repayment Trend"*, *"Principal Paid"*, *"Interest Paid"*) in a future UI copy pass. |

---

## 2. Pre-Existing Open / Blocked Items (Carried Forward — Out of F-01 Scope)

| ID | Status | Description |
|---|---|---|
| **A-02 (RS ACID Test)** | **BLOCKED (Environment)** | Local MongoDB is standalone (`setName: null`). Driver v7 `hello`-based detection and `REQUIRE_TRANSACTIONS=true` fail-closed guard are implemented; full multi-document commit/abort verification awaits a disposable replica-set environment. |
| **A-03 (Prod DB `syncIndexes`)** | **APPROVAL REQUIRED** | Original `microlend` DB has not been re-indexed to avoid touching live data without an approved backup and migration plan. |
| **A-04 (`₹2,000` Ledger Discrepancy)** | **APPROVAL REQUIRED** | Historical loan `6a9d345a75596161d6701f44` in `microlend` retains `amountPaid: 2000` with `0` completed Payment rows; untouched pending owner decision. |
| **Forgot Password / Self-Service Reset** | **OUT OF SCOPE** | Full token-based email password reset flow remains pending a later phase. |
| **10 Pre-Existing Frontend ESLint Errors** | **OUT OF SCOPE** | Located in untouched files (`src/api.ts`, `useFirebaseOtp.ts`, `useGoogleAuth.ts`, `PhoneLogin.tsx`, `Signup.tsx`, `AddBorrower.tsx`, `services/auth.ts`). `0` errors in Phase F-01 touched files. |
| **Unreferenced Legacy Assets** | **OUT OF SCOPE** | `frontend/src/pages/logoBase64.ts` (~2.97 MB) and unreferenced `frontend/public/` PNGs (~9.4 MB) remain untouched pending approval for deletion. |
| **E-09 Design Reference Attachment** | **NOT PROVIDED** | No external design reference image was supplied in chat for side-by-side comparison. |
| **INP / Field Core Web Vitals** | **NOT MEASURED** | Prior E-09 measurements captured lab LCP/CLS/TBT only; field INP requires real-user telemetry or dedicated interaction profiling in staging. |
| **Phase H Load Testing & Infrastructure** | **NOT STARTED** | 100-concurrent-user `k6` load testing, Redis enablement in production, Socket.IO Redis adapter, Docker RS hardening, and CI/CD remain scheduled after Phase F. |

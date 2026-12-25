# IRA Phase F-02 — Regression Report

**Date:** 2026-12-21

---

## 1. Regression Verification Matrix

| Area | Command / Check | Result | Notes |
|---|---|---|---|
| **Backend Existing Suites (13/13)** | `npx.cmd jest --runInBand --forceExit` | **PASS (188/188)** | Includes `phaseA`, `phaseF01`, `interestModel`, `loans`, `payments`, `concurrency`, `security`, `auth`, `borrower`, `ai`, `reports`, `sockets`, `googleOtp`. |
| **Backend New F-02 Suites (2/2)** | `npx.cmd jest tests/phaseF02PasswordReset.test.js tests/phaseF02CacheInvalidation.test.js --runInBand --forceExit` | **PASS (15/15)** | Combined backend total: **15/15 suites, 203/203 PASS**. |
| **Mobile Jest Suite** | `Set-Location <workspace>\mobile; npx.cmd jest` | **PASS (6/6, 25/25)** | Zero contract regressions. |
| **Frontend Build (`tsc -b && vite build`)** | `Set-Location <workspace>\frontend; npm.cmd run build` | **PASS** | `3,053` modules, `10.86 s`, `0` TS errors. |
| **ESLint (F-02 Touched Files)** | `npx.cmd eslint src/pages/Auth/ForgotPassword.tsx src/pages/Auth/ResetPassword.tsx src/pages/Lender/Reports.tsx src/App.tsx` | **PASS** | `0` errors, `0` warnings. |
| **ESLint (Full `frontend/src`)** | `npx.cmd eslint src` | **PRE-EXISTING ONLY** | `10` errors, `7` warnings — **all in untouched files**. |
| **Financial Model & Legacy Data** | Inspection + `interestModel.test.js` + `loans.test.js` | **UNCHANGED** | `FLAT_MONTHLY_SIMPLE` / `PERCENT_PER_MONTH` and `LEGACY_STORED_VALUES` intact. |
| **Original `microlend` DB** | Never mutated | **UNTOUCHED** | Disposable `microlend_e09_qa` dropped cleanly; ports `5000/5173/2525` closed. |

---

## 2. Key Frontend Bundle Outputs

- `dist/index.html`: `1.42 kB` (`0.69 kB` gzip)
- `dist/assets/index-CAF1OK7J.js`: `85.51 kB` (`25.23 kB` gzip)
- `dist/assets/ForgotPassword-Cq7UjhhW.js`: `5.52 kB` (`2.01 kB` gzip)
- `dist/assets/ResetPassword-Dt6aU-Mv.js`: `8.22 kB` (`2.36 kB` gzip)
- `dist/assets/Reports-CDydXS4D.js`: `8.42 kB` (`3.03 kB` gzip)

---

## 3. Pre-Existing Frontend ESLint Issues (Untouched Files — 0 Introduced in F-02)

| File | Errors | Warnings | Rule(s) |
|---|---:|---:|---|
| `src/api.ts` | 1 | 0 | `@typescript-eslint/no-explicit-any` (line 43, pre-existing) |
| `src/hooks/useFirebaseOtp.ts` | 2 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/hooks/useGoogleAuth.ts` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/pages/Auth/PhoneLogin.tsx` | 2 | 1 | `@typescript-eslint/no-explicit-any`, `react-hooks/exhaustive-deps` |
| `src/pages/Auth/Signup.tsx` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/pages/Lender/AddBorrower.tsx` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/services/auth.ts` | 2 | 0 | `no-useless-catch` |
| `src/components/GoogleAuthModal.tsx` | 0 | 2 | `react-hooks/exhaustive-deps` |
| `src/context/{Auth,Loan,Theme,Toast}Context.tsx` | 0 | 4 | `react-refresh/only-export-components` |
| **Total** | **10** | **7** | **0 in Phase F-02 code** |

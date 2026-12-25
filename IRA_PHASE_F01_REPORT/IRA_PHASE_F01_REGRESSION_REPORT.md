# IRA Phase F-01 — Regression Report

**Date:** 2026-12-21

---

## 1. Summary Matrix

| Suite / Check | Command | Result | Details |
|---|---|---|---|
| **Backend Jest (Full)** | `npx.cmd jest --runInBand --forceExit` | **PASS** | **13/13 suites, 188/188 tests** (`21.539 s`) |
| **Mobile Jest (Full)** | `npx.cmd jest` | **PASS** | **6/6 suites, 25/25 tests** (`3.771 s`) |
| **Frontend TypeScript + Vite Build** | `npm.cmd run build` (`tsc -b && vite build`) | **PASS** | Built in `6.00 s`; `0` TS errors; `3,052` modules |
| **ESLint (Touched Frontend Files)** | `npx.cmd eslint src/pages/Lender/Reports.tsx src/pages/Shared/PaymentHistory.tsx` | **PASS** | `0` errors, `0` warnings |
| **ESLint (Full `frontend/src`)** | `npx.cmd eslint src` | **PRE-EXISTING ONLY** | `10` errors, `7` warnings — **all in untouched files** |

---

## 2. Backend Suites Passing (13/13)

1. `tests/phaseF01.test.js` (new — 12 tests)
2. `tests/phaseA.test.js` (`8.027 s`)
3. `tests/sockets.test.js`
4. `tests/interestModel.test.js`
5. `tests/loans.test.js`
6. `tests/payments.test.js`
7. `tests/security.test.js`
8. `tests/auth.test.js`
9. `tests/concurrency.test.js` (`10` concurrent payments: `1` accepted `201`, `9` rejected `400`, invariant `remainingBalance(600) = 1100 - 500`)
10. `tests/borrower.test.js`
11. `tests/ai.test.js`
12. `tests/reports.test.js`
13. `tests/googleOtp.test.js`

---

## 3. Mobile Suites Passing (6/6)

1. `packages/shared/src/__tests__/session.test.ts`
2. `packages/shared/src/__tests__/envConfig.test.ts`
3. `packages/shared/src/__tests__/roleGuard.test.ts`
4. `packages/shared/src/__tests__/interest.test.ts`
5. `packages/shared/src/__tests__/apiClient.test.ts`
6. `packages/shared/src/__tests__/socketService.test.ts`

---

## 4. Frontend Build Key Bundle Sizes

- `dist/index.html`: `1.42 kB` (`0.69 kB` gzip)
- `dist/assets/index-DiT55ZLl.js`: `79.83 kB` (`23.32 kB` gzip)
- `dist/assets/index-BJnP1QUg.css`: `38.46 kB` (`8.57 kB` gzip)
- `dist/assets/Reports-CxdpY9p7.js`: `7.18 kB` (`2.75 kB` gzip)
- `dist/assets/PaymentHistory-CffDHsYk.js`: `4.31 kB` (`1.63 kB` gzip)

---

## 5. Pre-Existing Frontend ESLint Issues (Untouched Files — Zero Introduced in F-01)

| File | Errors | Warnings | Rule(s) |
|---|---:|---:|---|
| `src/api.ts` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/hooks/useFirebaseOtp.ts` | 2 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/hooks/useGoogleAuth.ts` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/pages/Auth/PhoneLogin.tsx` | 2 | 1 | `@typescript-eslint/no-explicit-any`, `react-hooks/exhaustive-deps` |
| `src/pages/Auth/Signup.tsx` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/pages/Lender/AddBorrower.tsx` | 1 | 0 | `@typescript-eslint/no-explicit-any` |
| `src/services/auth.ts` | 2 | 0 | `no-useless-catch` |
| `src/components/GoogleAuthModal.tsx` | 0 | 2 | `react-hooks/exhaustive-deps` |
| `src/context/{Auth,Loan,Theme,Toast}Context.tsx` | 0 | 4 | `react-refresh/only-export-components` |
| **Total** | **10** | **7** | **0 in Phase F-01 touched files** |

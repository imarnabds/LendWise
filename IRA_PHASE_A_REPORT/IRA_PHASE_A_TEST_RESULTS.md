# IRA — PHASE A TEST RESULTS

**Execution Date:** 2026-12-21

---

## 1. Suite Execution Summary

| Suite | Command | Result | Baseline Comparison |
|---|---|---|---|
| **Backend Jest (all 11 suites)** | `npx.cmd jest --runInBand --forceExit --ci` | **11/11 suites, 165/165 tests PASS** (39.21 s) | Up from `143/143` (10 suites) — **+22 new Phase A tests** |
| **Mobile Shared Jest (5 suites)** | `npm.cmd test -- --ci` | **5/5 suites, 22/22 tests PASS** (9.216 s) | Maintained, updated to canonical `payment.created` & `IRA` |
| **Frontend Build (`tsc -b && vite build`)** | `npm.cmd run build` | **PASS** (14.01 s, 0 TS errors) | Maintained (note: pre-existing 3.12 MB `index-*.js` chunk warning scheduled for Phase E) |
| **Frontend ESLint (full repo)** | `npx.cmd eslint .` | **35 errors, 11 warnings** | Improved from `41 errors, 11 warnings` (`0` `rules-of-hooks` errors) |
| **Frontend ESLint (Phase A files)** | `eslint DashboardLayout ErrorBoundary ActivateAccount RecordPayment AddBorrower App` | **0 errors** in 5 files; 1 pre-existing `any` in `AddBorrower.tsx:60` | `rules-of-hooks` error eliminated |
| **DB Reconciliation (`microlend` read-only)** | `node backend/reconcile_audit.js` | **FAIL (exit 1)** — 1 known discrepancy (`diff: 2000`) | Unchanged intentionally (DB preserved untouched) |
| **Brand Scan (`brand_scan.js`)** | `node scratch/brand_scan.js` | **85 internal-only files** (0 customer-facing legacy names) | Down from `103` files |

---

## 2. New `backend/tests/phaseA.test.js` Results (All 21 Tests PASS)

| Task | Test Case | Expected | Actual | Status |
|---|---|---|---|---|
| A-02 | `supportsTransactions()` runs `hello` command cleanly | returns boolean | boolean (`false` standalone) | PASS |
| A-02 | `REQUIRE_TRANSACTIONS=true` on standalone MongoDB | `503` | `503` | PASS |
| A-03 | `User.syncIndexes()` builds `phone_1`, `email_1`, `firebaseUid_1` | No `code 67` | All 3 created | PASS |
| A-03 | `PUT /api/auth/profile` with duplicate email & duplicate phone | `409` each | `409` each | PASS |
| A-03 | Multiple users with empty email & empty `firebaseUid` | Allowed | Both saved | PASS |
| A-05 | Negative `interestPortion` / negative `principalPortion` | `400` | `400` | PASS |
| A-05 | Borrower `POST /api/payments` | `403`, balance unchanged | `403`, `amountPaid: 0` | PASS |
| A-05 | `Idempotency-Key` replay & mismatched payload reuse | `200 replay` / `409` | `200` / `409`, 1 doc | PASS |
| A-05 | 5 concurrent duplicate `Idempotency-Key` requests | 1 Payment doc | 1 Payment doc | PASS |
| A-05 | `GET /api/loans?search=[invalid` | `200 []` (no 500) | `200 []` | PASS |
| A-05 | `GET /api/loans?limit=1000` | `limit: 100` | `limit: 100` | PASS |
| A-05 | Dashboard with `durationMonths=0` loan | `200` (no div-0 500) | `200` | PASS |
| A-06 | Borrower `POST /api/loans` | `403`, role stays `BORROWER` | `403`, `BORROWER` | PASS |
| A-06 | Invite borrower → legacy password fails → invalid fails → valid activates → replay fails → login works | `201/401/400/200/400/200` | All matched | PASS |
| A-06 | Borrower `POST /api/auth/invite-borrower` | `403` | `403` | PASS |
| A-07 | `getJwtSecret()` throws when `JWT_SECRET` missing | Throws `/JWT_SECRET/` | Threw | PASS |
| A-07 | `redactSensitive` strips passwords, OTPs, nested tokens | `[REDACTED]` | `[REDACTED]` | PASS |
| A-07 | `emailService` never logs plaintext OTP | Not in logs | Absent | PASS |
| A-07 | Google OTP returns `502` when SMTP fails | `502` | `502` | PASS |
| A-09 | `GET /api/payments` returns canonical `{ payments, pagination }` | Array + pagination | Matched | PASS |
| A-09 | Emits canonical `payment.created` & `loan.updated` triggers | 1 call each | 1 call each | PASS |

---

## 3. Notable Test Environment Observation

When running Jest **in parallel** across workers against the shared local `microlend_test` DB, `loans.test.js` and `payments.test.js` collided on phone `'1111111111'` with **`E11000 duplicate key error` on `users.phone_1`** — proving that our repaired unique partial index is actively enforced by MongoDB (previously the broken `$ne` index silently allowed duplicate phones!). Running with `--runInBand` avoids cross-suite collisions cleanly.

---

## 4. Blocked Tests (Not Executed)

- **Replica-set ACID transaction commit/abort test:** Blocked — local MongoDB `8.3.4` is standalone (`setName: null`).
- **Live browser E2E click-through & Core Web Vitals:** Blocked — sandboxed localhost servers cannot be probed from external browser tooling.
- **Live Firebase SMS/Google OAuth & SMTP email delivery:** Blocked — requires live external credentials/interaction.
- **`npm audit` vulnerability scan:** Blocked — sandbox network policy returns `403 Forbidden`.
- **Live Redis caching & failover test:** Blocked — Redis not running locally.

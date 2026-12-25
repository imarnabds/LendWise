# IRA — FINANCIAL INTEGRITY REPORT (PHASE A)

**Execution Date:** 2026-12-21

---

## 1. Phase A-01 — Interest Calculation Decision Note (**PRODUCT OWNER DECISION REQUIRED**)

Per Phase A rules, no formula change was silently forced because **conflicting specifications exist inside the repository**:

| Source | Current Formula / Label |
|---|---|
| `backend/utils/money.js` | **Annual APR Simple Interest:** `P × (r / 100) × (n / 12)` |
| `backend/docs/swagger.js` | Documents **APR Simple Interest** |
| `backend/tests/loans.test.js` | Tests **APR Simple Interest** |
| `frontend/src/pages/Borrower/BorrowerDashboard.tsx` | Displays `% / year` |
| `frontend/src/pages/Borrower/BorrowerMyLoans.tsx` | Displays `% APR` |
| `frontend/src/pages/Lender/AddBorrower.tsx` | Displays **`% per month`** and calculates **Flat Monthly:** `P × (r / 100) × n` |
| `frontend/src/locales/en.json` & `bn.json` | Labels `Interest Rate (% per month) *` |

### Worked Comparison

| Scenario | Option 1: **Annual APR Simple Interest** `P × (r/100) × (n/12)` | Option 2: **Flat Monthly Interest** `P × (r/100) × n` |
|---|---:|---:|
| ₹50,000, rate `2`, `6 months` | Interest **₹500** / Payable **₹50,500** | Interest **₹6,000** / Payable **₹56,000** |
| ₹50,000, rate `2`, `12 months` | Interest **₹1,000** / Payable **₹51,000** | Interest **₹12,000** / Payable **₹62,000** |
| ₹1,00,000, rate `1.5`, `18 months` | Interest **₹2,250** / Payable **₹1,02,250** | Interest **₹27,000** / Payable **₹1,27,000** |

### Real Impact Observed in Local DB
- Loan `6a9d3903c7799e15d49b1650`: ₹5,000 at rate `2` for `12 months` persisted `totalInterest: 100` (APR) while `AddBorrower.tsx` previewed `₹1,200` (monthly).

### Recommendation & Decision Needed
- **Option 1 (Annual APR)** aligns with backend tests, OpenAPI docs, `BorrowerDashboard`, `BorrowerMyLoans`, and standard fintech/RBI APR disclosure practices — only `AddBorrower.tsx` & i18n labels would need updating (`24% APR` = `2%/mo`).
- **Option 2 (Flat Monthly)** matches informal local micro-lending habits (`2% per month` = ₹2 per ₹100 per month) — backend `money.js`, Swagger, tests, and borrower views would be updated (while keeping existing historical loans untouched).
- **Status:** **AWAITING PRODUCT OWNER CONFIRMATION.** No formula was altered during Phase A.

---

## 2. Phase A-02 — MongoDB ACID Transactions (Driver v7 Fix)

- **Root Cause:** `paymentService.js` called `client.topology.hasReplicaSet()`, which is **`undefined`** in MongoDB Node driver `7.5.0` (Mongoose `9.9.5`). Transactions **never executed**.
- **Fix Implemented:** Added `supportsTransactions()` using `mongoose.connection.db.admin().command({ hello: 1 })` checking `Boolean(hello.setName || hello.msg === 'isdbgrid')`.
- **Fail-Closed Guard:** Setting `REQUIRE_TRANSACTIONS=true` rejects non-transactional writes with `HTTP 503` instead of silently downgrading.
- **Local Verification Status:** Local MongoDB `8.3.4` runs **standalone** (`setName: null`), so `supportsTransactions()` returns `false` and `REQUIRE_TRANSACTIONS=true` correctly returns `503` (`phaseA.test.js` PASS).
- **Remaining Gap:** Full multi-document commit & abort rollback test **must be run against a disposable MongoDB Replica Set** (staging/Docker RS) before production launch.

---

## 3. Phase A-05 — Payment Validation, Allocation & Idempotency

| Rule | Implemented Enforcement | Verification |
|---|---|---|
| Reject negative/zero/non-finite payment amount | Strict `Number.isFinite(rawAmount) && rawAmount > 0` + `roundMoney` | `payments.test.js`, `phaseA.test.js` PASS |
| Reject negative/overflowing `principalPortion` / `interestPortion` | Strict `>= 0` & finite checks + schema `min: 0` + exact sum check | `phaseA.test.js` PASS (`400`) |
| Reject overpayment / closed / soft-deleted loans | Atomic `findOneAndUpdate` with `deletedAt: null, remainingBalance: { $gte: parsedAmount }` | 50-concurrent race test + `payments.test.js` PASS |
| Idempotency protection | `Idempotency-Key` header/body → unique sparse partial index `{ lenderId: 1, idempotencyKey: 1 }` + SHA-256 `payloadHash` check (`200` replay, `409` mismatch) | `phaseA.test.js` PASS (5 concurrent dup keys → 1 doc) |
| Collision-resistant receipt reference | `${prefix}/${Date.now().toString().slice(-8)}-${crypto.randomBytes(3).toString('hex')}` | `Payment.js` pre-save |
| Lender-only confirmation | `BORROWER` calling `POST /api/payments` returns `403` | `phaseA.test.js` + `security.test.js` PASS |
| `RecordPayment.tsx` double-count & pagination cap | Removed `amountPaid + principalAmt` double-count; paginates all active loans (`limit=100` loop); sends per-intent `Idempotency-Key` | `tsc` + `vite build` + `eslint` clean |
| Dashboard `$divide` by zero guard | Wrapped in `$cond: [{ $gt: ['$durationMonths', 0] }, ..., 0]` | `phaseA.test.js` PASS (`200`) |

---

## 4. Phase A-04 — Reconciliation Status

- Original `microlend` DB untouched; `reconcile_audit.js` still reports **1 discrepancy (`diff: 2000` on `6a9d345a75596161d6701f44`)**. See `IRA_LEDGER_RECONCILIATION_REPORT.md` for full forensics and approval options.

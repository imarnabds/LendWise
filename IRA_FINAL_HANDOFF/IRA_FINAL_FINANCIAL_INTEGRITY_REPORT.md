# IRA — Final Financial Integrity Report

**Date:** 2026-12-22

---

## 1. Canonical Interest Model (Preserved Unchanged)

- **Identifier:** `FLAT_MONTHLY_SIMPLE` | **Rate Unit:** `PERCENT_PER_MONTH`
- **Formula:**
  `totalInterest = principalAmount * (interestRate / 100) * durationMonths`
  `totalPayable = principalAmount + totalInterest`
  `remainingBalance = totalPayable - amountPaid`
- **Historical Compatibility:** Loans without explicit model metadata resolve to `LEGACY_STORED_VALUES` and are **never** silently recalculated or reclassified.
- **Evidence:** `PASS — Implemented & Verified` (`backend/tests/interestModel.test.js`, `mobile/packages/shared/src/__tests__/interest.test.ts`).

## 2. Payment Integrity, ACID Transactions & Failover Verification

- Lender-only Completed payment confirmation (`403` for borrowers).
- Non-negative, finite allocation check (`principalPortion + interestPortion === amount`).
- Atomic `findOneAndUpdate` balance check (`remainingBalance >= amount`) inside MongoDB ACID transactions (`REQUIRE_TRANSACTIONS=true`, `w=majority`).
- Unique `(lenderId, idempotencyKey)` deduplication + SHA-256 payload-hash conflict check (`409 IDEMPOTENCY_CONFLICT`, `retryable: false`).
- Deterministic failover classification (`errorHandler.js`): `503 DB_ELECTION_UNAVAILABLE` beats `409 TRANSACTION_CONFLICT`, both `retryable: true` with `Retry-After: 2`.
- End-to-end key preservation across web (`RecordPayment.tsx`), shared mobile (`packages/shared`), and reachable legacy mobile (`mobile/src/screens/Lender/RecordPaymentScreen.tsx`).
- **Live Verification Evidence:**
  - H-10 fresh 3-node MongoDB 8.0 election (`1,032 ms`): `code: 10107` → `503 DB_ELECTION_UNAVAILABLE` → same-key retry succeeded (`updatedBalance: 9700`), `1/10` concurrent race accepted, `0` duplicate keys, `0` invariant fails, `0` ledger fails (`PASS — Locally Tested Only`).
  - H-06 extended load + failover reconciliation: `500` loans, `5,823` payments, `0` invariant fails, `0` ledger fails (`PASS — Locally Tested Only`).

## 3. Historical Discrepancy (Preserved Untouched)

- **Original `microlend` DB (`27017`):** Untouched throughout Phases A–H-11 & Master Completion.
- **Loan `6a9d345a75596161d6701f44` (`₹2,000` discrepancy):** **`UNRESOLVED — OWNER DECISION REQUIRED` (`BLOCKED — Owner Action Required`).** Any correction requires explicit finance-owner approval and an auditable reconciliation entry.

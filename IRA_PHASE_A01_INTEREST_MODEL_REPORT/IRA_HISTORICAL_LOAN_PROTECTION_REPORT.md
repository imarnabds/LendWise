# IRA Historical Loan Protection Report (Phase A-01)

## 1. Read-Only Diagnostic Execution

- **Script:** [`backend/scripts/audit_legacy_interest_models.js`](file:///<workspace>/backend/scripts/audit_legacy_interest_models.js)
- **Mode:** `READ_ONLY` (zero writes, updates, migrations, or index changes)
- **Database Inspected:** `microlend` (local instance)
- **Inspected At:** `2026-12-21T14:30:56.167Z`

## 2. Summary Findings

| Metric | Count |
|---|---:|
| Total loans in `microlend` | **4** |
| Loans with explicit `FLAT_MONTHLY_SIMPLE` | **0** |
| Loans with explicit `LEGACY_STORED_VALUES` | **0** |
| Loans **missing `interestModel`** | **4** |
| Diagnostic match: **APR only** | **4** |
| Diagnostic match: Flat Monthly only | **0** |
| Diagnostic match: Both (ambiguous) | **0** |
| Diagnostic match: Neither (ambiguous) | **0** |
| Stored `totalPayable` / `remainingBalance` formula discrepancies | **0** |

## 3. Existing Legacy Loans Preserved Intact

| Loan ID | Status | Principal | Stored Rate | Term | Stored Interest | Stored Payable | Stored Paid | Stored Remaining | Diagnostic APR | Diagnostic Flat Monthly | Classification |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `6a9bbc743931e5ce316a6f2b` | Active | ₹10,000 | `12` | 12 mo | ₹1,200 | ₹11,200 | ₹2,000 | ₹9,200 | ₹1,200 | ₹14,400 | `CANDIDATE_LEGACY_APR_ONLY` |
| `6a9bbce1e77ebee9a15a970d` | Active | ₹10,000 | `12` | 12 mo | ₹1,200 | ₹11,200 | ₹2,000 | ₹9,200 | ₹1,200 | ₹14,400 | `CANDIDATE_LEGACY_APR_ONLY` |
| `6a9d345a75596161d6701f44` | Active | ₹10,000 | `12` | 12 mo | ₹1,200 | ₹11,200 | ₹2,000 | ₹9,200 | ₹1,200 | ₹14,400 | `CANDIDATE_LEGACY_APR_ONLY` |
| `6a9d3903c7799e15d49b1650` | Active | ₹5,000 | `2` | 12 mo | ₹100 | ₹5,100 | ₹0 | ₹5,100 | ₹100 | ₹1,200 | `CANDIDATE_LEGACY_APR_ONLY` |

## 4. Protection Confirmation

1. **Zero original loan documents were modified, migrated, or reclassified.**
2. **Mongoose schema intentionally defines NO default on `interestModel` or `interestRateUnit`**, preventing reads or metadata updates from silently assigning `FLAT_MONTHLY_SIMPLE` to legacy loans.
3. All **4 existing loans** show stored interest matching the old **Annual APR** formula — **12× lower** than Flat Monthly Simple. Had missing `interestModel` defaulted to `FLAT_MONTHLY_SIMPLE`, all 4 historical loans would have been misrepresented.
4. Separate **Phase A-04** ledger discrepancy (`amountPaid: 2000` with missing linked `Payment` record on loan `6a9d345a75596161d6701f44`) remains **untouched** awaiting owner approval.
5. Any future historical classification or conversion requires a separate approved migration with verified backup, dry-run diff, explicit sign-off, audit trail, and rollback plan.

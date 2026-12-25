# IRA Interest Model Decision — `FLAT_MONTHLY_SIMPLE`

## 1. Official Product Owner Decision

- **Approved Canonical Model (New Loans):** `FLAT_MONTHLY_SIMPLE`
- **Approved Rate Unit:** `PERCENT_PER_MONTH` (`% per month`)
- **Effective Scope:** All newly created loans issued through `POST /api/loans` starting in Phase A-01.
- **Supersedes:** Prior conflicting Annual APR interpretation (`P × r/100 × n/12`) for new loans.

## 2. Canonical Formulas

```text
totalInterest    = roundMoney(principalAmount * (interestRate / 100) * durationMonths)
totalPayable     = roundMoney(principalAmount + totalInterest)
monthlyInterest  = roundMoney(principalAmount * (interestRate / 100))
emi              = roundMoney(totalPayable / durationMonths)
remainingBalance = roundMoney(totalPayable - amountPaid)
```

- Interest is computed on the **original principal** for the full agreed duration.
- **Not** compound interest and **not** reducing-balance interest.
- Rounding strictly uses `roundMoney` (`Math.round((num + Number.EPSILON) * 100) / 100`, 2 decimal places / paise).
- Server is the **sole authoritative calculator**. Client-submitted `totalInterest`, `totalPayable`, `emi`, `remainingBalance`, `interestModel`, and `interestRateUnit` are ignored on loan creation.

### Reference Example

| Field | Value |
|---|---:|
| Principal | ₹50,000 |
| Interest Rate | 2% per month |
| Duration | 6 months |
| Monthly Interest | ₹1,000 |
| Total Interest | ₹6,000 |
| Total Payable | ₹56,000 |
| Estimated Equal Monthly Installment | ₹9,333.33 |

## 3. Versioning & Historical Data Policy

- New loans explicitly persist `interestModel: 'FLAT_MONTHLY_SIMPLE'` and `interestRateUnit: 'PERCENT_PER_MONTH'`.
- Existing loans without `interestModel` have **NO Mongoose default** and resolve explicitly to `LEGACY_STORED_VALUES` (`interestRateUnit: null`, `isLegacyInterestModel: true`, `interestRateLabel: 'Legacy loan — historical rate basis'`).
- Existing historical loans are **never recalculated, reclassified, or mutated automatically**.

## 4. Open Secondary Policy Decisions (Intentionally Unchanged)

1. **Payment Allocation Order (Interest-First vs Principal-First vs Proportional):** Preserved existing explicit portion submission (`principalPortion + interestPortion === amount`).
2. **Early Repayment / Prepayment Rebates & Penalties:** No early settlement rebate, forgiveness, or penalty rule was invented or introduced; existing closure invariant (`status = 'Closed'` when `remainingBalance === 0`) remains unchanged.
3. **Final-Installment Rounding Adjustment:** `emi = roundMoney(totalPayable / durationMonths)` preserves the existing schedule convention; any fractional paise difference settles naturally against `remainingBalance` on final repayment.

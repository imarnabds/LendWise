# IRA Financial Calculation Test Results (Phase A-01)

All expected values below were calculated **independently** from the production calculation utility and asserted verbatim in [`backend/tests/interestModel.test.js`](file:///<workspace>/backend/tests/interestModel.test.js), [`backend/tests/loans.test.js`](file:///<workspace>/backend/tests/loans.test.js), and [`mobile/packages/shared/src/__tests__/interest.test.ts`](file:///<workspace>/mobile/packages/shared/src/__tests__/interest.test.ts).

## 1. Calculation & Integration Test Matrix

| Test | Scenario | Independent Expected | Actual Result | Status |
|---|---|---|---|---|
| **Test 1** | ₹50,000 @ 2%/mo, 6 mo | Interest ₹6,000, Payable ₹56,000, Monthly ₹1,000, EMI ₹9,333.33 | Matched exact | **PASS** |
| **Test 2** | ₹50,000 @ 2%/mo, 12 mo | Interest ₹12,000, Payable ₹62,000, Monthly ₹1,000, EMI ₹5,166.67 | Matched exact | **PASS** |
| **Test 3** | ₹1,00,000 @ 1.5%/mo, 18 mo | Interest ₹27,000, Payable ₹1,27,000, Monthly ₹1,500, EMI ₹7,055.56 | Matched exact | **PASS** |
| **Test 4** | Decimal rate: ₹25,000 @ 1.25%/mo, 8 mo | Interest ₹2,500, Payable ₹27,500, Monthly ₹312.50, EMI ₹3,437.50 | Matched exact | **PASS** |
| **Test 5** | Rounding: ₹10,000.33 @ 1.333%/mo, 3 mo | Monthly ₹133.30, Interest ₹399.91, Payable ₹10,400.24, EMI ₹3,466.75 | Matched exact | **PASS** |
| **Test 5b** | Zero rate: ₹12,000 @ 0%/mo, 6 mo | Interest ₹0, Payable ₹12,000, EMI ₹2,000 | Matched exact | **PASS** |
| **Test 6** | Invalid inputs (`-5000`, `0`, `-1`, `NaN`, `Infinity`, `duration=0/-3/2.5`, missing fields, `1e15` overflow) | Throws HTTP 400 validation error | All rejected cleanly | **PASS** |
| **Test 7** | Legacy loan without `interestModel` (`₹50,000`, stored `totalInterest: 500`) | Missing model resolves to `LEGACY_STORED_VALUES`; API GET & status PUT preserve ₹500 / ₹50,500; DB `interestModel` stays `undefined` | Matched exact | **PASS** |
| **Test 8** | `POST /api/loans` with spoofed client totals (`totalInterest: 100`, `interestModel: 'LEGACY_STORED_VALUES'`) | Server forces `FLAT_MONTHLY_SIMPLE`, `PERCENT_PER_MONTH`, ₹6,000 / ₹56,000 / ₹9,333.33 | Matched exact | **PASS** |
| **Test 8b** | `POST /api/loans` with `durationMonths: 6.5` and `interestRate: -2` | HTTP 400 | Matched exact | **PASS** |
| **Test 9** | Payment invariants on `FLAT_MONTHLY_SIMPLE` ₹56,000 loan: ₹10,000 partial + idempotent replay + ₹16,000 partial + ₹30,001 overpayment rejected + ₹30,000 final closure | Replay returns `200` (`idempotentReplay: true`); overpay returns `400`; final loan `Closed`, `amountPaid === SUM(completed payments) === 56000`, `remainingBalance === 0` | Matched exact | **PASS** |
| **Test 10** | Mobile shared parity (`calculateFlatMonthlyInterest` + `formatInterestRateLabel` + `isLegacyLoanModel`) | ₹50,000 @ 2%/mo, 6 mo → ₹6,000 / ₹56,000 / ₹9,333.33; legacy loan shows `Legacy loan — historical rate basis` | Matched exact | **PASS** |

## 2. Independent Arithmetic Check (Test 5)

- `10000.33 * (1.333 / 100) = 133.3043989 → 133.30`
- `10000.33 * (1.333 / 100) * 3 = 399.9131967 → 399.91`
- `10000.33 + 399.91 = 10400.24`
- `10400.24 / 3 = 3466.746666... → 3466.75`

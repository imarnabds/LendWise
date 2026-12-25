import {
  INTEREST_MODELS,
  INTEREST_RATE_UNITS,
  LEGACY_RATE_LABEL,
  calculateFlatMonthlyInterest,
  formatInterestRateLabel,
  isLegacyLoanModel,
} from '../utils/interest';

describe('Mobile Shared — Canonical Flat Monthly Simple Interest Parity (Test 10)', () => {
  it('matches backend for ₹50,000 at 2%/month for 6 months', () => {
    const res = calculateFlatMonthlyInterest(50000, 2, 6);
    expect(res.interestModel).toBe(INTEREST_MODELS.FLAT_MONTHLY_SIMPLE);
    expect(res.interestRateUnit).toBe(INTEREST_RATE_UNITS.PERCENT_PER_MONTH);
    expect(res.monthlyInterest).toBe(1000);
    expect(res.totalInterest).toBe(6000);
    expect(res.totalPayable).toBe(56000);
    expect(res.emi).toBe(9333.33);
  });

  it('matches backend for ₹1,00,000 at 1.5%/month for 18 months', () => {
    const res = calculateFlatMonthlyInterest(100000, 1.5, 18);
    expect(res.totalInterest).toBe(27000);
    expect(res.totalPayable).toBe(127000);
  });

  it('distinguishes FLAT_MONTHLY_SIMPLE loans from legacy loans without interestModel', () => {
    const newLoan = {
      interestRate: 2,
      interestModel: 'FLAT_MONTHLY_SIMPLE',
      interestRateUnit: 'PERCENT_PER_MONTH',
    };
    const legacyLoan = {
      interestRate: 2,
    };

    expect(isLegacyLoanModel(newLoan)).toBe(false);
    expect(formatInterestRateLabel(newLoan)).toBe('2% / month');

    expect(isLegacyLoanModel(legacyLoan)).toBe(true);
    expect(formatInterestRateLabel(legacyLoan)).toBe(LEGACY_RATE_LABEL);
    expect(formatInterestRateLabel(legacyLoan)).not.toMatch(/per month|APR|per year/i);
  });
});

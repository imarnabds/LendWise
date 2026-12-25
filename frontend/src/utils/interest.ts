/**
 * Canonical Interest Calculation & Legacy Display Utility (Web Frontend)
 *
 * Mirrors backend/utils/money.js (`FLAT_MONTHLY_SIMPLE`).
 * NOTE: Server calculations remain the sole authoritative source persisted in MongoDB.
 *       This helper is used strictly for live preview and accurate display labelling.
 */

export const INTEREST_MODELS = {
  FLAT_MONTHLY_SIMPLE: 'FLAT_MONTHLY_SIMPLE',
  LEGACY_STORED_VALUES: 'LEGACY_STORED_VALUES',
} as const;

export const INTEREST_RATE_UNITS = {
  PERCENT_PER_MONTH: 'PERCENT_PER_MONTH',
} as const;

export const LEGACY_RATE_LABEL = 'Legacy loan — historical rate basis';

export interface InterestAwareLoan {
  interestRate?: number;
  interestModel?: string | null;
  interestRateUnit?: string | null;
  isLegacyInterestModel?: boolean;
  interestRateLabel?: string;
}

export const roundMoney = (amount: number | string): number => {
  const num = typeof amount === 'number' ? amount : parseFloat(amount);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const calculateFlatMonthlyPreview = (
  principalInput: number | string,
  monthlyRateInput: number | string,
  durationMonthsInput: number | string
) => {
  const p = Math.max(0, roundMoney(Number(principalInput) || 0));
  const rawR = Number(monthlyRateInput);
  const r = Number.isFinite(rawR) && rawR >= 0 ? rawR : 0;
  const rawN = parseInt(String(durationMonthsInput), 10);
  const n = Number.isFinite(rawN) && rawN > 0 ? rawN : 1;

  const monthlyInterest = roundMoney(p * (r / 100));
  const totalInterest = roundMoney(p * (r / 100) * n);
  const totalPayable = roundMoney(p + totalInterest);
  const emi = roundMoney(totalPayable / n);

  return {
    interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
    interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
    principal: p,
    rate: r,
    duration: n,
    monthlyInterest,
    totalInterest,
    totalPayable,
    emi,
  };
};

/**
 * Returns true when a loan has no verified FLAT_MONTHLY_SIMPLE model identifier.
 * Missing `interestModel` MUST NEVER default to FLAT_MONTHLY_SIMPLE.
 */
export const isLegacyLoanModel = (loan?: InterestAwareLoan | null): boolean => {
  if (!loan) return true;
  if (loan.isLegacyInterestModel === true) return true;
  return loan.interestModel !== INTEREST_MODELS.FLAT_MONTHLY_SIMPLE;
};

/**
 * Safe display label for a loan's interest rate.
 * Legacy loans never show "% per month" or "% per year" / "APR".
 */
export const formatInterestRateLabel = (loan?: InterestAwareLoan | null): string => {
  if (!loan) return LEGACY_RATE_LABEL;
  if (isLegacyLoanModel(loan)) {
    return loan.interestRateLabel || LEGACY_RATE_LABEL;
  }
  const rate = Number.isFinite(Number(loan.interestRate)) ? Number(loan.interestRate) : 0;
  return `${rate}% / month`;
};

/**
 * IRA Shared Mobile — Canonical Interest Model Utilities
 *
 * Mirrors backend/utils/money.js (`FLAT_MONTHLY_SIMPLE`).
 * Backend remains the sole authoritative source for persisted financial figures.
 */

export const INTEREST_MODELS = {
  FLAT_MONTHLY_SIMPLE: 'FLAT_MONTHLY_SIMPLE',
  LEGACY_STORED_VALUES: 'LEGACY_STORED_VALUES',
} as const;

export const INTEREST_RATE_UNITS = {
  PERCENT_PER_MONTH: 'PERCENT_PER_MONTH',
} as const;

export const LEGACY_RATE_LABEL = 'Legacy loan — historical rate basis';

export interface InterestModelAware {
  interestRate?: number;
  interestModel?: string | null;
  interestRateUnit?: string | null;
  isLegacyInterestModel?: boolean;
  interestRateLabel?: string;
}

export const roundMoney = (amount: number | string): number => {
  const num = typeof amount === 'number' ? amount : parseFloat(String(amount));
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

export const calculateFlatMonthlyInterest = (
  principalAmount: number,
  monthlyRate: number,
  durationMonths: number
) => {
  const p = Number.isFinite(principalAmount) && principalAmount > 0 ? roundMoney(principalAmount) : 0;
  const r = Number.isFinite(monthlyRate) && monthlyRate >= 0 ? monthlyRate : 0;
  const n = Number.isFinite(durationMonths) && Number.isInteger(durationMonths) && durationMonths > 0 ? durationMonths : 0;

  if (p <= 0 || n <= 0) {
    return {
      interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
      interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
      monthlyInterest: 0,
      totalInterest: 0,
      totalPayable: p,
      emi: 0,
    };
  }

  const monthlyInterest = roundMoney(p * (r / 100));
  const totalInterest = roundMoney(p * (r / 100) * n);
  const totalPayable = roundMoney(p + totalInterest);
  const emi = roundMoney(totalPayable / n);

  return {
    interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
    interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH,
    monthlyInterest,
    totalInterest,
    totalPayable,
    emi,
  };
};

export const isLegacyLoanModel = (loan?: InterestModelAware | null): boolean => {
  if (!loan) return true;
  if (loan.isLegacyInterestModel === true) return true;
  return loan.interestModel !== INTEREST_MODELS.FLAT_MONTHLY_SIMPLE;
};

export const formatInterestRateLabel = (loan?: InterestModelAware | null): string => {
  if (!loan) return LEGACY_RATE_LABEL;
  if (isLegacyLoanModel(loan)) {
    return loan.interestRateLabel || LEGACY_RATE_LABEL;
  }
  const rate = Number.isFinite(Number(loan.interestRate)) ? Number(loan.interestRate) : 0;
  return `${rate}% / month`;
};

/**
 * LendWise Shared Types — Loans & Ledgers
 */

export type LoanStatus =
  | 'Active'
  | 'Closed'
  | 'Overdue'
  | 'Deleted'
  | 'ACTIVE'
  | 'CLOSED'
  | 'OVERDUE'
  | 'PAID';

export interface Loan {
  id?: string;
  _id?: string;
  loanId?: string;
  lenderId?: any;
  lenderName?: string;
  lenderPhone?: string;
  borrowerId?: any;
  borrowerName?: string;
  borrowerPhone?: string;
  borrowerAddress?: string;
  principal?: number;
  principalAmount?: number;
  interestRate?: number;
  interestModel?: 'FLAT_MONTHLY_SIMPLE' | 'LEGACY_STORED_VALUES' | string;
  interestRateUnit?: 'PERCENT_PER_MONTH' | string | null;
  isLegacyInterestModel?: boolean;
  interestRateLabel?: string;
  startDate?: string;
  durationMonths?: number;
  tenureMonths?: number;
  frequency?: string;
  emi?: number;
  installmentAmount?: number;
  dueDate?: string;
  nextDueDate?: string;
  monthlyInterest?: number;
  totalInterest?: number;
  totalPayable?: number;
  totalAmount?: number;
  amountPaid?: number;
  remainingBalance?: number;
  pendingInterest?: number;
  collateral?: string;
  notes?: string;
  status: LoanStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoanDashboardStats {
  totalAmountLent?: number;
  totalLent?: number;
  totalPaid?: number;
  totalCollected?: number;
  remainingBalance?: number;
  activeLoans?: number;
  totalBorrowers?: number;
  monthlyIncome?: number;
  overdueLoans?: number;
  recoveryRate?: number;
}

export interface CreateLoanPayload {
  borrowerName: string;
  borrowerPhone: string;
  borrowerEmail?: string;
  borrowerAddress?: string;
  principalAmount?: number;
  principal?: number;
  interestRate: number;
  startDate?: string;
  durationMonths?: number;
  tenureMonths?: number;
  frequency?: string;
  collateral?: string;
  notes?: string;
  borrowerId?: string;
  lenderId?: string;
}

export interface LoansQueryParams {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

/**
 * IRA Shared Types — Payments & Dues
 */

export type PaymentStatus = 'Completed' | 'Pending' | 'Failed';

export type PaymentMode = 'Cash' | 'UPI' | 'Bank Transfer' | 'Cheque';

export const SUPPORTED_PAYMENT_MODES: readonly PaymentMode[] = [
  'Cash',
  'UPI',
  'Bank Transfer',
  'Cheque',
];

export interface Payment {
  id?: string;
  _id?: string;
  paymentId?: string;
  loanId: string;
  borrowerName?: string;
  borrowerPhone?: string;
  amount: number;
  interestPortion?: number;
  principalPortion?: number;
  paymentDate: string;
  mode?: PaymentMode;
  paymentMethod?: string;
  status: PaymentStatus;
  notes?: string;
  createdAt?: string;
}

export interface PendingPayment {
  id?: string;
  _id?: string;
  loanId?: string;
  installmentId?: string;
  borrowerName?: string;
  name?: string;
  amount?: number;
  amountDue?: number;
  amountPaid?: number;
  interestComponent?: number;
  principalComponent?: number;
  dueDate?: string;
  daysLate?: number;
  contact?: string;
  isOverdue?: boolean;
  status: 'OVERDUE' | 'PARTIAL' | 'PAID' | 'overdue' | 'pending' | string;
}

export interface RecordPaymentPayload {
  loanId: string;
  amount: number;
  paymentDate: string;
  mode: PaymentMode;
  idempotencyKey: string;
  interestPortion?: number;
  principalPortion?: number;
  /** Optional audit note persisted on the Payment record (max 500 chars) and hashed for idempotency. */
  notes?: string;
  // NOTE: Per-installment ledger allocation (`installmentId`) is intentionally NOT supported yet.
  // Payments apply atomically against the authoritative Loan balance.
}

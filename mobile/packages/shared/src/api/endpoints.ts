/**
 * LendWise Shared API — Endpoint Implementations
 *
 * All operations map 1:1 to existing Express 5 routes.
 * Preserves financial immutability and authorization rules.
 */

import { apiFetch } from './client';
import {
  AuthResponse,
  LoginCredentials,
  SignupPayload,
  User,
  Loan,
  LoanDashboardStats,
  CreateLoanPayload,
  LoansQueryParams,
  Payment,
  PendingPayment,
  RecordPaymentPayload,
  SUPPORTED_PAYMENT_MODES,
  HealthCheckResponse,
  ApiResponse,
} from '../types';

// ==================== AUTH ====================

export const apiLogin = (credentials: LoginCredentials): Promise<AuthResponse> =>
  apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      mobileOrEmail: credentials.mobileOrEmail || credentials.email,
      password: credentials.password,
    }),
    skipAuth: true,
  });

export const apiSignup = (payload: SignupPayload): Promise<AuthResponse> =>
  apiFetch<AuthResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuth: true,
  });

export const apiGetMe = (): Promise<{ user: User }> =>
  apiFetch<{ user: User }>('/auth/me');

export const apiUpdateProfile = (body: Partial<Pick<User, 'name' | 'email' | 'phone' | 'address' | 'emailNotifications'>>): Promise<{ user: User; message: string }> =>
  apiFetch<{ user: User; message: string }>('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(body),
  });

export const apiChangePassword = (body: { currentPassword: string; newPassword: string }): Promise<{ message: string }> =>
  apiFetch<{ message: string }>('/auth/password', {
    method: 'PUT',
    body: JSON.stringify(body),
  });

// ==================== LOANS ====================

export const apiGetLoans = (params?: LoansQueryParams): Promise<{ data: Loan[]; pagination: any }> => {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.order) query.set('order', params.order);
  const qs = query.toString();
  return apiFetch<{ data: Loan[]; pagination: any }>(`/loans${qs ? `?${qs}` : ''}`);
};

export const apiGetLoan = (id: string): Promise<{ loan: Loan }> =>
  apiFetch<{ loan: Loan }>(`/loans/${id}`);

export const apiGetLoanDashboard = (timeframe: string = 'monthly'): Promise<LoanDashboardStats> =>
  apiFetch<LoanDashboardStats>(`/loans/dashboard?timeframe=${timeframe}`);

export const apiGetPendingPayments = (params?: { status?: string; page?: number; limit?: number }): Promise<{ pendingPayments: PendingPayment[]; pagination: any }> => {
  const query = new URLSearchParams();
  if (params?.status && params.status !== 'All') query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return apiFetch<{ pendingPayments: PendingPayment[]; pagination: any }>(`/loans/pending${qs ? `?${qs}` : ''}`);
};

export const apiCreateLoan = (payload: CreateLoanPayload): Promise<{ message: string; loan: Loan }> =>
  apiFetch<{ message: string; loan: Loan }>('/loans', {
    method: 'POST',
    body: JSON.stringify({
      borrowerName: payload.borrowerName,
      borrowerPhone: payload.borrowerPhone,
      borrowerAddress: payload.borrowerAddress,
      principalAmount: payload.principalAmount ?? payload.principal,
      interestRate: payload.interestRate,
      durationMonths: payload.durationMonths ?? payload.tenureMonths ?? 12,
      startDate: payload.startDate || new Date().toISOString(),
      collateral: payload.collateral,
      notes: payload.notes,
      borrowerId: payload.borrowerId,
      lenderId: payload.lenderId,
    }),
  });

// ==================== PAYMENTS ====================

export const apiGetPayments = async (params?: { page?: number; limit?: number; loanId?: string }): Promise<{ payments: Payment[]; data: Payment[]; pagination: any }> => {
  const query = new URLSearchParams();
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.loanId) query.set('loanId', params.loanId);
  const qs = query.toString();
  const res = await apiFetch<{ payments?: Payment[]; data?: Payment[]; pagination: any }>(`/payments${qs ? `?${qs}` : ''}`);
  const list = res.payments ?? res.data ?? [];
  return {
    payments: list,
    data: list,
    pagination: res.pagination,
  };
};

export const apiRecordPayment = (payload: RecordPaymentPayload): Promise<{ message: string; payment: Payment; updatedBalance?: number; loanStatus?: string; idempotentReplay?: boolean }> => {
  const cleanKey = typeof payload.idempotencyKey === 'string' ? payload.idempotencyKey.trim() : '';
  if (!cleanKey || cleanKey.length > 128) {
    return Promise.reject(new Error('A non-empty idempotencyKey (max 128 chars) is required for every payment.'));
  }
  if (!SUPPORTED_PAYMENT_MODES.includes(payload.mode)) {
    return Promise.reject(new Error(`Unsupported payment mode "${String(payload.mode)}". Allowed: ${SUPPORTED_PAYMENT_MODES.join(', ')}.`));
  }
  if (!payload.paymentDate || typeof payload.paymentDate !== 'string' || payload.paymentDate.trim().length === 0) {
    return Promise.reject(new Error('paymentDate is required (YYYY-MM-DD).'));
  }
  // Strip any unsupported installmentId so callers cannot assume installment-level allocation exists.
  const { loanId, amount, paymentDate, mode, interestPortion, principalPortion, notes } = payload;
  const trimmedNotes = typeof notes === 'string' ? notes.trim() : undefined;
  return apiFetch('/payments', {
    method: 'POST',
    headers: { 'Idempotency-Key': cleanKey },
    body: JSON.stringify({
      loanId,
      amount,
      paymentDate,
      mode,
      interestPortion,
      principalPortion,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      idempotencyKey: cleanKey,
    }),
  });
};

export const apiGetPaymentByIdempotencyKey = (
  idempotencyKey: string
): Promise<{ found: boolean; idempotencyKey: string; payloadHash?: string; payment?: Payment; updatedBalance?: number; loanStatus?: string }> =>
  apiFetch(`/payments/by-idempotency-key/${encodeURIComponent(idempotencyKey.trim())}`);

export type MobilePaymentErrorKind =
  | 'validation'
  | 'insufficient_balance'
  | 'idempotency_conflict'
  | 'temporary_outage'
  | 'server_error';

const NETWORK_ERROR_MESSAGE_RE =
  /network request failed|failed to fetch|network error|load failed|econnreset|etimedout|enotfound|socket hang up|fetch failed/i;

export const classifyPaymentError = (err: any): {
  kind: MobilePaymentErrorKind;
  retryable: boolean;
  reconciliationRequired: boolean;
  definitiveRejection: boolean;
  mustPreserveIntent: boolean;
  errorCode?: string;
  message: string;
} => {
  const code = err?.errorCode;
  const status = err?.status;
  const name = err?.name;
  const msg = err?.message || 'Failed to record payment.';

  if (code === 'INSUFFICIENT_BALANCE') {
    return {
      kind: 'insufficient_balance',
      retryable: false,
      reconciliationRequired: false,
      definitiveRejection: true,
      mustPreserveIntent: false,
      errorCode: code,
      message: msg,
    };
  }
  if (code === 'IDEMPOTENCY_CONFLICT') {
    return {
      kind: 'idempotency_conflict',
      retryable: false,
      reconciliationRequired: true,
      definitiveRejection: false,
      mustPreserveIntent: true,
      errorCode: code,
      message:
        'This payment reference is already associated with a different payload on the server. Editing and new payments are locked until you reconcile the existing server record.',
    };
  }
  if (
    (code === 'VALIDATION_ERROR' || code === 'FORBIDDEN' || code === 'NOT_FOUND') &&
    (status === 400 || status === 403 || status === 404 || status === 422)
  ) {
    return {
      kind: 'validation',
      retryable: false,
      reconciliationRequired: false,
      definitiveRejection: true,
      mustPreserveIntent: false,
      errorCode: code,
      message: msg,
    };
  }
  if ((status === 400 || status === 403 || status === 404 || status === 422) && !code) {
    return {
      kind: 'validation',
      retryable: false,
      reconciliationRequired: false,
      definitiveRejection: true,
      mustPreserveIntent: false,
      errorCode: status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : 'VALIDATION_ERROR',
      message: msg,
    };
  }

  const isNetworkFailure =
    !status && (
      name === 'TypeError' ||
      name === 'AbortError' ||
      name === 'TimeoutError' ||
      NETWORK_ERROR_MESSAGE_RE.test(msg)
    );
  const isServerOrThrottled =
    typeof status === 'number' && ((status >= 500 && status <= 599) || status === 408 || status === 429);

  if (
    err?.retryable === true ||
    code === 'DB_ELECTION_UNAVAILABLE' ||
    code === 'TRANSACTION_CONFLICT' ||
    isServerOrThrottled ||
    isNetworkFailure
  ) {
    return {
      kind: 'temporary_outage',
      retryable: true,
      reconciliationRequired: false,
      definitiveRejection: false,
      mustPreserveIntent: true,
      errorCode: code || (status ? `HTTP_${status}` : 'NETWORK_OR_FAILOVER'),
      message:
        'Payment outcome could not be confirmed due to a connection, throttling, or server/database error. Do not create a new payment — retry safely using your preserved original payment reference.',
    };
  }

  return {
    kind: 'server_error',
    retryable: false,
    reconciliationRequired: false,
    definitiveRejection: false,
    mustPreserveIntent: true,
    errorCode: code || (status ? `HTTP_${status}` : 'UNKNOWN_ERROR'),
    message: `${msg} Your payment reference is preserved safely — verify payment status before creating a new payment.`,
  };
};

export const apiRecordPaymentWithRetry = async (
  payload: RecordPaymentPayload,
  opts: { maxRetries?: number; baseDelayMs?: number; sleepFn?: (ms: number) => Promise<void> } = {}
): Promise<{ message: string; payment: Payment; updatedBalance?: number; loanStatus?: string; idempotentReplay?: boolean; attempts: number }> => {
  if (!payload.idempotencyKey || payload.idempotencyKey.trim().length === 0) {
    throw new Error('apiRecordPaymentWithRetry requires a non-empty idempotencyKey.');
  }
  if (!SUPPORTED_PAYMENT_MODES.includes(payload.mode)) {
    throw new Error(`Unsupported payment mode "${String(payload.mode)}". Allowed: ${SUPPORTED_PAYMENT_MODES.join(', ')}.`);
  }
  const preservedKey = payload.idempotencyKey.trim();
  const maxRetries = opts.maxRetries ?? 2;
  const baseDelayMs = opts.baseDelayMs ?? 400;
  const sleepFn = opts.sleepFn ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));

  let attempt = 0;
  while (true) {
    attempt += 1;
    try {
      const res = await apiRecordPayment({ ...payload, idempotencyKey: preservedKey });
      return { ...res, attempts: attempt };
    } catch (err: any) {
      const classified = classifyPaymentError(err);
      if (!classified.retryable || attempt > maxRetries) {
        throw err;
      }
      const delayMs = err?.retryAfterSec ? Math.min(err.retryAfterSec * 1000, 3000) : baseDelayMs * Math.pow(2, attempt - 1);
      await sleepFn(delayMs);
    }
  }
};

// ==================== OBSERVABILITY / HEALTH ====================

export const apiGetHealth = (): Promise<HealthCheckResponse> =>
  apiFetch<HealthCheckResponse>('/health', { skipAuth: true, timeoutMs: 8000 });

export const checkConnectivity = async (): Promise<{ ok: boolean; latencyMs: number; status?: string; error?: string }> => {
  const start = Date.now();
  try {
    const health = await apiGetHealth();
    const latencyMs = Date.now() - start;
    return { ok: health.status === 'healthy', latencyMs, status: health.status };
  } catch (err: any) {
    return { ok: false, latencyMs: Date.now() - start, error: err.message };
  }
};

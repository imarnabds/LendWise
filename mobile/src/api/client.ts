/**
 * IRA Mobile — API Client
 * Adapted from frontend/src/api.ts, using SecureStore for JWT.
 */
import * as SecureStore from 'expo-secure-store';

import { getApiBaseUrl } from '../../packages/shared/src/config/env';

// Explicit environment-driven IRA API URL (no legacy production fallback)
const getClientApiBaseUrl = (): string => getApiBaseUrl();

const TOKEN_KEY = 'lendwise_jwt';

// ── Token Management ─────────────────────────────────────
export const getToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const setToken = async (token: string) => {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
};

export const removeToken = async () => {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
};

// ── Generic Fetch Wrapper ────────────────────────────────
const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${getClientApiBaseUrl()}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  let data: any = {};
  if (contentType.includes('application/json')) {
    try { data = await response.json(); } catch { data = { message: 'Invalid JSON response from server' }; }
  } else {
    const text = await response.text();
    data = { message: response.ok ? text : `Server error (${response.status})` };
  }

  if (!response.ok) {
    const err = new Error(data.message || 'Something went wrong') as Error & {
      status?: number;
      errorCode?: string;
      retryable?: boolean;
      retryAfterSec?: number;
      data?: unknown;
    };
    err.status = response.status;
    err.errorCode = data?.errorCode;
    err.retryable = Boolean(data?.retryable);
    const ra = response.headers.get('retry-after');
    if (ra) {
      const parsed = parseInt(ra, 10);
      if (Number.isFinite(parsed) && parsed > 0) err.retryAfterSec = parsed;
    }
    err.data = data;
    throw err;
  }

  return data;
};

// ==================== AUTH ====================

export const apiSignup = (body: {
  name: string;
  phone: string;
  email?: string;
  password: string;
  address?: string;
  role: string;
}) => apiFetch('/auth/signup', { method: 'POST', body: JSON.stringify(body) });

export const apiLogin = (body: { mobileOrEmail: string; password: string }) =>
  apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(body) });

export const apiGetMe = () => apiFetch('/auth/me');

export const apiUpdateProfile = (body: { name?: string; email?: string; phone?: string }) =>
  apiFetch('/auth/profile', { method: 'PUT', body: JSON.stringify(body) });

export const apiChangePassword = (body: { currentPassword: string; newPassword: string }) =>
  apiFetch('/auth/password', { method: 'PUT', body: JSON.stringify(body) });

// ==================== LOANS ====================

export const apiCreateLoan = (body: {
  borrowerName: string;
  borrowerPhone: string;
  borrowerAddress?: string;
  principalAmount: number;
  interestRate: number;
  startDate: string;
  durationMonths: number;
  collateral?: string;
  notes?: string;
}) => apiFetch('/loans', { method: 'POST', body: JSON.stringify(body) });

export const apiGetLoans = (params?: {
  search?: string; status?: string; page?: number;
  limit?: number; sortBy?: string; order?: string;
}) => {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.status) query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  if (params?.sortBy) query.set('sortBy', params.sortBy);
  if (params?.order) query.set('order', params.order);
  const qs = query.toString();
  return apiFetch(`/loans${qs ? `?${qs}` : ''}`);
};

export const apiGetLoanDashboard = (timeframe?: string) => {
  const qs = timeframe ? `?timeframe=${timeframe}` : '';
  return apiFetch(`/loans/dashboard${qs}`);
};

export const apiGetPendingPayments = (status?: string, page?: number, limit?: number) => {
  const query = new URLSearchParams();
  if (status && status !== 'All') query.set('status', status);
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  const qs = query.toString();
  return apiFetch(`/loans/pending${qs ? `?${qs}` : ''}`);
};

export const apiGetLoan = (id: string) => apiFetch(`/loans/${id}`);

export const apiUpdateLoan = (id: string, body: Record<string, unknown>) =>
  apiFetch(`/loans/${id}`, { method: 'PUT', body: JSON.stringify(body) });

export const apiDeleteLoan = (id: string) =>
  apiFetch(`/loans/${id}`, { method: 'DELETE' });

export const apiGetBorrowerHistory = () => apiFetch('/loans/borrower-history');

// ==================== PAYMENTS ====================

export const apiRecordPayment = (body: {
  loanId: string;
  amount: number;
  interestPortion?: number;
  principalPortion?: number;
  paymentDate: string;
  mode?: string;
  idempotencyKey?: string;
}) => apiFetch('/payments', {
  method: 'POST',
  headers: body.idempotencyKey ? { 'Idempotency-Key': body.idempotencyKey } : undefined,
  body: JSON.stringify(body),
});

export const apiGetPaymentByIdempotencyKey = (idempotencyKey: string) =>
  apiFetch(`/payments/by-idempotency-key/${encodeURIComponent(idempotencyKey.trim())}`);

export const classifyLegacyPaymentError = (err: any) => {
  const code = err?.errorCode;
  const status = err?.status;
  const name = err?.name;
  const msg = err?.message || 'Failed to record payment.';
  const isNetworkFailure = !status && (
    name === 'TypeError' ||
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    /network request failed|failed to fetch|network error|load failed|econnreset|etimedout|enotfound|socket hang up|fetch failed/i.test(msg)
  );
  const isServerOrThrottled =
    typeof status === 'number' && ((status >= 500 && status <= 599) || status === 408 || status === 429);

  if (code === 'INSUFFICIENT_BALANCE') {
    return {
      kind: 'insufficient_balance' as const,
      retryable: false,
      reconciliationRequired: false,
      definitiveRejection: true,
      mustPreserveIntent: false,
      message: msg,
    };
  }
  if (code === 'IDEMPOTENCY_CONFLICT') {
    return {
      kind: 'idempotency_conflict' as const,
      retryable: false,
      reconciliationRequired: true,
      definitiveRejection: false,
      mustPreserveIntent: true,
      message: 'This payment reference is already associated with a different payload on the server. Editing and new payments are locked until you reconcile the existing server record.',
    };
  }
  if (
    (code === 'VALIDATION_ERROR' || code === 'FORBIDDEN' || code === 'NOT_FOUND') &&
    (status === 400 || status === 403 || status === 404 || status === 422)
  ) {
    return {
      kind: 'validation' as const,
      retryable: false,
      reconciliationRequired: false,
      definitiveRejection: true,
      mustPreserveIntent: false,
      message: msg,
    };
  }
  if ((status === 400 || status === 403 || status === 404 || status === 422) && !code) {
    return {
      kind: 'validation' as const,
      retryable: false,
      reconciliationRequired: false,
      definitiveRejection: true,
      mustPreserveIntent: false,
      message: msg,
    };
  }
  if (err?.retryable === true || code === 'DB_ELECTION_UNAVAILABLE' || code === 'TRANSACTION_CONFLICT' || isServerOrThrottled || isNetworkFailure) {
    return {
      kind: 'temporary_outage' as const,
      retryable: true,
      reconciliationRequired: false,
      definitiveRejection: false,
      mustPreserveIntent: true,
      message: 'Payment outcome could not be confirmed due to a connection, throttling, or server/database error. Do not create a new payment — retry safely using your preserved original payment reference.',
    };
  }
  return {
    kind: 'server_error' as const,
    retryable: false,
    reconciliationRequired: false,
    definitiveRejection: false,
    mustPreserveIntent: true,
    message: `${msg} Your payment reference is preserved safely — verify payment status before creating a new payment.`,
  };
};

export const apiRecordPaymentWithRetry = async (
  body: { loanId: string; amount: number; interestPortion?: number; principalPortion?: number; paymentDate: string; mode?: string; idempotencyKey: string },
  opts: { maxRetries?: number; baseDelayMs?: number; sleepFn?: (ms: number) => Promise<void> } = {}
) => {
  if (!body.idempotencyKey || body.idempotencyKey.trim().length === 0) {
    throw new Error('apiRecordPaymentWithRetry requires a non-empty idempotencyKey.');
  }
  const preservedKey = body.idempotencyKey.trim();
  const maxRetries = opts.maxRetries ?? 1;
  const baseDelayMs = opts.baseDelayMs ?? 500;
  const sleepFn = opts.sleepFn ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));

  let attempt = 0;
  while (true) {
    attempt += 1;
    try {
      const res = await apiRecordPayment({ ...body, idempotencyKey: preservedKey });
      return { ...res, attempts: attempt };
    } catch (err: any) {
      const c = classifyLegacyPaymentError(err);
      if (!c.retryable || attempt > maxRetries) throw err;
      const delayMs = err?.retryAfterSec ? Math.min(err.retryAfterSec * 1000, 3000) : baseDelayMs * Math.pow(2, attempt - 1);
      await sleepFn(delayMs);
    }
  }
};

export const apiGetPayments = (search?: string, page?: number, limit?: number) => {
  const query = new URLSearchParams();
  if (search) query.set('search', search);
  if (page) query.set('page', String(page));
  if (limit) query.set('limit', String(limit));
  const qs = query.toString();
  return apiFetch(`/payments${qs ? `?${qs}` : ''}`);
};

export const apiGetReports = () => apiFetch('/payments/reports');

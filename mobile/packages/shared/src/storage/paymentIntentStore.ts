/**
 * IRA Mobile Shared — Mandatory Owner-Scoped Durable Payment Intent Store
 *
 * Security & Reliability Guarantees:
 *  - NO silent in-memory fallback in production! If `expo-secure-store` is unavailable,
 *    throws during write, or fails read-back verification, throws
 *    `MobilePaymentIntentStorageError` so financial submission is REFUSED.
 *  - Every intent is bound to `ownerUserId` (stable authenticated lender ID) using
 *    per-owner composite keys (`${ownerUserId}::${scope}`). Cross-account access,
 *    display, retry, or deletion is strictly prevented.
 *  - Data minimization: stores ONLY fields needed for safe replay (`ownerUserId`,
 *    `scope`, `idempotencyKey`, `payload`, `status`, timestamps, error code/msg).
 *    Stores NO borrower names, JWT tokens, passwords, or provider secrets.
 *  - Unresolved intents (`submitting`, `uncertain`, `reconciliation_required`) are
 *    NEVER auto-expired or deleted on logout / account switch.
 */

import * as SecureStore from 'expo-secure-store';
import { PaymentMode } from '../types/payments';

export type MobileIntentStatus = 'submitting' | 'uncertain' | 'reconciliation_required';

export interface MobileStoredPaymentPayload {
  loanId: string;
  amount: number;
  paymentDate: string;
  mode: PaymentMode;
  interestPortion?: number;
  principalPortion?: number;
  notes?: string;
}

export interface MobileStoredPaymentIntent {
  ownerUserId: string;
  scope: string;
  idempotencyKey: string;
  payload: MobileStoredPaymentPayload;
  status: MobileIntentStatus;
  createdAt: string;
  updatedAt: string;
  lastErrorMessage?: string;
  lastErrorCode?: string;
}

export interface SecureStorageAdapter {
  isAvailableAsync(): Promise<boolean>;
  getItemAsync(key: string): Promise<string | null>;
  setItemAsync(key: string, value: string): Promise<void>;
  deleteItemAsync(key: string): Promise<void>;
}

export class MobilePaymentIntentStorageError extends Error {
  readonly code = 'DURABLE_STORAGE_UNAVAILABLE';
  constructor(message: string) {
    super(message);
    this.name = 'MobilePaymentIntentStorageError';
  }
}

export const PENDING_PAYMENT_INTENTS_KEY = 'ira_pending_payment_intents_v2';

// Explicit injectable adapter strictly for unit tests (never auto-activated in production).
let injectedTestAdapter: SecureStorageAdapter | null = null;

export const _setMobilePaymentIntentAdapterForTests = (
  adapter: SecureStorageAdapter | null
): void => {
  injectedTestAdapter = adapter;
};

const defaultSecureStoreAdapter: SecureStorageAdapter = {
  isAvailableAsync: () => SecureStore.isAvailableAsync(),
  getItemAsync: (key) => SecureStore.getItemAsync(key),
  setItemAsync: (key, value) =>
    SecureStore.setItemAsync(key, value, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    }),
  deleteItemAsync: (key) => SecureStore.deleteItemAsync(key),
};

const getVerifiedAdapter = async (): Promise<SecureStorageAdapter> => {
  const adapter = injectedTestAdapter ?? defaultSecureStoreAdapter;
  let available = false;
  try {
    available = await adapter.isAvailableAsync();
  } catch {
    available = false;
  }
  if (!available) {
    throw new MobilePaymentIntentStorageError(
      'Durable encrypted payment storage (SecureStore) is unavailable on this device. Payment was NOT submitted.'
    );
  }
  return adapter;
};

const requireOwnerUserId = (ownerUserId?: string | null): string => {
  const clean = typeof ownerUserId === 'string' ? ownerUserId.trim() : '';
  if (!clean) {
    throw new MobilePaymentIntentStorageError(
      'Authenticated lender identity is required before saving or recovering payment intents.'
    );
  }
  return clean;
};

const makeCompositeKey = (ownerUserId: string, scope: string): string =>
  `${ownerUserId}::${scope}`;

const readAllDurable = async (
  adapter: SecureStorageAdapter
): Promise<Record<string, MobileStoredPaymentIntent>> => {
  let raw: string | null;
  try {
    raw = await adapter.getItemAsync(PENDING_PAYMENT_INTENTS_KEY);
  } catch {
    throw new MobilePaymentIntentStorageError(
      'Durable payment storage could not be read. Refusing to proceed without verifying pending payment state.'
    );
  }
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Malformed storage envelope');
    }
    return parsed as Record<string, MobileStoredPaymentIntent>;
  } catch {
    throw new MobilePaymentIntentStorageError(
      'Durable payment storage data is unreadable or corrupted. Refusing to overwrite unresolved payment records.'
    );
  }
};

const writeAllDurableWithReadBack = async (
  adapter: SecureStorageAdapter,
  map: Record<string, MobileStoredPaymentIntent>,
  verifyKey?: string,
  expectedIntent?: MobileStoredPaymentIntent
): Promise<void> => {
  try {
    if (Object.keys(map).length === 0) {
      await adapter.deleteItemAsync(PENDING_PAYMENT_INTENTS_KEY);
    } else {
      await adapter.setItemAsync(PENDING_PAYMENT_INTENTS_KEY, JSON.stringify(map));
    }
  } catch {
    throw new MobilePaymentIntentStorageError(
      'Durable encrypted payment storage write failed. Payment was NOT submitted.'
    );
  }

  if (verifyKey && expectedIntent) {
    let readBackRaw: string | null;
    try {
      readBackRaw = await adapter.getItemAsync(PENDING_PAYMENT_INTENTS_KEY);
    } catch {
      throw new MobilePaymentIntentStorageError(
        'Durable encrypted payment storage read-back failed. Payment was NOT submitted.'
      );
    }
    if (!readBackRaw) {
      throw new MobilePaymentIntentStorageError(
        'Durable encrypted payment storage verification failed (empty read-back). Payment was NOT submitted.'
      );
    }
    let readBackMap: Record<string, MobileStoredPaymentIntent>;
    try {
      readBackMap = JSON.parse(readBackRaw) as Record<string, MobileStoredPaymentIntent>;
    } catch {
      throw new MobilePaymentIntentStorageError(
        'Durable encrypted payment storage verification failed (invalid JSON read-back). Payment was NOT submitted.'
      );
    }
    const verified = readBackMap?.[verifyKey];
    if (
      !verified ||
      verified.ownerUserId !== expectedIntent.ownerUserId ||
      verified.idempotencyKey !== expectedIntent.idempotencyKey ||
      JSON.stringify(verified.payload) !== JSON.stringify(expectedIntent.payload)
    ) {
      throw new MobilePaymentIntentStorageError(
        'Durable encrypted payment storage read-back mismatch. Payment was NOT submitted.'
      );
    }
  }
};

export const createDurablePaymentKey = (prefix = 'ira'): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export const getPendingPaymentIntent = async (
  ownerUserId: string | null | undefined,
  scope: string
): Promise<MobileStoredPaymentIntent | null> => {
  const cleanOwner = typeof ownerUserId === 'string' ? ownerUserId.trim() : '';
  if (!cleanOwner) return null; // Block recovery when owner identity is unavailable
  const adapter = await getVerifiedAdapter();
  const all = await readAllDurable(adapter);
  const key = makeCompositeKey(cleanOwner, scope);
  const found = all[key];
  if (
    !found ||
    found.ownerUserId !== cleanOwner ||
    !found.idempotencyKey ||
    !found.payload?.loanId
  ) {
    return null;
  }
  return found;
};

export const getAllPendingPaymentIntentsForOwner = async (
  ownerUserId: string | null | undefined
): Promise<MobileStoredPaymentIntent[]> => {
  const cleanOwner = typeof ownerUserId === 'string' ? ownerUserId.trim() : '';
  if (!cleanOwner) return [];
  const adapter = await getVerifiedAdapter();
  const all = await readAllDurable(adapter);
  return Object.values(all).filter(
    (item) =>
      Boolean(item && item.ownerUserId === cleanOwner && item.idempotencyKey && item.payload?.loanId)
  );
};

export const savePendingPaymentIntent = async (
  ownerUserId: string | null | undefined,
  scope: string,
  intent: Omit<MobileStoredPaymentIntent, 'ownerUserId' | 'scope' | 'createdAt' | 'updatedAt'>
): Promise<MobileStoredPaymentIntent> => {
  const cleanOwner = requireOwnerUserId(ownerUserId);
  const adapter = await getVerifiedAdapter();
  const all = await readAllDurable(adapter);
  const compositeKey = makeCompositeKey(cleanOwner, scope);
  const now = new Date().toISOString();
  const existing = all[compositeKey];

  // Minimized payload copy — NEVER stores borrower names, JWT tokens, or secrets
  const minimalPayload: MobileStoredPaymentPayload = {
    loanId: String(intent.payload.loanId),
    amount: intent.payload.amount,
    paymentDate: intent.payload.paymentDate,
    mode: intent.payload.mode,
    ...(intent.payload.interestPortion !== undefined
      ? { interestPortion: intent.payload.interestPortion }
      : {}),
    ...(intent.payload.principalPortion !== undefined
      ? { principalPortion: intent.payload.principalPortion }
      : {}),
    ...(intent.payload.notes ? { notes: intent.payload.notes } : {}),
  };

  const saved: MobileStoredPaymentIntent = {
    ownerUserId: cleanOwner,
    scope,
    idempotencyKey: intent.idempotencyKey,
    payload: minimalPayload,
    status: intent.status,
    createdAt: existing?.idempotencyKey === intent.idempotencyKey ? existing.createdAt : now,
    updatedAt: now,
    ...(intent.lastErrorMessage ? { lastErrorMessage: intent.lastErrorMessage } : {}),
    ...(intent.lastErrorCode ? { lastErrorCode: intent.lastErrorCode } : {}),
  };

  all[compositeKey] = saved;
  await writeAllDurableWithReadBack(adapter, all, compositeKey, saved);
  return saved;
};

export const updatePaymentIntentStatus = async (
  ownerUserId: string | null | undefined,
  scope: string,
  status: Exclude<MobileIntentStatus, 'submitting'>,
  message: string,
  errorCode?: string
): Promise<MobileStoredPaymentIntent | null> => {
  const cleanOwner = requireOwnerUserId(ownerUserId);
  const adapter = await getVerifiedAdapter();
  const all = await readAllDurable(adapter);
  const compositeKey = makeCompositeKey(cleanOwner, scope);
  const existing = all[compositeKey];
  if (!existing || existing.ownerUserId !== cleanOwner) return null;

  const updated: MobileStoredPaymentIntent = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
    lastErrorMessage: message,
    ...(errorCode ? { lastErrorCode: errorCode } : {}),
  };
  all[compositeKey] = updated;
  await writeAllDurableWithReadBack(adapter, all, compositeKey, updated);
  return updated;
};

export const markPaymentIntentUncertain = async (
  ownerUserId: string | null | undefined,
  scope: string,
  message: string,
  errorCode?: string
): Promise<MobileStoredPaymentIntent | null> =>
  updatePaymentIntentStatus(ownerUserId, scope, 'uncertain', message, errorCode);

export const markPaymentIntentReconciliationRequired = async (
  ownerUserId: string | null | undefined,
  scope: string,
  message: string,
  errorCode = 'IDEMPOTENCY_CONFLICT'
): Promise<MobileStoredPaymentIntent | null> =>
  updatePaymentIntentStatus(ownerUserId, scope, 'reconciliation_required', message, errorCode);

export const clearPendingPaymentIntent = async (
  ownerUserId: string | null | undefined,
  scope: string
): Promise<void> => {
  const cleanOwner = requireOwnerUserId(ownerUserId);
  const adapter = await getVerifiedAdapter();
  const all = await readAllDurable(adapter);
  const compositeKey = makeCompositeKey(cleanOwner, scope);
  const existing = all[compositeKey];
  if (!existing || existing.ownerUserId !== cleanOwner) return;
  delete all[compositeKey];
  await writeAllDurableWithReadBack(adapter, all);
};

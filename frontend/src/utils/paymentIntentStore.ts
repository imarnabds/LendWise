/**
 * IRA Web — Mandatory Owner-Scoped Durable Payment Intent Store
 *
 * Security & Reliability Guarantees:
 *  - NO silent in-memory fallback in production! If `localStorage` is unavailable,
 *    quota-exceeded, blocked, or fails read-back verification, throws
 *    `PaymentIntentStorageError` so financial submission is REFUSED.
 *  - Every intent is bound to `ownerUserId` (stable authenticated lender ID) using
 *    per-owner composite keys (`${ownerUserId}::${scope}`). Cross-account access,
 *    display, retry, or deletion is strictly prevented.
 *  - Data minimization: stores ONLY fields needed for safe replay (`ownerUserId`,
 *    `scope`, `idempotencyKey`, `payload`, `status`, timestamps, error code/msg).
 *    Stores NO borrower names, auth tokens, passwords, cookies, or secrets.
 *  - Note: Browser `localStorage` is NOT encrypted and NOT immune to XSS.
 *    See SECURITY.md for full browser-side exposure documentation.
 *  - Unresolved intents (`submitting`, `uncertain`, `reconciliation_required`) are
 *    NEVER auto-expired or deleted on logout / account switch.
 */

export type StoredIntentStatus = 'submitting' | 'uncertain' | 'reconciliation_required';

export interface StoredPaymentPayload {
    loanId: string;
    amount: number;
    interestPortion?: number;
    principalPortion?: number;
    paymentDate: string;
    mode: string;
    notes?: string;
}

export interface StoredPaymentIntent {
    ownerUserId: string;
    scope: string;
    idempotencyKey: string;
    payload: StoredPaymentPayload;
    status: StoredIntentStatus;
    createdAt: string;
    updatedAt: string;
    lastErrorMessage?: string;
    lastErrorCode?: string;
}

export interface WebStorageAdapter {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

export class PaymentIntentStorageError extends Error {
    readonly code = 'DURABLE_STORAGE_UNAVAILABLE';
    constructor(message: string) {
        super(message);
        this.name = 'PaymentIntentStorageError';
    }
}

export const PENDING_PAYMENT_INTENTS_STORAGE_KEY = 'ira_pending_payment_intents_v2';

// Explicit injectable adapter strictly for unit tests (never auto-activated in production).
let injectedTestAdapter: WebStorageAdapter | null = null;

export const _setPaymentIntentStorageAdapterForTests = (adapter: WebStorageAdapter | null): void => {
    injectedTestAdapter = adapter;
};

const getDurableStorage = (): WebStorageAdapter => {
    if (injectedTestAdapter) {
        return injectedTestAdapter;
    }
    try {
        if (typeof window !== 'undefined' && window.localStorage) {
            return window.localStorage;
        }
    } catch {
        // Fall through to fail-closed error
    }
    throw new PaymentIntentStorageError(
        'Durable payment protection is unavailable in this browser. Enable site storage (localStorage) before recording payments.'
    );
};

const requireOwnerUserId = (ownerUserId?: string | null): string => {
    const clean = typeof ownerUserId === 'string' ? ownerUserId.trim() : '';
    if (!clean) {
        throw new PaymentIntentStorageError(
            'Authenticated user identity is required before saving or recovering payment intents.'
        );
    }
    return clean;
};

const makeCompositeKey = (ownerUserId: string, scope: string): string => `${ownerUserId}::${scope}`;

const readAllDurable = (storage: WebStorageAdapter): Record<string, StoredPaymentIntent> => {
    let raw: string | null;
    try {
        raw = storage.getItem(PENDING_PAYMENT_INTENTS_STORAGE_KEY);
    } catch {
        throw new PaymentIntentStorageError(
            'Durable payment storage could not be read. Refusing to proceed without verifying pending payment state.'
        );
    }
    if (!raw) return {};
    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Malformed storage envelope');
        }
        return parsed as Record<string, StoredPaymentIntent>;
    } catch {
        throw new PaymentIntentStorageError(
            'Durable payment storage data is unreadable or corrupted. Refusing to overwrite unresolved payment records.'
        );
    }
};

export const PAYMENT_INTENT_CHANGED_EVENT = 'ira-payment-intent-changed';

const emitIntentChanged = (): void => {
    try {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new CustomEvent(PAYMENT_INTENT_CHANGED_EVENT));
        }
    } catch {
        // Non-fatal notification failure
    }
};

const writeAllDurableWithReadBack = (
    storage: WebStorageAdapter,
    map: Record<string, StoredPaymentIntent>,
    verifyKey?: string,
    expectedIntent?: StoredPaymentIntent
): void => {
    const serialized = JSON.stringify(map);
    try {
        if (Object.keys(map).length === 0) {
            storage.removeItem(PENDING_PAYMENT_INTENTS_STORAGE_KEY);
        } else {
            storage.setItem(PENDING_PAYMENT_INTENTS_STORAGE_KEY, serialized);
        }
    } catch {
        throw new PaymentIntentStorageError(
            'Durable payment storage write failed (storage may be full or blocked). Payment was NOT submitted.'
        );
    }

    if (verifyKey && expectedIntent) {
        let readBackRaw: string | null;
        try {
            readBackRaw = storage.getItem(PENDING_PAYMENT_INTENTS_STORAGE_KEY);
        } catch {
            throw new PaymentIntentStorageError(
                'Durable payment storage read-back failed. Payment was NOT submitted.'
            );
        }
        if (!readBackRaw) {
            throw new PaymentIntentStorageError(
                'Durable payment storage verification failed (empty read-back). Payment was NOT submitted.'
            );
        }
        let readBackMap: Record<string, StoredPaymentIntent>;
        try {
            readBackMap = JSON.parse(readBackRaw) as Record<string, StoredPaymentIntent>;
        } catch {
            throw new PaymentIntentStorageError(
                'Durable payment storage verification failed (invalid JSON read-back). Payment was NOT submitted.'
            );
        }
        const verified = readBackMap?.[verifyKey];
        if (
            !verified ||
            verified.ownerUserId !== expectedIntent.ownerUserId ||
            verified.idempotencyKey !== expectedIntent.idempotencyKey ||
            JSON.stringify(verified.payload) !== JSON.stringify(expectedIntent.payload)
        ) {
            throw new PaymentIntentStorageError(
                'Durable payment storage read-back mismatch. Payment was NOT submitted.'
            );
        }
    }
};

export const generatePaymentIntentKey = (prefix = 'ira'): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
};

export const getPendingPaymentIntent = (
    ownerUserId: string | null | undefined,
    scope: string
): StoredPaymentIntent | null => {
    const cleanOwner = typeof ownerUserId === 'string' ? ownerUserId.trim() : '';
    if (!cleanOwner) return null; // Block recovery when owner identity is unavailable
    const storage = getDurableStorage();
    const all = readAllDurable(storage);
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

export const listPendingPaymentIntentsForOwner = (
    ownerUserId: string | null | undefined
): StoredPaymentIntent[] => {
    const cleanOwner = typeof ownerUserId === 'string' ? ownerUserId.trim() : '';
    if (!cleanOwner) return [];
    const storage = getDurableStorage();
    const all = readAllDurable(storage);
    return Object.values(all).filter(
        (item) =>
            Boolean(item && item.ownerUserId === cleanOwner && item.idempotencyKey && item.payload?.loanId)
    );
};

export const savePendingPaymentIntent = (
    ownerUserId: string | null | undefined,
    scope: string,
    intent: Omit<StoredPaymentIntent, 'ownerUserId' | 'scope' | 'createdAt' | 'updatedAt'>
): StoredPaymentIntent => {
    const cleanOwner = requireOwnerUserId(ownerUserId);
    const storage = getDurableStorage();
    const all = readAllDurable(storage);
    const compositeKey = makeCompositeKey(cleanOwner, scope);
    const now = new Date().toISOString();
    const existing = all[compositeKey];

    // Minimized payload copy — NEVER stores borrower names, tokens, or secrets
    const minimalPayload: StoredPaymentPayload = {
        loanId: String(intent.payload.loanId),
        amount: intent.payload.amount,
        ...(intent.payload.interestPortion !== undefined ? { interestPortion: intent.payload.interestPortion } : {}),
        ...(intent.payload.principalPortion !== undefined ? { principalPortion: intent.payload.principalPortion } : {}),
        paymentDate: intent.payload.paymentDate,
        mode: intent.payload.mode,
        ...(intent.payload.notes ? { notes: intent.payload.notes } : {}),
    };

    const saved: StoredPaymentIntent = {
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
    writeAllDurableWithReadBack(storage, all, compositeKey, saved);
    emitIntentChanged();
    return saved;
};

export const updatePaymentIntentStatus = (
    ownerUserId: string | null | undefined,
    scope: string,
    status: Exclude<StoredIntentStatus, 'submitting'>,
    message: string,
    errorCode?: string
): StoredPaymentIntent | null => {
    const cleanOwner = requireOwnerUserId(ownerUserId);
    const storage = getDurableStorage();
    const all = readAllDurable(storage);
    const compositeKey = makeCompositeKey(cleanOwner, scope);
    const existing = all[compositeKey];
    if (!existing || existing.ownerUserId !== cleanOwner) return null;

    const updated: StoredPaymentIntent = {
        ...existing,
        status,
        updatedAt: new Date().toISOString(),
        lastErrorMessage: message,
        ...(errorCode ? { lastErrorCode: errorCode } : {}),
    };
    all[compositeKey] = updated;
    writeAllDurableWithReadBack(storage, all, compositeKey, updated);
    emitIntentChanged();
    return updated;
};

export const markPaymentIntentUncertain = (
    ownerUserId: string | null | undefined,
    scope: string,
    message: string,
    errorCode?: string
): StoredPaymentIntent | null => updatePaymentIntentStatus(ownerUserId, scope, 'uncertain', message, errorCode);

export const markPaymentIntentReconciliationRequired = (
    ownerUserId: string | null | undefined,
    scope: string,
    message: string,
    errorCode = 'IDEMPOTENCY_CONFLICT'
): StoredPaymentIntent | null =>
    updatePaymentIntentStatus(ownerUserId, scope, 'reconciliation_required', message, errorCode);

export const clearPendingPaymentIntent = (
    ownerUserId: string | null | undefined,
    scope: string
): void => {
    const cleanOwner = requireOwnerUserId(ownerUserId);
    const storage = getDurableStorage();
    const all = readAllDurable(storage);
    const compositeKey = makeCompositeKey(cleanOwner, scope);
    const existing = all[compositeKey];
    if (!existing || existing.ownerUserId !== cleanOwner) return;
    delete all[compositeKey];
    writeAllDurableWithReadBack(storage, all);
    emitIntentChanged();
};

import {
  PENDING_PAYMENT_INTENTS_KEY,
  MobilePaymentIntentStorageError,
  SecureStorageAdapter,
  _setMobilePaymentIntentAdapterForTests,
  getPendingPaymentIntent,
  getAllPendingPaymentIntentsForOwner,
  savePendingPaymentIntent,
  markPaymentIntentUncertain,
  markPaymentIntentReconciliationRequired,
  clearPendingPaymentIntent,
} from '../storage/paymentIntentStore';
import { apiRecordPaymentWithRetry, classifyPaymentError } from '../api/endpoints';

const createMapAdapter = (backing: Map<string, string>, overrides: Partial<SecureStorageAdapter> = {}): SecureStorageAdapter => ({
  isAvailableAsync: async () => true,
  getItemAsync: async (k) => backing.get(k) ?? null,
  setItemAsync: async (k, v) => { backing.set(k, v); },
  deleteItemAsync: async (k) => { backing.delete(k); },
  ...overrides,
});

describe('Mandatory Owner-Scoped Durable Mobile Storage, Isolation & Ambiguous Recovery', () => {
  const realFetch = global.fetch;
  let backing: Map<string, string>;

  beforeEach(() => {
    backing = new Map<string, string>();
    _setMobilePaymentIntentAdapterForTests(createMapAdapter(backing));
  });

  afterEach(() => {
    _setMobilePaymentIntentAdapterForTests(null);
    global.fetch = realFetch;
    jest.restoreAllMocks();
  });

  test('fails closed when SecureStore is unavailable, throws on write, or fails read-back', async () => {
    // 1. Unavailable
    _setMobilePaymentIntentAdapterForTests(createMapAdapter(backing, { isAvailableAsync: async () => false }));
    await expect(
      savePendingPaymentIntent('lender-a', 'collections_payment', {
        idempotencyKey: 'k1',
        payload: { loanId: 'l1', amount: 500, paymentDate: '2026-12-22', mode: 'UPI' },
        status: 'submitting',
      })
    ).rejects.toThrow(MobilePaymentIntentStorageError);

    // 2. Write exception
    _setMobilePaymentIntentAdapterForTests(createMapAdapter(backing, {
      setItemAsync: async () => { throw new Error('Keystore full'); },
    }));
    await expect(
      savePendingPaymentIntent('lender-a', 'collections_payment', {
        idempotencyKey: 'k2',
        payload: { loanId: 'l1', amount: 500, paymentDate: '2026-12-22', mode: 'UPI' },
        status: 'submitting',
      })
    ).rejects.toThrow(MobilePaymentIntentStorageError);

    // 3. Read-back mismatch (corrupted write)
    _setMobilePaymentIntentAdapterForTests(createMapAdapter(backing, {
      setItemAsync: async (k, _v) => { backing.set(k, '{}'); },
    }));
    await expect(
      savePendingPaymentIntent('lender-a', 'collections_payment', {
        idempotencyKey: 'k3',
        payload: { loanId: 'l1', amount: 500, paymentDate: '2026-12-22', mode: 'UPI' },
        status: 'submitting',
      })
    ).rejects.toThrow(/mismatch/i);
  });

  test('enforces strict cross-account isolation and minimizes stored fields', async () => {
    const scope = 'collections_payment';

    await savePendingPaymentIntent('lender-a', scope, {
      idempotencyKey: 'key-lender-a-1',
      payload: { loanId: 'loan-a1', amount: 1500, paymentDate: '2026-12-22', mode: 'UPI', notes: 'ref A' },
      status: 'submitting',
    });
    await markPaymentIntentUncertain('lender-a', scope, 'Lost response', 'NETWORK_OR_FAILOVER');

    // Verify minimized payload: NO borrowerName, token, or password stored
    const raw = backing.get(PENDING_PAYMENT_INTENTS_KEY) || '';
    expect(raw.toLowerCase()).not.toContain('borrowername');
    expect(raw.toLowerCase()).not.toContain('token');
    expect(raw.toLowerCase()).not.toContain('password');

    // Missing ownerUserId blocks recovery
    expect(await getPendingPaymentIntent('', scope)).toBeNull();
    expect(await getPendingPaymentIntent(null, scope)).toBeNull();

    // Lender B logs in on SAME device -> CANNOT see or delete Lender A's intent
    expect(await getPendingPaymentIntent('lender-b', scope)).toBeNull();
    expect(await getAllPendingPaymentIntentsForOwner('lender-b')).toEqual([]);
    await clearPendingPaymentIntent('lender-b', scope);

    // Lender A logs back in -> exact original intent recovered
    const recoveredA = await getPendingPaymentIntent('lender-a', scope);
    expect(recoveredA).not.toBeNull();
    expect(recoveredA!.ownerUserId).toBe('lender-a');
    expect(recoveredA!.idempotencyKey).toBe('key-lender-a-1');
    expect(recoveredA!.payload.amount).toBe(1500);
    expect(recoveredA!.status).toBe('uncertain');
  });

  test('classifies 500, 502, 503, 504, 408, 429, TypeError, AbortError, 409 conflict safely', () => {
    for (const status of [408, 429, 500, 502, 503, 504]) {
      const c = classifyPaymentError({ status, message: `HTTP ${status}` });
      expect(c.retryable).toBe(true);
      expect(c.mustPreserveIntent).toBe(true);
      expect(c.definitiveRejection).toBe(false);
    }

    for (const err of [
      new TypeError('Network request failed'),
      { name: 'AbortError', message: 'aborted' },
      { name: 'TimeoutError', message: 'timeout' },
      { status: 409, errorCode: 'TRANSACTION_CONFLICT', retryable: true, message: 'conflict' },
    ]) {
      const c = classifyPaymentError(err);
      expect(c.retryable).toBe(true);
      expect(c.mustPreserveIntent).toBe(true);
      expect(c.definitiveRejection).toBe(false);
    }

    const mismatch = classifyPaymentError({ status: 409, errorCode: 'IDEMPOTENCY_CONFLICT', message: 'mismatch' });
    expect(mismatch.reconciliationRequired).toBe(true);
    expect(mismatch.retryable).toBe(false);
    expect(mismatch.mustPreserveIntent).toBe(true);
    expect(mismatch.definitiveRejection).toBe(false);

    // Definitive pre-commit rejections
    expect(classifyPaymentError({ status: 400, errorCode: 'VALIDATION_ERROR' }).definitiveRejection).toBe(true);
    expect(classifyPaymentError({ status: 400, errorCode: 'INSUFFICIENT_BALANCE' }).definitiveRejection).toBe(true);
    expect(classifyPaymentError({ status: 403, errorCode: 'FORBIDDEN' }).definitiveRejection).toBe(true);
    expect(classifyPaymentError({ status: 404, errorCode: 'NOT_FOUND' }).definitiveRejection).toBe(true);

    // Unmapped 401 keeps intent preserved!
    expect(classifyPaymentError({ status: 401, message: 'Unauthorized' }).mustPreserveIntent).toBe(true);
  });

  test('IDEMPOTENCY_CONFLICT marks reconciliation_required and preserves original key & payload', async () => {
    const scope = 'collections_payment';
    await savePendingPaymentIntent('lender-a', scope, {
      idempotencyKey: 'key-conflict-1',
      payload: { loanId: 'loan-c1', amount: 900, paymentDate: '2026-12-22', mode: 'Cash' },
      status: 'submitting',
    });

    const locked = await markPaymentIntentReconciliationRequired('lender-a', scope, 'Payload conflict', 'IDEMPOTENCY_CONFLICT');
    expect(locked?.status).toBe('reconciliation_required');
    expect(locked?.idempotencyKey).toBe('key-conflict-1');
    expect(locked?.payload.amount).toBe(900);

    const reloaded = await getPendingPaymentIntent('lender-a', scope);
    expect(reloaded?.status).toBe('reconciliation_required');
    expect(reloaded?.idempotencyKey).toBe('key-conflict-1');
  });

  test('E2E: commit -> lost response -> restart -> re-login -> recover -> replay -> single payment', async () => {
    const serverPayments = new Map<string, { _id: string; amount: number }>();
    let balance = 10000;
    let calls = 0;

    global.fetch = jest.fn(async (_url: any, opts: any) => {
      calls += 1;
      const body = JSON.parse(opts.body);
      const key = opts.headers['Idempotency-Key'];
      if (calls === 1) {
        // Server commits payment & deducts balance, then response drops
        serverPayments.set(key, { _id: 'pay-e2e-1', amount: body.amount });
        balance -= body.amount;
        throw new TypeError('Network request failed');
      }
      const existing = serverPayments.get(key);
      if (existing) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ idempotentReplay: true, payment: existing, updatedBalance: balance }),
        } as any;
      }
      throw new Error('Unexpected duplicate payment attempt');
    }) as any;

    const scope = 'collections_payment';
    const payload = { loanId: 'loan-e2e', amount: 2500, paymentDate: '2026-12-22', mode: 'UPI' as const };
    const key = 'e2e-mob-key-1';

    await savePendingPaymentIntent('lender-e2e', scope, { idempotencyKey: key, payload, status: 'submitting' });

    let firstErr: any = null;
    try {
      await apiRecordPaymentWithRetry({ ...payload, idempotencyKey: key }, { maxRetries: 0, sleepFn: async () => {} });
    } catch (e) {
      firstErr = e;
    }
    const c = classifyPaymentError(firstErr);
    expect(c.mustPreserveIntent).toBe(true);
    await markPaymentIntentUncertain('lender-e2e', scope, c.message, c.errorCode);

    // Simulate app restart with fresh adapter instance reading same persisted backing
    _setMobilePaymentIntentAdapterForTests(createMapAdapter(backing));

    // User re-logs in as lender-e2e
    const recovered = await getPendingPaymentIntent('lender-e2e', scope);
    expect(recovered?.idempotencyKey).toBe(key);

    const replay = await apiRecordPaymentWithRetry(
      { ...recovered!.payload, idempotencyKey: recovered!.idempotencyKey },
      { maxRetries: 0, sleepFn: async () => {} }
    );
    expect(replay.idempotentReplay).toBe(true);
    expect(serverPayments.size).toBe(1);
    expect(balance).toBe(7500);

    await clearPendingPaymentIntent('lender-e2e', scope);
    expect(await getPendingPaymentIntent('lender-e2e', scope)).toBeNull();
  });
});

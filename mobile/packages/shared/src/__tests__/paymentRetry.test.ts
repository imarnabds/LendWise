import { apiRecordPayment, apiRecordPaymentWithRetry, classifyPaymentError } from '../api/endpoints';
import { SUPPORTED_PAYMENT_MODES } from '../types/payments';

describe('Mobile Payment Retry, Collections Contract & Idempotency', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
    jest.restoreAllMocks();
  });

  test('rejects retry helper when idempotencyKey is missing or blank', async () => {
    await expect(
      apiRecordPaymentWithRetry({
        loanId: 'loan-1',
        amount: 500,
        paymentDate: '2026-12-22',
        mode: 'UPI',
        idempotencyKey: '   ',
      })
    ).rejects.toThrow(/idempotencyKey/);
  });

  test('rejects unsupported payment modes (e.g., Card or Other) clearly without silent mapping', async () => {
    await expect(
      apiRecordPayment({
        loanId: 'loan-1',
        amount: 500,
        paymentDate: '2026-12-22',
        mode: 'Card' as any,
        idempotencyKey: 'idem-bad-mode-1',
      })
    ).rejects.toThrow(/Unsupported payment mode/);

    expect(SUPPORTED_PAYMENT_MODES).toEqual(['Cash', 'UPI', 'Bank Transfer', 'Cheque']);
  });

  test('sends required date/mode/key fields and preserves exact key across 503 and 409 retries', async () => {
    const seenKeys: string[] = [];
    const seenBodies: any[] = [];
    global.fetch = jest.fn(async (_url: any, opts: any) => {
      seenKeys.push(opts.headers['Idempotency-Key']);
      seenBodies.push(JSON.parse(opts.body));
      if (seenKeys.length === 1) {
        return {
          ok: false,
          status: 503,
          headers: { get: (k: string) => (k === 'content-type' ? 'application/json' : k === 'retry-after' ? '1' : null) },
          json: async () => ({ errorCode: 'DB_ELECTION_UNAVAILABLE', retryable: true, message: 'election in progress' }),
        } as any;
      }
      if (seenKeys.length === 2) {
        return {
          ok: false,
          status: 409,
          headers: { get: () => 'application/json' },
          json: async () => ({ errorCode: 'TRANSACTION_CONFLICT', retryable: true, message: 'write conflict' }),
        } as any;
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ message: 'Duplicate safely ignored', idempotentReplay: true, payment: { _id: 'p1', amount: 1200 } }),
      } as any;
    }) as any;

    const res = await apiRecordPaymentWithRetry(
      {
        loanId: 'loan-1',
        amount: 1200,
        paymentDate: '2026-12-22',
        mode: 'Bank Transfer',
        idempotencyKey: 'idem-collections-key-123',
      },
      { maxRetries: 2, sleepFn: async () => {} }
    );

    expect(seenKeys).toEqual(['idem-collections-key-123', 'idem-collections-key-123', 'idem-collections-key-123']);
    expect(seenBodies[0]).toMatchObject({
      loanId: 'loan-1',
      amount: 1200,
      paymentDate: '2026-12-22',
      mode: 'Bank Transfer',
      idempotencyKey: 'idem-collections-key-123',
    });
    expect(res.attempts).toBe(3);
    expect(res.idempotentReplay).toBe(true);
  });

  test('never retries insufficient balance, idempotency conflict, or validation error', async () => {
    for (const [status, errorCode] of [
      [400, 'VALIDATION_ERROR'],
      [400, 'INSUFFICIENT_BALANCE'],
      [409, 'IDEMPOTENCY_CONFLICT'],
    ] as const) {
      global.fetch = jest.fn(async () => ({
        ok: false,
        status,
        headers: { get: () => 'application/json' },
        json: async () => ({ errorCode, retryable: false, message: 'rejected' }),
      })) as any;

      await expect(
        apiRecordPaymentWithRetry(
          {
            loanId: 'loan-1',
            amount: 500,
            paymentDate: '2026-12-22',
            mode: 'Cash',
            idempotencyKey: `idem-${errorCode}`,
          },
          { maxRetries: 2, sleepFn: async () => {} }
        )
      ).rejects.toThrow('rejected');

      expect(global.fetch).toHaveBeenCalledTimes(1);
    }
  });

  test('classifies permanent and retryable errors consistently including unstatused fetch TypeErrors', () => {
    expect(classifyPaymentError({ status: 400, errorCode: 'INSUFFICIENT_BALANCE' }).definitiveRejection).toBe(true);
    const conflict = classifyPaymentError({ status: 409, errorCode: 'IDEMPOTENCY_CONFLICT' });
    expect(conflict.retryable).toBe(false);
    expect(conflict.reconciliationRequired).toBe(true);
    expect(conflict.mustPreserveIntent).toBe(true);
    expect(classifyPaymentError({ status: 409, errorCode: 'TRANSACTION_CONFLICT', retryable: true }).retryable).toBe(true);
    expect(classifyPaymentError({ status: 500, message: 'Server error' }).retryable).toBe(true);
    expect(classifyPaymentError({ status: 502, message: 'Bad Gateway' }).retryable).toBe(true);
    expect(classifyPaymentError({ status: 503, errorCode: 'DB_ELECTION_UNAVAILABLE', retryable: true }).retryable).toBe(true);
    expect(classifyPaymentError({ status: 504, message: 'Gateway Timeout' }).retryable).toBe(true);

    const netErr = classifyPaymentError(new TypeError('Network request failed'));
    expect(netErr.kind).toBe('temporary_outage');
    expect(netErr.retryable).toBe(true);
    expect(netErr.message).toMatch(/Do not create a new payment/i);

    expect(classifyPaymentError({ name: 'TypeError' }).retryable).toBe(true);
    expect(classifyPaymentError({ name: 'AbortError', message: 'aborted' }).retryable).toBe(true);
    expect(classifyPaymentError({ name: 'TimeoutError', message: 'timed out' }).retryable).toBe(true);
    expect(classifyPaymentError({ message: 'Failed to fetch' }).retryable).toBe(true);
  });

  test('forwards trimmed notes and strips unsupported installmentId before POST /api/payments', async () => {
    let sentBody: any = null;
    global.fetch = jest.fn(async (_url: any, opts: any) => {
      sentBody = JSON.parse(opts.body);
      return {
        ok: true,
        status: 201,
        headers: { get: () => 'application/json' },
        json: async () => ({ message: 'ok', payment: { _id: 'p-notes-1', amount: 800, notes: 'UPI #44' } }),
      } as any;
    }) as any;

    await apiRecordPayment({
      loanId: 'loan-9',
      amount: 800,
      paymentDate: '2026-12-22',
      mode: 'UPI',
      notes: '  UPI #44  ',
      installmentId: 'should-be-stripped',
      idempotencyKey: 'idem-notes-strip-1',
    } as any);

    expect(sentBody.notes).toBe('UPI #44');
    expect(sentBody.installmentId).toBeUndefined();
    expect(sentBody.idempotencyKey).toBe('idem-notes-strip-1');
  });
});

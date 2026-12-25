jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => 'mock-jwt-token'),
  setItemAsync: jest.fn(async () => {}),
  deleteItemAsync: jest.fn(async () => {}),
}));

import { apiRecordPaymentWithRetry, classifyLegacyPaymentError } from '../../../../src/api/client';

describe('Phase H-09 — Legacy Mobile RecordPayment Idempotency & Retry', () => {
  const realFetch = global.fetch;

  afterEach(() => {
    global.fetch = realFetch;
    jest.restoreAllMocks();
  });

  test('rejects missing/blank idempotencyKey', async () => {
    await expect(
      apiRecordPaymentWithRetry({
        loanId: 'loan-1',
        amount: 500,
        paymentDate: '2026-12-22',
        idempotencyKey: '   ',
      })
    ).rejects.toThrow(/idempotencyKey/);
  });

  test('preserves exact Idempotency-Key across 503 failover retry and accepts duplicate replay', async () => {
    const seenKeys: string[] = [];
    global.fetch = jest.fn(async (_url: any, opts: any) => {
      seenKeys.push(opts.headers['Idempotency-Key']);
      if (seenKeys.length === 1) {
        return {
          ok: false,
          status: 503,
          headers: { get: (k: string) => (k === 'content-type' ? 'application/json' : k === 'retry-after' ? '1' : null) },
          json: async () => ({ errorCode: 'DB_ELECTION_UNAVAILABLE', retryable: true, message: 'election' }),
        } as any;
      }
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ message: 'Duplicate safely ignored', idempotentReplay: true }),
      } as any;
    }) as any;

    const res = await apiRecordPaymentWithRetry(
      { loanId: 'loan-1', amount: 500, paymentDate: '2026-12-22', idempotencyKey: 'mob-fixed-123' },
      { maxRetries: 1, sleepFn: async () => {} }
    );

    expect(seenKeys).toEqual(['mob-fixed-123', 'mob-fixed-123']);
    expect(res.attempts).toBe(2);
    expect(res.idempotentReplay).toBe(true);
  });

  test('never retries validation, insufficient balance, or idempotency conflict', async () => {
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
          { loanId: 'loan-1', amount: 500, paymentDate: '2026-12-22', idempotencyKey: `mob-${errorCode}` },
          { maxRetries: 2, sleepFn: async () => {} }
        )
      ).rejects.toThrow('rejected');

      expect(global.fetch).toHaveBeenCalledTimes(1);
    }
  });

  test('classifies all legacy mobile error kinds accurately', () => {
    expect(classifyLegacyPaymentError({ status: 400, errorCode: 'INSUFFICIENT_BALANCE' }).kind).toBe('insufficient_balance');
    expect(classifyLegacyPaymentError({ status: 409, errorCode: 'IDEMPOTENCY_CONFLICT' }).kind).toBe('idempotency_conflict');
    expect(classifyLegacyPaymentError({ status: 503, errorCode: 'DB_ELECTION_UNAVAILABLE', retryable: true }).retryable).toBe(true);
    expect(classifyLegacyPaymentError({ name: 'TypeError' }).retryable).toBe(true);
    expect(classifyLegacyPaymentError({ status: 400, errorCode: 'VALIDATION_ERROR' }).retryable).toBe(false);
    const err500 = classifyLegacyPaymentError({ status: 500, errorCode: 'INTERNAL_ERROR' });
    expect(err500.kind).toBe('temporary_outage');
    expect(err500.retryable).toBe(true);
    expect(err500.mustPreserveIntent).toBe(true);
    expect(err500.definitiveRejection).toBe(false);
  });
});

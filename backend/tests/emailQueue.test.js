const { EmailQueue } = require('../utils/emailQueue');

describe('Bounded Email Retry & Dead-Letter Queue', () => {
    test('succeeds after transient failures within bounded retry cap', async () => {
        const delays = [];
        const q = new EmailQueue({
            maxAttempts: 3,
            baseDelayMs: 50,
            sleepFn: async (ms) => { delays.push(ms); },
        });

        let calls = 0;
        const res = await q.enqueue({ kind: 'password_reset', id: 'job-1' }, async () => {
            calls += 1;
            if (calls < 3) throw new Error('SMTP temp 421');
            return { messageId: 'msg-ok-1' };
        });

        expect(res.ok).toBe(true);
        expect(res.attempts).toBe(3);
        expect(delays).toEqual([50, 100]);
        expect(q.getDeadLetterQueue()).toHaveLength(0);
        expect(q.getStats()).toMatchObject({ attempted: 1, succeeded: 1, retried: 2, deadLettered: 0 });
    });

    test('moves permanently failing job to dead-letter queue without storing secrets/PII', async () => {
        const q = new EmailQueue({
            maxAttempts: 2,
            baseDelayMs: 10,
            sleepFn: async () => {},
        });

        const res = await q.enqueue(
            { kind: 'otp', id: 'job-2', otp: '123456', email: 'secret@example.com' },
            async () => { throw new Error('Provider timeout'); }
        );

        expect(res.ok).toBe(false);
        expect(res.attempts).toBe(2);
        const dlq = q.getDeadLetterQueue();
        expect(dlq).toHaveLength(1);
        expect(dlq[0]).toMatchObject({ kind: 'otp', id: 'job-2', attempts: 2 });
        expect(dlq[0].otp).toBeUndefined();
        expect(dlq[0].email).toBeUndefined();
    });

    test('caps maxAttempts strictly to 5 even when larger value passed', async () => {
        const q = new EmailQueue({ maxAttempts: 99, baseDelayMs: 0, sleepFn: async () => {} });
        let calls = 0;
        const res = await q.enqueue({ kind: 'invite' }, async () => {
            calls += 1;
            throw new Error('down');
        });
        expect(res.ok).toBe(false);
        expect(calls).toBe(5);
    });
});

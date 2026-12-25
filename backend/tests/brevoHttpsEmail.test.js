/**
 * Brevo HTTPS REST API Email Transport Tests (Render Free compatibility — port 443).
 */
const logger = require('../utils/logger');
const {
    sendVerificationOtpEmail,
    sendBorrowerInviteEmail,
    sendPasswordResetEmail,
    parseFromAddress
} = require('../services/emailService');

describe('Brevo HTTPS API Email Transport (Render Free — no SMTP ports)', () => {
    const realFetch = global.fetch;

    beforeEach(() => {
        process.env.BREVO_API_KEY = 'xkeysib-synthetic-test-key-never-real';
        process.env.BREVO_FROM = 'IRA Pilot <pilot@example.test>';
        process.env.NODE_ENV = 'production';
    });

    afterEach(() => {
        delete process.env.BREVO_API_KEY;
        delete process.env.BREVO_FROM;
        process.env.NODE_ENV = 'test';
        global.fetch = realFetch;
        jest.restoreAllMocks();
    });

    test('parseFromAddress parses display name and email cleanly', () => {
        expect(parseFromAddress('IRA Pilot <pilot@example.test>')).toEqual({
            name: 'IRA Pilot',
            email: 'pilot@example.test'
        });
        expect(parseFromAddress('plain@example.test')).toEqual({
            name: 'IRA',
            email: 'plain@example.test'
        });
    });

    test('sends OTP, invite, and password-reset emails via Brevo HTTPS API without logging secrets/OTPs/URLs', async () => {
        const infoSpy = jest.spyOn(logger, 'info').mockImplementation(() => {});
        const captured = [];
        global.fetch = jest.fn(async (url, opts) => {
            captured.push({ url, opts });
            return {
                ok: true,
                status: 201,
                json: async () => ({ messageId: '<msg-brevo-1@example.test>' })
            };
        });

        const r1 = await sendVerificationOtpEmail({ to: 'user.one@example.test', name: 'Alice', otp: '948271' });
        const r2 = await sendBorrowerInviteEmail({ to: 'user.two@example.test', name: 'Bob', inviteUrl: 'https://ira.pages.dev/activate?token=SECRET_INVITE_TOK' });
        const r3 = await sendPasswordResetEmail({ to: 'user.three@example.test', name: 'Carol', resetUrl: 'https://ira.pages.dev/reset?token=SECRET_RESET_TOK' });

        expect(r1).toMatchObject({ success: true, provider: 'brevo-https' });
        expect(r2).toMatchObject({ success: true, provider: 'brevo-https' });
        expect(r3).toMatchObject({ success: true, provider: 'brevo-https' });
        expect(global.fetch).toHaveBeenCalledTimes(3);

        for (const call of captured) {
            expect(call.url).toBe('https://api.brevo.com/v3/smtp/email');
            expect(call.opts.method).toBe('POST');
            expect(call.opts.headers['api-key']).toBe('xkeysib-synthetic-test-key-never-real');
        }

        const loggedText = infoSpy.mock.calls.map((c) => String(c[0])).join('\n');
        expect(loggedText).not.toContain('xkeysib-synthetic-test-key-never-real');
        expect(loggedText).not.toContain('948271');
        expect(loggedText).not.toContain('SECRET_INVITE_TOK');
        expect(loggedText).not.toContain('SECRET_RESET_TOK');
        expect(loggedText).not.toContain('user.one@example.test');
    });

    test('fails closed on HTTP 401/500 and network error (never returns fake success or logs API key)', async () => {
        const errSpy = jest.spyOn(logger, 'error').mockImplementation(() => {});

        global.fetch = jest.fn(async () => ({ ok: false, status: 401 }));
        const r401 = await sendPasswordResetEmail({
            to: 'fail@example.test',
            name: 'Fail',
            resetUrl: 'https://ira.pages.dev/reset?token=DO_NOT_LOG'
        });
        expect(r401).toEqual({ success: false, error: 'Failed to deliver password reset email.' });

        global.fetch = jest.fn(async () => { throw new Error('network down'); });
        const rNet = await sendVerificationOtpEmail({ to: 'fail@example.test', name: 'Fail', otp: '112233' });
        expect(rNet).toEqual({ success: false, error: 'Failed to deliver verification email.' });

        const errText = errSpy.mock.calls.map((c) => String(c[0])).join('\n');
        expect(errText).not.toContain('xkeysib-synthetic-test-key-never-real');
        expect(errText).not.toContain('DO_NOT_LOG');
        expect(errText).not.toContain('112233');
    });
});

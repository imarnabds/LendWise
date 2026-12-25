const crypto = require('crypto');

const INSECURE_SECRETS = new Set([
    'default_secret',
    'secret',
    '123456',
    'change_me',
    'microlend_super_secret_key_2026',
    'microlend_jwt_secret_key_2026',
    'microlend_otp_secret_key_2026'
]);

const SENSITIVE_KEY_PATTERN = /^(password|currentPassword|newPassword|confirmPassword|passwordHash|otp|otpHash|idToken|token|accessToken|refreshToken|activationToken|resetToken|secret|jwtSecret|authorization|cookie|smtpPass|apiKey|email|phone|mobile|mobileOrEmail|borrowerPhone|lenderPhone|contactEmail|contactPhone|recipient|to)$/i;

/**
 * Retrieve the configured JWT signing secret.
 * Never falls back to a hardcoded secret.
 */
const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret || typeof secret !== 'string' || secret.trim().length === 0) {
        throw new Error('FATAL: JWT_SECRET environment variable is required.');
    }
    const trimmed = secret.trim();
    if (process.env.NODE_ENV === 'production' && (trimmed.length < 32 || INSECURE_SECRETS.has(trimmed))) {
        throw new Error('FATAL: JWT_SECRET must be at least 32 characters and not a known placeholder in production.');
    }
    return trimmed;
};

/**
 * Retrieve the HMAC secret used for hashing OTPs and one-time activation tokens.
 * Derived deterministically from OTP_SECRET or JWT_SECRET (never hardcoded).
 */
const getOtpSecret = () => {
    if (process.env.OTP_SECRET && process.env.OTP_SECRET.trim().length >= 16) {
        return process.env.OTP_SECRET.trim();
    }
    return crypto.createHmac('sha256', getJwtSecret()).update('ira-otp-hmac-key-v1').digest('hex');
};

/**
 * Redact inline email addresses and phone-like sequences from diagnostic strings
 * so string-serialized payloads cannot bypass object-key redaction.
 */
const redactSensitiveString = (str) => {
    if (typeof str !== 'string') return str;
    return str
        .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[REDACTED_EMAIL]')
        .replace(/(?<!\d)(?:\+?\d[\d\s-]{8,14}\d)(?!\d)/g, (m) => {
            const digits = m.replace(/\D/g, '');
            return digits.length >= 10 && digits.length <= 15 ? '[REDACTED_PHONE]' : m;
        });
};

/**
 * Recursively redact sensitive fields and inline contact PII before logging.
 */
const redactSensitive = (value, depth = 0, seen = new WeakSet()) => {
    if (value === null || value === undefined || depth > 5) return value;
    if (typeof value === 'string') return redactSensitiveString(value);
    if (typeof value !== 'object') return value;
    if (seen.has(value)) return '[CIRCULAR]';
    seen.add(value);
    if (Array.isArray(value)) return value.map((item) => redactSensitive(item, depth + 1, seen));

    const out = {};
    for (const [key, val] of Object.entries(value)) {
        if (SENSITIVE_KEY_PATTERN.test(key)) {
            out[key] = '[REDACTED]';
        } else if (typeof val === 'string') {
            out[key] = redactSensitiveString(val);
        } else if (val && typeof val === 'object') {
            out[key] = redactSensitive(val, depth + 1, seen);
        } else {
            out[key] = val;
        }
    }
    return out;
};

/**
 * Timing-safe hex digest comparison.
 */
const safeEqualHex = (a, b) => {
    if (typeof a !== 'string' || typeof b !== 'string') return false;
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
};

module.exports = {
    INSECURE_SECRETS,
    getJwtSecret,
    getOtpSecret,
    redactSensitive,
    safeEqualHex
};

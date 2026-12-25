/**
 * Distributed, NAT-Fair & PII-Safe Rate Limiter Middleware (Phase H-02).
 *
 * - All limiters use RedisRateLimitStore (atomic Lua INCR/PEXPIRE) shared across
 *   all backend nodes, with safe local-memory fallback if Redis is down.
 * - Authenticated global/AI limiters key by verified JWT `sub` (`user:<id>`).
 *   Forged/missing tokens ALWAYS fall back to client IP (`ip:<req.ip>`).
 * - Login uses TWO layered controls:
 *     1. `loginIpLimiter`: shared-NAT friendly IP burst cap (default 60 / 15m).
 *     2. `loginAccountLimiter`: strict per-account failed-attempt lockout (default
 *        5 FAILED attempts / 15m, skipSuccessfulRequests: true) keyed by HMAC-SHA256
 *        of the normalized email/phone — ZERO raw PII stored in Redis keys!
 * - Password-reset limiters remain strict and distributed across nodes.
 */

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { getJwtSecret, getOtpSecret } = require('../config/security');
const { createRateLimitStore } = require('./redisRateLimitStore');

const getClientIp = (req) => req.ip || req.socket?.remoteAddress || 'unknown';

const envInt = (name, fallback) => {
    const n = parseInt(process.env[name] || '', 10);
    return Number.isFinite(n) && n > 0 ? n : fallback;
};

const normalizeAccountIdentifier = (raw) => {
    const s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    if (s.includes('@')) return s;
    const digits = s.replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : s;
};

const hashAccountKey = (identifier) => {
    const normalized = normalizeAccountIdentifier(identifier);
    if (!normalized) return '';
    return crypto.createHmac('sha256', getOtpSecret()).update(`login-acct:${normalized}`).digest('hex');
};

const verifiedUserOrIpKey = (req) => {
    const authHeader = req.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.slice(7);
        try {
            const decoded = jwt.verify(token, getJwtSecret());
            const uid = decoded.sub || decoded.id;
            if (uid) return `user:${String(uid)}`;
        } catch {
            // Forged/invalid token MUST fall back to IP
        }
    }
    return `ip:${getClientIp(req)}`;
};

const loginAccountKey = (req) => {
    const raw = req.body?.mobileOrEmail || req.body?.email || req.body?.phone || '';
    const hashed = hashAccountKey(raw);
    return hashed ? `acct:${hashed}` : `ip:${getClientIp(req)}`;
};

const globalWindowMs = envInt('GLOBAL_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000);
const authWindowMs = envInt('AUTH_RATE_LIMIT_WINDOW_MS', 15 * 60 * 1000);

const rateLimiter = rateLimit({
    windowMs: globalWindowMs,
    max: envInt('GLOBAL_RATE_LIMIT_MAX', 100),
    standardHeaders: true,
    legacyHeaders: false,
    store: createRateLimitStore('rl:global:', globalWindowMs),
    keyGenerator: verifiedUserOrIpKey,
    skip: (req) => process.env.NODE_ENV === 'test' || req.path === '/api/health',
    message: {
        message: 'Too many requests, please try again after 15 minutes.'
    }
});

// Shared-NAT friendly IP layer for login (prevents spraying across accounts without locking out office/hostel Wi-Fi)
const loginIpLimiter = rateLimit({
    windowMs: authWindowMs,
    max: envInt('LOGIN_IP_RATE_LIMIT_MAX', 60),
    standardHeaders: true,
    legacyHeaders: false,
    store: createRateLimitStore('rl:login-ip:', authWindowMs),
    keyGenerator: (req) => `ip:${getClientIp(req)}`,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
        message: 'Too many login requests from this network, please try again after 15 minutes.'
    }
});

// Strict per-account failed-attempt lockout (successful logins do NOT consume budget)
const loginAccountLimiter = rateLimit({
    windowMs: authWindowMs,
    max: envInt('LOGIN_ACCOUNT_RATE_LIMIT_MAX', 5),
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    store: createRateLimitStore('rl:login-acct:', authWindowMs),
    keyGenerator: loginAccountKey,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
        message: 'Too many failed login attempts. Please try again after 15 minutes.'
    }
});

const authLimiter = rateLimit({
    windowMs: authWindowMs,
    max: envInt('AUTH_RATE_LIMIT_MAX', 5),
    standardHeaders: true,
    legacyHeaders: false,
    store: createRateLimitStore('rl:auth:', authWindowMs),
    keyGenerator: (req) => `ip:${getClientIp(req)}`,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
        message: 'Too many authentication attempts from this IP, please try again after 15 minutes.'
    }
});

const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: envInt('AI_RATE_LIMIT_MAX', 20),
    standardHeaders: true,
    legacyHeaders: false,
    store: createRateLimitStore('rl:ai:', 15 * 60 * 1000),
    keyGenerator: verifiedUserOrIpKey,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
        message: 'Too many AI chat requests, please try again after 15 minutes.'
    }
});

const passwordResetRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: envInt('PASSWORD_RESET_REQUEST_LIMIT_MAX', 10),
    standardHeaders: true,
    legacyHeaders: false,
    store: createRateLimitStore('rl:pwreset-req:', 15 * 60 * 1000),
    keyGenerator: (req) => `ip:${getClientIp(req)}`,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
        message: 'Too many password reset requests from this network. Please try again after 15 minutes.'
    }
});

const passwordResetConfirmLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: envInt('PASSWORD_RESET_CONFIRM_LIMIT_MAX', 10),
    standardHeaders: true,
    legacyHeaders: false,
    store: createRateLimitStore('rl:pwreset-cfm:', 15 * 60 * 1000),
    keyGenerator: (req) => `ip:${getClientIp(req)}`,
    skip: () => process.env.NODE_ENV === 'test',
    message: {
        message: 'Too many password reset attempts from this network. Please try again after 15 minutes.'
    }
});

module.exports = {
    rateLimiter,
    loginIpLimiter,
    loginAccountLimiter,
    authLimiter,
    aiLimiter,
    passwordResetRequestLimiter,
    passwordResetConfirmLimiter,
    verifiedUserOrIpKey,
    hashAccountKey,
    normalizeAccountIdentifier
};

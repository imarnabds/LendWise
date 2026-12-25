const mongoose = require('mongoose');
const crypto = require('crypto');
const { getOtpSecret, safeEqualHex } = require('../config/security');

const DEFAULT_RESET_TTL_MINUTES = 15;
const RESET_COOLDOWN_MS = 30 * 1000;

const passwordResetTokenSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    tokenHash: {
        type: String,
        required: true,
        unique: true
    },
    expiresAt: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
});

passwordResetTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
passwordResetTokenSchema.index({ userId: 1 });

/**
 * Deterministic HMAC-SHA256 hash using server-side secret (never stores raw token).
 */
const hashResetToken = (rawToken) => {
    return crypto.createHmac('sha256', getOtpSecret()).update(String(rawToken)).digest('hex');
};

/**
 * Issue a new short-lived, single-use password reset token.
 * Invalidates any prior outstanding reset tokens for the same user.
 * Enforces a silent per-account cooldown to prevent email flooding without exposing account state.
 */
passwordResetTokenSchema.statics.createToken = async function ({ userId, ttlMinutes = DEFAULT_RESET_TTL_MINUTES, respectCooldown = true }) {
    if (respectCooldown) {
        const recent = await this.findOne({ userId }).sort({ createdAt: -1 }).lean();
        if (recent && recent.createdAt) {
            const elapsed = Date.now() - new Date(recent.createdAt).getTime();
            if (elapsed < RESET_COOLDOWN_MS && new Date() < new Date(recent.expiresAt)) {
                return { throttled: true, rawToken: null, expiresAt: null };
            }
        }
    }

    // Invalidate any previous outstanding reset tokens for this user
    await this.deleteMany({ userId });

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

    await this.create({
        userId,
        tokenHash,
        expiresAt
    });

    return { throttled: false, rawToken, expiresAt, ttlMinutes };
};

/**
 * Atomically consume a single-use password reset token.
 * Uses findOneAndDelete so concurrent requests cannot both succeed — even on standalone MongoDB.
 */
passwordResetTokenSchema.statics.consumeToken = async function (rawToken) {
    if (!rawToken || typeof rawToken !== 'string' || rawToken.trim().length < 32) {
        const err = new Error('This password reset link is invalid or has already been used.');
        err.statusCode = 400;
        err.code = 'INVALID_RESET_TOKEN';
        throw err;
    }

    const expectedHash = hashResetToken(rawToken.trim());
    const record = await this.findOneAndDelete({ tokenHash: expectedHash });

    if (!record || !safeEqualHex(record.tokenHash, expectedHash)) {
        const err = new Error('This password reset link is invalid or has already been used.');
        err.statusCode = 400;
        err.code = 'INVALID_RESET_TOKEN';
        throw err;
    }

    if (new Date() > record.expiresAt) {
        const err = new Error('This password reset link has expired. Please request a new one.');
        err.statusCode = 400;
        err.code = 'EXPIRED_RESET_TOKEN';
        throw err;
    }

    return record;
};

module.exports = mongoose.model('PasswordResetToken', passwordResetTokenSchema);
module.exports.hashResetToken = hashResetToken;
module.exports.DEFAULT_RESET_TTL_MINUTES = DEFAULT_RESET_TTL_MINUTES;

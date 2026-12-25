const mongoose = require('mongoose');
const crypto = require('crypto');
const { getOtpSecret, safeEqualHex } = require('../config/security');

const borrowerInviteSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    invitedBy: {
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

borrowerInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
borrowerInviteSchema.index({ userId: 1 });

const hashInviteToken = (rawToken) => {
    return crypto.createHmac('sha256', getOtpSecret()).update(String(rawToken)).digest('hex');
};

/**
 * Create a single-use, hashed invitation token expiring in 24 hours.
 * Replaces any prior pending invite for the same borrower user.
 */
borrowerInviteSchema.statics.createInvite = async function ({ userId, invitedBy, ttlHours = 24 }) {
    await this.deleteMany({ userId });
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashInviteToken(rawToken);
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    await this.create({
        userId,
        invitedBy,
        tokenHash,
        expiresAt
    });

    return { rawToken, expiresAt };
};

/**
 * Atomically consume a single-use invitation token.
 * Throws 400 on missing/invalid/expired/replayed tokens.
 */
borrowerInviteSchema.statics.consumeInvite = async function (rawToken) {
    if (!rawToken || typeof rawToken !== 'string' || rawToken.trim().length < 32) {
        const err = new Error('Invalid activation token.');
        err.statusCode = 400;
        throw err;
    }

    const expectedHash = hashInviteToken(rawToken.trim());
    const invite = await this.findOneAndDelete({ tokenHash: expectedHash });

    if (!invite || !safeEqualHex(invite.tokenHash, expectedHash)) {
        const err = new Error('Activation token is invalid or has already been used.');
        err.statusCode = 400;
        throw err;
    }

    if (new Date() > invite.expiresAt) {
        const err = new Error('Activation token has expired. Please request a new invitation.');
        err.statusCode = 400;
        throw err;
    }

    return invite;
};

module.exports = mongoose.model('BorrowerInvite', borrowerInviteSchema);

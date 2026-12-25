const mongoose = require('mongoose');
const crypto = require('crypto');
const { getOtpSecret, safeEqualHex } = require('../config/security');

const otpSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        index: true
    },
    otpHash: {
        type: String,
        required: true
    },
    purpose: {
        type: String,
        enum: ['google_signup', 'email_verification', 'password_reset', 'borrower_invite'],
        default: 'google_signup'
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    attempts: {
        type: Number,
        default: 0
    },
    lastSentAt: {
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date,
        required: true
    }
}, {
    timestamps: true
});

// TTL index to automatically delete expired documents
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// Unique compound index per email + purpose to prevent concurrent upsert races
otpSchema.index({ email: 1, purpose: 1 }, { unique: true });

/**
 * Generate HMAC hash of OTP for safe storage (no hardcoded fallback secret)
 */
const hashOtp = (otp) => {
    return crypto.createHmac('sha256', getOtpSecret()).update(String(otp)).digest('hex');
};

/**
 * Create or replace an OTP record for an email and purpose.
 * Enforces a 30-second cooldown between generation requests to prevent flooding.
 */
otpSchema.statics.generateAndSaveOtp = async function ({ email, purpose = 'google_signup', metadata = {} }) {
    const cleanEmail = email.trim().toLowerCase();

    // Check existing OTP for cooldown
    const existing = await this.findOne({ email: cleanEmail, purpose });
    if (existing && existing.lastSentAt) {
        const elapsedMs = Date.now() - new Date(existing.lastSentAt).getTime();
        const cooldownMs = 30 * 1000; // 30 seconds
        if (elapsedMs < cooldownMs) {
            const waitSeconds = Math.ceil((cooldownMs - elapsedMs) / 1000);
            const err = new Error(`Please wait ${waitSeconds}s before requesting a new verification code.`);
            err.statusCode = 429;
            throw err;
        }
    }

    // Generate cryptographically secure 6-digit numeric code
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes TTL

    // Update existing or create new
    await this.findOneAndUpdate(
        { email: cleanEmail, purpose },
        {
            email: cleanEmail,
            otpHash,
            purpose,
            metadata,
            attempts: 0,
            lastSentAt: new Date(),
            expiresAt
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    return otp;
};

/**
 * Verify provided OTP against stored hash.
 * Checks expiration and limits incorrect attempts to 5.
 */
otpSchema.statics.verifyOtp = async function ({ email, otp, purpose = 'google_signup' }) {
    const cleanEmail = email.trim().toLowerCase();
    const record = await this.findOne({ email: cleanEmail, purpose });

    if (!record) {
        const err = new Error('No active verification session found or code expired. Please request a new code.');
        err.statusCode = 400;
        throw err;
    }

    if (new Date() > record.expiresAt) {
        await this.deleteOne({ _id: record._id });
        const err = new Error('Verification code has expired. Please request a new code.');
        err.statusCode = 400;
        throw err;
    }

    if (record.attempts >= 5) {
        await this.deleteOne({ _id: record._id });
        const err = new Error('Too many failed attempts. For security, please request a new verification code.');
        err.statusCode = 429;
        throw err;
    }

    const expectedHash = hashOtp(String(otp).trim());
    if (!safeEqualHex(record.otpHash, expectedHash)) {
        record.attempts += 1;
        if (record.attempts >= 5) {
            await this.deleteOne({ _id: record._id });
            const err = new Error('Too many failed attempts. For security, please request a new verification code.');
            err.statusCode = 429;
            throw err;
        }
        await record.save();
        const remaining = 5 - record.attempts;
        const err = new Error(`Invalid verification code. ${remaining} attempts remaining.`);
        err.statusCode = 400;
        throw err;
    }

    // Successfully verified -> delete OTP to prevent replay
    const savedMetadata = record.metadata || {};
    await this.deleteOne({ _id: record._id });

    return savedMetadata;
};

module.exports = mongoose.model('Otp', otpSchema);

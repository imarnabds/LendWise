const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        default: ''
    },
    phone: {
        type: String,
        // Not required for Google-auth users (they may not have a phone)
        required: function () { return this.authProvider !== 'google'; },
        trim: true,
        default: ''
    },
    password: {
        type: String,
        // Only required for password-based signups; invited borrowers set it during activation
        required: function () { return this.authProvider === 'password'; },
        minlength: [8, 'Password must be at least 8 characters long.'],
        select: false // Password hash is never returned in default queries
    },
    address: {
        type: String,
        default: ''
    },
    role: {
        type: String,
        enum: ['LENDER', 'BORROWER'],
        required: true
    },
    isVerified: {
        type: Boolean,
        default: true
    },
    emailNotifications: {
        type: Boolean,
        default: true
    },
    // ── Auth Provider Fields ────────────────────────────────
    authProvider: {
        type: String,
        enum: ['password', 'phone', 'google', 'invite'],
        default: 'password'
    },
    firebaseUid: {
        type: String,
        trim: true,
        default: ''
    },
    countryCode: {
        type: String,
        default: '+91'
    },
    photoURL: {
        type: String,
        default: ''
    },
    // Server-side JWT session version (incremented on password change/reset to revoke prior tokens).
    // Never exposed in public API responses via formatUser().
    tokenVersion: {
        type: Number,
        default: 0,
        min: 0,
        validate: {
            validator: Number.isInteger,
            message: 'tokenVersion must be a non-negative integer.'
        }
    }
}, {
    timestamps: true
});

// MongoDB-compatible unique partial indexes (NOTE: $ne is unsupported in partialFilterExpression;
// use { $type: 'string', $gt: '' } so empty strings are excluded cleanly).
userSchema.index(
    { phone: 1 },
    { unique: true, partialFilterExpression: { phone: { $type: 'string', $gt: '' } } }
);
userSchema.index(
    { email: 1 },
    { unique: true, partialFilterExpression: { email: { $type: 'string', $gt: '' } } }
);
userSchema.index(
    { firebaseUid: 1 },
    { unique: true, partialFilterExpression: { firebaseUid: { $type: 'string', $gt: '' } } }
);

// Convert role to uppercase before validation
userSchema.pre('validate', function () {
    if (this.isModified('role') && this.role) {
        this.role = this.role.toUpperCase();
    }
});

// Hash password asynchronously before saving (non-blocking event loop; preserves $2* hash compatibility)
userSchema.pre('save', async function () {
    if (!this.password || !this.isModified('password')) return;
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Compare password asynchronously (non-blocking event loop)
userSchema.methods.comparePassword = async function (candidatePassword) {
    if (!this.password) return false;
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

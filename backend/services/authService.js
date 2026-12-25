const EventEmitter = require('events');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Otp = require('../models/Otp');
const BorrowerInvite = require('../models/BorrowerInvite');
const PasswordResetToken = require('../models/PasswordResetToken');
const emailService = require('./emailService');
const admin = require('../config/firebase');
const logger = require('../utils/logger');
const { getJwtSecret } = require('../config/security');

const authEvents = new EventEmitter();

const normalizeTokenVersion = (value) => {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
};

/**
 * Normalize Indian/10-digit phone numbers consistently.
 */
const normalizePhone = (phone) => {
    const digits = String(phone || '').replace(/\D/g, '');
    return digits.length >= 10 ? digits.slice(-10) : digits;
};

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

/**
 * Standardized JWT Token Generator.
 * Uses sub claim for user identity and embeds canonical role.
 * Never falls back to hardcoded secrets.
 */
const generateToken = (user) => {
    return jwt.sign(
        {
            sub: user._id.toString(),
            role: user.role,
            tokenVersion: normalizeTokenVersion(user.tokenVersion)
        },
        getJwtSecret(),
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

/**
 * Register a new User account.
 */
const signup = async ({ name, phone, email, password, address, role }) => {
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
        const err = new Error('Name is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!phone || typeof phone !== 'string' || phone.trim().length === 0) {
        const err = new Error('Phone number is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
        const err = new Error('Password must be at least 8 characters long.');
        err.statusCode = 400;
        throw err;
    }
    if (!role || typeof role !== 'string') {
        const err = new Error('Role is required.');
        err.statusCode = 400;
        throw err;
    }

    const normalizedRole = role.toUpperCase();
    if (!['LENDER', 'BORROWER'].includes(normalizedRole)) {
        const err = new Error('Invalid role. Role must be LENDER or BORROWER.');
        err.statusCode = 400;
        throw err;
    }

    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone || normalizedPhone.length < 10) {
        const err = new Error('Please provide a valid 10-digit phone number.');
        err.statusCode = 400;
        throw err;
    }

    // Duplicate check for phone
    const existingPhone = await User.findOne({ phone: normalizedPhone });
    if (existingPhone) {
        const err = new Error('User with this phone number already exists.');
        err.statusCode = 409;
        throw err;
    }

    // Duplicate check for email if provided
    const normalizedEmail = email ? normalizeEmail(email) : '';
    if (normalizedEmail.length > 0) {
        const existingEmail = await User.findOne({ email: normalizedEmail });
        if (existingEmail) {
            const err = new Error('User with this email address already exists.');
            err.statusCode = 409;
            throw err;
        }
    }

    const user = new User({
        name: name.trim(),
        phone: normalizedPhone,
        email: normalizedEmail,
        password,
        address: address ? address.trim() : '',
        role: normalizedRole
    });

    await user.save();
    logger.info(`SIGNUP_SUCCESS: User ${user._id} registered as ${user.role}`);

    const token = generateToken(user);
    return { user, token };
};

/**
 * Lender-initiated secure borrower onboarding (no predictable passwords).
 * Creates an unactivated BORROWER account with authProvider='invite' and issues
 * a single-use, hashed 24-hour activation token.
 */
const inviteBorrower = async (actor, { name, phone, email, address }) => {
    if (!actor || (actor.role || '').toUpperCase() !== 'LENDER') {
        const err = new Error('Access denied. Only lenders can invite borrowers.');
        err.statusCode = 403;
        throw err;
    }
    if (!name || typeof name !== 'string' || !name.trim()) {
        const err = new Error('Borrower full name is required.');
        err.statusCode = 400;
        throw err;
    }
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone || normalizedPhone.length !== 10) {
        const err = new Error('A valid 10-digit borrower phone number is required.');
        err.statusCode = 400;
        throw err;
    }
    const normalizedEmail = email ? normalizeEmail(email) : '';

    let user = await User.findOne({ phone: normalizedPhone });
    let isExisting = false;

    if (user) {
        if (user.role !== 'BORROWER') {
            const err = new Error('A non-borrower account is already registered with this phone number.');
            err.statusCode = 409;
            throw err;
        }
        isExisting = true;
        // Do not overwrite an already activated user's account
        if (user.isVerified && user.authProvider !== 'invite') {
            return {
                user,
                alreadyRegistered: true,
                invited: false,
                message: 'Borrower already has an active IRA account.'
            };
        }
    } else {
        if (normalizedEmail) {
            const existingEmail = await User.findOne({ email: normalizedEmail });
            if (existingEmail) {
                const err = new Error('User with this email address already exists.');
                err.statusCode = 409;
                throw err;
            }
        }

        user = new User({
            name: name.trim(),
            phone: normalizedPhone,
            email: normalizedEmail,
            address: address ? address.trim() : '',
            role: 'BORROWER',
            authProvider: 'invite',
            isVerified: false
        });
        await user.save();
    }

    const { rawToken, expiresAt } = await BorrowerInvite.createInvite({
        userId: user._id,
        invitedBy: actor.id || actor._id,
        ttlHours: 24
    });

    const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
    const inviteUrl = `${frontendUrl}/activate-account?token=${rawToken}`;

    let emailDispatched = false;
    if (normalizedEmail) {
        const mailRes = await emailService.sendBorrowerInviteEmail({
            to: normalizedEmail,
            name: user.name,
            inviteUrl,
            expiresHours: 24
        });
        emailDispatched = !!mailRes.success;
    }

    logger.info(`BORROWER_INVITE_CREATED: Lender ${actor.id || actor._id} invited Borrower ${user._id} (existing=${isExisting})`);

    return {
        user,
        alreadyRegistered: false,
        invited: true,
        expiresAt,
        emailDispatched,
        // Returned solely to the inviting lender so phone-only borrowers can receive the one-time link
        // Raw token is NEVER persisted in DB (only HMAC hash is stored) and NEVER logged.
        activationToken: rawToken,
        invitePath: `/activate-account?token=${rawToken}`,
        message: emailDispatched
            ? 'Borrower account created and activation invitation sent via email.'
            : 'Borrower account created. Share the one-time activation link with the borrower so they can set their own password.'
    };
};

/**
 * Activate an invited borrower account using the single-use token and user-chosen password.
 */
const activateBorrowerAccount = async ({ token, password }) => {
    if (!token || typeof token !== 'string') {
        const err = new Error('Activation token is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
        const err = new Error('Password must be at least 8 characters long.');
        err.statusCode = 400;
        throw err;
    }

    const invite = await BorrowerInvite.consumeInvite(token);
    const user = await User.findById(invite.userId);
    if (!user) {
        const err = new Error('Associated account not found.');
        err.statusCode = 404;
        throw err;
    }

    user.password = password;
    user.authProvider = 'password';
    user.isVerified = true;
    await user.save();

    logger.info(`BORROWER_ACTIVATED: User ${user._id} activated account via one-time token`);

    return {
        user,
        token: generateToken(user)
    };
};

/**
 * Authenticate User credentials and issue JWT.
 */
const login = async ({ mobileOrEmail, password }) => {
    if (!mobileOrEmail || !password) {
        const err = new Error('Mobile/Email and password are required.');
        err.statusCode = 400;
        throw err;
    }

    const cleanInput = String(mobileOrEmail).trim();
    const cleanPhone = normalizePhone(cleanInput);
    const orClauses = [{ email: normalizeEmail(cleanInput) }];
    if (cleanPhone.length >= 10) {
        orClauses.push({ phone: cleanPhone });
    }
    if (cleanInput) {
        orClauses.push({ phone: cleanInput });
    }

    const user = await User.findOne({ $or: orClauses }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
        logger.warn('LOGIN_FAILURE: Invalid credentials attempt');
        const err = new Error('Invalid credentials.');
        err.statusCode = 401;
        throw err;
    }

    if (!user.isVerified) {
        const err = new Error('Please verify or activate your account first.');
        err.statusCode = 401;
        throw err;
    }

    logger.info(`LOGIN_SUCCESS: User ${user._id} (${user.role}) logged in`);
    const token = generateToken(user);
    return { user, token };
};

/**
 * Get User profile by ID (excludes password).
 */
const getProfile = async (userId) => {
    const user = await User.findById(userId).select('-password');
    if (!user) {
        const err = new Error('User profile not found.');
        err.statusCode = 404;
        throw err;
    }
    return user;
};

/**
 * Update User profile using an explicit allowlist.
 * Enforces uniqueness on phone/email and returns 409 Conflict on collision.
 * Explicitly rejects mutating identity/security/role properties.
 */
const updateProfile = async (userId, body) => {
    const user = await User.findById(userId);
    if (!user) {
        const err = new Error('User profile not found.');
        err.statusCode = 404;
        throw err;
    }

    if (typeof body.email === 'string') {
        const nextEmail = normalizeEmail(body.email);
        if (nextEmail && nextEmail !== user.email) {
            const existingEmail = await User.findOne({ email: nextEmail, _id: { $ne: user._id } });
            if (existingEmail) {
                const err = new Error('User with this email address already exists.');
                err.statusCode = 409;
                throw err;
            }
            user.email = nextEmail;
        } else if (nextEmail === '') {
            user.email = '';
        }
    }

    if (typeof body.phone === 'string') {
        const nextPhone = normalizePhone(body.phone);
        if (nextPhone && nextPhone !== user.phone) {
            if (nextPhone.length < 10) {
                const err = new Error('Please provide a valid 10-digit phone number.');
                err.statusCode = 400;
                throw err;
            }
            const existingPhone = await User.findOne({ phone: nextPhone, _id: { $ne: user._id } });
            if (existingPhone) {
                const err = new Error('User with this phone number already exists.');
                err.statusCode = 409;
                throw err;
            }
            user.phone = nextPhone;
        }
    }

    if (typeof body.name === 'string' && body.name.trim().length > 0) {
        user.name = body.name.trim();
    }
    if (typeof body.address === 'string') {
        user.address = body.address.trim();
    }
    if (typeof body.emailNotifications === 'boolean') {
        user.emailNotifications = body.emailNotifications;
    }

    await user.save();
    logger.info(`PROFILE_UPDATE: User ${userId} updated profile`);
    return user;
};

/**
 * Securely change User password.
 */
const changePassword = async (userId, { currentPassword, newPassword }) => {
    if (!currentPassword || !newPassword) {
        const err = new Error('Current and new passwords are required.');
        err.statusCode = 400;
        throw err;
    }
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
        const err = new Error('New password must be at least 8 characters long.');
        err.statusCode = 400;
        throw err;
    }

    const user = await User.findById(userId).select('+password');
    if (!user) {
        const err = new Error('User not found.');
        err.statusCode = 404;
        throw err;
    }

    if (!(await user.comparePassword(currentPassword))) {
        logger.warn(`AUTH_ERROR: Password change failed for User ${userId} (incorrect current password)`);
        const err = new Error('Current password is incorrect.');
        err.statusCode = 400;
        throw err;
    }

    user.password = newPassword;
    user.tokenVersion = normalizeTokenVersion(user.tokenVersion) + 1;
    await user.save();
    authEvents.emit('session:revoked', { userId: user._id.toString(), reason: 'password_change' });
    logger.info(`PASSWORD_CHANGE: User ${userId} updated password and revoked prior sessions`);
};

/**
 * Firebase Phone Auth.
 */
const firebasePhoneAuth = async ({ idToken, role, name, countryCode }) => {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const phoneNumber = decodedToken.phone_number;
    if (!phoneNumber) throw new Error('No phone number found in Firebase token.');

    const normalizedPhone = normalizePhone(phoneNumber);
    const firebaseUid = decodedToken.uid;

    let user = await User.findOne({
        $or: [
            { phone: normalizedPhone },
            { phone: phoneNumber },
            { firebaseUid }
        ]
    });

    if (user) {
        if (!user.firebaseUid) {
            user.firebaseUid = firebaseUid;
            user.authProvider = user.authProvider || 'phone';
            await user.save();
        }
        return { user, token: generateToken(user), isNewUser: false };
    }

    if (!role || !['LENDER', 'BORROWER'].includes(role.toUpperCase())) {
        return { isNewUser: true, needsRole: true };
    }

    user = new User({
        name: name || `User ${normalizedPhone.slice(-4)}`,
        phone: normalizedPhone,
        countryCode: countryCode || '+91',
        authProvider: 'phone',
        firebaseUid,
        role: role.toUpperCase(),
        isVerified: true
    });

    await user.save();
    return { user, token: generateToken(user), isNewUser: true };
};

/**
 * Firebase Google Auth.
 */
const firebaseGoogleAuth = async ({ idToken, role }) => {
    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const email = decodedToken.email;
    if (!email) throw new Error('No email found in Firebase token.');

    const normalizedEmail = normalizeEmail(email);
    const firebaseUid = decodedToken.uid;
    const displayName = decodedToken.name || normalizedEmail.split('@')[0];
    const photoURL = decodedToken.picture || '';

    let user = await User.findOne({
        $or: [
            { email: normalizedEmail },
            { firebaseUid }
        ]
    });

    if (user && user.isVerified) {
        let needsSave = false;
        if (!user.firebaseUid) { user.firebaseUid = firebaseUid; needsSave = true; }
        if (photoURL && user.photoURL !== photoURL) { user.photoURL = photoURL; needsSave = true; }
        if (displayName && user.name.startsWith('User ')) { user.name = displayName; needsSave = true; }
        if (needsSave) await user.save();
        return { user, token: generateToken(user), isNewUser: false };
    }

    if (!role || !['LENDER', 'BORROWER'].includes(role.toUpperCase())) {
        return { isNewUser: true, needsRole: true, googleProfile: { name: displayName, email: normalizedEmail, photoURL } };
    }

    const normalizedRole = role.toUpperCase();
    const otp = await Otp.generateAndSaveOtp({
        email: normalizedEmail,
        purpose: 'google_signup',
        metadata: {
            name: displayName,
            email: normalizedEmail,
            photoURL,
            firebaseUid,
            role: normalizedRole
        }
    });

    const mailRes = await emailService.sendVerificationOtpEmail({
        to: normalizedEmail,
        name: displayName,
        otp
    });

    if (!mailRes || mailRes.success === false) {
        const err = new Error('Unable to send verification email at this time. Please try again shortly.');
        err.statusCode = 502;
        throw err;
    }

    return {
        isNewUser: true,
        requiresOtp: true,
        email: normalizedEmail,
        role: normalizedRole,
        googleProfile: { name: displayName, email: normalizedEmail, photoURL },
        message: `A 6-digit verification code has been sent to ${normalizedEmail}.`
    };
};

/**
 * Verify Google signup email OTP and activate user account.
 */
const firebaseGoogleVerifyOtp = async ({ idToken, role, otp }) => {
    if (!idToken) {
        const err = new Error('Firebase ID token is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!otp || String(otp).trim().length !== 6) {
        const err = new Error('A valid 6-digit verification code is required.');
        err.statusCode = 400;
        throw err;
    }

    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const email = decodedToken.email;
    if (!email) {
        const err = new Error('No email found in Firebase token.');
        err.statusCode = 400;
        throw err;
    }

    const normalizedEmail = normalizeEmail(email);
    const metadata = await Otp.verifyOtp({
        email: normalizedEmail,
        otp: String(otp).trim(),
        purpose: 'google_signup'
    });

    const targetRole = (metadata.role || role || '').toUpperCase();
    if (!['LENDER', 'BORROWER'].includes(targetRole)) {
        const err = new Error('Invalid or missing role. Role must be LENDER or BORROWER.');
        err.statusCode = 400;
        throw err;
    }

    const firebaseUid = decodedToken.uid;
    const displayName = metadata.name || decodedToken.name || normalizedEmail.split('@')[0];
    const photoURL = metadata.photoURL || decodedToken.picture || '';

    let user = await User.findOne({
        $or: [
            { email: normalizedEmail },
            { firebaseUid }
        ]
    });

    if (user) {
        user.isVerified = true;
        if (!user.firebaseUid) user.firebaseUid = firebaseUid;
        if (photoURL && !user.photoURL) user.photoURL = photoURL;
        await user.save();
        logger.info(`GOOGLE_VERIFY_SUCCESS: Existing user ${user._id} verified with Google OTP`);
        return { user, token: generateToken(user), isNewUser: false };
    }

    user = new User({
        name: displayName,
        email: normalizedEmail,
        photoURL,
        authProvider: 'google',
        firebaseUid,
        role: targetRole,
        isVerified: true
    });

    await user.save();
    logger.info(`GOOGLE_SIGNUP_SUCCESS: New user ${user._id} registered as ${user.role}`);

    return { user, token: generateToken(user), isNewUser: true };
};

/**
 * Resend Google signup email OTP.
 */
const firebaseGoogleResendOtp = async ({ idToken, role }) => {
    if (!idToken) {
        const err = new Error('Firebase ID token is required.');
        err.statusCode = 400;
        throw err;
    }

    const decodedToken = await admin.auth().verifyIdToken(idToken);
    const email = decodedToken.email;
    if (!email) {
        const err = new Error('No email found in Firebase token.');
        err.statusCode = 400;
        throw err;
    }

    const normalizedEmail = normalizeEmail(email);
    const displayName = decodedToken.name || normalizedEmail.split('@')[0];
    const photoURL = decodedToken.picture || '';
    const firebaseUid = decodedToken.uid;

    const existingOtp = await Otp.findOne({ email: normalizedEmail, purpose: 'google_signup' });
    const preservedRole = role ? role.toUpperCase() : existingOtp?.metadata?.role;

    const otp = await Otp.generateAndSaveOtp({
        email: normalizedEmail,
        purpose: 'google_signup',
        metadata: {
            name: displayName,
            email: normalizedEmail,
            photoURL,
            firebaseUid,
            role: preservedRole
        }
    });

    const mailRes = await emailService.sendVerificationOtpEmail({
        to: normalizedEmail,
        name: displayName,
        otp
    });

    if (!mailRes || mailRes.success === false) {
        const err = new Error('Unable to deliver verification email at this time. Please try again shortly.');
        err.statusCode = 502;
        throw err;
    }

    return {
        success: true,
        message: `A new verification code has been sent to ${normalizedEmail}.`
    };
};

const FORGOT_PASSWORD_PUBLIC_MESSAGE = 'If an account exists for this email, password reset instructions will be sent.';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Safely construct a reset URL using configurable FRONTEND_URL without exposing internal IDs.
 */
const buildPasswordResetUrl = (rawToken) => {
    const baseUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').trim();
    const url = new URL('/reset-password', baseUrl);
    url.searchParams.set('token', rawToken);
    return url.toString();
};

/**
 * Request a self-service password reset email (enumeration-safe).
 * Always returns the same public response regardless of account existence, role, cooldown, or SMTP status.
 */
const requestPasswordReset = async ({ email }) => {
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
        const err = new Error('Please enter a valid email address.');
        err.statusCode = 400;
        throw err;
    }

    const normalizedEmail = normalizeEmail(email);
    const user = await User.findOne({ email: normalizedEmail });

    if (user && user.email) {
        try {
            const ttlMinutes = PasswordResetToken.DEFAULT_RESET_TTL_MINUTES || 15;
            const issued = await PasswordResetToken.createToken({
                userId: user._id,
                ttlMinutes
            });

            if (!issued.throttled && issued.rawToken) {
                const resetUrl = buildPasswordResetUrl(issued.rawToken);
                const mailRes = await emailService.sendPasswordResetEmail({
                    to: normalizedEmail,
                    name: user.name,
                    resetUrl,
                    expiresMinutes: ttlMinutes
                });

                if (!mailRes || mailRes.success === false) {
                    // Never leak SMTP failure to caller (prevents account/infrastructure enumeration)
                    logger.error(`PASSWORD_RESET_EMAIL_FAILED: Delivery failed for user ${user._id}`);
                }
            }
        } catch (err) {
            logger.error(`PASSWORD_RESET_REQUEST_ERROR: ${err.message}`);
        }
    }

    return { message: FORGOT_PASSWORD_PUBLIC_MESSAGE };
};

/**
 * Complete self-service password reset using a single-use, hashed reset token.
 * Validates password policy BEFORE atomically consuming the token so typos do not burn valid links.
 *
 * NOTE (Session Invalidation Limitation):
 * Existing IRA auth uses stateless JWTs without a server-side tokenVersion/denylist.
 * Resetting the password immediately invalidates the OLD PASSWORD credentials; previously issued
 * stateless JWTs remain valid until their exp claim unless a dedicated revocation layer is added.
 */
const resetPassword = async ({ token, newPassword }) => {
    if (!token || typeof token !== 'string' || token.trim().length === 0) {
        const err = new Error('Reset token is required.');
        err.statusCode = 400;
        throw err;
    }
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 8) {
        const err = new Error('New password must be at least 8 characters long.');
        err.statusCode = 400;
        throw err;
    }

    const resetRecord = await PasswordResetToken.consumeToken(token);
    const user = await User.findById(resetRecord.userId);
    if (!user) {
        const err = new Error('This password reset link is invalid or has already been used.');
        err.statusCode = 400;
        throw err;
    }

    user.password = newPassword;
    user.tokenVersion = normalizeTokenVersion(user.tokenVersion) + 1;
    await user.save();

    // Defense-in-depth: clear any other residual reset tokens for this user
    await PasswordResetToken.deleteMany({ userId: user._id });

    authEvents.emit('session:revoked', { userId: user._id.toString(), reason: 'password_reset' });
    logger.info(`PASSWORD_RESET_SUCCESS: User ${user._id} reset password and revoked prior sessions`);

    return {
        message: 'Your password has been reset successfully. You can now log in with your new password.'
    };
};

module.exports = {
    authEvents,
    normalizeTokenVersion,
    normalizePhone,
    normalizeEmail,
    generateToken,
    signup,
    inviteBorrower,
    activateBorrowerAccount,
    login,
    getProfile,
    updateProfile,
    changePassword,
    requestPasswordReset,
    resetPassword,
    buildPasswordResetUrl,
    FORGOT_PASSWORD_PUBLIC_MESSAGE,
    firebasePhoneAuth,
    firebaseGoogleAuth,
    firebaseGoogleVerifyOtp,
    firebaseGoogleResendOtp
};

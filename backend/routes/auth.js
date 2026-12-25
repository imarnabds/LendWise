const express = require('express');
const auth = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const {
    authLimiter,
    loginIpLimiter,
    loginAccountLimiter,
    passwordResetRequestLimiter,
    passwordResetConfirmLimiter
} = require('../middleware/rateLimiter');
const authController = require('../controllers/authController');

const router = express.Router();

router.post('/signup', authLimiter, authController.signup);
router.post('/login', loginIpLimiter, loginAccountLimiter, authController.login);
router.post('/invite-borrower', auth, requireRole('LENDER'), authController.inviteBorrower);
router.post('/activate-borrower', authLimiter, authController.activateBorrowerAccount);
router.post('/forgot-password', passwordResetRequestLimiter, authController.forgotPassword);
router.post('/reset-password', passwordResetConfirmLimiter, authController.resetPassword);
router.get('/me', auth, authController.getProfile);
router.put('/profile', auth, authController.updateProfile);
router.put('/password', auth, authController.changePassword);

router.post('/firebase-phone', authLimiter, authController.firebasePhoneAuth);
router.post('/firebase-google', authLimiter, authController.firebaseGoogleAuth);
router.post('/firebase-google/verify-otp', authLimiter, authController.firebaseGoogleVerifyOtp);
router.post('/firebase-google/resend-otp', authLimiter, authController.firebaseGoogleResendOtp);

module.exports = router;

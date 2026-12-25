const nodemailer = require('nodemailer');
const logger = require('../utils/logger');

let transporter = null;

/**
 * Initialize nodemailer transporter based on environment configuration.
 * Supports SMTP (Host/Port/User/Pass) and popular email services (Gmail, etc.).
 */
const getTransporter = () => {
    if (transporter) return transporter;

    const host = process.env.SMTP_HOST;
    const user = process.env.SMTP_USER || process.env.EMAIL_USER;
    const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
    const service = process.env.EMAIL_SERVICE;

    if (service && user && pass) {
        transporter = nodemailer.createTransport({
            service,
            auth: { user, pass }
        });
        logger.info(`Nodemailer configured with service: ${service}`);
    } else if (host && user && pass) {
        const port = parseInt(process.env.SMTP_PORT || '587', 10);
        const secure = process.env.SMTP_SECURE === 'true' || port === 465;
        transporter = nodemailer.createTransport({
            host,
            port,
            secure,
            auth: { user, pass }
        });
        logger.info(`Nodemailer configured with SMTP host: ${host}:${port}`);
    } else {
        logger.warn('SMTP credentials not configured — email delivery disabled.');
        transporter = null;
    }

    return transporter;
};

const escapeHtml = (str) => String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/**
 * Generate HTML template for IRA OTP verification email
 */
const buildOtpHtml = ({ name, otp }) => {
    const safeName = escapeHtml(name ? String(name).trim() : 'Valued User');
    const otpDigits = String(otp).split('').map(escapeHtml);

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>IRA Verification Code</title>
</head>
<body style="margin: 0; padding: 0; background-color: #040707; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #ffffff;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #040707; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #0b1112; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 24px; padding: 40px 32px; box-shadow: 0 20px 40px rgba(0,0,0,0.6);" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center" style="padding-bottom: 24px;">
              <div style="font-size: 28px; font-weight: 800; letter-spacing: 2px; color: #00ff88;">
                IRA
              </div>
              <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: rgba(255,255,255,0.4); margin-top: 4px;">
                Secure Microfinance Platform
              </div>
            </td>
          </tr>
          <tr>
            <td style="border-top: 1px solid rgba(255, 255, 255, 0.06); padding-top: 24px;"></td>
          </tr>
          <tr>
            <td style="padding-bottom: 16px;">
              <h1 style="font-size: 20px; font-weight: 700; margin: 0; color: #ffffff; text-align: center;">
                Verify Your Google Account
              </h1>
              <p style="font-size: 14px; line-height: 1.6; color: rgba(255, 255, 255, 0.7); margin-top: 12px; text-align: center;">
                Hello <strong style="color: #ffffff;">${safeName}</strong>, you're almost done setting up your IRA account. Use the 6-digit verification code below to complete your registration:
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 24px 0;">
              <table role="presentation" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
                <tr>
                  ${otpDigits.map(digit => `
                    <td style="padding: 0 4px;">
                      <div style="width: 44px; height: 54px; line-height: 54px; text-align: center; font-size: 28px; font-weight: 700; color: #00ff88; background-color: rgba(0, 255, 136, 0.08); border: 1.5px solid rgba(0, 255, 136, 0.3); border-radius: 12px; font-family: monospace;">
                        ${digit}
                      </div>
                    </td>
                  `).join('')}
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding-bottom: 24px;">
              <p style="margin: 0; font-size: 13px; color: rgba(255, 255, 255, 0.5);">
                This verification code is valid for <strong>10 minutes</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td style="background-color: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 12px; padding: 14px 18px;">
              <p style="margin: 0; font-size: 12px; line-height: 1.5; color: rgba(255, 255, 255, 0.5);">
                <strong>Security Tip:</strong> Never share this code with anyone. IRA staff will never ask for your verification code. If you did not initiate this registration, please disregard this email.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding-top: 32px; font-size: 11px; color: rgba(255, 255, 255, 0.3); line-height: 1.5;">
              &copy; ${new Date().getFullYear()} IRA. All rights reserved.<br>
              Peer-to-Peer Microfinance and Loan Management System.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
};

const maskEmail = (email) => {
    const clean = String(email || '').trim().toLowerCase();
    const parts = clean.split('@');
    if (parts.length !== 2) return '***';
    const local = parts[0];
    const maskedLocal = local.length <= 2 ? `${local[0] || '*'}*` : `${local.slice(0, 2)}***`;
    return `${maskedLocal}@${parts[1]}`;
};

const parseFromAddress = (raw) => {
    const str = String(raw || '').trim();
    const match = str.match(/^(.*?)<([^>]+)>$/);
    if (match) {
        const name = match[1].trim().replace(/^"|"$/g, '') || 'IRA';
        return { name, email: match[2].trim() };
    }
    return { name: 'IRA', email: str || 'no-reply@ira.app' };
};

/**
 * Send transactional email via Brevo HTTPS REST API (port 443).
 * Required on Render Free where outbound SMTP ports 25, 465, and 587 are blocked.
 * Uses native Node.js 24 fetch — zero new dependencies.
 * Never logs API keys, OTPs, reset URLs, or invite tokens. Fail-closed on errors.
 */
const sendViaBrevoHttpsApi = async ({ from, to, subject, text, html, label }) => {
    const apiKey = String(process.env.BREVO_API_KEY || '').trim();
    const apiUrl = process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email';
    const sender = parseFromAddress(from);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'api-key': apiKey,
                'Content-Type': 'application/json',
                Accept: 'application/json'
            },
            body: JSON.stringify({
                sender,
                to: [{ email: to }],
                subject,
                htmlContent: html,
                textContent: text
            }),
            signal: controller.signal
        });

        if (!response.ok) {
            // Never log raw response bodies that could echo sender/API metadata
            logger.error(`Brevo HTTPS API rejected ${label} for ${maskEmail(to)} (status=${response.status})`);
            return { success: false, error: `Failed to deliver ${label}.` };
        }

        let messageId = null;
        try {
            const data = await response.json();
            messageId = data?.messageId || null;
        } catch { /* non-JSON 202/204 tolerated */ }

        logger.info(`Brevo HTTPS API sent ${label} to ${maskEmail(to)}${messageId ? ` (messageId: ${messageId})` : ''}`);
        return { success: true, provider: 'brevo-https', ...(messageId && { messageId }) };
    } catch (err) {
        logger.error(`Brevo HTTPS API request failed for ${label} (${maskEmail(to)}): ${err.name || 'Error'}`);
        return { success: false, error: `Failed to deliver ${label}.` };
    } finally {
        clearTimeout(timer);
    }
};

const dispatchEmail = async ({ from, to, subject, text, html, label }) => {
    if (process.env.BREVO_API_KEY && process.env.BREVO_API_KEY.trim().length > 0) {
        return sendViaBrevoHttpsApi({ from, to, subject, text, html, label });
    }

    const mailClient = getTransporter();
    if (!mailClient) {
        if (process.env.NODE_ENV === 'production') {
            logger.error(`Email transport not configured: cannot send ${label} to ${maskEmail(to)}`);
            return { success: false, error: 'Email delivery service is not configured.' };
        }
        logger.info(`${label} simulated (email transport unset) for ${maskEmail(to)}`);
        return { success: true, simulated: true };
    }

    try {
        const info = await mailClient.sendMail({ from, to, subject, text, html });
        logger.info(`${label} sent to ${maskEmail(to)} (messageId: ${info.messageId})`);
        return { success: true, provider: 'smtp', messageId: info.messageId };
    } catch (err) {
        logger.error(`Failed to send ${label} to ${maskEmail(to)}: ${err.message}`);
        return { success: false, error: `Failed to deliver ${label}.` };
    }
};

/**
 * Send OTP verification code via email.
 * NEVER logs plaintext OTP codes. Never returns fake success on delivery failure.
 */
const sendVerificationOtpEmail = async ({ to, name, otp }) => {
    const cleanTo = String(to).trim().toLowerCase();
    const fromAddress = process.env.BREVO_FROM || process.env.SMTP_FROM || process.env.EMAIL_FROM || 'IRA Security <no-reply@ira.app>';
    const subject = 'Your IRA Verification Code';
    const html = buildOtpHtml({ name, otp });
    const text = `Your IRA verification code is: ${otp}\n\nThis code is valid for 10 minutes.\nIf you did not request this, please ignore this email.`;
    return dispatchEmail({ from: fromAddress, to: cleanTo, subject, text, html, label: 'verification email' });
};

/**
 * Send secure borrower onboarding invitation email.
 * NEVER logs raw activation tokens.
 */
const sendBorrowerInviteEmail = async ({ to, name, inviteUrl, expiresHours = 24 }) => {
    const cleanTo = String(to).trim().toLowerCase();
    const fromAddress = process.env.BREVO_FROM || process.env.SMTP_FROM || process.env.EMAIL_FROM || 'IRA Security <no-reply@ira.app>';
    const safeName = escapeHtml(name || 'Borrower');
    const safeUrl = escapeHtml(inviteUrl);
    const subject = 'Set up your IRA borrower account';
    const text = `Hello ${name || 'Borrower'},\n\nYou have been invited to IRA. Use this one-time link to set your password and activate your account (expires in ${expiresHours} hours):\n${inviteUrl}\n`;
    const html = `
      <div style="font-family: Arial, sans-serif; background:#040707; color:#fff; padding:24px; border-radius:12px;">
        <h2 style="color:#00ff88; margin:0 0 12px;">IRA — Activate Your Account</h2>
        <p>Hello <strong>${safeName}</strong>,</p>
        <p>A lender has invited you to view and track your loan on IRA. Click below to set your own password. This link expires in ${expiresHours} hours and can only be used once.</p>
        <p style="margin:20px 0;"><a href="${safeUrl}" style="background:#00ff88;color:#040707;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700;">Set Password &amp; Activate</a></p>
      </div>
    `;
    return dispatchEmail({ from: fromAddress, to: cleanTo, subject, text, html, label: 'invitation email' });
};

const resetTransporter = () => {
    transporter = null;
};

/**
 * Send secure self-service password reset email.
 * NEVER logs raw reset tokens or full reset URLs.
 * Never returns fake success on delivery failure.
 */
const sendPasswordResetEmail = async ({ to, name, resetUrl, expiresMinutes = 15 }) => {
    const cleanTo = String(to).trim().toLowerCase();
    const fromAddress = process.env.BREVO_FROM || process.env.SMTP_FROM || process.env.EMAIL_FROM || 'IRA Security <no-reply@ira.app>';
    const safeName = escapeHtml(name ? String(name).trim() : 'Valued User');
    const safeUrl = escapeHtml(resetUrl);
    const subject = 'Reset your IRA password';
    const text = [
        `Hello ${name ? String(name).trim() : 'Valued User'},`,
        '',
        'We received a request to reset the password for your IRA account.',
        `Use the one-time link below to set a new password (expires in ${expiresMinutes} minutes):`,
        resetUrl,
        '',
        'If you did not request a password reset, you can safely ignore this email. Your existing password will remain unchanged.'
    ].join('\n');

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reset Your IRA Password</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0B0D13; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #F5F6FA;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0B0D13; padding: 40px 10px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 520px; background-color: #171B27; border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 20px; padding: 36px 32px;" cellspacing="0" cellpadding="0">
          <tr>
            <td align="center" style="padding-bottom: 20px;">
              <div style="font-size: 28px; font-weight: 800; letter-spacing: 2px; color: #2FE0B0;">IRA</div>
              <div style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #818A9B; margin-top: 4px;">
                Smart &amp; Secure Lending Platform
              </div>
            </td>
          </tr>
          <tr>
            <td style="border-top: 1px solid rgba(255, 255, 255, 0.07); padding-top: 24px;">
              <h1 style="font-size: 20px; font-weight: 700; margin: 0 0 12px; color: #F5F6FA; text-align: center;">
                Reset Your Password
              </h1>
              <p style="font-size: 14px; line-height: 1.6; color: #B0B7C5; margin: 0 0 24px; text-align: center;">
                Hello <strong style="color: #F5F6FA;">${safeName}</strong>, we received a request to reset your IRA password. Click the button below to choose a new password.
              </p>
              <div style="text-align: center; margin: 28px 0;">
                <a href="${safeUrl}" style="display: inline-block; background-color: #2FE0B0; color: #06211B; padding: 13px 28px; border-radius: 12px; font-size: 14px; font-weight: 700; text-decoration: none;">
                  Reset Password
                </a>
              </div>
              <p style="font-size: 13px; color: #818A9B; text-align: center; margin: 0 0 20px;">
                This one-time link expires in <strong style="color: #F5F6FA;">${expiresMinutes} minutes</strong>.
              </p>
              <div style="background-color: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.07); border-radius: 12px; padding: 14px 16px;">
                <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #B0B7C5;">
                  <strong>Didn&apos;t request this?</strong> If you did not request a password reset, please ignore this email. Your password will remain unchanged and this link will expire automatically.
                </p>
              </div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding-top: 28px; font-size: 11px; color: #60697A; line-height: 1.5;">
              &copy; ${new Date().getFullYear()} IRA. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

    return dispatchEmail({ from: fromAddress, to: cleanTo, subject, text, html, label: 'password reset email' });
};

module.exports = {
    sendVerificationOtpEmail,
    sendBorrowerInviteEmail,
    sendPasswordResetEmail,
    resetTransporter,
    buildOtpHtml,
    parseFromAddress
};

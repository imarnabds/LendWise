import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiResetPassword } from '../../api';
import { useToast } from '../../context/ToastContext';

export const ResetPassword: React.FC = () => {
    const { t } = useTranslation();
    const { success, error } = useToast();
    const [searchParams] = useSearchParams();

    // Hold token strictly in component memory — never in localStorage/sessionStorage/logs.
    const tokenRef = useRef<string>(searchParams.get('token') || '');
    const [hasToken, setHasToken] = useState<boolean>(Boolean(tokenRef.current));

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [tokenError, setTokenError] = useState<string | null>(null);
    const [resetComplete, setResetComplete] = useState(false);

    useEffect(() => {
        // Immediately strip the raw reset token from the browser URL bar to reduce leakage via Referer/history.
        if (window.location.search.includes('token=')) {
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);

        const activeToken = tokenRef.current;
        if (!activeToken) {
            setHasToken(false);
            return;
        }
        if (newPassword.length < 8) {
            setFormError(t('passwordReset.passwordMinLength', 'Password must be at least 8 characters long.'));
            return;
        }
        if (newPassword !== confirmPassword) {
            setFormError(t('passwordReset.passwordMismatch', 'Passwords do not match.'));
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await apiResetPassword({ token: activeToken, newPassword });
            // Clear token from memory immediately after successful consumption
            tokenRef.current = '';
            setHasToken(false);
            setNewPassword('');
            setConfirmPassword('');
            setResetComplete(true);
            success(res?.message || t('passwordReset.resetSuccessToast', 'Password reset successfully.'));
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t('passwordReset.resetFailed', 'Unable to reset password.');
            if (/expired|invalid|already been used/i.test(msg)) {
                tokenRef.current = '';
                setTokenError(msg);
            } else {
                setFormError(msg);
            }
            error(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderCardContent = () => {
        if (resetComplete) {
            return (
                <div className="text-center py-2 space-y-4" role="status" aria-live="polite">
                    <div
                        className="w-12 h-12 rounded-full flex items-center justify-center mx-auto"
                        style={{ background: 'var(--ira-success-bg)', color: 'var(--ira-success)' }}
                    >
                        <CheckCircle2 size={24} aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-bold m-0" style={{ color: 'var(--ira-text-primary)' }}>
                        {t('passwordReset.successTitle', 'Password Updated')}
                    </h3>
                    <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                        {t('passwordReset.successBody', 'Your password has been reset successfully. You can now sign in with your new password.')}
                    </p>
                    <Link
                        to="/login"
                        className="inline-flex items-center justify-center w-full min-h-[46px] rounded-xl text-sm font-semibold no-underline"
                        style={{
                            background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                            color: 'var(--ira-btn-primary-fg)',
                            boxShadow: 'var(--ira-shadow-mint)'
                        }}
                    >
                        {t('passwordReset.goToLogin', 'Sign In to IRA')}
                    </Link>
                </div>
            );
        }

        if (!hasToken || tokenError) {
            return (
                <div className="text-center py-2 space-y-4" role="alert">
                    <div
                        className="w-12 h-12 rounded-full flex items-center justify-center mx-auto"
                        style={{ background: 'var(--ira-error-bg)', color: 'var(--ira-error)' }}
                    >
                        <AlertTriangle size={24} aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-bold m-0" style={{ color: 'var(--ira-text-primary)' }}>
                        {t('passwordReset.invalidLinkTitle', 'Reset Link Unavailable')}
                    </h3>
                    <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                        {tokenError || t('passwordReset.missingTokenBody', 'No valid reset token was found in this link. Please request a new password reset email.')}
                    </p>
                    <Link
                        to="/forgot-password"
                        className="inline-flex items-center justify-center w-full min-h-[46px] rounded-xl text-sm font-semibold no-underline"
                        style={{
                            background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                            color: 'var(--ira-btn-primary-fg)',
                            boxShadow: 'var(--ira-shadow-mint)'
                        }}
                    >
                        {t('passwordReset.requestNewLink', 'Request a New Reset Link')}
                    </Link>
                </div>
            );
        }

        return (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                    <label
                        htmlFor="reset-new-password"
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--ira-text-secondary)' }}
                    >
                        {t('passwordReset.newPasswordLabel', 'New Password (min 8 characters)')}
                    </label>
                    <div className="relative">
                        <Lock
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: 'var(--ira-text-muted)' }}
                            aria-hidden="true"
                        />
                        <input
                            id="reset-new-password"
                            type={showNewPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => {
                                setNewPassword(e.target.value);
                                if (formError) setFormError(null);
                            }}
                            placeholder={t('passwordReset.newPasswordPlaceholder', 'Enter a new strong password')}
                            className="w-full text-sm rounded-xl pl-10 pr-11 min-h-[46px] outline-none"
                            style={{
                                background: 'var(--ira-bg-elevated)',
                                border: '1px solid var(--ira-glass-border-strong)',
                                color: 'var(--ira-text-primary)',
                                caretColor: 'var(--ira-mint)',
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => setShowNewPassword((v) => !v)}
                            aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 bg-transparent border-0 cursor-pointer"
                            style={{ color: 'var(--ira-text-muted)' }}
                        >
                            {showNewPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                        </button>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="reset-confirm-password"
                        className="block text-xs font-medium mb-1.5"
                        style={{ color: 'var(--ira-text-secondary)' }}
                    >
                        {t('passwordReset.confirmPasswordLabel', 'Confirm New Password')}
                    </label>
                    <div className="relative">
                        <Lock
                            size={16}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            style={{ color: 'var(--ira-text-muted)' }}
                            aria-hidden="true"
                        />
                        <input
                            id="reset-confirm-password"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (formError) setFormError(null);
                            }}
                            placeholder={t('passwordReset.confirmPasswordPlaceholder', 'Re-enter your new password')}
                            className="w-full text-sm rounded-xl pl-10 pr-11 min-h-[46px] outline-none"
                            style={{
                                background: 'var(--ira-bg-elevated)',
                                border: '1px solid var(--ira-glass-border-strong)',
                                color: 'var(--ira-text-primary)',
                                caretColor: 'var(--ira-mint)',
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 bg-transparent border-0 cursor-pointer"
                            style={{ color: 'var(--ira-text-muted)' }}
                        >
                            {showConfirmPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                        </button>
                    </div>
                </div>

                {formError && (
                    <p role="alert" className="text-xs m-0" style={{ color: 'var(--ira-error)' }}>
                        {formError}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full font-semibold rounded-xl min-h-[46px] flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-60"
                    style={{
                        background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                        color: 'var(--ira-btn-primary-fg)',
                        boxShadow: 'var(--ira-shadow-mint)'
                    }}
                >
                    {isSubmitting ? (
                        <div
                            className="w-5 h-5 border-2 rounded-full animate-spin"
                            style={{ borderColor: 'var(--ira-btn-primary-fg)', borderTopColor: 'transparent' }}
                            aria-label="Updating password"
                        />
                    ) : (
                        <>
                            <ShieldCheck size={16} aria-hidden="true" />
                            <span>{t('passwordReset.submitResetBtn', 'Update Password')}</span>
                        </>
                    )}
                </button>
            </form>
        );
    };

    return (
        <div className="w-full flex items-center justify-center p-2">
            <div
                className="w-full max-w-[440px] rounded-[24px] p-7 sm:p-8 relative overflow-hidden"
                style={{
                    background: 'var(--ira-glass-bg-elevated)',
                    backdropFilter: 'blur(var(--ira-blur-lg))',
                    WebkitBackdropFilter: 'blur(var(--ira-blur-lg))',
                    border: '1px solid var(--ira-glass-border-strong)',
                    boxShadow: 'var(--ira-shadow-lg)',
                }}
            >
                <div
                    aria-hidden="true"
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: '3px',
                        background: 'linear-gradient(90deg, var(--ira-mint), var(--ira-teal), var(--ira-coral))'
                    }}
                />

                <Link
                    to="/login"
                    className="inline-flex items-center gap-1.5 text-xs font-medium mb-6 no-underline"
                    style={{ color: 'var(--ira-text-secondary)' }}
                >
                    <ArrowLeft size={14} aria-hidden="true" /> {t('passwordReset.backToLogin', 'Back to Login')}
                </Link>

                <div className="text-center mb-6">
                    <div className="text-xs font-bold tracking-[0.2em] mb-1" style={{ color: 'var(--ira-mint)' }}>
                        IRA
                    </div>
                    <h2 className="text-xl font-bold mb-1.5" style={{ color: 'var(--ira-text-primary)', margin: 0 }}>
                        {t('passwordReset.resetTitle', 'Set New Password')}
                    </h2>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ira-text-muted)', margin: '0.35rem 0 0' }}>
                        {t('passwordReset.resetSubtitle', 'Choose a strong password to protect your IRA account.')}
                    </p>
                </div>

                {renderCardContent()}
            </div>
        </div>
    );
};

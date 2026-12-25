import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, ArrowLeft, Send, CheckCircle2, Mail } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { apiForgotPassword } from '../../api';
import { useToast } from '../../context/ToastContext';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPassword: React.FC = () => {
    const { t } = useTranslation();
    const { error } = useToast();
    const [email, setEmail] = useState('');
    const [fieldError, setFieldError] = useState<string | null>(null);
    const [confirmationMsg, setConfirmationMsg] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFieldError(null);

        const cleaned = email.trim().toLowerCase();
        if (!cleaned || !EMAIL_PATTERN.test(cleaned)) {
            setFieldError(t('passwordReset.invalidEmail', 'Please enter a valid registered email address.'));
            return;
        }

        setIsLoading(true);
        try {
            const res = await apiForgotPassword({ email: cleaned });
            setConfirmationMsg(
                res?.message ||
                t('passwordReset.genericConfirmation', 'If an account exists for this email, password reset instructions will be sent.')
            );
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : t('passwordReset.requestFailed', 'Unable to process your request right now. Please try again.');
            setFieldError(msg);
            error(msg);
        } finally {
            setIsLoading(false);
        }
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

                <div className="flex justify-center mb-4">
                    <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center"
                        style={{
                            background: 'var(--ira-mint-tint)',
                            border: '1px solid var(--ira-glass-border-mint)',
                            color: 'var(--ira-mint)',
                        }}
                    >
                        <KeyRound size={22} aria-hidden="true" />
                    </div>
                </div>

                <div className="text-center mb-6">
                    <h2 className="text-xl font-bold mb-1.5" style={{ color: 'var(--ira-text-primary)', margin: 0 }}>
                        {t('passwordReset.forgotTitle', 'Forgot Password')}
                    </h2>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--ira-text-muted)', margin: '0.35rem 0 0' }}>
                        {t('passwordReset.forgotSubtitle', 'Enter your registered email address and we will send you a secure reset link.')}
                    </p>
                </div>

                {confirmationMsg ? (
                    <div className="text-center py-2 space-y-4" role="status" aria-live="polite">
                        <div
                            className="w-12 h-12 rounded-full flex items-center justify-center mx-auto"
                            style={{ background: 'var(--ira-success-bg)', color: 'var(--ira-success)' }}
                        >
                            <CheckCircle2 size={24} aria-hidden="true" />
                        </div>
                        <h3 className="text-sm font-semibold m-0" style={{ color: 'var(--ira-text-primary)' }}>
                            {t('passwordReset.checkInboxTitle', 'Check Your Email')}
                        </h3>
                        <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                            {confirmationMsg}
                        </p>
                        <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ira-text-muted)' }}>
                            {t('passwordReset.expiryHint', 'The reset link expires in 15 minutes and can only be used once.')}
                        </p>
                        <Link
                            to="/login"
                            className="inline-flex items-center justify-center w-full min-h-[44px] rounded-xl text-sm font-semibold no-underline"
                            style={{
                                background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                                color: 'var(--ira-btn-primary-fg)',
                                boxShadow: 'var(--ira-shadow-mint)'
                            }}
                        >
                            {t('passwordReset.returnToLogin', 'Return to Login')}
                        </Link>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                        <div>
                            <label
                                htmlFor="recovery-email"
                                className="block text-xs font-medium mb-1.5"
                                style={{ color: 'var(--ira-text-secondary)' }}
                            >
                                {t('passwordReset.emailLabel', 'Registered Email Address')}
                            </label>
                            <div className="relative">
                                <Mail
                                    size={16}
                                    className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                                    style={{ color: 'var(--ira-text-muted)' }}
                                    aria-hidden="true"
                                />
                                <input
                                    id="recovery-email"
                                    type="email"
                                    autoComplete="email"
                                    value={email}
                                    onChange={(e) => {
                                        setEmail(e.target.value);
                                        if (fieldError) setFieldError(null);
                                    }}
                                    placeholder={t('passwordReset.emailPlaceholder', 'you@example.com')}
                                    aria-invalid={Boolean(fieldError)}
                                    aria-describedby={fieldError ? 'recovery-email-error' : undefined}
                                    className="w-full text-sm rounded-xl pl-10 pr-3.5 min-h-[46px] outline-none"
                                    style={{
                                        background: 'var(--ira-bg-elevated)',
                                        border: `1px solid ${fieldError ? 'var(--ira-error)' : 'var(--ira-glass-border-strong)'}`,
                                        color: 'var(--ira-text-primary)',
                                        caretColor: 'var(--ira-mint)',
                                    }}
                                />
                            </div>
                            {fieldError && (
                                <p id="recovery-email-error" role="alert" className="text-xs mt-1.5 mb-0" style={{ color: 'var(--ira-error)' }}>
                                    {fieldError}
                                </p>
                            )}
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full font-semibold rounded-xl min-h-[46px] flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-60"
                            style={{
                                background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                                color: 'var(--ira-btn-primary-fg)',
                                boxShadow: 'var(--ira-shadow-mint)'
                            }}
                        >
                            {isLoading ? (
                                <div
                                    className="w-5 h-5 border-2 rounded-full animate-spin"
                                    style={{ borderColor: 'var(--ira-btn-primary-fg)', borderTopColor: 'transparent' }}
                                    aria-label="Submitting"
                                />
                            ) : (
                                <>
                                    <Send size={15} aria-hidden="true" />
                                    <span>{t('passwordReset.sendLinkBtn', 'Send Reset Link')}</span>
                                </>
                            )}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

import React, { useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowRight } from 'lucide-react';
import { apiActivateBorrower } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const ActivateAccount: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { login } = useAuth();
    const { success, error } = useToast();

    const token = searchParams.get('token') || '';
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) {
            error('Missing activation token. Please use the link shared by your lender.');
            return;
        }
        if (password.length < 8) {
            error('Password must be at least 8 characters long.');
            return;
        }
        if (password !== confirmPassword) {
            error('Passwords do not match.');
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await apiActivateBorrower({ token, password });
            success(res.message || 'Your IRA account is now active!');
            if (res.token && res.user) {
                const role = res.user.role?.toLowerCase() === 'lender' ? 'lender' : 'borrower';
                login(
                    {
                        id: res.user.id || res.user._id,
                        name: res.user.name,
                        role,
                        email: res.user.email,
                        phone: res.user.phone || ''
                    },
                    res.token
                );
                navigate(`/${role}/dashboard`, { replace: true });
            } else {
                navigate('/login', { replace: true });
            }
        } catch (err: unknown) {
            error(err instanceof Error ? err.message : 'Activation failed. The link may be invalid or expired.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div
            className="w-full max-w-[440px] mx-auto rounded-[24px] p-7 sm:p-8 relative overflow-hidden"
            style={{
                background: 'var(--ira-glass-bg-elevated)',
                backdropFilter: 'blur(var(--ira-blur-lg))',
                WebkitBackdropFilter: 'blur(var(--ira-blur-lg))',
                border: '1px solid var(--ira-glass-border-strong)',
                boxShadow: 'var(--ira-shadow-lg)',
                color: 'var(--ira-text-primary)'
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

            <div className="flex justify-center mb-4">
                <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                    style={{
                        background: 'var(--ira-mint-tint)',
                        border: '1px solid var(--ira-glass-border-mint)',
                        color: 'var(--ira-mint)'
                    }}
                >
                    <ShieldCheck size={24} aria-hidden="true" />
                </div>
            </div>
            <div className="text-center mb-6">
                <div className="text-xs font-bold tracking-[0.2em] mb-1" style={{ color: 'var(--ira-mint)' }}>
                    IRA
                </div>
                <h2 className="text-xl font-bold m-0 mb-1" style={{ color: 'var(--ira-text-primary)' }}>
                    Activate Your Account
                </h2>
                <p className="text-xs m-0" style={{ color: 'var(--ira-text-muted)' }}>
                    Set a strong password to securely access your borrower portal.
                </p>
            </div>

            {!token ? (
                <div className="text-center space-y-4">
                    <p className="text-sm" style={{ color: 'var(--ira-error)' }}>
                        No activation token found in this link. Please ask your lender for a fresh invitation link.
                    </p>
                    <Link to="/login" className="inline-block text-sm font-semibold hover:underline" style={{ color: 'var(--ira-mint)' }}>
                        Back to Login
                    </Link>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="activate-password"
                            className="block text-xs font-medium mb-1.5"
                            style={{ color: 'var(--ira-text-secondary)' }}
                        >
                            New Password (min 8 characters)
                        </label>
                        <div className="relative">
                            <Lock size={16} className="absolute left-3.5 top-3.5" style={{ color: 'var(--ira-text-muted)' }} aria-hidden="true" />
                            <input
                                id="activate-password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={8}
                                className="w-full pl-10 pr-3.5 min-h-[46px] rounded-xl text-sm outline-none"
                                style={{
                                    background: 'var(--ira-bg-elevated)',
                                    border: '1px solid var(--ira-glass-border-strong)',
                                    color: 'var(--ira-text-primary)',
                                    caretColor: 'var(--ira-mint)'
                                }}
                                placeholder="Choose a strong password"
                            />
                        </div>
                    </div>
                    <div>
                        <label
                            htmlFor="activate-confirm"
                            className="block text-xs font-medium mb-1.5"
                            style={{ color: 'var(--ira-text-secondary)' }}
                        >
                            Confirm Password
                        </label>
                        <div className="relative">
                            <Lock size={16} className="absolute left-3.5 top-3.5" style={{ color: 'var(--ira-text-muted)' }} aria-hidden="true" />
                            <input
                                id="activate-confirm"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                required
                                minLength={8}
                                className="w-full pl-10 pr-3.5 min-h-[46px] rounded-xl text-sm outline-none"
                                style={{
                                    background: 'var(--ira-bg-elevated)',
                                    border: '1px solid var(--ira-glass-border-strong)',
                                    color: 'var(--ira-text-primary)',
                                    caretColor: 'var(--ira-mint)'
                                }}
                                placeholder="Re-enter your password"
                            />
                        </div>
                    </div>
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full min-h-[46px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-60"
                        style={{
                            background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                            color: 'var(--ira-btn-primary-fg)',
                            boxShadow: 'var(--ira-shadow-mint)'
                        }}
                    >
                        <span>{isSubmitting ? 'Activating...' : 'Set Password & Activate'}</span>
                        <ArrowRight size={16} aria-hidden="true" />
                    </button>
                </form>
            )}
        </div>
    );
};

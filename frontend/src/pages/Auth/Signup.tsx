import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { useTranslation, Trans } from 'react-i18next';
import { apiSignup } from '../../api';
import { SocialLogin } from '../../components/SocialLogin';
import styles from './Auth.module.css';

export const Signup: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const { user, isAuthenticated, isLoaded, login, selectedSignupRole } = useAuth();
    const { success, error } = useToast();
    const { t } = useTranslation();

    const [formData, setFormData] = useState({
        fullName: '',
        mobileNumber: '',
        email: '',
        address: '',
        password: '',
        confirmPassword: '',
        role: 'borrower' as 'lender' | 'borrower'
    });

    const [isLoading, setIsLoading] = useState(false);

    // ── Authenticated User Guard ─────────────────────────
    useEffect(() => {
        if (isLoaded && isAuthenticated && user) {
            const target = user.role === 'lender' ? '/lender/dashboard' : '/borrower/dashboard';
            navigate(target, { replace: true });
        }
    }, [isLoaded, isAuthenticated, user, navigate]);

    // ── Role Query Parameter Normalization & Validation ───
    useEffect(() => {
        const rawRole = searchParams.get('role');
        if (rawRole) {
            const normalized = rawRole.toUpperCase();
            if (normalized === 'LENDER') {
                setFormData(prev => ({ ...prev, role: 'lender' }));
                return;
            }
            if (normalized === 'BORROWER') {
                setFormData(prev => ({ ...prev, role: 'borrower' }));
                return;
            }
            // Invalid/privileged roles (ADMIN, admin, HACKER) fall back safely
        }
        if (selectedSignupRole) {
            const normalized = selectedSignupRole.toLowerCase() === 'lender' ? 'lender' : 'borrower';
            setFormData(prev => ({ ...prev, role: normalized }));
        }
    }, [searchParams, selectedSignupRole]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // ── Form submit (password-based signup) ──────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (isLoading) return;

        // Client-side validation
        if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
            error('Please enter your full name (at least 2 characters).');
            return;
        }

        const cleanPhone = formData.mobileNumber.replace(/\D/g, '');
        if (cleanPhone.length !== 10) {
            error('Please enter a valid 10-digit mobile number.');
            return;
        }

        if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
            error('Please enter a valid email address.');
            return;
        }

        if (!formData.password || formData.password.length < 8) {
            error('Password must be at least 8 characters long.');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            error('Passwords do not match!');
            return;
        }

        const uppercaseRole = formData.role.toUpperCase();
        if (uppercaseRole !== 'LENDER' && uppercaseRole !== 'BORROWER') {
            error('Please select a valid role (Lender or Borrower).');
            return;
        }

        setIsLoading(true);

        try {
            const data = await apiSignup({
                name: formData.fullName.trim(),
                phone: cleanPhone,
                email: formData.email.trim() || undefined,
                password: formData.password,
                address: formData.address.trim() || undefined,
                role: uppercaseRole
            });

            success(data.message || 'Account created successfully!');

            if (data.token && data.user) {
                const returnedRole = data.user.role?.toLowerCase();
                login({
                    id: data.user.id || data.user._id,
                    name: data.user.name,
                    role: returnedRole === 'lender' ? 'lender' : 'borrower',
                    email: data.user.email,
                    phone: data.user.phone
                }, data.token);

                if (returnedRole === 'lender') {
                    navigate('/lender/dashboard', { replace: true });
                } else {
                    navigate('/borrower/dashboard', { replace: true });
                }
            } else {
                navigate('/login', { replace: true });
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : '';
            if (msg.includes('phone') || msg.toLowerCase().includes('mobile')) {
                error('An account with this mobile number already exists.');
            } else if (msg.includes('email')) {
                error('An account with this email address already exists.');
            } else if (msg.includes('409') || msg.includes('exists')) {
                error('An account with this information already exists.');
            } else if (msg.includes('429') || msg.includes('too many')) {
                error('Too many attempts. Please try again later.');
            } else {
                error(msg || 'Signup failed. Please try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className={styles.formContainer}>
            <div className={styles.header}>
                <h2 className={styles.title}>{t('auth.createAccount')}</h2>
                <p className={styles.subtitle}>
                    <Trans i18nKey="auth.joinAs" values={{ role: formData.role }} />
                </p>
            </div>

            {/* Quick Google Signup with Email OTP */}
            <div style={{ marginBottom: '1.25rem' }}>
                <SocialLogin
                    buttonText="Sign up with Google"
                    initialRole={formData.role}
                    showDivider={true}
                />
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
                <Input
                    label={t('auth.fullName')}
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                    fullWidth
                />

                <div className={styles.inputGroup}>
                    <label className={styles.label}>{t('auth.role')}</label>
                    <select
                        name="role"
                        value={formData.role}
                        onChange={handleChange}
                        className={styles.select}
                        required
                    >
                        <option value="borrower">{t('landing.borrowerTitle') || 'Borrower'}</option>
                        <option value="lender">{t('landing.lenderTitle') || 'Lender'}</option>
                    </select>
                </div>

                <Input
                    label={t('auth.mobileNumber')}
                    name="mobileNumber"
                    type="tel"
                    value={formData.mobileNumber}
                    onChange={handleChange}
                    required
                    fullWidth
                />

                <Input
                    label={t('auth.emailOptional')}
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    fullWidth
                />
                <Input
                    label={t('auth.address')}
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    required
                    fullWidth
                />

                <Input
                    label={t('auth.createPassword')}
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleChange}
                    required
                    fullWidth
                />
                <Input
                    label={t('auth.confirmPassword')}
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    fullWidth
                />

                <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    isLoading={isLoading}
                    disabled={isLoading}
                    className={styles.submitBtn}
                >
                    {t('auth.createAccount')}
                </Button>
            </form>

            <div className={styles.footerText}>
                {t('auth.alreadyHaveAccount')} <Link to="/login" className={styles.link}>{t('auth.logInLink')}</Link>
                {' · '}
                <Link to="/phone-login" className={styles.link}>Quick OTP signup</Link>
            </div>
        </div>
    );
};

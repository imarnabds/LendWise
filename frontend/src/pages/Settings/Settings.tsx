import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Sun, Moon, Briefcase, UserCheck, Lock, Mail, Phone, Globe, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useTheme } from '../../context/ThemeContext';
import { useTranslation } from 'react-i18next';
import { apiUpdateProfile, apiChangePassword } from '../../api';
import { GlassPanel } from '../../design-system/components/GlassPanel';
import styles from './Settings.module.css';

export const Settings: React.FC = () => {
    const navigate = useNavigate();
    const { user, updateUser, logout } = useAuth();
    const { success, error } = useToast();
    const { theme, toggleTheme } = useTheme();
    const { t, i18n } = useTranslation();

    const changeLanguage = (lng: string) => {
        i18n.changeLanguage(lng);
    };

    const [profileData, setProfileData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        phone: user?.phone || '',
        address: user?.address || ''
    });

    const [emailNotifications, setEmailNotifications] = useState<boolean>(user?.emailNotifications !== false);

    useEffect(() => {
        if (user) {
            setProfileData({
                name: user.name || '',
                email: user.email || '',
                phone: user.phone || '',
                address: user.address || ''
            });
            setEmailNotifications(user.emailNotifications !== false);
        }
    }, [user]);

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [isSavingPassword, setIsSavingPassword] = useState(false);
    const [isSavingNotification, setIsSavingNotification] = useState(false);

    const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setProfileData({ ...profileData, [e.target.name]: e.target.value });
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
    };

    const handleProfileSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSavingProfile(true);
        try {
            const res = await apiUpdateProfile(profileData);
            if (res?.user) {
                updateUser({
                    name: res.user.name,
                    email: res.user.email,
                    phone: res.user.phone,
                    address: res.user.address,
                    emailNotifications: res.user.emailNotifications
                });
            }
            success(t('settings.profileUpdated', 'Profile updated successfully.'));
        } catch (err: unknown) {
            error(err instanceof Error ? err.message : 'Failed to update profile.');
        } finally {
            setIsSavingProfile(false);
        }
    };

    const handleNotificationToggle = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const nextValue = e.target.checked;
        setIsSavingNotification(true);
        try {
            const res = await apiUpdateProfile({ emailNotifications: nextValue });
            setEmailNotifications(nextValue);
            if (res?.user) {
                updateUser({ emailNotifications: nextValue });
            }
            success(`Email notifications ${nextValue ? 'enabled' : 'disabled'} successfully.`);
        } catch (err: unknown) {
            error(err instanceof Error ? err.message : 'Failed to update notification preferences.');
        } finally {
            setIsSavingNotification(false);
        }
    };

    const handlePasswordSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            error('Passwords do not match!');
            return;
        }
        setIsSavingPassword(true);
        try {
            await apiChangePassword({
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
            success(t('settings.passwordChangedRelogin', 'Password changed successfully. For your security, please sign in again.'));
            logout();
            navigate('/login', { replace: true });
        } catch (err: unknown) {
            error(err instanceof Error ? err.message : 'Failed to change password.');
        } finally {
            setIsSavingPassword(false);
        }
    };

    const currentRole = (user?.role || '').toLowerCase();
    const isLender = currentRole === 'lender';

    return (
        <div className={styles.container}>
            {/* Account Identity Hero Banner */}
            <GlassPanel
                variant={isLender ? 'mint' : 'elevated'}
                padding="lg"
                radius="xl"
                className={styles.accountHeroCard}
            >
                <div className={styles.userInfoGroup}>
                    <div className={`${styles.avatarCircle} ${isLender ? styles.avatarLender : styles.avatarBorrower}`}>
                        {user?.name ? user.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() : isLender ? 'L' : 'B'}
                    </div>
                    <div className={styles.userDetails}>
                        <h2 className={styles.userName}>{user?.name || 'User Account'}</h2>
                        <div className={styles.userContact}>
                            {user?.phone && (
                                <span className={styles.contactItem}>
                                    <Phone size={13} aria-hidden="true" /> +91 {user.phone}
                                </span>
                            )}
                            {user?.email && (
                                <span className={styles.contactItem}>
                                    <Mail size={13} aria-hidden="true" /> {user.email}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className={`${styles.roleBanner} ${isLender ? styles.roleBannerLender : styles.roleBannerBorrower}`}>
                    <div className={styles.roleTagRow}>
                        <div className={`${styles.roleBadgePill} ${isLender ? styles.rolePillLender : styles.rolePillBorrower}`}>
                            {isLender ? <Briefcase size={13} /> : <UserCheck size={13} />}
                            <span>{isLender ? t('settings.lenderAccount', 'Lender Account') : t('settings.borrowerAccount', 'Borrower Account')}</span>
                        </div>
                        <span className={`${styles.roleActiveDot} ${isLender ? styles.dotLender : styles.dotBorrower}`} />
                    </div>
                    <p className={styles.roleDescription}>
                        {isLender
                            ? t('settings.lenderDesc', 'Authorized for loan origination, capital disbursement, borrower management & yield analytics.')
                            : t('settings.borrowerDesc', 'Authorized for tracking active loans, repayment schedules, EMI receipts & upcoming dues.')}
                    </p>
                </div>
            </GlassPanel>

            {/* Profile Section */}
            <GlassPanel padding="lg" radius="lg">
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>{t('settings.profile', 'Profile Information')}</h3>
                    <p className={styles.sectionSub}>Keep your contact and account details accurate.</p>
                </div>
                <form onSubmit={handleProfileSave} className={styles.formContainer}>
                    <div className={styles.accountTypeContainer}>
                        <span className={styles.fieldLabel}>{t('settings.accountType', 'Account Type')}</span>
                        <div className={styles.roleFieldBox}>
                            <span className={`${styles.roleFieldPill} ${isLender ? styles.roleFieldLenderText : styles.roleFieldBorrowerText}`}>
                                {isLender ? <Briefcase size={15} /> : <UserCheck size={15} />}
                                <span>
                                    {isLender
                                        ? `${t('settings.lenderAccount', 'Lender Account')} — ${t('settings.verifiedInvestor', 'Verified Investor & Portfolio Manager')}`
                                        : `${t('settings.borrowerAccount', 'Borrower Account')} — ${t('settings.verifiedBorrower', 'Verified Loan Recipient & Borrower')}`}
                                </span>
                            </span>
                            <span className={styles.roleFieldNotice}>
                                <Lock size={12} aria-hidden="true" />
                                <span>{t('settings.roleSecuredNotice', 'Role is verified & isolated for financial security')}</span>
                            </span>
                        </div>
                    </div>

                    <div className={styles.row}>
                        <Input
                            label={t('settings.fullName')}
                            name="name"
                            value={profileData.name}
                            onChange={handleProfileChange}
                            required
                            fullWidth
                        />
                        <Input
                            label={t('settings.mobileNumber')}
                            name="phone"
                            type="tel"
                            value={profileData.phone}
                            onChange={handleProfileChange}
                            required
                            fullWidth
                        />
                    </div>
                    <div className={styles.row}>
                        <Input
                            label={t('settings.emailAddress')}
                            name="email"
                            type="email"
                            value={profileData.email}
                            onChange={handleProfileChange}
                            fullWidth
                        />
                        <Input
                            label="Address"
                            name="address"
                            type="text"
                            value={profileData.address}
                            onChange={handleProfileChange}
                            fullWidth
                        />
                    </div>
                    <div className={styles.actions}>
                        <Button type="submit" variant="primary" isLoading={isSavingProfile}>
                            {t('settings.saveProfile')}
                        </Button>
                    </div>
                </form>
            </GlassPanel>

            {/* Security Section */}
            <GlassPanel padding="lg" radius="lg">
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Shield size={18} style={{ color: 'var(--ira-mint)' }} aria-hidden="true" />
                        {t('settings.securitySettings')}
                    </h3>
                    <p className={styles.sectionSub}>Update your account password periodically to stay protected.</p>
                </div>
                <form onSubmit={handlePasswordSave} className={styles.formContainer}>
                    <div className={styles.row}>
                        <Input
                            label={t('settings.currentPassword')}
                            name="currentPassword"
                            type="password"
                            value={passwordData.currentPassword}
                            onChange={handlePasswordChange}
                            required
                            fullWidth
                        />
                    </div>
                    <div className={styles.row}>
                        <Input
                            label={t('settings.newPassword')}
                            name="newPassword"
                            type="password"
                            value={passwordData.newPassword}
                            onChange={handlePasswordChange}
                            required
                            fullWidth
                        />
                        <Input
                            label={t('settings.confirmNewPassword')}
                            name="confirmPassword"
                            type="password"
                            value={passwordData.confirmPassword}
                            onChange={handlePasswordChange}
                            required
                            fullWidth
                        />
                    </div>
                    <div className={styles.actions}>
                        <Button type="submit" variant="primary" isLoading={isSavingPassword}>
                            {t('settings.changePassword')}
                        </Button>
                    </div>
                </form>
            </GlassPanel>

            {/* Preferences Section */}
            <GlassPanel padding="lg" radius="lg">
                <div className={styles.sectionHeader}>
                    <h3 className={styles.sectionTitle}>{t('settings.preferences')}</h3>
                    <p className={styles.sectionSub}>Customize notifications, appearance, and display language.</p>
                </div>
                <div className={styles.preferences}>
                    <div className={styles.prefItem}>
                        <div>
                            <h4 className={styles.prefTitle}>{t('settings.emailNotifications')}</h4>
                            <p className={styles.prefDesc}>{t('settings.emailNotificationsDesc')}</p>
                        </div>
                        <label className="switch">
                            <input
                                type="checkbox"
                                checked={emailNotifications}
                                onChange={handleNotificationToggle}
                                disabled={isSavingNotification}
                            />
                            <span className="slider round"></span>
                        </label>
                    </div>

                    <div className={styles.prefDivider} />

                    <div className={styles.prefItem}>
                        <div>
                            <h4 className={styles.prefTitle}>{t('common.theme', 'Day/Night Mode')}</h4>
                            <p className={styles.prefDesc}>{t('settings.themeDesc', 'Switch between Light and Dark mode')}</p>
                        </div>
                        <label className={styles.themeToggle}>
                            <input
                                type="checkbox"
                                checked={theme === 'dark'}
                                onChange={toggleTheme}
                                className={styles.themeInput}
                                aria-label="Toggle dark mode"
                            />
                            <span className={styles.themeSlider}>
                                <span className={styles.themeKnob}>
                                    {theme === 'dark' ? (
                                        <Moon size={13} className={styles.moonIcon} strokeWidth={2.5} />
                                    ) : (
                                        <Sun size={13} className={styles.sunIcon} strokeWidth={2.5} />
                                    )}
                                </span>
                            </span>
                        </label>
                    </div>

                    <div className={styles.prefDivider} />

                    <div className={styles.prefItem}>
                        <div>
                            <h4 className={styles.prefTitle} style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                <Globe size={15} style={{ color: 'var(--ira-mint)' }} aria-hidden="true" />
                                {t('common.language', 'Language')}
                            </h4>
                            <p className={styles.prefDesc}>{t('settings.langDesc', 'Select your preferred application language')}</p>
                        </div>
                        <select
                            className={styles.langSelect}
                            aria-label="Select application language"
                            value={i18n.language}
                            onChange={(e) => changeLanguage(e.target.value)}
                        >
                            <option value="en">{t('common.english', 'English')}</option>
                            <option value="bn">{t('common.bengali', 'Bengali')}</option>
                        </select>
                    </div>
                </div>
            </GlassPanel>
        </div>
    );
};

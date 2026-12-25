import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, History, Calendar, ArrowUpRight, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { apiGetLoanDashboard, apiGetLoans } from '../../api';
import { onPaymentCreated } from '../../services/socket';
import { formatInterestRateLabel, isLegacyLoanModel } from '../../utils/interest';
import { GlassPanel } from '../../design-system/components/GlassPanel';
import { StatCard } from '../../design-system/components/StatCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonCards, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import { Button } from '../../components/Button';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from '../../components/ScrollReveal';
import styles from './BorrowerDashboard.module.css';

interface DashboardData {
    totalAmountLent: number;
    totalPaid: number;
    remainingBalance: number;
    activeLoans: number;
}

interface LoanItem {
    id: string;
    principal: number;
    interestRate: number;
    interestModel?: string;
    interestRateUnit?: string | null;
    isLegacyInterestModel?: boolean;
    interestRateLabel?: string;
    totalInterest?: number;
    durationMonths: number;
    startDate: string;
    emi: number;
    dueDate: string;
    amountPaid: number;
    remainingBalance: number;
    totalPayable?: number;
    lenderName?: string;
    status: string;
}

export const BorrowerDashboard: React.FC = () => {
    const { user } = useAuth();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [stats, setStats] = useState<DashboardData>({
        totalAmountLent: 0,
        totalPaid: 0,
        remainingBalance: 0,
        activeLoans: 0
    });
    const [activeLoan, setActiveLoan] = useState<LoanItem | null>(null);

    const fetchDashboard = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMsg(null);
            const [dashboardRes, loansRes] = await Promise.all([
                apiGetLoanDashboard(),
                apiGetLoans({ limit: 10 })
            ]);

            if (dashboardRes) {
                setStats({
                    totalAmountLent: dashboardRes.totalAmountLent || 0,
                    totalPaid: dashboardRes.totalPaid || 0,
                    remainingBalance: dashboardRes.remainingBalance || 0,
                    activeLoans: dashboardRes.activeLoans || 0
                });
            }

            if (loansRes && loansRes.data && loansRes.data.length > 0) {
                const primaryLoan =
                    loansRes.data.find((l: LoanItem) => l.status === 'Active' || l.status === 'Overdue') ||
                    loansRes.data[0];
                setActiveLoan(primaryLoan);
            } else {
                setActiveLoan(null);
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Unable to load borrower overview.';
            console.error('Failed to load borrower dashboard data:', err);
            setErrorMsg(msg);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard();
        const unsubscribe = onPaymentCreated(() => {
            fetchDashboard();
        });
        return () => {
            unsubscribe();
        };
    }, [fetchDashboard]);

    const formatCurrency = (val: number) => `₹${(val || 0).toLocaleString('en-IN')}`;

    const totalForProgress = activeLoan ? (activeLoan.amountPaid || 0) + (activeLoan.remainingBalance || 0) : 0;
    const repaymentPct =
        activeLoan && totalForProgress > 0
            ? Math.min(100, Math.round((activeLoan.amountPaid / totalForProgress) * 100))
            : 0;

    if (loading) {
        return (
            <div className={styles.container}>
                <SkeletonCards count={4} />
                <div className="ira-skeleton" style={{ width: '100%', height: '240px', borderRadius: 'var(--ira-radius-lg)' }} />
            </div>
        );
    }

    if (errorMsg) {
        return (
            <div className={styles.container}>
                <ErrorState title="Could not load your dashboard" message={errorMsg} onRetry={fetchDashboard} />
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Welcome Command Banner */}
            <ScrollReveal immediate direction="up" distance={16} duration={0.45}>
            <GlassPanel variant="mint" padding="lg" radius="xl" className={styles.welcomeBanner}>
                <div className={styles.welcomeText}>
                    <span className={styles.rolePill}>
                        <ShieldCheck size={13} aria-hidden="true" /> Borrower Workspace
                    </span>
                    <h2 className={styles.welcomeTitle}>
                        {t('borrowerDashboard.welcome', { name: user?.name || t('borrowerDashboard.defaultName') })}
                    </h2>
                    <p className={styles.welcomeSubtitle}>{t('borrowerDashboard.subtitle')}</p>
                </div>
                <div className={styles.bannerActions}>
                    <Button variant="secondary" onClick={() => navigate('/borrower/upcoming-dues')}>
                        Upcoming Dues
                    </Button>
                    <Button variant="primary" onClick={() => navigate('/borrower/my-loans')}>
                        My Loans <ArrowRight size={15} />
                    </Button>
                </div>
            </GlassPanel>
            </ScrollReveal>

            {/* KPI Stats Grid */}
            <ScrollStagger immediate staggerDelay={0.06} className={styles.statsGrid}>
                <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
                    <StatCard
                        label={t('borrowerDashboard.totalLoanAmount')}
                        value={formatCurrency(stats.totalAmountLent)}
                        icon={<Wallet size={19} />}
                        tone="teal"
                        subtext={`${stats.activeLoans} active agreement${stats.activeLoans === 1 ? '' : 's'}`}
                    />
                </ScrollStaggerItem>
                <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
                    <StatCard
                        label={t('borrowerDashboard.totalPaid')}
                        value={formatCurrency(stats.totalPaid)}
                        icon={<History size={19} />}
                        tone="mint"
                        featured
                        subtext="Confirmed repayments recorded"
                    />
                </ScrollStaggerItem>
                <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
                    <StatCard
                        label={t('borrowerDashboard.remainingBalance')}
                        value={formatCurrency(stats.remainingBalance)}
                        icon={<ArrowUpRight size={19} />}
                        tone="coral"
                        subtext="Outstanding principal & interest"
                    />
                </ScrollStaggerItem>
                <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
                    <StatCard
                        label={t('borrowerDashboard.nextDueDate')}
                        value={activeLoan ? `Day ${activeLoan.dueDate}` : '—'}
                        icon={<Calendar size={19} />}
                        tone="amber"
                        subtext={`${t('borrowerDashboard.emi')}: ${activeLoan ? formatCurrency(activeLoan.emi) : '₹0'}`}
                    />
                </ScrollStaggerItem>
            </ScrollStagger>

            {/* Active Loan Overview + Quick Navigation */}
            <div className={styles.mainGrid}>
                <ScrollReveal direction="up" distance={22} duration={0.5} style={{ display: 'flex', flexDirection: 'column' }}>
                <GlassPanel variant="default" padding="lg" radius="lg" className={styles.mainCard}>
                    <div className={styles.sectionHeader}>
                        <div>
                            <h3 className={styles.sectionTitle}>{t('borrowerDashboard.activeLoanOverview')}</h3>
                            <p className={styles.sectionSub}>
                                {activeLoan?.lenderName ? `Issued by ${activeLoan.lenderName}` : 'Your primary loan agreement summary'}
                            </p>
                        </div>
                        {activeLoan && <StatusBadge status={activeLoan.status} />}
                    </div>

                    {activeLoan ? (
                        <>
                            <div className={styles.loanDetailsGrid}>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>{t('borrowerDashboard.principalAssigned')}</span>
                                    <span className={`${styles.detailValue} ira-tabular`}>{formatCurrency(activeLoan.principal)}</span>
                                </div>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>{t('borrowerDashboard.interestRate')}</span>
                                    <span className={`${styles.detailValue} ira-tabular`}>
                                        {formatInterestRateLabel(activeLoan)}
                                    </span>
                                </div>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>{t('borrowerDashboard.totalInterest', 'Total Interest')}</span>
                                    <span className={`${styles.detailValue} ira-tabular`}>
                                        {formatCurrency(activeLoan.totalInterest ?? 0)}
                                    </span>
                                </div>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>{t('borrowerDashboard.totalPayable', 'Total Payable')}</span>
                                    <span className={`${styles.detailValue} ira-tabular`}>
                                        {formatCurrency(activeLoan.totalPayable ?? (activeLoan.amountPaid + activeLoan.remainingBalance))}
                                    </span>
                                </div>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>Interest Model</span>
                                    <span className={styles.detailValue} style={{ fontSize: '0.88rem' }}>
                                        {isLegacyLoanModel(activeLoan) ? t('borrowerDashboard.legacyRateBasis', 'Legacy loan — historical rate basis') : t('borrowerDashboard.flatMonthlySimple', 'Flat Monthly Simple')}
                                    </span>
                                </div>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>{t('borrowerDashboard.totalEmiAssigned')}</span>
                                    <span className={`${styles.detailValue} ira-tabular`}>
                                        {activeLoan.durationMonths} {t('borrowerDashboard.months')}
                                    </span>
                                </div>
                                <div className={styles.detailItem}>
                                    <span className={styles.detailLabel}>{t('borrowerDashboard.startDate')}</span>
                                    <span className={styles.detailValue}>{activeLoan.startDate || '—'}</span>
                                </div>
                            </div>

                            <div className={styles.progressSection}>
                                <div className={styles.progressHeader}>
                                    <span className={styles.progressLabel}>
                                        {t('borrowerDashboard.repaymentProgress')}
                                    </span>
                                    <span className={`${styles.progressPct} ira-tabular`}>{repaymentPct}%</span>
                                </div>
                                <div className={styles.progressBar} role="progressbar" aria-valuenow={repaymentPct} aria-valuemin={0} aria-valuemax={100}>
                                    <div className={styles.progressFill} style={{ width: `${repaymentPct}%` }} />
                                </div>
                                <div className={styles.progressMeta}>
                                    <span>Paid: <strong className="ira-tabular">{formatCurrency(activeLoan.amountPaid)}</strong></span>
                                    <span>Remaining: <strong className="ira-tabular">{formatCurrency(activeLoan.remainingBalance)}</strong></span>
                                </div>
                            </div>

                            <div className={styles.cardActions}>
                                <Button variant="secondary" onClick={() => navigate('/borrower/payment-history')}>
                                    View Payment History
                                </Button>
                                <Button variant="outline" onClick={() => navigate('/borrower/upcoming-dues')}>
                                    Repayment Schedule
                                </Button>
                            </div>
                        </>
                    ) : (
                        <EmptyState
                            title="No active loans yet"
                            description="Once a lender assigns a loan agreement to your account, your repayment schedule and progress will appear here."
                            action={
                                <Button variant="secondary" onClick={() => navigate('/borrower/payment-history')}>
                                    Check Payment History
                                </Button>
                            }
                        />
                    )}
                </GlassPanel>
                </ScrollReveal>

                <ScrollReveal direction="up" distance={22} delay={0.08} duration={0.5} style={{ display: 'flex', flexDirection: 'column' }}>
                <GlassPanel variant="elevated" padding="lg" radius="lg" className={styles.sidePanel}>
                    <h3 className={styles.sectionTitle}>Quick Access</h3>
                    <p className={styles.sectionSub} style={{ marginBottom: '1rem' }}>
                        Jump directly to your repayment records.
                    </p>
                    <div className={styles.quickList}>
                        <button type="button" className={styles.quickItem} onClick={() => navigate('/borrower/my-loans')}>
                            <span className={styles.quickIcon} style={{ background: 'var(--ira-mint-tint)', color: 'var(--ira-mint)' }}>
                                <Wallet size={17} />
                            </span>
                            <span className={styles.quickText}>
                                <strong>My Loans</strong>
                                <small>Inspect active and closed agreements</small>
                            </span>
                            <ArrowRight size={15} className={styles.quickChevron} />
                        </button>
                        <button type="button" className={styles.quickItem} onClick={() => navigate('/borrower/upcoming-dues')}>
                            <span className={styles.quickIcon} style={{ background: 'var(--ira-pending-bg)', color: 'var(--ira-pending)' }}>
                                <Calendar size={17} />
                            </span>
                            <span className={styles.quickText}>
                                <strong>Upcoming Dues</strong>
                                <small>Monitor monthly EMI deadlines</small>
                            </span>
                            <ArrowRight size={15} className={styles.quickChevron} />
                        </button>
                        <button type="button" className={styles.quickItem} onClick={() => navigate('/borrower/payment-history')}>
                            <span className={styles.quickIcon} style={{ background: 'var(--ira-coral-tint)', color: 'var(--ira-coral)' }}>
                                <History size={17} />
                            </span>
                            <span className={styles.quickText}>
                                <strong>Payment History</strong>
                                <small>Review confirmed repayment receipts</small>
                            </span>
                            <ArrowRight size={15} className={styles.quickChevron} />
                        </button>
                    </div>
                </GlassPanel>
                </ScrollReveal>
            </div>
        </div>
    );
};

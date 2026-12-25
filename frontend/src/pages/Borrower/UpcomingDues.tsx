import React, { useState, useEffect, useCallback } from 'react';
import { Clock, AlertTriangle, CheckCircle2, ArrowRight, Calendar } from 'lucide-react';
import { Button } from '../../components/Button';
import { useNavigate } from 'react-router-dom';
import { apiGetLoans } from '../../api';
import { onPaymentCreated } from '../../services/socket';
import { GlassPanel } from '../../design-system/components/GlassPanel';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonCards, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import styles from './BorrowerDashboard.module.css';

interface LoanItem {
    id: string;
    loanId: string;
    lenderName: string;
    lenderPhone: string;
    principal: number;
    totalPayable: number;
    amountPaid: number;
    remainingBalance: number;
    emi: number;
    dueDate: string;
    status: string;
    daysRemaining: number;
    category: 'OVERDUE' | 'DUE_SOON' | 'UPCOMING' | 'CLOSED';
}

export const UpcomingDues: React.FC = () => {
    const navigate = useNavigate();

    const [dues, setDues] = useState<LoanItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const computeDueCategory = (loan: Record<string, unknown>): { category: LoanItem['category']; daysRemaining: number } => {
        const remainingBalance = loan.remainingBalance !== undefined ? Number(loan.remainingBalance) : undefined;
        if (loan.status === 'Closed' || (remainingBalance !== undefined && remainingBalance <= 0)) {
            return { category: 'CLOSED', daysRemaining: 0 };
        }

        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        const currentDay = now.getDate();

        const dueDayNum = parseInt(String(loan.dueDate || '5'), 10) || 5;
        const targetDueDate = new Date(currentYear, currentMonth, dueDayNum);
        const diffMs = targetDueDate.getTime() - new Date(currentYear, currentMonth, currentDay).getTime();
        const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        if (loan.status === 'Overdue' || diffDays < 0) {
            return { category: 'OVERDUE', daysRemaining: diffDays };
        }
        if (diffDays <= 7) {
            return { category: 'DUE_SOON', daysRemaining: diffDays };
        }
        return { category: 'UPCOMING', daysRemaining: diffDays };
    };

    const fetchDues = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMsg(null);

            const res = await apiGetLoans({ limit: 100 });
            const rawLoans = (res?.data || []) as Record<string, unknown>[];

            const processed: LoanItem[] = rawLoans.map((l) => {
                const { category, daysRemaining } = computeDueCategory(l);
                return {
                    id: String(l.loanId || l.id || ''),
                    loanId: String(l.loanId || l.id || ''),
                    lenderName: String(l.lenderName || 'Lender'),
                    lenderPhone: String(l.lenderPhone || ''),
                    principal: Number(l.principal || l.amount || 0),
                    totalPayable: Number(l.totalPayable || 0),
                    amountPaid: Number(l.amountPaid || 0),
                    remainingBalance: Number(l.remainingBalance || 0),
                    emi: Number(l.emi || 0),
                    dueDate: String(l.dueDate || '05'),
                    status: String(l.status || 'Active'),
                    daysRemaining,
                    category
                };
            });

            processed.sort((a, b) => {
                const catOrder = { OVERDUE: 1, DUE_SOON: 2, UPCOMING: 3, CLOSED: 4 };
                if (catOrder[a.category] !== catOrder[b.category]) {
                    return catOrder[a.category] - catOrder[b.category];
                }
                return a.daysRemaining - b.daysRemaining;
            });

            setDues(processed);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to load upcoming dues.';
            console.error('Failed to fetch upcoming dues:', err);
            setErrorMsg(msg);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDues();
        const unsubscribe = onPaymentCreated(() => {
            fetchDues();
        });
        return () => {
            unsubscribe();
        };
    }, [fetchDues]);

    const formatCurrency = (val: number) => `₹${(val || 0).toLocaleString('en-IN')}`;

    if (loading && dues.length === 0) {
        return (
            <div className={styles.container}>
                <SkeletonCards count={3} />
            </div>
        );
    }

    if (errorMsg) {
        return (
            <div className={styles.container}>
                <ErrorState title="Failed to Load Dues" message={errorMsg} onRetry={fetchDues} />
            </div>
        );
    }

    const activeDues = dues.filter((d) => d.category !== 'CLOSED');
    const closedDues = dues.filter((d) => d.category === 'CLOSED');
    const overdueCount = activeDues.filter((d) => d.category === 'OVERDUE').length;
    const dueSoonCount = activeDues.filter((d) => d.category === 'DUE_SOON').length;

    return (
        <div className={styles.container}>
            {/* Header Summary */}
            <GlassPanel variant="elevated" padding="lg" radius="xl" className={styles.welcomeBanner}>
                <div className={styles.welcomeText}>
                    <h2 className={styles.welcomeTitle}>Upcoming Repayment Dues</h2>
                    <p className={styles.welcomeSubtitle}>
                        Track your monthly EMI schedules and due dates directly from your authorized loan agreements.
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    {overdueCount > 0 && <StatusBadge status="overdue" label={`${overdueCount} Overdue`} />}
                    {dueSoonCount > 0 && <StatusBadge status="due soon" label={`${dueSoonCount} Due Soon`} />}
                    {overdueCount === 0 && dueSoonCount === 0 && activeDues.length > 0 && (
                        <StatusBadge status="active" label="On Track" />
                    )}
                </div>
            </GlassPanel>

            {/* Active Dues List */}
            <div className={styles.duesList}>
                {activeDues.length > 0 ? (
                    activeDues.map((item) => {
                        const isOverdue = item.category === 'OVERDUE';
                        const isDueSoon = item.category === 'DUE_SOON';
                        const iconBg = isOverdue
                            ? 'var(--ira-overdue-bg)'
                            : isDueSoon
                            ? 'var(--ira-pending-bg)'
                            : 'var(--ira-mint-tint)';
                        const iconColor = isOverdue
                            ? 'var(--ira-overdue)'
                            : isDueSoon
                            ? 'var(--ira-pending)'
                            : 'var(--ira-mint)';
                        const badgeStatus = isOverdue ? 'overdue' : isDueSoon ? 'due soon' : 'upcoming';
                        const statusText = isOverdue
                            ? item.daysRemaining < 0
                                ? `Overdue by ${Math.abs(item.daysRemaining)} days`
                                : 'Overdue'
                            : isDueSoon
                            ? item.daysRemaining === 0
                                ? 'Due Today'
                                : `Due in ${item.daysRemaining} days`
                            : `Due in ${item.daysRemaining} days`;

                        return (
                            <GlassPanel
                                key={item.id}
                                variant={isOverdue ? 'coral' : 'default'}
                                padding="md"
                                radius="lg"
                                style={{
                                    borderLeft: `3px solid ${iconColor}`
                                }}
                            >
                                <div className={styles.dueRow}>
                                    <div className={styles.dueLeft}>
                                        <div className={styles.dueIcon} style={{ background: iconBg, color: iconColor }}>
                                            {isOverdue ? <AlertTriangle size={21} /> : isDueSoon ? <Clock size={21} /> : <Calendar size={21} />}
                                        </div>
                                        <div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                                                <h4 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--ira-text-primary)', margin: 0 }}>
                                                    {item.lenderName}
                                                </h4>
                                                <StatusBadge status={badgeStatus} label={statusText} />
                                            </div>
                                            <p style={{ fontSize: '0.84rem', color: 'var(--ira-text-muted)', margin: 0 }}>
                                                Monthly EMI Due Date: <strong style={{ color: 'var(--ira-text-secondary)' }}>Day {item.dueDate}</strong> of every month
                                            </p>
                                        </div>
                                    </div>

                                    <div className={styles.dueRight}>
                                        <div>
                                            <p className={styles.dueMetricLabel}>Monthly EMI</p>
                                            <p className={`${styles.dueMetricVal} ira-tabular`} style={{ color: 'var(--ira-mint)' }}>
                                                {formatCurrency(item.emi)}
                                            </p>
                                        </div>
                                        <div>
                                            <p className={styles.dueMetricLabel}>Remaining</p>
                                            <p className={`${styles.dueMetricVal} ira-tabular`}>
                                                {formatCurrency(item.remainingBalance)}
                                            </p>
                                        </div>
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={() => navigate('/borrower/payment-history')}
                                        >
                                            History <ArrowRight size={14} />
                                        </Button>
                                    </div>
                                </div>
                            </GlassPanel>
                        );
                    })
                ) : (
                    <GlassPanel padding="md" radius="lg">
                        <EmptyState
                            icon={<CheckCircle2 size={26} />}
                            title="No Upcoming Dues"
                            description="You're all caught up! You don't have any outstanding loan repayment dues at this time."
                        />
                    </GlassPanel>
                )}
            </div>

            {/* Closed Loans Section */}
            {closedDues.length > 0 && (
                <div>
                    <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--ira-text-secondary)', marginBottom: '0.75rem', letterSpacing: '0.02em' }}>
                        Completed & Closed Loans
                    </h3>
                    <div className={styles.duesList}>
                        {closedDues.map((item) => (
                            <GlassPanel key={item.id} variant="subtle" padding="md" radius="md">
                                <div className={styles.dueRow}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                                        <h4 style={{ fontSize: '0.98rem', fontWeight: 600, color: 'var(--ira-text-primary)', margin: 0 }}>
                                            {item.lenderName}
                                        </h4>
                                        <StatusBadge status="completed" label="Fully Paid & Closed" />
                                    </div>
                                    <span className="ira-tabular" style={{ fontSize: '0.9rem', color: 'var(--ira-text-secondary)' }}>
                                        Total Paid: <strong style={{ color: 'var(--ira-text-primary)' }}>{formatCurrency(item.totalPayable)}</strong>
                                    </span>
                                </div>
                            </GlassPanel>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

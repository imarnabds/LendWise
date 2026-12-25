import React, { useState, useEffect, useCallback } from 'react';
import { Search, Filter, Eye, Wallet, History, ArrowUpRight, Calendar, FileText } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { useNavigate } from 'react-router-dom';
import { apiGetLoans, apiGetLoanDashboard } from '../../api';
import { onPaymentCreated } from '../../services/socket';
import { formatInterestRateLabel, isLegacyLoanModel } from '../../utils/interest';
import { GlassPanel } from '../../design-system/components/GlassPanel';
import { StatCard } from '../../design-system/components/StatCard';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonCards, SkeletonTable, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import styles from '../Lender/BorrowerList.module.css';

interface LoanRecord {
    id: string;
    loanId: string;
    lenderId: string;
    lenderName: string;
    lenderPhone: string;
    lenderEmail: string;
    principal: number;
    interestRate: number;
    interestModel?: string;
    interestRateUnit?: string | null;
    isLegacyInterestModel?: boolean;
    interestRateLabel?: string;
    totalInterest: number;
    totalPayable: number;
    amountPaid: number;
    remainingBalance: number;
    emi: number;
    dueDate: string;
    startDate: string;
    status: string;
}

export const BorrowerMyLoans: React.FC = () => {
    const navigate = useNavigate();

    const [loans, setLoans] = useState<LoanRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [selectedLoan, setSelectedLoan] = useState<LoanRecord | null>(null);

    const [stats, setStats] = useState({
        totalBorrowed: 0,
        totalPaid: 0,
        remainingBalance: 0,
        activeLoansCount: 0
    });

    const fetchBorrowerLoans = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMsg(null);

            const [loansRes, dashboardRes] = await Promise.all([
                apiGetLoans({ search: searchTerm, status: statusFilter, limit: 50 }),
                apiGetLoanDashboard()
            ]);

            const rawLoans = loansRes?.data || [];
            const mappedLoans: LoanRecord[] = rawLoans.map((l: Record<string, unknown>) => ({
                id: String(l.loanId || l.id || ''),
                loanId: String(l.loanId || l.id || ''),
                lenderId: String(l.lenderId || ''),
                lenderName: String(l.lenderName || 'Lender'),
                lenderPhone: String(l.lenderPhone || ''),
                lenderEmail: String(l.lenderEmail || ''),
                principal: Number(l.principal || l.amount || 0),
                interestRate: Number(l.interestRate || 0),
                interestModel: l.interestModel ? String(l.interestModel) : undefined,
                interestRateUnit: l.interestRateUnit ? String(l.interestRateUnit) : null,
                isLegacyInterestModel: Boolean(l.isLegacyInterestModel ?? l.interestModel !== 'FLAT_MONTHLY_SIMPLE'),
                interestRateLabel: l.interestRateLabel ? String(l.interestRateLabel) : undefined,
                totalInterest: Number(l.totalInterest || 0),
                totalPayable: Number(l.totalPayable || 0),
                amountPaid: Number(l.amountPaid || 0),
                remainingBalance: Number(l.remainingBalance || 0),
                emi: Number(l.emi || 0),
                dueDate: String(l.dueDate || ''),
                startDate: String(l.startDate || ''),
                status: String(l.status || 'Active')
            }));

            setLoans(mappedLoans);

            if (dashboardRes) {
                setStats({
                    totalBorrowed: dashboardRes.totalAmountLent || 0,
                    totalPaid: dashboardRes.totalPaid || 0,
                    remainingBalance: dashboardRes.remainingBalance || 0,
                    activeLoansCount: dashboardRes.activeLoans || 0
                });
            }
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to fetch loan records. Please try again.';
            console.error('Failed to load borrower loans:', err);
            setErrorMsg(msg);
        } finally {
            setLoading(false);
        }
    }, [searchTerm, statusFilter]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            fetchBorrowerLoans();
        }, searchTerm ? 250 : 0);

        const unsubscribe = onPaymentCreated(() => {
            fetchBorrowerLoans();
        });

        return () => {
            window.clearTimeout(timer);
            unsubscribe();
        };
    }, [fetchBorrowerLoans, searchTerm]);

    const formatCurrency = (val: number) => `₹${(val || 0).toLocaleString('en-IN')}`;

    const getPct = (loan: LoanRecord) =>
        loan.totalPayable > 0 ? Math.min(100, Math.round((loan.amountPaid / loan.totalPayable) * 100)) : 0;

    if (errorMsg && loans.length === 0) {
        return (
            <div className={styles.container}>
                <ErrorState title="Failed to Load Loans" message={errorMsg} onRetry={fetchBorrowerLoans} />
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* Summary KPI Cards */}
            {loading && loans.length === 0 ? (
                <SkeletonCards count={4} />
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '1rem' }}>
                    <StatCard
                        label="Total Borrowed"
                        value={formatCurrency(stats.totalBorrowed)}
                        icon={<Wallet size={18} />}
                        tone="teal"
                    />
                    <StatCard
                        label="Total Paid"
                        value={formatCurrency(stats.totalPaid)}
                        icon={<History size={18} />}
                        tone="mint"
                        featured
                    />
                    <StatCard
                        label="Remaining Balance"
                        value={formatCurrency(stats.remainingBalance)}
                        icon={<ArrowUpRight size={18} />}
                        tone="coral"
                    />
                    <StatCard
                        label="Active Loans"
                        value={stats.activeLoansCount}
                        icon={<Calendar size={18} />}
                        tone="amber"
                    />
                </div>
            )}

            {/* Main Glass Table Panel */}
            <GlassPanel padding="none" radius="lg" style={{ overflow: 'hidden' }}>
                <div className={styles.header}>
                    <div className={styles.searchBox}>
                        <Search className={styles.searchIcon} size={17} aria-hidden="true" />
                        <input
                            type="text"
                            placeholder="Search by lender name or loan ID..."
                            aria-label="Search loans"
                            className={styles.searchInput}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    <div className={styles.filterBox}>
                        <Filter size={16} className={styles.filterIcon} aria-hidden="true" />
                        <select
                            className={styles.filterSelect}
                            aria-label="Filter by loan status"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="All">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="Overdue">Overdue</option>
                            <option value="Closed">Closed</option>
                        </select>
                    </div>
                </div>

                {loading && loans.length === 0 ? (
                    <SkeletonTable rows={4} />
                ) : loans.length === 0 ? (
                    <EmptyState
                        icon={<FileText size={24} />}
                        title="No loans found"
                        description={
                            searchTerm || statusFilter !== 'All'
                                ? 'Try adjusting your search or status filter.'
                                : "You don't have any loan agreements recorded on your account yet."
                        }
                    />
                ) : (
                    <>
                        {/* Desktop Table */}
                        <div className={styles.tableContainer}>
                            <table className={styles.table}>
                                <thead>
                                    <tr>
                                        <th>Lender</th>
                                        <th>Principal</th>
                                        <th>Total Payable</th>
                                        <th>Paid</th>
                                        <th>Remaining</th>
                                        <th>Monthly EMI</th>
                                        <th>Progress</th>
                                        <th>Due Day</th>
                                        <th>Status</th>
                                        <th className={styles.rightCell}>Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loans.map((loan) => {
                                        const pctPaid = getPct(loan);
                                        return (
                                            <tr key={loan.id}>
                                                <td className={styles.nameCell}>
                                                    <div>{loan.lenderName}</div>
                                                    {loan.lenderPhone && <div className={styles.subMeta}>{loan.lenderPhone}</div>}
                                                </td>
                                                <td className={`${styles.amountCell} ira-tabular`}>{formatCurrency(loan.principal)}</td>
                                                <td className="ira-tabular">{formatCurrency(loan.totalPayable)}</td>
                                                <td className={`${styles.balanceCell} ira-tabular`}>{formatCurrency(loan.amountPaid)}</td>
                                                <td className="ira-tabular" style={{ color: loan.remainingBalance > 0 ? 'var(--ira-coral)' : 'var(--ira-text-muted)', fontWeight: 600 }}>
                                                    {formatCurrency(loan.remainingBalance)}
                                                </td>
                                                <td className={`${styles.emiCell} ira-tabular`}>{formatCurrency(loan.emi)}</td>
                                                <td style={{ minWidth: '120px' }}>
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                        <span className="ira-tabular" style={{ fontSize: '0.75rem', color: 'var(--ira-text-secondary)' }}>
                                                            {pctPaid}%
                                                        </span>
                                                        <div style={{ height: '6px', width: '100%', background: 'var(--ira-bg-surface)', borderRadius: '999px', overflow: 'hidden' }}>
                                                            <div
                                                                style={{
                                                                    height: '100%',
                                                                    width: `${pctPaid}%`,
                                                                    background: 'linear-gradient(90deg, var(--ira-teal), var(--ira-mint-bright))',
                                                                    borderRadius: '999px',
                                                                    transition: 'width 260ms ease'
                                                                }}
                                                            />
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>Day {loan.dueDate}</td>
                                                <td><StatusBadge status={loan.status} /></td>
                                                <td className={styles.rightCell}>
                                                    <div className={styles.actionButtons}>
                                                        <button
                                                            type="button"
                                                            className={styles.iconBtn}
                                                            title="View loan details"
                                                            aria-label={`View details for loan from ${loan.lenderName}`}
                                                            onClick={() => setSelectedLoan(loan)}
                                                        >
                                                            <Eye size={16} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card List */}
                        <div className={styles.mobileCards}>
                            {loans.map((loan) => {
                                const pctPaid = getPct(loan);
                                return (
                                    <div key={loan.id} className={styles.mobileCard}>
                                        <div className={styles.mobileCardTop}>
                                            <div>
                                                <div className={styles.nameCell}>{loan.lenderName}</div>
                                                {loan.lenderPhone && <div className={styles.subMeta}>{loan.lenderPhone}</div>}
                                            </div>
                                            <StatusBadge status={loan.status} />
                                        </div>

                                        <div className={styles.mobileCardGrid}>
                                            <div>
                                                <span className={styles.mcLabel}>Principal</span>
                                                <span className="ira-tabular">{formatCurrency(loan.principal)}</span>
                                            </div>
                                            <div>
                                                <span className={styles.mcLabel}>Remaining</span>
                                                <span className="ira-tabular" style={{ color: loan.remainingBalance > 0 ? 'var(--ira-coral)' : 'var(--ira-mint)' }}>
                                                    {formatCurrency(loan.remainingBalance)}
                                                </span>
                                            </div>
                                            <div>
                                                <span className={styles.mcLabel}>Monthly EMI</span>
                                                <span className="ira-tabular">{formatCurrency(loan.emi)}</span>
                                            </div>
                                            <div>
                                                <span className={styles.mcLabel}>Due Day</span>
                                                <span>Day {loan.dueDate}</span>
                                            </div>
                                        </div>

                                        <div>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--ira-text-muted)', marginBottom: '4px' }}>
                                                <span>Repayment Progress</span>
                                                <span className="ira-tabular" style={{ color: 'var(--ira-mint)', fontWeight: 600 }}>{pctPaid}%</span>
                                            </div>
                                            <div style={{ height: '7px', width: '100%', background: 'var(--ira-bg-surface)', borderRadius: '999px', overflow: 'hidden' }}>
                                                <div
                                                    style={{
                                                        height: '100%',
                                                        width: `${pctPaid}%`,
                                                        background: 'linear-gradient(90deg, var(--ira-teal), var(--ira-mint-bright))',
                                                        borderRadius: '999px'
                                                    }}
                                                />
                                            </div>
                                        </div>

                                        <div className={styles.mobileCardActions}>
                                            <Button variant="secondary" size="sm" fullWidth onClick={() => setSelectedLoan(loan)}>
                                                <Eye size={14} /> View Details
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </GlassPanel>

            {/* Loan Detail Modal */}
            <Modal isOpen={!!selectedLoan} onClose={() => setSelectedLoan(null)} title="Loan Details">
                {selectedLoan && (
                    <div className={styles.modalContent}>
                        <div className={styles.modalRow}><strong>Lender</strong><span>{selectedLoan.lenderName}</span></div>
                        {selectedLoan.lenderPhone && <div className={styles.modalRow}><strong>Lender Phone</strong><span>{selectedLoan.lenderPhone}</span></div>}
                        {selectedLoan.lenderEmail && <div className={styles.modalRow}><strong>Lender Email</strong><span>{selectedLoan.lenderEmail}</span></div>}
                        <div className={styles.modalRow}><strong>Status</strong><StatusBadge status={selectedLoan.status} /></div>
                        <div className={styles.modalRow}><strong>Principal Borrowed</strong><span className="ira-tabular">{formatCurrency(selectedLoan.principal)}</span></div>
                        <div className={styles.modalRow}><strong>Interest Rate</strong><span className="ira-tabular">{formatInterestRateLabel(selectedLoan)}</span></div>
                        <div className={styles.modalRow}><strong>Interest Model</strong><span>{isLegacyLoanModel(selectedLoan) ? 'Legacy loan — historical rate basis' : 'Flat Monthly Simple'}</span></div>
                        <div className={styles.modalRow}><strong>Total Interest</strong><span className="ira-tabular">{formatCurrency(selectedLoan.totalInterest)}</span></div>
                        <div className={styles.modalRow}><strong>Total Payable</strong><span className="ira-tabular">{formatCurrency(selectedLoan.totalPayable)}</span></div>
                        <div className={styles.modalRow}><strong>Amount Paid</strong><span className="ira-tabular" style={{ color: 'var(--ira-mint)' }}>{formatCurrency(selectedLoan.amountPaid)}</span></div>
                        <div className={styles.modalRow}><strong>Remaining Balance</strong><span className="ira-tabular" style={{ color: 'var(--ira-coral)' }}>{formatCurrency(selectedLoan.remainingBalance)}</span></div>
                        <div className={styles.modalRow}><strong>Monthly EMI</strong><span className="ira-tabular">{formatCurrency(selectedLoan.emi)}</span></div>
                        <div className={styles.modalRow}><strong>Due Date</strong><span>Day {selectedLoan.dueDate} of each month</span></div>
                        <div className={styles.modalRow}><strong>Start Date</strong><span>{selectedLoan.startDate ? new Date(selectedLoan.startDate).toLocaleDateString() : 'N/A'}</span></div>

                        <div className={styles.modalActions}>
                            <Button variant="outline" onClick={() => setSelectedLoan(null)}>Close</Button>
                            <Button variant="primary" onClick={() => { setSelectedLoan(null); navigate('/borrower/payment-history'); }}>
                                View Payment History
                            </Button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

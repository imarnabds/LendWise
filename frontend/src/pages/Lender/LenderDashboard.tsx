import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Wallet,
  TrendingUp,
  AlertCircle,
  Calendar,
  UserPlus,
  CreditCard,
  BarChart3,
  ArrowUpRight,
  Coins
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { GlassPanel } from '../../design-system/components/GlassPanel';
import { StatCard } from '../../design-system/components/StatCard';
import { SkeletonCards, ErrorState, EmptyState } from '../../design-system/components/StateViews';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from '../../components/ScrollReveal';
import { useAuth } from '../../context/AuthContext';
import { apiGetLoanDashboard, apiGetPayments } from '../../api';
import { onPaymentCreated } from '../../services/socket';
import styles from './LenderDashboard.module.css';

const COLORS = ['#2FE0B0', '#60697A', '#F39A7D'];

interface RecentTxn {
  id: string;
  date: string;
  relatedParty: string;
  amount: number;
  mode: string;
  status: string;
  paymentId?: string;
}

interface DashboardStats {
  totalBorrowers: number;
  totalAmountLent: number;
  totalPaid: number;
  remainingBalance: number;
  activeLoans: number;
  monthlyInterest: number;
  pendingPayments: number;
  overdueAccounts: number;
  loanPortfolio: { name: string; value: number }[];
  incomeData: { name: string; income: number }[];
}

export const LenderDashboard: React.FC = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [timeframe, setTimeframe] = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [recentTxns, setRecentTxns] = useState<RecentTxn[]>([]);

  const [stats, setStats] = useState<DashboardStats>({
    totalBorrowers: 0,
    totalAmountLent: 0,
    totalPaid: 0,
    remainingBalance: 0,
    activeLoans: 0,
    monthlyInterest: 0,
    pendingPayments: 0,
    overdueAccounts: 0,
    loanPortfolio: [],
    incomeData: []
  });

  const fetchDashboard = useCallback(async () => {
    setErrorMsg(null);
    try {
      const [data, pmtData] = await Promise.all([
        apiGetLoanDashboard(timeframe),
        apiGetPayments(undefined, 1, 5).catch(() => ({ payments: [] }))
      ]);
      setStats({
        totalBorrowers: data.totalBorrowers || 0,
        totalAmountLent: data.totalAmountLent || 0,
        totalPaid: data.totalPaid || 0,
        remainingBalance: data.remainingBalance || 0,
        activeLoans: data.activeLoans || 0,
        monthlyInterest: data.monthlyInterest || 0,
        pendingPayments: data.pendingPayments || 0,
        overdueAccounts: data.overdueAccounts || 0,
        loanPortfolio: data.loanPortfolio || [],
        incomeData: data.incomeData || []
      });
      setRecentTxns(pmtData?.payments || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [timeframe]);

  useEffect(() => {
    setLoading(true);
    fetchDashboard();

    const unsubscribe = onPaymentCreated(() => {
      fetchDashboard();
    });
    return () => {
      unsubscribe();
    };
  }, [fetchDashboard]);

  const translatedPortfolio = stats.loanPortfolio.map((item) => ({
    ...item,
    name:
      item.name === 'Active' ? t('common.active') :
      item.name === 'Closed' ? t('common.closed') :
      item.name === 'Overdue' ? t('common.overdue') : item.name
  }));

  const formatINR = (val: number) => `₹${(val || 0).toLocaleString('en-IN')}`;
  const firstName = user?.name?.split(' ')[0] || 'Lender';
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'short', year: 'numeric'
  });

  if (loading && stats.totalAmountLent === 0 && !errorMsg) {
    return (
      <div className={styles.container}>
        <SkeletonCards count={4} />
        <div className={styles.chartsGrid}>
          <div className="ira-skeleton" style={{ height: '340px', borderRadius: '18px' }} />
          <div className="ira-skeleton" style={{ height: '340px', borderRadius: '18px' }} />
        </div>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className={styles.container}>
        <ErrorState message={errorMsg} onRetry={fetchDashboard} />
      </div>
    );
  }

  const quickActions = [
    { label: 'Add Borrower', sub: 'Issue new loan', icon: <UserPlus size={18} />, to: '/lender/add-borrower', accent: 'mint' },
    { label: 'Record Payment', sub: 'Confirm repayment', icon: <CreditCard size={18} />, to: '/lender/record-payment', accent: 'teal' },
    { label: 'Active Loans', sub: `${stats.activeLoans} active`, icon: <Wallet size={18} />, to: '/lender/active-loans', accent: 'neutral' },
    { label: 'Reports', sub: 'Export statements', icon: <BarChart3 size={18} />, to: '/lender/reports', accent: 'coral' }
  ];

  return (
    <div className={styles.container}>
      {/* Welcome / Command Bar */}
      <ScrollReveal immediate direction="up" distance={16} duration={0.45} className={styles.welcomeRow}>
        <div>
          <h2 className={styles.welcomeTitle}>Welcome back, {firstName}</h2>
          <p className={styles.welcomeSub}>{todayLabel} · Portfolio snapshot synchronized live</p>
        </div>
        <button
          type="button"
          className={styles.primaryCta}
          onClick={() => navigate('/lender/add-borrower')}
        >
          <UserPlus size={17} />
          <span>New Loan</span>
        </button>
      </ScrollReveal>

      {/* Primary KPI Grid */}
      <ScrollStagger immediate staggerDelay={0.06} className={styles.statsGrid}>
        <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
          <StatCard
            label={t('dashboard.totalAmountLent', 'Total Lent')}
            value={formatINR(stats.totalAmountLent)}
            subtext={`${stats.activeLoans} active loan${stats.activeLoans === 1 ? '' : 's'}`}
            icon={<Wallet size={19} />}
            tone="mint"
            featured
          />
        </ScrollStaggerItem>
        <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
          <StatCard
            label="Amount Collected"
            value={formatINR(stats.totalPaid)}
            subtext={`Est. monthly interest: ${formatINR(stats.monthlyInterest)}`}
            icon={<Coins size={19} />}
            tone="teal"
          />
        </ScrollStaggerItem>
        <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
          <StatCard
            label={t('dashboard.remainingBalance', 'Outstanding Balance')}
            value={formatINR(stats.remainingBalance)}
            subtext={`${stats.totalBorrowers} active borrower${stats.totalBorrowers === 1 ? '' : 's'}`}
            icon={<TrendingUp size={19} />}
            tone="neutral"
          />
        </ScrollStaggerItem>
        <ScrollStaggerItem direction="up" distance={18} duration={0.45} style={{ display: 'flex', flexDirection: 'column' }}>
          <StatCard
            label={t('dashboard.overdueAccounts', 'Overdue Accounts')}
            value={stats.overdueAccounts}
            subtext={`${stats.pendingPayments} pending follow-up`}
            icon={stats.overdueAccounts > 0 ? <AlertCircle size={19} /> : <Calendar size={19} />}
            tone={stats.overdueAccounts > 0 ? 'coral' : 'mint'}
          />
        </ScrollStaggerItem>
      </ScrollStagger>

      {/* Secondary Mini Stat Strip */}
      <ScrollStagger staggerDelay={0.05} className={styles.miniStrip}>
        <ScrollStaggerItem direction="up" distance={14} duration={0.4}>
          <GlassPanel variant="subtle" padding="sm" radius="md" className={styles.miniTile}>
            <Users size={16} className={styles.mintIcon} />
            <span>{t('dashboard.totalBorrowers', 'Total Borrowers')}:</span>
            <strong className="ira-tabular">{stats.totalBorrowers}</strong>
          </GlassPanel>
        </ScrollStaggerItem>
        <ScrollStaggerItem direction="up" distance={14} duration={0.4}>
          <GlassPanel variant="subtle" padding="sm" radius="md" className={styles.miniTile}>
            <TrendingUp size={16} className={styles.tealIcon} />
            <span>{t('dashboard.monthlyInterest', 'Monthly Interest')}:</span>
            <strong className="ira-tabular">{formatINR(stats.monthlyInterest)}</strong>
          </GlassPanel>
        </ScrollStaggerItem>
        <ScrollStaggerItem direction="up" distance={14} duration={0.4}>
          <GlassPanel variant="subtle" padding="sm" radius="md" className={styles.miniTile}>
            <Calendar size={16} className={styles.coralIcon} />
            <span>{t('dashboard.pendingPayments', 'Pending Payments')}:</span>
            <strong className="ira-tabular">{stats.pendingPayments}</strong>
          </GlassPanel>
        </ScrollStaggerItem>
      </ScrollStagger>

      {/* Quick Actions */}
      <ScrollStagger staggerDelay={0.06} className={styles.quickGrid}>
        {quickActions.map((qa) => (
          <ScrollStaggerItem key={qa.to} direction="up" distance={16} duration={0.42} style={{ display: 'flex' }}>
            <button
              type="button"
              onClick={() => navigate(qa.to)}
              className={styles.quickCard}
              style={{ width: '100%' }}
            >
              <span className={`${styles.quickIcon} ${styles[`qa_${qa.accent}`]}`}>{qa.icon}</span>
              <span className={styles.quickText}>
                <span className={styles.quickLabel}>{qa.label}</span>
                <span className={styles.quickSub}>{qa.sub}</span>
              </span>
              <ArrowUpRight size={16} className={styles.quickArrow} />
            </button>
          </ScrollStaggerItem>
        ))}
      </ScrollStagger>

      {/* Charts */}
      <div className={styles.chartsGrid}>
        <ScrollReveal direction="up" distance={22} duration={0.5} style={{ display: 'flex', flexDirection: 'column' }}>
        <Card
          title={
            timeframe === 'daily' ? 'Daily Collection Trend' :
            timeframe === 'weekly' ? 'Weekly Collection Trend' :
            timeframe === 'yearly' ? 'Yearly Collection Trend' :
            t('dashboard.monthlyIncomeOverview', 'Monthly Collection Trend')
          }
          subtitle="Completed repayments received over time"
          actions={
            <select
              className={styles.timeframeSelect}
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              aria-label="Chart timeframe"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          }
        >
          <div className={styles.chartWrap}>
            {stats.incomeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={290}>
                <AreaChart data={stats.incomeData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="iraIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2FE0B0" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#2FE0B0" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ira-chart-grid)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--ira-text-muted)', fontSize: 12 }} dy={8} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ira-text-muted)', fontSize: 12 }}
                    width={58}
                    tickFormatter={(v: number) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--ira-chart-tooltip-bg)',
                      border: '1px solid var(--ira-chart-tooltip-border)',
                      borderRadius: '12px',
                      color: 'var(--ira-chart-tooltip-fg)',
                      boxShadow: 'var(--ira-shadow-md)'
                    }}
                    formatter={(val: unknown) => [formatINR(Number(val) || 0), 'Collected']}
                  />
                  <Area type="monotone" dataKey="income" stroke="var(--ira-mint)" strokeWidth={2.5} fill="url(#iraIncomeGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                title="No collection data yet"
                description="Completed payments in this period will appear here automatically."
              />
            )}
          </div>
        </Card>
        </ScrollReveal>

        <ScrollReveal direction="up" distance={22} delay={0.08} duration={0.5} style={{ display: 'flex', flexDirection: 'column' }}>
        <Card title={t('dashboard.loanPortfolioStatus', 'Loan Distribution')} subtitle="Status breakdown across portfolio">
          <div className={styles.chartWrap}>
            {translatedPortfolio.some((i) => i.value > 0) ? (
              <>
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={translatedPortfolio}
                      cx="50%"
                      cy="50%"
                      innerRadius={62}
                      outerRadius={92}
                      paddingAngle={4}
                      dataKey="value"
                      stroke="none"
                    >
                      {translatedPortfolio.map((_entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--ira-chart-tooltip-bg)',
                        border: '1px solid var(--ira-chart-tooltip-border)',
                        borderRadius: '12px',
                        color: 'var(--ira-chart-tooltip-fg)',
                        boxShadow: 'var(--ira-shadow-md)'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className={styles.legendContainer}>
                  {translatedPortfolio.map((entry, index) => (
                    <div key={entry.name} className={styles.legendItem}>
                      <span className={styles.legendDot} style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className={styles.legendLabel}>{entry.name}</span>
                      <strong className="ira-tabular">{entry.value}</strong>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState
                title="No loans yet"
                description="Create your first loan to visualize your portfolio mix."
              />
            )}
          </div>
        </Card>
        </ScrollReveal>
      </div>

      {/* Recent Transactions */}
      <ScrollReveal direction="up" distance={22} duration={0.5}>
      <Card
        title="Recent Payment Activity"
        subtitle="Latest repayments recorded on your portfolio"
        noPadding
        actions={
          <button
            type="button"
            className={styles.linkAction}
            onClick={() => navigate('/lender/history')}
          >
            View all <ArrowUpRight size={14} />
          </button>
        }
      >
        {recentTxns.length > 0 ? (
          <div className={styles.txnList}>
            {recentTxns.map((txn) => (
              <div key={txn.paymentId || txn.id} className={styles.txnRow}>
                <div className={styles.txnMeta}>
                  <span className={styles.txnParty}>{txn.relatedParty}</span>
                  <span className={styles.txnSub}>{txn.date} · {txn.mode} · {txn.id}</span>
                </div>
                <div className={styles.txnRight}>
                  <span className={`${styles.txnAmt} ira-tabular`}>+{formatINR(txn.amount)}</span>
                  <StatusBadge status={txn.status} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No recent repayments"
            description="Once you confirm a payment, it will show up here in real time."
          />
        )}
      </Card>
      </ScrollReveal>
    </div>
  );
};

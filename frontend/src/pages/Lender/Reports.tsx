import React, { useState, useEffect, useCallback } from 'react';
import { FileText, FileSpreadsheet, Loader2, BarChart3 } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonCards, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { apiGetReports, apiDownloadReportPdf, apiDownloadReportExcel } from '../../api';
import { onPaymentCreated } from '../../services/socket';
import styles from './Reports.module.css';

interface RevenueTrend {
  name: string;
  principal: number;
  interest: number;
}

interface ConsistencyItem {
  name: string;
  value: number;
  fill?: string;
}

interface Transaction {
  date: string;
  borrower: string;
  lenderName?: string;
  relatedParty?: string;
  type: string;
  amount: number;
  mode: string;
  status: string;
}

interface RawRevenueItem {
  name: string;
  principalCollected: number;
  interestEarned: number;
}

interface RawConsistencyItem {
  name: string;
  value: number;
}

export const LenderReports: React.FC = () => {
  const { success, error } = useToast();
  const { user } = useAuth();
  const { t } = useTranslation();
  const isBorrower = (user?.role || '').toLowerCase() === 'borrower';

  const [revenueTrend, setRevenueTrend] = useState<RevenueTrend[]>([]);
  const [consistency, setConsistency] = useState<ConsistencyItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<'pdf' | 'excel' | null>(null);

  const fetchReports = useCallback(async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const data = await apiGetReports();
      setRevenueTrend(
        ((data.revenueTrend || []) as RawRevenueItem[]).map((item) => ({
          name: item.name,
          principal: item.principalCollected,
          interest: item.interestEarned
        }))
      );
      const fills = ['#2FE0B0', '#F5B951', '#F39A7D'];
      setConsistency(
        ((data.paymentConsistency || []) as RawConsistencyItem[]).map((item, i) => ({
          name: item.name,
          value: item.value,
          fill: fills[i] || '#12BFA0'
        }))
      );
      setTransactions(data.recentTransactions || []);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports();
    const unsubscribe = onPaymentCreated(() => {
      fetchReports();
    });
    return () => {
      unsubscribe();
    };
  }, [fetchReports]);

  const handleExport = async (type: 'pdf' | 'excel') => {
    if (downloading) return;
    setDownloading(type);
    try {
      const blob = type === 'pdf' ? await apiDownloadReportPdf() : await apiDownloadReportExcel();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const ext = type === 'pdf' ? 'pdf' : 'xlsx';
      a.download = `IRA_Financial_Report_${new Date().toISOString().split('T')[0]}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      success(`${type === 'pdf' ? 'PDF' : 'Excel'} report downloaded.`);
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : `Failed to export ${type.toUpperCase()} report.`);
    } finally {
      setDownloading(null);
    }
  };

  if (loading && revenueTrend.length === 0 && transactions.length === 0 && !errorMsg) {
    return (
      <div className={styles.container}>
        <SkeletonCards count={2} />
        <div className="ira-skeleton" style={{ height: '260px', borderRadius: '18px' }} />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className={styles.container}>
        <ErrorState message={errorMsg} onRetry={fetchReports} />
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.headerBar}>
        <div>
          <h2 className={styles.pageHeading}>{t('reports.heading', 'Analytics & Statements')}</h2>
          <p className={styles.pageSub}>
            {isBorrower
              ? t('reports.borrowerSubtitle', 'Your repayment trends, consistency, and downloadable statements')
              : t('reports.lenderSubtitle', 'Revenue trends, repayment consistency, and downloadable summaries')}
          </p>
        </div>
        <div className={styles.headerActions}>
          <Button variant="secondary" onClick={() => handleExport('pdf')} disabled={downloading !== null}>
            {downloading === 'pdf' ? <Loader2 size={16} className="spin" /> : <FileText size={16} />}
            <span>{downloading === 'pdf' ? 'Generating...' : t('reports.exportPdf')}</span>
          </Button>
          <Button variant="primary" onClick={() => handleExport('excel')} disabled={downloading !== null}>
            {downloading === 'excel' ? <Loader2 size={16} className="spin" /> : <FileSpreadsheet size={16} />}
            <span>{downloading === 'excel' ? 'Generating...' : t('reports.exportExcel')}</span>
          </Button>
        </div>
      </div>

      <div className={styles.chartsGrid}>
        <Card
          title={isBorrower ? t('reports.repaymentTrend', 'Repayment Trend') : t('reports.revenueTrend', 'Revenue Collection Trend')}
          subtitle={isBorrower ? t('reports.repaymentTrendSubtitle', 'Principal paid vs interest paid') : t('reports.revenueTrendSubtitle', 'Principal collected vs interest earned')}
        >
          <div
            className={styles.chartContainer}
            role="img"
            aria-label={isBorrower
              ? t('reports.repaymentTrendAria', 'Monthly repayment trend chart showing principal paid and interest paid')
              : t('reports.revenueTrendAria', 'Monthly revenue collection trend chart showing principal collected and interest earned')}
          >
            {revenueTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={290}>
                <AreaChart data={revenueTrend} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="iraPrincipalGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2FE0B0" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#2FE0B0" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="iraInterestGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F39A7D" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#F39A7D" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--ira-glass-border)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--ira-text-muted)', fontSize: 12 }} dy={8} />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'var(--ira-text-muted)', fontSize: 12 }}
                    width={62}
                    tickFormatter={(v: number) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--ira-bg-elevated)',
                      border: '1px solid var(--ira-glass-border-strong)',
                      borderRadius: '12px',
                      color: 'var(--ira-text-primary)'
                    }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '14px', fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="principal"
                    stroke="#2FE0B0"
                    strokeWidth={2.2}
                    fill="url(#iraPrincipalGrad)"
                    name={isBorrower ? t('reports.principalPaid', 'Principal Paid') : t('reports.principalCollected', 'Principal Collected')}
                  />
                  <Area
                    type="monotone"
                    dataKey="interest"
                    stroke="#F39A7D"
                    strokeWidth={2.2}
                    fill="url(#iraInterestGrad)"
                    name={isBorrower ? t('reports.interestPaid', 'Interest Paid') : t('reports.interestEarned', 'Interest Earned')}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={<BarChart3 size={22} />}
                title={isBorrower ? t('reports.noRepaymentTrend', 'No repayment trend yet') : t('reports.noRevenueTrend', 'No revenue trend yet')}
                description={t('reports.trendEmptyDesc', 'Completed repayments will populate this trend automatically.')}
              />
            )}
          </div>
        </Card>

        <Card
          title={t('reports.paymentConsistency', 'Payment Consistency Status')}
          subtitle={isBorrower ? t('reports.borrowerConsistencySubtitle', 'Your repayment day distribution') : t('reports.paymentConsistencySubtitle', 'Repayment day distribution')}
        >
          <div
            className={styles.chartContainer}
            role="img"
            aria-label={t('reports.consistencyAria', 'Horizontal bar chart showing payment timing consistency across on time, late, and overdue buckets')}
          >
            {consistency.some((c) => c.value > 0) ? (
              <ResponsiveContainer width="100%" height={290}>
                <BarChart data={consistency} layout="vertical" margin={{ top: 10, right: 24, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--ira-glass-border)" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} width={118} tick={{ fill: 'var(--ira-text-secondary)', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: 'var(--ira-overlay-subtle)' }}
                    contentStyle={{
                      backgroundColor: 'var(--ira-bg-elevated)',
                      border: '1px solid var(--ira-glass-border-strong)',
                      borderRadius: '12px',
                      color: 'var(--ira-text-primary)'
                    }}
                  />
                  <Bar dataKey="value" barSize={26} radius={[0, 8, 8, 0]} label={{ position: 'right', fill: 'var(--ira-text-primary)', fontSize: 12 }} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                icon={<BarChart3 size={22} />}
                title={t('reports.noConsistencyData', 'No consistency data')}
                description={t('reports.consistencyEmptyDesc', 'Payment timing statistics appear once repayments are logged.')}
              />
            )}
          </div>
        </Card>
      </div>

      <Card title={t('reports.recentTransactions')} noPadding>
        {transactions.length > 0 ? (
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>{t('reports.date')}</th>
                  <th>{isBorrower ? t('reports.lender', 'Lender') : t('reports.borrower')}</th>
                  <th>{t('reports.type')}</th>
                  <th>{t('reports.amount')}</th>
                  <th>{t('reports.mode')}</th>
                  <th>{t('reports.status')}</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((row, i) => (
                  <tr key={`${row.date}-${row.relatedParty || row.borrower}-${i}`}>
                    <td>{row.date}</td>
                    <td className={styles.strongCell}>{row.relatedParty || row.borrower}</td>
                    <td>{row.type}</td>
                    <td className={`${styles.amtCell} ira-tabular`}>₹{row.amount.toLocaleString('en-IN')}</td>
                    <td>{row.mode}</td>
                    <td><StatusBadge status={row.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No recent transactions"
            description="Recorded repayments will appear in this report table."
          />
        )}
      </Card>
    </div>
  );
};

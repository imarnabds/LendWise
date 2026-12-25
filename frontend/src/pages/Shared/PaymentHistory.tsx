import React, { useState, useEffect, useCallback } from 'react';
import { Search, History } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonTable, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import { useAuth } from '../../context/AuthContext';
import { apiGetPayments } from '../../api';
import { onPaymentCreated } from '../../services/socket';
import styles from '../Lender/BorrowerList.module.css';

interface PaymentRecord {
  id: string;
  paymentId?: string;
  date: string;
  relatedParty: string;
  type: string;
  amount: number;
  mode: string;
  status: string;
  ref: string;
}

interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
}

export const PaymentHistory: React.FC = () => {
  const { role } = useAuth();
  const { t } = useTranslation();
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta | null>(null);
  const PAGE_LIMIT = 20;

  useEffect(() => {
    const id = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const fetchPayments = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiGetPayments(searchTerm || undefined, currentPage, PAGE_LIMIT);
      setPayments(data.payments || []);
      if (data.pagination) setPaginationMeta(data.pagination);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load payment history.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, currentPage]);

  useEffect(() => {
    fetchPayments();
    const unsubscribe = onPaymentCreated(() => {
      fetchPayments();
    });
    return () => {
      unsubscribe();
    };
  }, [fetchPayments]);

  const formatINR = (v: number) => `₹${(v || 0).toLocaleString('en-IN')}`;

  return (
    <div className={styles.container}>
      <Card
        title={t('paymentHistory.detailedLogs', 'Transaction Ledger')}
        subtitle="Immutable history of confirmed repayments"
        noPadding
      >
        <div className={styles.header}>
          <div className={styles.searchBox}>
            <Search size={18} className={styles.searchIcon} aria-hidden="true" />
            <input
              type="text"
              placeholder={role === 'lender' ? t('paymentHistory.searchLender') : t('paymentHistory.searchBorrower')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className={styles.searchInput}
              aria-label="Search payment history"
            />
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={6} />
        ) : errorMsg ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={errorMsg} onRetry={fetchPayments} />
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={<History size={24} />}
            title="No transactions found"
            description={searchTerm
              ? 'No payments match your search query.'
              : t('paymentHistory.noTransactions', 'Confirmed repayments will appear here automatically.')}
          />
        ) : (
          <>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('paymentHistory.reference')}</th>
                    <th>{t('paymentHistory.date')}</th>
                    <th>{role === 'lender' ? t('paymentHistory.borrowerName') : t('paymentHistory.lenderName')}</th>
                    <th>{t('paymentHistory.paymentType')}</th>
                    <th>{t('paymentHistory.amount')}</th>
                    <th>{t('paymentHistory.method')}</th>
                    <th>{t('borrowerList.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((row) => (
                    <tr key={row.paymentId || row.ref || row.id}>
                      <td className={styles.subMeta} style={{ fontFamily: 'monospace' }}>{row.ref || row.id || 'N/A'}</td>
                      <td>{row.date || 'N/A'}</td>
                      <td className={styles.nameCell}>{row.relatedParty || 'Unknown'}</td>
                      <td>{row.type || 'N/A'}</td>
                      <td className={`${styles.balanceCell} ira-tabular`}>{formatINR(row.amount)}</td>
                      <td>{row.mode || 'N/A'}</td>
                      <td><StatusBadge status={row.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.mobileCards}>
              {payments.map((row) => (
                <div key={row.paymentId || row.ref || row.id} className={styles.mobileCard}>
                  <div className={styles.mobileCardTop}>
                    <div>
                      <div className={styles.nameCell}>{row.relatedParty || 'Unknown'}</div>
                      <div className={styles.subMeta}>{row.date} · {row.mode}</div>
                    </div>
                    <StatusBadge status={row.status} />
                  </div>
                  <div className={styles.mobileCardGrid}>
                    <div>
                      <span className={styles.mcLabel}>Amount</span>
                      <span className={`${styles.balanceCell} ira-tabular`}>{formatINR(row.amount)}</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Reference</span>
                      <span style={{ fontSize: '0.78rem', fontFamily: 'monospace' }}>{row.ref || row.id}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {paginationMeta && paginationMeta.totalPages > 1 && (
          <div className={styles.paginationBar}>
            <Button variant="secondary" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}>
              Prev
            </Button>
            <span className={styles.pageInfo}>
              Page {paginationMeta.currentPage} of {paginationMeta.totalPages} · {paginationMeta.totalRecords} records
            </span>
            <Button variant="secondary" size="sm" disabled={currentPage >= paginationMeta.totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};

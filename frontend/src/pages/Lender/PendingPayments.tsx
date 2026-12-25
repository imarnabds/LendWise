import React, { useState, useEffect, useCallback } from 'react';
import { Search, Eye, CheckCircle2, CreditCard, Phone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonTable, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import { apiGetPendingPayments } from '../../api';
import styles from './BorrowerList.module.css';

interface PendingPayment {
  id: string;
  name: string;
  interestComponent: number;
  principalComponent: number;
  amountPaid: number;
  amountDue: number;
  dueDate: string;
  daysLate: number;
  contact: string;
  status: string;
}

interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
}

export const PendingPayments: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta | null>(null);
  const [selectedLoan, setSelectedLoan] = useState<PendingPayment | null>(null);
  const PAGE_LIMIT = 20;

  const fetchPending = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiGetPendingPayments(statusFilter, currentPage, PAGE_LIMIT);
      setPayments(data.pendingPayments || []);
      if (data.pagination) setPaginationMeta(data.pagination);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load pending payments.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, currentPage]);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const filteredPayments = payments.filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatINR = (v: number) => `₹${(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

  return (
    <div className={styles.container}>
      <Card noPadding>
        <div className={styles.header}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} size={18} aria-hidden="true" />
            <input
              type="text"
              placeholder="Search on current page..."
              className={styles.searchInput}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search pending payments"
            />
          </div>

          <div className={styles.filterBox}>
            <select
              className={styles.filterSelect}
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              aria-label="Filter by severity"
            >
              <option value="All">All Pending</option>
              <option value="OVERDUE">Overdue</option>
              <option value="PARTIAL">Partial</option>
            </select>
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={5} />
        ) : errorMsg ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={errorMsg} onRetry={fetchPending} />
          </div>
        ) : filteredPayments.length === 0 ? (
          <EmptyState
            icon={<CheckCircle2 size={24} />}
            title="All caught up"
            description={t('pendingPayments.noPending', 'No overdue or pending repayments require action right now.')}
          />
        ) : (
          <>
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('borrowerList.borrowerName')}</th>
                    <th>Interest Due</th>
                    <th>Remaining Due</th>
                    <th>{t('borrowerList.dueDate')}</th>
                    <th>{t('pendingPayments.daysLate')}</th>
                    <th>{t('pendingPayments.contact')}</th>
                    <th>{t('pendingPayments.severity')}</th>
                    <th className={styles.rightCell}>{t('borrowerList.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPayments.map((payment) => (
                    <tr key={payment.id}>
                      <td className={styles.nameCell}>{payment.name}</td>
                      <td className="ira-tabular">{formatINR(payment.interestComponent)}</td>
                      <td className="ira-tabular" style={{ color: 'var(--ira-coral)', fontWeight: 600 }}>
                        {formatINR(payment.amountDue)}
                      </td>
                      <td>{new Date(payment.dueDate).toLocaleDateString()}</td>
                      <td className="ira-tabular"><strong>{payment.daysLate}</strong> days</td>
                      <td>{payment.contact}</td>
                      <td><StatusBadge status={payment.status} /></td>
                      <td>
                        <div className={styles.actionButtons}>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => setSelectedLoan(payment)}
                            aria-label={`View details for ${payment.name}`}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            onClick={() => navigate('/lender/record-payment', { state: { loanId: payment.id, from: '/lender/pending-payments' } })}
                            aria-label={`Record payment for ${payment.name}`}
                          >
                            <CreditCard size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={styles.mobileCards}>
              {filteredPayments.map((payment) => (
                <div key={payment.id} className={styles.mobileCard}>
                  <div className={styles.mobileCardTop}>
                    <div>
                      <div className={styles.nameCell}>{payment.name}</div>
                      <div className={styles.subMeta} style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Phone size={12} /> {payment.contact}
                      </div>
                    </div>
                    <StatusBadge status={payment.status} />
                  </div>
                  <div className={styles.mobileCardGrid}>
                    <div>
                      <span className={styles.mcLabel}>Amount Due</span>
                      <span className="ira-tabular" style={{ color: 'var(--ira-coral)', fontWeight: 600 }}>
                        {formatINR(payment.amountDue)}
                      </span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Days Late</span>
                      <span className="ira-tabular">{payment.daysLate} days</span>
                    </div>
                  </div>
                  <div className={styles.mobileCardActions}>
                    <Button variant="secondary" size="sm" onClick={() => setSelectedLoan(payment)}>Details</Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => navigate('/lender/record-payment', { state: { loanId: payment.id, from: '/lender/pending-payments' } })}
                    >
                      Record Payment
                    </Button>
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

      <Modal isOpen={!!selectedLoan} onClose={() => setSelectedLoan(null)} title="Pending Payment Details">
        {selectedLoan && (
          <div className={styles.modalContent}>
            <div className={styles.modalRow}><strong>Borrower</strong><span>{selectedLoan.name}</span></div>
            <div className={styles.modalRow}><strong>Contact</strong><span>{selectedLoan.contact}</span></div>
            <div className={styles.modalRow}><strong>Status</strong><StatusBadge status={selectedLoan.status} /></div>
            <div className={styles.modalRow}><strong>Due Date</strong><span>{new Date(selectedLoan.dueDate).toLocaleDateString()}</span></div>
            <div className={styles.modalRow}><strong>Days Late</strong><span>{selectedLoan.daysLate} days</span></div>
            <div className={styles.modalRow}><strong>Interest Due</strong><span className="ira-tabular">{formatINR(selectedLoan.interestComponent)}</span></div>
            <div className={styles.modalRow}><strong>Paid This Cycle</strong><span className="ira-tabular">{formatINR(selectedLoan.amountPaid)}</span></div>
            <div className={styles.modalRow}>
              <strong>Remaining Due</strong>
              <span className="ira-tabular" style={{ color: 'var(--ira-coral)' }}>{formatINR(selectedLoan.amountDue)}</span>
            </div>
            <div className={styles.modalActions}>
              <Button variant="outline" onClick={() => setSelectedLoan(null)}>Close</Button>
              <Button
                variant="primary"
                onClick={() => navigate('/lender/record-payment', { state: { loanId: selectedLoan.id, from: '/lender/pending-payments' } })}
              >
                Record Payment
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

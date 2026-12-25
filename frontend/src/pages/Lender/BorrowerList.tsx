import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Filter, Eye, Trash2, CreditCard, CheckCircle2, AlertTriangle, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/Card';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { StatusBadge } from '../../design-system/components/StatusBadge';
import { SkeletonTable, EmptyState, ErrorState } from '../../design-system/components/StateViews';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { apiGetLoans, apiDeleteLoan, apiUpdateLoan, apiRecordPayment, apiGetPaymentByIdempotencyKey } from '../../api';
import { classifyPaymentError, executeIdempotentPaymentWithRetry } from '../../utils/paymentRetry';
import {
  StoredPaymentIntent,
  generatePaymentIntentKey,
  getPendingPaymentIntent,
  savePendingPaymentIntent,
  markPaymentIntentUncertain,
  markPaymentIntentReconciliationRequired,
  clearPendingPaymentIntent,
} from '../../utils/paymentIntentStore';
import { onPaymentCreated } from '../../services/socket';
import { formatInterestRateLabel, isLegacyLoanModel } from '../../utils/interest';
import styles from './BorrowerList.module.css';

interface Borrower {
  id: string;
  name: string;
  amount: number;
  remainingBalance: number;
  interest: string;
  interestRate?: number;
  interestModel?: string;
  interestRateUnit?: string | null;
  isLegacyInterestModel?: boolean;
  interestRateLabel?: string;
  startDate: string;
  emi: number;
  dueDate: string;
  status: string;
  monthlyInterest: number;
  phone?: string;
}

interface LoanApiRow {
  loanId?: string;
  id?: string;
  borrowerName?: string;
  name?: string;
  principal?: number;
  amount?: number;
  remainingBalance?: number;
  interest?: string;
  interestRate?: number;
  interestModel?: string;
  interestRateUnit?: string | null;
  isLegacyInterestModel?: boolean;
  interestRateLabel?: string;
  startDate: string;
  emi?: number;
  dueDate?: string;
  status?: string;
  monthlyInterest?: number;
  borrowerPhone?: string;
  phone?: string;
}

interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  limit: number;
}

export const BorrowerList: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const ownerUserId = user?.id || '';
  const { success, error } = useToast();

  const [borrowers, setBorrowers] = useState<Borrower[]>([]);
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedLoan, setSelectedLoan] = useState<Borrower | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Borrower | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRecordingInterest, setIsRecordingInterest] = useState(false);
  const [unresolvedInterestIntent, setUnresolvedInterestIntent] = useState<StoredPaymentIntent | null>(null);
  const [interestStorageError, setInterestStorageError] = useState<string | null>(null);
  const [reconcileMsg, setReconcileMsg] = useState<string | null>(null);
  const interestInFlightRef = useRef(false);

  const interestScope = (loanId: string) => `interest:${loanId}`;

  useEffect(() => {
    setReconcileMsg(null);
    setInterestStorageError(null);
    if (!selectedLoan || !ownerUserId) {
      setUnresolvedInterestIntent(null);
      return;
    }
    try {
      setUnresolvedInterestIntent(getPendingPaymentIntent(ownerUserId, interestScope(selectedLoan.id)));
    } catch (err: unknown) {
      setInterestStorageError(err instanceof Error ? err.message : 'Durable payment storage unavailable.');
      setUnresolvedInterestIntent(null);
    }
  }, [selectedLoan, ownerUserId]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta | null>(null);
  const PAGE_LIMIT = 20;

  // Debounce search (300ms)
  useEffect(() => {
    const id = setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [searchInput]);

  const fetchLoans = useCallback(async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const data = await apiGetLoans({ search: searchTerm, status: statusFilter, page: currentPage, limit: PAGE_LIMIT });
      const loans: Borrower[] = ((data.data || []) as LoanApiRow[]).map((l) => ({
        id: l.loanId || l.id || '',
        name: l.borrowerName || l.name || 'Borrower',
        amount: l.principal ?? l.amount ?? 0,
        remainingBalance: l.remainingBalance ?? l.principal ?? l.amount ?? 0,
        interest: formatInterestRateLabel(l),
        interestRate: l.interestRate,
        interestModel: l.interestModel,
        interestRateUnit: l.interestRateUnit,
        isLegacyInterestModel: l.isLegacyInterestModel ?? isLegacyLoanModel(l),
        interestRateLabel: l.interestRateLabel,
        startDate: l.startDate,
        emi: l.emi || 0,
        dueDate: l.dueDate || '—',
        status: l.status || 'Active',
        monthlyInterest: l.monthlyInterest || 0,
        phone: l.borrowerPhone || l.phone
      }));
      setBorrowers(loans);
      if (data.pagination) setPaginationMeta(data.pagination);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load active loans.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, statusFilter, currentPage]);

  useEffect(() => {
    fetchLoans();
    const unsubscribe = onPaymentCreated(() => {
      fetchLoans();
    });
    return () => {
      unsubscribe();
    };
  }, [fetchLoans]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await apiDeleteLoan(deleteTarget.id);
      success('Loan moved to Borrower History.');
      setDeleteTarget(null);
      fetchLoans();
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Failed to delete loan.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleInterestPaid = async (loan: Borrower) => {
    if (interestInFlightRef.current || isRecordingInterest) return;
    if (!ownerUserId) {
      error('Authenticated lender identity is required before recording a payment.');
      return;
    }
    const scope = interestScope(loan.id);
    let existing: StoredPaymentIntent | null = null;
    try {
      existing = getPendingPaymentIntent(ownerUserId, scope);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Durable payment protection unavailable.';
      setInterestStorageError(msg);
      error(msg);
      return;
    }

    if (existing?.status === 'reconciliation_required') {
      error('Reconciliation is required before retrying or creating a new interest payment.');
      return;
    }

    const attemptKey = existing ? existing.idempotencyKey : generatePaymentIntentKey('ira-int');
    const immutablePayload = existing
      ? { ...existing.payload }
      : {
          loanId: loan.id,
          amount: loan.monthlyInterest,
          interestPortion: loan.monthlyInterest,
          paymentDate: new Date().toISOString().split('T')[0],
          mode: 'Cash',
        };

    // Mandatory durable persistence with read-back verification BEFORE network call
    let saved: StoredPaymentIntent;
    try {
      saved = savePendingPaymentIntent(ownerUserId, scope, {
        idempotencyKey: attemptKey,
        payload: immutablePayload,
        status: 'submitting',
        lastErrorMessage: existing?.lastErrorMessage,
        lastErrorCode: existing?.lastErrorCode,
      });
      setInterestStorageError(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Durable payment storage write failed. Payment was NOT submitted.';
      setInterestStorageError(msg);
      error(msg);
      return;
    }
    setUnresolvedInterestIntent(saved);

    interestInFlightRef.current = true;
    setIsRecordingInterest(true);
    try {
      await executeIdempotentPaymentWithRetry(
        (preservedKey) => apiRecordPayment({
          ...immutablePayload,
          idempotencyKey: preservedKey
        }),
        { idempotencyKey: attemptKey, maxRetries: 1, baseDelayMs: 500 }
      );
      clearPendingPaymentIntent(ownerUserId, scope);
      setUnresolvedInterestIntent(null);
      setReconcileMsg(null);
      success('Interest payment recorded.');
      setSelectedLoan(null);
      fetchLoans();
    } catch (err: unknown) {
      const classified = classifyPaymentError(err);
      if (classified.reconciliationRequired) {
        const locked = markPaymentIntentReconciliationRequired(ownerUserId, scope, classified.message, classified.errorCode);
        setUnresolvedInterestIntent(locked);
      } else if (classified.mustPreserveIntent) {
        const frozen = markPaymentIntentUncertain(ownerUserId, scope, classified.message, classified.errorCode);
        setUnresolvedInterestIntent(frozen);
      } else if (classified.definitiveRejection) {
        clearPendingPaymentIntent(ownerUserId, scope);
        setUnresolvedInterestIntent(null);
      }
      error(classified.message);
    } finally {
      interestInFlightRef.current = false;
      setIsRecordingInterest(false);
    }
  };

  const handleReconcileInterest = async () => {
    if (!ownerUserId || !unresolvedInterestIntent) return;
    try {
      const res = await apiGetPaymentByIdempotencyKey(unresolvedInterestIntent.idempotencyKey);
      if (res?.found && res.payment) {
        setReconcileMsg(`Confirmed on server (ref: ${res.payment.reference || res.payment._id}, ₹${res.payment.amount}). Safe to acknowledge & clear.`);
      } else {
        setReconcileMsg('No payment found on server for this reference. Safe to clear after ledger review.');
      }
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Unable to check server status.');
    }
  };

  const handleInterestOverdue = async (loan: Borrower) => {
    try {
      await apiUpdateLoan(loan.id, { status: 'Overdue' });
      success('Loan marked as Overdue.');
      setSelectedLoan(null);
      fetchLoans();
    } catch (err: unknown) {
      error(err instanceof Error ? err.message : 'Failed to mark loan as Overdue.');
    }
  };

  const formatINR = (v: number) => `₹${(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

  return (
    <div className={styles.container}>
      <Card noPadding>
        <div className={styles.header}>
          <div className={styles.searchBox}>
            <Search className={styles.searchIcon} size={18} aria-hidden="true" />
            <input
              type="text"
              placeholder={t('borrowerList.searchPlaceholder') || 'Search by borrower name...'}
              className={styles.searchInput}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search loans by borrower name"
            />
          </div>

          <div className={styles.toolbarRight}>
            <div className={styles.filterBox}>
              <Filter size={16} className={styles.filterIcon} aria-hidden="true" />
              <select
                className={styles.filterSelect}
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                aria-label="Filter by loan status"
              >
                <option value="All">{t('borrowerList.allStatuses')}</option>
                <option value="Active">{t('common.active')}</option>
                <option value="Overdue">{t('common.overdue')}</option>
                <option value="Closed">{t('common.closed')}</option>
              </select>
            </div>
            <Button variant="primary" size="sm" onClick={() => navigate('/lender/add-borrower')}>
              <Plus size={16} /> New Loan
            </Button>
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={6} />
        ) : errorMsg ? (
          <div style={{ padding: '1.5rem' }}>
            <ErrorState message={errorMsg} onRetry={fetchLoans} />
          </div>
        ) : borrowers.length === 0 ? (
          <EmptyState
            title="No loans found"
            description={searchTerm || statusFilter !== 'All'
              ? 'Try adjusting your search query or status filter.'
              : 'Create your first borrower relationship to start tracking loans.'}
            action={
              !searchTerm && statusFilter === 'All' ? (
                <Button variant="primary" onClick={() => navigate('/lender/add-borrower')}>
                  <Plus size={16} /> Add Borrower
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className={styles.tableContainer}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{t('borrowerList.borrowerName')}</th>
                    <th>{t('borrowerList.principal')}</th>
                    <th>Outstanding</th>
                    <th>{t('borrowerList.interest')}</th>
                    <th>{t('borrowerList.monthlyInterest')}</th>
                    <th>{t('borrowerList.dueDate')}</th>
                    <th>{t('borrowerList.status')}</th>
                    <th className={styles.rightCell}>{t('borrowerList.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {borrowers.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <div className={styles.nameCell}>{b.name}</div>
                        {b.phone && <div className={styles.subMeta}>{b.phone}</div>}
                      </td>
                      <td className="ira-tabular">{formatINR(b.amount)}</td>
                      <td className={`${styles.balanceCell} ira-tabular`}>{formatINR(b.remainingBalance)}</td>
                      <td>{b.interest}</td>
                      <td className="ira-tabular">{formatINR(b.monthlyInterest)}</td>
                      <td>Day {b.dueDate}</td>
                      <td><StatusBadge status={b.status} /></td>
                      <td>
                        <div className={styles.actionButtons}>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            title="View Details"
                            aria-label={`View details for ${b.name}`}
                            onClick={() => setSelectedLoan(b)}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            className={styles.iconBtn}
                            title="Record Payment"
                            aria-label={`Record payment for ${b.name}`}
                            disabled={b.status === 'Closed'}
                            onClick={() => navigate('/lender/record-payment', { state: { loanId: b.id } })}
                          >
                            <CreditCard size={16} />
                          </button>
                          <button
                            type="button"
                            className={`${styles.iconBtn} ${styles.deleteBtn}`}
                            title="Move to History"
                            aria-label={`Archive loan for ${b.name}`}
                            onClick={() => setDeleteTarget(b)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className={styles.mobileCards}>
              {borrowers.map((b) => (
                <div key={b.id} className={styles.mobileCard}>
                  <div className={styles.mobileCardTop}>
                    <div>
                      <div className={styles.nameCell}>{b.name}</div>
                      {b.phone && <div className={styles.subMeta}>{b.phone}</div>}
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className={styles.mobileCardGrid}>
                    <div>
                      <span className={styles.mcLabel}>Principal</span>
                      <span className="ira-tabular">{formatINR(b.amount)}</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Outstanding</span>
                      <span className={`${styles.balanceCell} ira-tabular`}>{formatINR(b.remainingBalance)}</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Rate</span>
                      <span>{b.interest}</span>
                    </div>
                    <div>
                      <span className={styles.mcLabel}>Due</span>
                      <span>Day {b.dueDate}</span>
                    </div>
                  </div>
                  <div className={styles.mobileCardActions}>
                    <Button variant="secondary" size="sm" onClick={() => setSelectedLoan(b)}>
                      <Eye size={14} /> Details
                    </Button>
                    {b.status !== 'Closed' && (
                      <Button variant="primary" size="sm" onClick={() => navigate('/lender/record-payment', { state: { loanId: b.id } })}>
                        <CreditCard size={14} /> Pay
                      </Button>
                    )}
                    <Button variant="destructive" size="sm" onClick={() => setDeleteTarget(b)} aria-label="Archive loan">
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {paginationMeta && paginationMeta.totalPages > 1 && (
          <div className={styles.paginationBar}>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </Button>
            <span className={styles.pageInfo}>
              Page {paginationMeta.currentPage} of {paginationMeta.totalPages} · {paginationMeta.totalRecords} records
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={currentPage >= paginationMeta.totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </Card>

      {/* Loan Detail Modal */}
      <Modal
        isOpen={!!selectedLoan}
        onClose={() => setSelectedLoan(null)}
        title="Loan Details"
      >
        {selectedLoan && (
          <div className={styles.modalContent}>
            <div className={styles.modalRow}><strong>Borrower</strong><span>{selectedLoan.name}</span></div>
            <div className={styles.modalRow}><strong>Status</strong><StatusBadge status={selectedLoan.status} /></div>
            <div className={styles.modalRow}><strong>Principal Amount</strong><span className="ira-tabular">{formatINR(selectedLoan.amount)}</span></div>
            <div className={styles.modalRow}><strong>Remaining Balance</strong><span className={`${styles.balanceCell} ira-tabular`}>{formatINR(selectedLoan.remainingBalance)}</span></div>
            <div className={styles.modalRow}><strong>Interest Rate</strong><span>{selectedLoan.interest}</span></div>
            <div className={styles.modalRow}><strong>Started On</strong><span>{selectedLoan.startDate ? new Date(selectedLoan.startDate).toLocaleDateString() : '—'}</span></div>
            <div className={styles.modalRow}><strong>Due Day</strong><span>Day {selectedLoan.dueDate} of month</span></div>
            <div className={styles.modalRow}><strong>Estimated EMI</strong><span className="ira-tabular">{formatINR(selectedLoan.emi)}</span></div>
            <div className={styles.modalRow}><strong>Monthly Interest</strong><span className="ira-tabular">{formatINR(selectedLoan.monthlyInterest)}</span></div>

            {interestStorageError && (
              <div role="alert" style={{ padding: '0.7rem 0.85rem', borderRadius: '8px', background: 'var(--ira-alert-error-bg)', border: '1px solid var(--ira-alert-error-border)', color: 'var(--ira-alert-error-strong)', fontSize: '0.84rem', marginTop: '0.5rem' }}>
                <strong>Durable Payment Protection Unavailable:</strong> {interestStorageError}
              </div>
            )}

            {unresolvedInterestIntent && (
              <div
                role="alert"
                style={{
                  padding: '0.7rem 0.85rem',
                  borderRadius: '8px',
                  background: unresolvedInterestIntent.status === 'reconciliation_required' ? 'var(--ira-alert-error-bg)' : 'var(--ira-alert-warn-bg)',
                  border: `1px solid ${unresolvedInterestIntent.status === 'reconciliation_required' ? 'var(--ira-alert-error-border)' : 'var(--ira-alert-warn-border)'}`,
                  color: unresolvedInterestIntent.status === 'reconciliation_required' ? 'var(--ira-alert-error-fg)' : 'var(--ira-alert-warn-fg)',
                  fontSize: '0.84rem',
                  marginTop: '0.5rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.4rem'
                }}
              >
                <span>
                  {unresolvedInterestIntent.status === 'reconciliation_required'
                    ? 'Reconciliation required: '
                    : 'Unresolved interest payment: '}
                  {formatINR(unresolvedInterestIntent.payload.amount)} (ref:{' '}
                  <code>{unresolvedInterestIntent.idempotencyKey}</code>). Do not create a duplicate payment.
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Button variant="outline" size="sm" onClick={handleReconcileInterest}>
                    Check Server Status
                  </Button>
                  {reconcileMsg && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        clearPendingPaymentIntent(ownerUserId, interestScope(selectedLoan.id));
                        setUnresolvedInterestIntent(null);
                        setReconcileMsg(null);
                      }}
                    >
                      Acknowledge & Clear
                    </Button>
                  )}
                </div>
                {reconcileMsg && <span style={{ color: 'var(--ira-alert-warn-fg)' }}>{reconcileMsg}</span>}
              </div>
            )}

            {selectedLoan.status !== 'Closed' && (
              <div className={styles.quickStatusRow}>
                {(selectedLoan.monthlyInterest > 0 || unresolvedInterestIntent) && (
                  <Button
                    variant="secondary"
                    size="sm"
                    isLoading={isRecordingInterest}
                    disabled={isRecordingInterest || unresolvedInterestIntent?.status === 'reconciliation_required'}
                    onClick={() => handleInterestPaid(selectedLoan)}
                  >
                    <CheckCircle2 size={14} />{' '}
                    {unresolvedInterestIntent?.status === 'reconciliation_required'
                      ? 'Reconciliation Required'
                      : unresolvedInterestIntent
                        ? 'Retry Same Interest Payment'
                        : 'Mark Interest Paid'}
                  </Button>
                )}
                {selectedLoan.status !== 'Overdue' && (
                  <Button variant="outline" size="sm" disabled={Boolean(unresolvedInterestIntent)} onClick={() => handleInterestOverdue(selectedLoan)}>
                    <AlertTriangle size={14} /> Mark Overdue
                  </Button>
                )}
              </div>
            )}

            <div className={styles.modalActions}>
              <Button variant="outline" onClick={() => setSelectedLoan(null)}>Close</Button>
              {selectedLoan.status !== 'Closed' && (
                <Button
                  variant="primary"
                  disabled={Boolean(unresolvedInterestIntent)}
                  onClick={() => navigate('/lender/record-payment', { state: { loanId: selectedLoan.id } })}
                >
                  Record Payment
                </Button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Archive Confirmation Modal (replaces native window.confirm) */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title="Move Loan to History"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={isDeleting}>Cancel</Button>
            <Button variant="destructive" onClick={confirmDelete} isLoading={isDeleting}>Archive Loan</Button>
          </>
        }
      >
        <p style={{ lineHeight: 1.6, margin: 0 }}>
          Move <strong>{deleteTarget?.name}</strong>&apos;s loan record to Borrower History? Payment history is preserved safely in the ledger.
        </p>
      </Modal>
    </div>
  );
};

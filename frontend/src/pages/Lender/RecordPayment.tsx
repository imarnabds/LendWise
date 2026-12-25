import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { Card } from '../../components/Card';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { apiGetLoans, apiRecordPayment, apiGetPaymentByIdempotencyKey } from '../../api';
import { classifyPaymentError, ClassifiedPaymentError, executeIdempotentPaymentWithRetry } from '../../utils/paymentRetry';
import {
    StoredPaymentIntent,
    PaymentIntentStorageError,
    generatePaymentIntentKey,
    getPendingPaymentIntent,
    savePendingPaymentIntent,
    markPaymentIntentUncertain,
    markPaymentIntentReconciliationRequired,
    clearPendingPaymentIntent,
} from '../../utils/paymentIntentStore';
import styles from './RecordPayment.module.css';

const RECORD_PAYMENT_SCOPE = 'web_record_payment';

interface BorrowerOption {
    id: string;
    name: string;
    principalAmount: number;
    interestRate: number;
    remainingBalance: number;
    emi: number;
}

interface LoanApiItem {
    loanId?: string;
    id?: string;
    borrowerName?: string;
    name?: string;
    principal?: number;
    amount?: number;
    interestRate?: number | string;
    interest?: string;
    remainingBalance?: number;
    emi?: number;
    status?: string;
}

interface ReconcileSummary {
    found: boolean;
    message: string;
}

export const RecordPayment: React.FC = () => {
    const { user } = useAuth();
    const ownerUserId = user?.id || '';
    const { success, error } = useToast();
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const [borrowerOptions, setBorrowerOptions] = useState<BorrowerOption[]>([]);
    const [loadingLoans, setLoadingLoans] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [storageError, setStorageError] = useState<string | null>(null);
    const [selectedBorrower, setSelectedBorrower] = useState('');
    const [formData, setFormData] = useState({
        paymentDate: new Date().toISOString().split('T')[0],
        amountPaid: '',
        paymentMode: 'UPI',
        interestPaid: '',
        principalPaid: '',
        notes: ''
    });
    const [showPrincipal, setShowPrincipal] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [isReconciling, setIsReconciling] = useState(false);
    const [reconcileSummary, setReconcileSummary] = useState<ReconcileSummary | null>(null);
    const [submitFeedback, setSubmitFeedback] = useState<ClassifiedPaymentError | null>(null);
    const [unresolvedIntent, setUnresolvedIntent] = useState<StoredPaymentIntent | null>(null);
    const idempotencyKeyRef = useRef<string>(generatePaymentIntentKey('web-pay'));

    const isIntentFrozen = unresolvedIntent !== null;
    const isReconciliationRequired = unresolvedIntent?.status === 'reconciliation_required';

    // Restore ONLY the authenticated owner's unresolved intent (never cross-account)
    useEffect(() => {
        setUnresolvedIntent(null);
        setReconcileSummary(null);
        setSubmitFeedback(null);
        setStorageError(null);

        if (!ownerUserId) {
            return;
        }

        try {
            const stored = getPendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE);
            if (!stored) {
                idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
                return;
            }
            idempotencyKeyRef.current = stored.idempotencyKey;
            setUnresolvedIntent(stored);
            setSelectedBorrower(stored.payload.loanId);
            const hasSplit = (stored.payload.principalPortion ?? 0) > 0;
            setShowPrincipal(hasSplit);
            setFormData({
                paymentDate: stored.payload.paymentDate,
                amountPaid: String(stored.payload.amount),
                paymentMode: stored.payload.mode || 'UPI',
                interestPaid: String(stored.payload.interestPortion ?? 0),
                principalPaid: String(stored.payload.principalPortion ?? 0),
                notes: stored.payload.notes || ''
            });
            setSubmitFeedback({
                kind: stored.status === 'reconciliation_required' ? 'idempotency_conflict' : 'temporary_outage',
                retryable: stored.status !== 'reconciliation_required',
                reconciliationRequired: stored.status === 'reconciliation_required',
                definitiveRejection: false,
                mustPreserveIntent: true,
                errorCode: stored.lastErrorCode || 'NETWORK_OR_FAILOVER',
                message:
                    stored.lastErrorMessage ||
                    'An earlier payment submission has an unknown outcome. Do not create a new payment — retry safely using the preserved reference below.'
            });
        } catch (err: unknown) {
            setStorageError(
                err instanceof PaymentIntentStorageError
                    ? err.message
                    : 'Durable payment protection is unavailable in this browser.'
            );
        }
    }, [ownerUserId]);

    useEffect(() => {
        let cancelled = false;

        const fetchAllActiveLoans = async () => {
            setLoadingLoans(true);
            setLoadError(null);
            try {
                const allLoans: LoanApiItem[] = [];
                let page = 1;
                let totalPages = 1;

                while (page <= totalPages && page <= 20) {
                    const data = await apiGetLoans({ page, limit: 100 });
                    const loanList: LoanApiItem[] = data.data || data.loans || [];
                    allLoans.push(...loanList);
                    totalPages = data.pagination?.totalPages || 1;
                    page += 1;
                }

                if (cancelled) return;

                const options: BorrowerOption[] = allLoans
                    .filter((l) => l.status !== 'Closed' && l.status !== 'Deleted')
                    .map((l) => ({
                        id: l.loanId || l.id || '',
                        name: l.borrowerName || l.name || 'Borrower',
                        principalAmount: l.principal ?? l.amount ?? 0,
                        interestRate: parseFloat(String(l.interestRate ?? l.interest ?? 0)) || 0,
                        remainingBalance: l.remainingBalance ?? l.principal ?? l.amount ?? 0,
                        emi: l.emi || 0
                    }));

                setBorrowerOptions(options);

                let hasStored = false;
                if (ownerUserId) {
                    try {
                        hasStored = Boolean(getPendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE));
                    } catch {
                        hasStored = false;
                    }
                }
                if (!hasStored) {
                    const stateLoanId = (location.state as { loanId?: string } | null)?.loanId;
                    if (stateLoanId) {
                        const borrower = options.find((b) => b.id === stateLoanId);
                        if (borrower) {
                            setSelectedBorrower(borrower.id);
                            const defaultAmount = borrower.emi || borrower.remainingBalance;
                            const defaultStr = defaultAmount ? String(defaultAmount) : '';
                            setFormData((prev) => ({
                                ...prev,
                                amountPaid: defaultStr,
                                interestPaid: defaultStr,
                                principalPaid: ''
                            }));
                        }
                    }
                }
            } catch (err: unknown) {
                if (!cancelled) {
                    setLoadError(err instanceof Error ? err.message : 'Failed to load active loans.');
                }
            } finally {
                if (!cancelled) setLoadingLoans(false);
            }
        };

        fetchAllActiveLoans();
        return () => { cancelled = true; };
    }, [location.state, ownerUserId]);

    const activeBorrower = borrowerOptions.find((b) => b.id === selectedBorrower);
    const outstandingBalance = activeBorrower ? Math.max(0, activeBorrower.remainingBalance) : 0;

    const interestPaid = Math.max(0, parseFloat(formData.interestPaid || '0') || 0);
    const principalPaid = showPrincipal ? Math.max(0, parseFloat(formData.principalPaid || '0') || 0) : 0;
    const rawTotal = Math.max(0, parseFloat(formData.amountPaid || '0') || 0);
    const totalPayment = showPrincipal && (principalPaid > 0 || interestPaid > 0)
        ? Number((interestPaid + principalPaid).toFixed(2))
        : Number(rawTotal.toFixed(2));

    const remainingBalance = Math.max(0, Number((outstandingBalance - totalPayment).toFixed(2)));

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (isIntentFrozen || isProcessing) return;
        const { name, value } = e.target;
        idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
        setSubmitFeedback(null);

        setFormData((prev) => {
            const next = { ...prev, [name]: value };
            if (name === 'amountPaid' && !showPrincipal) {
                next.interestPaid = value;
            }
            if (showPrincipal && (name === 'interestPaid' || name === 'principalPaid')) {
                const iVal = Math.max(0, parseFloat(name === 'interestPaid' ? value : next.interestPaid) || 0);
                const pVal = Math.max(0, parseFloat(name === 'principalPaid' ? value : next.principalPaid) || 0);
                next.amountPaid = String(Number((iVal + pVal).toFixed(2)));
            }
            return next;
        });
    };

    const handleBorrowerSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
        if (isIntentFrozen || isProcessing) return;
        idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
        setSubmitFeedback(null);
        setSelectedBorrower(e.target.value);

        const borrower = borrowerOptions.find((b) => b.id === e.target.value);
        if (borrower) {
            const defaultAmt = borrower.emi || borrower.remainingBalance;
            const defaultStr = defaultAmt ? String(defaultAmt) : '';
            setFormData((prev) => ({
                ...prev,
                amountPaid: defaultStr,
                interestPaid: defaultStr,
                principalPaid: ''
            }));
        } else {
            setFormData((prev) => ({ ...prev, amountPaid: '', interestPaid: '', principalPaid: '' }));
        }
    };

    const handleReconcile = async () => {
        if (!unresolvedIntent || !ownerUserId || isReconciling) return;
        setIsReconciling(true);
        try {
            const data = await apiGetPaymentByIdempotencyKey(unresolvedIntent.idempotencyKey);
            if (data?.found && data.payment) {
                setReconcileSummary({
                    found: true,
                    message: `Confirmed on server: ₹${Number(data.payment.amount).toLocaleString()} (${data.payment.mode}, ref: ${data.payment.reference || data.payment._id}). You can safely acknowledge and clear this pending reference.`
                });
            } else {
                setReconcileSummary({
                    found: false,
                    message: 'No payment exists on the server for this reference. You may safely clear this unresolved entry after verifying your ledger.'
                });
            }
        } catch (err: unknown) {
            error(err instanceof Error ? err.message : 'Unable to check server payment status right now.');
        } finally {
            setIsReconciling(false);
        }
    };

    const handleAcknowledgeClear = () => {
        if (!ownerUserId || !reconcileSummary) return;
        try {
            clearPendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE);
            setUnresolvedIntent(null);
            setReconcileSummary(null);
            setSubmitFeedback(null);
            idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
            success('Reconciliation complete. Pending payment reference cleared.');
        } catch (err: unknown) {
            setStorageError(err instanceof Error ? err.message : 'Unable to clear stored intent.');
        }
    };

    const handleRecord = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isProcessing || isReconciliationRequired) return;

        if (!ownerUserId) {
            error('Authenticated lender identity is required before recording a payment.');
            return;
        }

        let existingIntent: StoredPaymentIntent | null = unresolvedIntent;
        try {
            existingIntent = existingIntent || getPendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Durable payment protection is unavailable.';
            setStorageError(msg);
            error(msg);
            return;
        }

        const attemptKey = existingIntent ? existingIntent.idempotencyKey : idempotencyKeyRef.current;

        let immutablePayload;
        if (existingIntent) {
            immutablePayload = { ...existingIntent.payload };
        } else {
            if (!selectedBorrower) return;
            if (!Number.isFinite(totalPayment) || totalPayment <= 0) {
                error('Payment amount must be greater than zero.');
                return;
            }
            if (interestPaid < 0 || principalPaid < 0) {
                error('Principal and interest portions cannot be negative.');
                return;
            }
            if (totalPayment > outstandingBalance) {
                error(`Payment (₹${totalPayment.toLocaleString()}) exceeds remaining balance (₹${outstandingBalance.toLocaleString()}).`);
                return;
            }
            const interestPortion = showPrincipal ? interestPaid : Math.min(interestPaid, totalPayment);
            const principalPortion = showPrincipal ? principalPaid : Number((totalPayment - interestPortion).toFixed(2));
            immutablePayload = {
                loanId: selectedBorrower,
                amount: totalPayment,
                interestPortion,
                principalPortion,
                paymentDate: formData.paymentDate,
                mode: formData.paymentMode,
                ...(formData.notes.trim() ? { notes: formData.notes.trim() } : {})
            };
        }

        // MANDATORY durable persistence with read-back verification BEFORE network submission!
        let savedIntent: StoredPaymentIntent;
        try {
            savedIntent = savePendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE, {
                idempotencyKey: attemptKey,
                payload: immutablePayload,
                status: 'submitting',
                lastErrorMessage: existingIntent?.lastErrorMessage,
                lastErrorCode: existingIntent?.lastErrorCode
            });
            setStorageError(null);
        } catch (err: unknown) {
            const msg = err instanceof Error
                ? err.message
                : 'Durable payment protection is unavailable. Payment was NOT submitted.';
            setStorageError(msg);
            error(msg);
            return;
        }

        idempotencyKeyRef.current = savedIntent.idempotencyKey;
        setUnresolvedIntent(savedIntent);
        setReconcileSummary(null);
        setIsProcessing(true);
        setSubmitFeedback(null);

        try {
            const { result: data } = await executeIdempotentPaymentWithRetry(
                (preservedKey) => apiRecordPayment({
                    ...immutablePayload,
                    idempotencyKey: preservedKey
                }),
                { idempotencyKey: attemptKey, maxRetries: 1, baseDelayMs: 600 }
            );

            clearPendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE);
            setUnresolvedIntent(null);
            idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
            success(data.message || `Payment of ₹${immutablePayload.amount} recorded successfully`);

            setTimeout(() => {
                const returnTo = (location.state as { from?: string } | null)?.from || '/lender/active-loans';
                navigate(returnTo, { replace: true });
            }, 1000);
        } catch (err: unknown) {
            const classified = classifyPaymentError(err);
            setSubmitFeedback(classified);

            if (classified.reconciliationRequired) {
                try {
                    const locked = markPaymentIntentReconciliationRequired(
                        ownerUserId,
                        RECORD_PAYMENT_SCOPE,
                        classified.message,
                        classified.errorCode
                    );
                    if (locked) setUnresolvedIntent(locked);
                } catch (stErr: unknown) {
                    setStorageError(stErr instanceof Error ? stErr.message : 'Unable to update stored intent.');
                }
            } else if (classified.mustPreserveIntent) {
                try {
                    const frozen = markPaymentIntentUncertain(
                        ownerUserId,
                        RECORD_PAYMENT_SCOPE,
                        classified.message,
                        classified.errorCode
                    );
                    if (frozen) setUnresolvedIntent(frozen);
                } catch (stErr: unknown) {
                    setStorageError(stErr instanceof Error ? stErr.message : 'Unable to update stored intent.');
                }
            } else if (classified.definitiveRejection) {
                try {
                    clearPendingPaymentIntent(ownerUserId, RECORD_PAYMENT_SCOPE);
                    setUnresolvedIntent(null);
                    idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
                } catch (stErr: unknown) {
                    setStorageError(stErr instanceof Error ? stErr.message : 'Unable to clear rejected intent.');
                }
            }
            error(classified.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const displayBorrowerName = activeBorrower?.name;

    return (
        <div className={styles.container}>
            <Card title={t('recordPayment.title')}>
                <button
                    type="button"
                    className={styles.closeBtn}
                    onClick={() => navigate('/lender/active-loans')}
                    title="Back to Active Loans"
                    aria-label="Close"
                >
                    <X size={20} />
                </button>

                {storageError && (
                    <div
                        role="alert"
                        style={{
                            padding: '0.85rem 1rem',
                            marginBottom: '1rem',
                            borderRadius: '10px',
                            background: 'var(--ira-alert-error-bg)',
                            border: '1px solid var(--ira-alert-error-border)',
                            color: 'var(--ira-alert-error-strong)',
                            fontSize: '0.88rem'
                        }}
                    >
                        <strong>Durable Payment Protection Unavailable:</strong> {storageError}
                    </div>
                )}

                {loadError && (
                    <div style={{ padding: '0.75rem', marginBottom: '1rem', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', fontSize: '0.9rem' }}>
                        {loadError}
                    </div>
                )}

                {isIntentFrozen && (
                    <div
                        role="alert"
                        style={{
                            padding: '0.9rem 1rem',
                            marginBottom: '1rem',
                            borderRadius: '10px',
                            background: isReconciliationRequired ? 'var(--ira-alert-error-bg)' : 'var(--ira-alert-warn-bg)',
                            border: `1px solid ${isReconciliationRequired ? 'var(--ira-alert-error-border)' : 'var(--ira-alert-warn-border)'}`,
                            color: isReconciliationRequired ? 'var(--ira-alert-error-fg)' : 'var(--ira-alert-warn-fg)',
                            fontSize: '0.88rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.55rem'
                        }}
                    >
                        <strong>
                            {isReconciliationRequired
                                ? 'Reconciliation Required — Reference Conflict Detected'
                                : 'Unresolved Payment — Editing Locked Until Resolved'}
                        </strong>
                        <span>
                            Payment of ₹{unresolvedIntent.payload.amount.toLocaleString()}
                            {displayBorrowerName ? ` for ${displayBorrowerName}` : ''} (ref:{' '}
                            <code>{unresolvedIntent.idempotencyKey}</code>).{' '}
                            {isReconciliationRequired
                                ? 'The server already holds a different payload for this reference. Do NOT retry with edited details or create a replacement key — check server status below.'
                                : 'Outcome is unconfirmed. Do NOT start a new payment — retry safely or check server status below.'}
                        </span>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {!isReconciliationRequired && (
                                <Button
                                    type="button"
                                    onClick={(ev) => handleRecord(ev as unknown as React.FormEvent)}
                                    disabled={isProcessing || isReconciling}
                                >
                                    Retry Same Payment Safely
                                </Button>
                            )}
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleReconcile}
                                disabled={isProcessing || isReconciling}
                            >
                                {isReconciling ? 'Checking Server...' : 'Check Server Status'}
                            </Button>
                            {reconcileSummary && (
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={handleAcknowledgeClear}
                                    disabled={isProcessing || isReconciling}
                                >
                                    Acknowledge & Clear
                                </Button>
                            )}
                        </div>
                        {reconcileSummary && (
                            <span style={{ color: reconcileSummary.found ? 'var(--ira-alert-success-fg)' : 'var(--ira-alert-warn-fg)' }}>
                                {reconcileSummary.message}
                            </span>
                        )}
                    </div>
                )}

                {!isIntentFrozen && submitFeedback && (
                    <div
                        role="alert"
                        style={{
                            padding: '0.85rem 1rem',
                            marginBottom: '1rem',
                            borderRadius: '10px',
                            background: 'var(--ira-alert-error-bg)',
                            border: '1px solid var(--ira-alert-error-border)',
                            color: 'var(--ira-alert-error-strong)',
                            fontSize: '0.88rem'
                        }}
                    >
                        {submitFeedback.message}
                    </div>
                )}

                <form onSubmit={handleRecord} className={styles.formContainer}>
                    <div className={styles.row}>
                        <div className={styles.inputGroup}>
                            <label className={styles.label}>{t('recordPayment.selectBorrower')}</label>
                            <select
                                className={styles.select}
                                value={selectedBorrower}
                                onChange={handleBorrowerSelect}
                                required
                                disabled={loadingLoans || isIntentFrozen || isProcessing}
                            >
                                <option value="">{loadingLoans ? 'Loading borrowers...' : t('recordPayment.chooseBorrower')}</option>
                                {borrowerOptions.map((b) => (
                                    <option key={b.id} value={b.id}>
                                        {b.name} (Bal: ₹{b.remainingBalance.toLocaleString()})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <Input
                            label={t('recordPayment.dateOfPayment')}
                            name="paymentDate"
                            type="date"
                            value={formData.paymentDate}
                            onChange={handleChange}
                            disabled={isIntentFrozen || isProcessing}
                            required
                            fullWidth
                        />
                    </div>

                    <div className={styles.row}>
                        <Input
                            label={t('recordPayment.totalAmountPaid')}
                            name="amountPaid"
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={showPrincipal ? String(totalPayment || '') : formData.amountPaid}
                            onChange={handleChange}
                            readOnly={showPrincipal || isIntentFrozen}
                            disabled={isIntentFrozen || isProcessing}
                            required
                            fullWidth
                            placeholder={t('recordPayment.amountPlaceholder') || 'e.g. 5000'}
                        />
                        <Input
                            label={t('recordPayment.interestPortion')}
                            name="interestPaid"
                            type="number"
                            min="0"
                            step="0.01"
                            value={formData.interestPaid}
                            onChange={handleChange}
                            disabled={isIntentFrozen || isProcessing}
                            fullWidth
                        />
                    </div>

                    <div className={styles.principalToggleRow}>
                        <button
                            type="button"
                            className={styles.principalToggleBtn}
                            disabled={isIntentFrozen || isProcessing}
                            onClick={() => {
                                if (isIntentFrozen || isProcessing) return;
                                idempotencyKeyRef.current = generatePaymentIntentKey('web-pay');
                                setShowPrincipal((p) => !p);
                                if (showPrincipal) {
                                    setFormData((prev) => ({ ...prev, principalPaid: '', amountPaid: prev.interestPaid }));
                                }
                            }}
                        >
                            <span className={styles.principalToggleIcon}>{showPrincipal ? '▼' : '▶'}</span>
                            Split payment into Principal + Interest
                        </button>
                    </div>

                    {showPrincipal && (
                        <div className={styles.principalBox}>
                            <Input
                                label="Principal Amount Being Repaid (₹)"
                                name="principalPaid"
                                type="number"
                                min="0"
                                step="0.01"
                                value={formData.principalPaid}
                                onChange={handleChange}
                                disabled={isIntentFrozen || isProcessing}
                                fullWidth
                                placeholder="e.g. 4000"
                            />
                            <p className={styles.principalNote}>
                                Total Payment = Interest Portion + Principal Portion (₹{totalPayment.toLocaleString()}). Current outstanding balance: ₹{outstandingBalance.toLocaleString()}.
                            </p>
                        </div>
                    )}

                    <div className={styles.row}>
                        <div className={styles.inputGroup}>
                            <label className={styles.label}>{t('recordPayment.modeOfPayment')}</label>
                            <select
                                name="paymentMode"
                                className={styles.select}
                                value={formData.paymentMode}
                                onChange={handleChange}
                                disabled={isIntentFrozen || isProcessing}
                                required
                            >
                                <option value="Cash">{t('recordPayment.cash')}</option>
                                <option value="UPI">{t('recordPayment.upi')}</option>
                                <option value="Bank Transfer">{t('recordPayment.bankTransfer')}</option>
                                <option value="Cheque">{t('recordPayment.cheque')}</option>
                            </select>
                        </div>

                        <Input
                            label="Notes / Reference (optional)"
                            name="notes"
                            type="text"
                            maxLength={500}
                            value={formData.notes}
                            onChange={handleChange}
                            disabled={isIntentFrozen || isProcessing}
                            fullWidth
                            placeholder="e.g. UPI ref #12345"
                        />
                    </div>

                    <div className={styles.summaryBox}>
                        <div className={styles.summaryItem}>
                            <span className={styles.summaryLabel}>Principal Amount:</span>
                            <span className={styles.summaryValue}>₹{activeBorrower?.principalAmount?.toLocaleString() || '0'}</span>
                        </div>
                        <div className={styles.summaryItem}>
                            <span className={styles.summaryLabel}>Outstanding Balance:</span>
                            <span className={`${styles.summaryValue} ${styles.finalBalance}`}>₹{outstandingBalance.toLocaleString()}</span>
                        </div>
                        <div className={styles.summaryDivider}></div>
                        <div className={styles.summaryItem}>
                            <span className={styles.summaryLabel}>Interest Portion:</span>
                            <span className={`${styles.summaryValue} ${styles.deduction}`}>-₹{interestPaid.toLocaleString()}</span>
                        </div>
                        {showPrincipal && principalPaid > 0 && (
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>Principal Portion:</span>
                                <span className={`${styles.summaryValue} ${styles.deduction}`}>-₹{principalPaid.toLocaleString()}</span>
                            </div>
                        )}
                        <div className={styles.summaryItem}>
                            <span className={styles.summaryLabel}>Total Payment Recorded:</span>
                            <span className={`${styles.summaryValue} ${styles.deduction}`}>-₹{totalPayment.toLocaleString()}</span>
                        </div>
                        <div className={styles.summaryDivider}></div>
                        <div className={styles.summaryItem}>
                            <span className={styles.summaryLabel}>{t('recordPayment.remainingBalance')}</span>
                            <span className={`${styles.summaryValue} ${styles.finalBalance}`}>
                                ₹{remainingBalance.toLocaleString()}
                            </span>
                        </div>
                    </div>

                    <div className={styles.actions}>
                        <Button
                            type="submit"
                            variant="primary"
                            isLoading={isProcessing}
                            disabled={isProcessing || isReconciliationRequired || !ownerUserId || (!isIntentFrozen && (loadingLoans || !selectedBorrower))}
                        >
                            {isReconciliationRequired
                                ? 'Reconciliation Required'
                                : isIntentFrozen
                                    ? 'Retry Same Payment Safely'
                                    : t('recordPayment.recordPayment')}
                        </Button>
                    </div>
                </form>
            </Card>
        </div>
    );
};

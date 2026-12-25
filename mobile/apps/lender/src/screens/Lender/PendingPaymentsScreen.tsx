import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Modal } from 'react-native';
import { IndianRupee, CheckCircle2, X, AlertTriangle } from 'lucide-react-native';
import { ScreenContainer, Card, Button, Input, EmptyState } from '@lendwise/shared';
import {
  useAuth,
  apiGetPendingPayments,
  apiRecordPaymentWithRetry,
  apiGetPaymentByIdempotencyKey,
  classifyPaymentError,
  PendingPayment,
  PaymentMode,
  SUPPORTED_PAYMENT_MODES,
  MobileStoredPaymentIntent,
  createDurablePaymentKey,
  getPendingPaymentIntent,
  savePendingPaymentIntent,
  markPaymentIntentUncertain,
  markPaymentIntentReconciliationRequired,
  clearPendingPaymentIntent,
} from '@lendwise/shared';

const COLLECTIONS_INTENT_SCOPE = 'collections_payment';

const formatINR = (amount?: number) =>
  `₹${(amount ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const resolveLoanId = (item: PendingPayment): string => item.loanId || item.id || '';
const resolveBorrowerName = (item: PendingPayment): string => item.borrowerName || item.name || 'Borrower';
const resolveAmountDue = (item: PendingPayment): number => item.amount ?? item.amountDue ?? 0;

export const PendingPaymentsScreen: React.FC = () => {
  const { user } = useAuth();
  const ownerUserId = user?.id || '';

  const [items, setItems] = useState<PendingPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'All' | 'pending' | 'overdue'>('All');

  // Record Payment Modal State
  const [selectedPayment, setSelectedPayment] = useState<PendingPayment | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [recording, setRecording] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);
  const [reconcileSummary, setReconcileSummary] = useState<{ found: boolean; message: string } | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [submitFeedback, setSubmitFeedback] = useState<{ retryable: boolean; reconciliationRequired?: boolean; message: string } | null>(null);
  const [unresolvedIntent, setUnresolvedIntent] = useState<MobileStoredPaymentIntent | null>(null);

  // One idempotency key per payment intent; durably persisted in SecureStore per authenticated owner
  const idempotencyKeyRef = useRef<string>(createDurablePaymentKey('col'));
  const inFlightRef = useRef(false);

  const isIntentFrozen = unresolvedIntent !== null;
  const isReconciliationRequired = unresolvedIntent?.status === 'reconciliation_required';

  const hydrateModalFromIntent = (intent: MobileStoredPaymentIntent) => {
    idempotencyKeyRef.current = intent.idempotencyKey;
    setUnresolvedIntent(intent);
    setSelectedPayment({
      loanId: intent.payload.loanId,
      borrowerName: `Loan #${intent.payload.loanId.slice(-6).toUpperCase()}`,
      amount: intent.payload.amount,
      status: 'pending',
    });
    setPaymentAmount(String(intent.payload.amount));
    setPaymentMode(intent.payload.mode);
    setPaymentDate(intent.payload.paymentDate);
    setNotes(intent.payload.notes || '');
    setReconcileSummary(null);
    setSubmitFeedback({
      retryable: intent.status !== 'reconciliation_required',
      reconciliationRequired: intent.status === 'reconciliation_required',
      message:
        intent.lastErrorMessage ||
        'Previous payment outcome is unknown. Do not create a new payment — retry safely using the preserved reference.',
    });
  };

  const fetchPayments = useCallback(async () => {
    try {
      const res = await apiGetPendingPayments({ status: filter });
      setItems(res.pendingPayments || []);
    } catch {
      // Handled silently on background refresh
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filter]);

  // Restore ONLY the currently authenticated owner's unresolved intent (cross-account isolated)
  useEffect(() => {
    let mounted = true;
    setUnresolvedIntent(null);
    setSelectedPayment(null);
    setReconcileSummary(null);
    setSubmitFeedback(null);
    setStorageError(null);

    if (!ownerUserId) return;

    (async () => {
      try {
        const stored = await getPendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE);
        if (!mounted) return;
        if (!stored) {
          idempotencyKeyRef.current = createDurablePaymentKey('col');
          return;
        }
        idempotencyKeyRef.current = stored.idempotencyKey;
        setUnresolvedIntent(stored);
        setSubmitFeedback({
          retryable: stored.status !== 'reconciliation_required',
          reconciliationRequired: stored.status === 'reconciliation_required',
          message:
            stored.lastErrorMessage ||
            'Previous payment outcome is unknown. Do not create a new payment — retry safely using the preserved reference.',
        });
      } catch (err: any) {
        if (mounted) {
          setStorageError(
            err?.message || 'Durable encrypted payment storage (SecureStore) is unavailable on this device.'
          );
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [ownerUserId]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchPayments();
  };

  const openRecordModal = async (item: PendingPayment) => {
    if (!ownerUserId) {
      Alert.alert('Authentication Required', 'Sign in as a lender before recording a payment.');
      return;
    }

    let stored: MobileStoredPaymentIntent | null = unresolvedIntent;
    try {
      stored = stored || (await getPendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE));
      setStorageError(null);
    } catch (err: any) {
      const msg = err?.message || 'Durable encrypted payment storage is unavailable.';
      setStorageError(msg);
      Alert.alert('Durable Storage Unavailable', msg);
      return;
    }

    if (stored) {
      const requestedLoanId = resolveLoanId(item);
      if (requestedLoanId && stored.payload.loanId !== requestedLoanId) {
        Alert.alert(
          'Resolve Pending Payment First',
          `A payment of ${formatINR(stored.payload.amount)} (Loan #${stored.payload.loanId.slice(-6).toUpperCase()}) requires resolution before recording another payment.`
        );
        return;
      }
      hydrateModalFromIntent(stored);
      return;
    }

    idempotencyKeyRef.current = createDurablePaymentKey('col');
    setSelectedPayment({
      ...item,
      loanId: resolveLoanId(item),
      borrowerName: resolveBorrowerName(item),
      amount: resolveAmountDue(item),
    });
    setPaymentAmount(String(resolveAmountDue(item) || ''));
    setPaymentMode('UPI');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setReconcileSummary(null);
    setSubmitFeedback(null);
  };

  const closeRecordModal = () => {
    if (inFlightRef.current) return;
    setSelectedPayment(null);
    if (!unresolvedIntent) {
      setSubmitFeedback(null);
      setReconcileSummary(null);
    }
  };

  const updateIntentField = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, value: T) => {
    if (isIntentFrozen || inFlightRef.current) return;
    idempotencyKeyRef.current = createDurablePaymentKey('col');
    setSubmitFeedback(null);
    setter(value);
  };

  const handleReconcile = async () => {
    if (!unresolvedIntent || !ownerUserId || isReconciling) return;
    setIsReconciling(true);
    try {
      const res = await apiGetPaymentByIdempotencyKey(unresolvedIntent.idempotencyKey);
      if (res?.found && res.payment) {
        setReconcileSummary({
          found: true,
          message: `Confirmed on server: ${formatINR(res.payment.amount)} (${res.payment.mode || 'recorded'}). Safe to acknowledge & clear.`,
        });
      } else {
        setReconcileSummary({
          found: false,
          message: 'No payment found on server for this reference. Safe to clear after reviewing your ledger.',
        });
      }
    } catch (err: any) {
      Alert.alert('Status Check Failed', err?.message || 'Could not reach server to reconcile.');
    } finally {
      setIsReconciling(false);
    }
  };

  const handleAcknowledgeClear = async () => {
    if (!ownerUserId || !reconcileSummary) return;
    try {
      await clearPendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE);
      setUnresolvedIntent(null);
      setReconcileSummary(null);
      setSubmitFeedback(null);
      setSelectedPayment(null);
      idempotencyKeyRef.current = createDurablePaymentKey('col');
      Alert.alert('Reconciled', 'Pending payment reference cleared.');
    } catch (err: any) {
      setStorageError(err?.message || 'Failed to clear pending payment reference.');
    }
  };

  const handleRecordPayment = async () => {
    if (!selectedPayment || inFlightRef.current || recording || isReconciliationRequired) return;
    if (!ownerUserId) {
      Alert.alert('Authentication Required', 'Sign in as a lender before recording a payment.');
      return;
    }

    let existingIntent: MobileStoredPaymentIntent | null = unresolvedIntent;
    try {
      existingIntent = existingIntent || (await getPendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE));
    } catch (err: any) {
      const msg = err?.message || 'Durable encrypted payment storage is unavailable.';
      setStorageError(msg);
      Alert.alert('Payment Blocked — Storage Unavailable', msg);
      return;
    }

    let preservedKey = idempotencyKeyRef.current;
    let immutablePayload;

    if (existingIntent) {
      preservedKey = existingIntent.idempotencyKey;
      immutablePayload = { ...existingIntent.payload };
    } else {
      const amountNum = parseFloat(paymentAmount);
      if (!Number.isFinite(amountNum) || amountNum <= 0) {
        Alert.alert('Invalid Amount', 'Please specify a valid positive payment amount in INR (₹).');
        return;
      }
      if (!SUPPORTED_PAYMENT_MODES.includes(paymentMode)) {
        Alert.alert('Unsupported Mode', `Choose one of: ${SUPPORTED_PAYMENT_MODES.join(', ')}.`);
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(paymentDate.trim())) {
        Alert.alert('Invalid Date', 'Enter payment date in YYYY-MM-DD format.');
        return;
      }
      const loanId = resolveLoanId(selectedPayment);
      if (!loanId) {
        Alert.alert('Invalid Loan', 'Loan reference is missing for this collection item.');
        return;
      }
      const trimmedNotes = notes.trim();
      if (trimmedNotes.length > 500) {
        Alert.alert('Invalid Notes', 'Payment notes must not exceed 500 characters.');
        return;
      }
      immutablePayload = {
        loanId,
        amount: amountNum,
        paymentDate: paymentDate.trim(),
        mode: paymentMode,
        ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      };
    }

    // MANDATORY durable SecureStore persistence with read-back verification BEFORE network call
    let savedIntent: MobileStoredPaymentIntent;
    try {
      savedIntent = await savePendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE, {
        idempotencyKey: preservedKey,
        payload: immutablePayload,
        status: 'submitting',
        lastErrorMessage: existingIntent?.lastErrorMessage,
        lastErrorCode: existingIntent?.lastErrorCode,
      });
      setStorageError(null);
    } catch (err: any) {
      const msg = err?.message || 'Durable encrypted payment storage write failed. Payment was NOT submitted.';
      setStorageError(msg);
      Alert.alert('Payment Blocked — Storage Error', msg);
      return;
    }

    idempotencyKeyRef.current = savedIntent.idempotencyKey;
    setUnresolvedIntent(savedIntent);
    setReconcileSummary(null);

    inFlightRef.current = true;
    setRecording(true);
    setSubmitFeedback(null);

    try {
      const res = await apiRecordPaymentWithRetry(
        {
          ...immutablePayload,
          idempotencyKey: preservedKey,
        },
        { maxRetries: 2, baseDelayMs: 500 }
      );

      await clearPendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE);
      setUnresolvedIntent(null);
      idempotencyKeyRef.current = createDurablePaymentKey('col');

      Alert.alert(
        res.idempotentReplay ? 'Payment Already Recorded' : 'Payment Recorded',
        res.idempotentReplay
          ? `Safe replay confirmed for ${formatINR(immutablePayload.amount)}. No duplicate entry created.`
          : `Recorded payment of ${formatINR(immutablePayload.amount)} via ${immutablePayload.mode}.`
      );
      setSelectedPayment(null);
      setSubmitFeedback(null);
      fetchPayments();
    } catch (err: any) {
      const classified = classifyPaymentError(err);
      setSubmitFeedback({
        retryable: classified.retryable,
        reconciliationRequired: classified.reconciliationRequired,
        message: classified.message,
      });

      if (classified.reconciliationRequired) {
        const locked = await markPaymentIntentReconciliationRequired(
          ownerUserId,
          COLLECTIONS_INTENT_SCOPE,
          classified.message,
          classified.errorCode
        );
        if (locked) setUnresolvedIntent(locked);
      } else if (classified.mustPreserveIntent) {
        const frozen = await markPaymentIntentUncertain(
          ownerUserId,
          COLLECTIONS_INTENT_SCOPE,
          classified.message,
          classified.errorCode
        );
        if (frozen) setUnresolvedIntent(frozen);
      } else if (classified.definitiveRejection) {
        await clearPendingPaymentIntent(ownerUserId, COLLECTIONS_INTENT_SCOPE);
        setUnresolvedIntent(null);
        idempotencyKeyRef.current = createDurablePaymentKey('col');
      }

      Alert.alert(
        classified.reconciliationRequired
          ? 'Reconciliation Required'
          : classified.mustPreserveIntent
            ? 'Outcome Unknown — Safe to Retry'
            : 'Payment Not Recorded',
        classified.message
      );
    } finally {
      inFlightRef.current = false;
      setRecording(false);
    }
  };

  return (
    <ScreenContainer
      backgroundColor="#090D0C"
      refreshing={refreshing}
      onRefresh={onRefresh}
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Collections & Dues</Text>
        <Text style={styles.subtitle}>
          Payments apply atomically to the loan balance (per-installment allocation is not yet supported)
        </Text>
      </View>

      {storageError && (
        <Card style={styles.storageErrorBanner}>
          <Text style={styles.storageErrorTitle}>Durable Payment Storage Unavailable</Text>
          <Text style={styles.storageErrorText}>{storageError}</Text>
        </Card>
      )}

      {unresolvedIntent && (
        <Card style={isReconciliationRequired ? styles.storageErrorBanner : styles.unresolvedBanner}>
          <View style={styles.unresolvedHeader}>
            <AlertTriangle size={18} color={isReconciliationRequired ? '#F87171' : '#FBBF24'} />
            <Text style={isReconciliationRequired ? styles.storageErrorTitle : styles.unresolvedTitle}>
              {isReconciliationRequired ? 'Reconciliation Required' : 'Unresolved Payment Pending'}
            </Text>
          </View>
          <Text style={isReconciliationRequired ? styles.storageErrorText : styles.unresolvedText}>
            {formatINR(unresolvedIntent.payload.amount)} for Loan #{unresolvedIntent.payload.loanId.slice(-6).toUpperCase()}{' '}
            (ref: {unresolvedIntent.idempotencyKey}).{' '}
            {isReconciliationRequired
              ? 'Server reference conflict detected. Open to reconcile before creating a new payment.'
              : 'Do not create a new payment — retry safely below.'}
          </Text>
          <Button
            title={isReconciliationRequired ? 'Open Reconciliation' : 'Resume & Retry Same Payment'}
            onPress={() => hydrateModalFromIntent(unresolvedIntent)}
            size="sm"
            accentColor={isReconciliationRequired ? '#F87171' : '#FBBF24'}
          />
        </Card>
      )}

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['All', 'pending', 'overdue'] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[styles.filterChip, filter === tab && styles.filterChipActive]}
            onPress={() => setFilter(tab)}
          >
            <Text style={[styles.filterChipText, filter === tab && styles.filterChipTextActive]}>
              {tab.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {items.length === 0 && !loading ? (
        <EmptyState
          title="No pending dues"
          description="All borrower accounts are current. No pending payments required."
          icon={<CheckCircle2 size={32} color="#05DF72" />}
        />
      ) : (
        items.map((item, idx) => {
          const isOverdue = item.isOverdue || String(item.status).toLowerCase() === 'overdue';
          const loanId = resolveLoanId(item);
          return (
            <Card key={`${loanId}-${idx}`} style={styles.card}>
              <View style={styles.cardHeader}>
                <View>
                  <Text style={styles.borrowerName}>{resolveBorrowerName(item)}</Text>
                  <Text style={styles.loanRef}>Loan #{loanId.slice(-6).toUpperCase()}</Text>
                </View>
                <View style={[styles.badge, isOverdue ? styles.overdueBadge : styles.pendingBadge]}>
                  <Text style={[styles.badgeText, isOverdue ? styles.overdueText : styles.pendingText]}>
                    {isOverdue ? 'OVERDUE' : 'PENDING'}
                  </Text>
                </View>
              </View>

              <View style={styles.cardBody}>
                <View style={styles.dueCol}>
                  <Text style={styles.detailLabel}>Due Date</Text>
                  <Text style={styles.dueDate}>
                    {item.dueDate
                      ? new Date(item.dueDate).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Immediate'}
                  </Text>
                </View>

                <View style={styles.amountCol}>
                  <Text style={styles.detailLabel}>Amount Due</Text>
                  <Text style={styles.amountText}>{formatINR(resolveAmountDue(item))}</Text>
                </View>
              </View>

              <Button
                title="Record Received Payment"
                onPress={() => openRecordModal(item)}
                size="sm"
                variant="outline"
                accentColor="#05DF72"
                icon={<IndianRupee size={14} color="#05DF72" />}
                style={styles.actionBtn}
              />
            </Card>
          );
        })
      )}

      {/* Record Payment Modal */}
      <Modal visible={!!selectedPayment} animationType="slide" transparent onRequestClose={closeRecordModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isReconciliationRequired
                  ? 'Reconcile Payment'
                  : isIntentFrozen
                    ? 'Unresolved Collection'
                    : 'Record Collection'}
              </Text>
              <TouchableOpacity onPress={closeRecordModal} disabled={recording}>
                <X size={20} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>
              Loan #{selectedPayment ? resolveLoanId(selectedPayment).slice(-6).toUpperCase() : ''}
            </Text>

            {isIntentFrozen && (
              <View style={[styles.feedbackBox, isReconciliationRequired ? styles.feedbackErr : styles.feedbackWarn]}>
                <Text style={isReconciliationRequired ? styles.feedbackErrText : styles.feedbackWarnText}>
                  Editing is locked until resolved (ref: {unresolvedIntent.idempotencyKey}).
                </Text>
              </View>
            )}

            <Input
              label="Amount Received (₹)"
              placeholder="e.g. 2500"
              keyboardType="numeric"
              value={paymentAmount}
              onChangeText={(v) => updateIntentField(setPaymentAmount, v)}
              editable={!isIntentFrozen && !recording}
              accentColor="#05DF72"
            />

            <Input
              label="Payment Date (YYYY-MM-DD)"
              placeholder="2026-12-22"
              value={paymentDate}
              onChangeText={(v) => updateIntentField(setPaymentDate, v)}
              editable={!isIntentFrozen && !recording}
              accentColor="#05DF72"
            />

            <Text style={styles.inputLabel}>Payment Mode</Text>
            <View style={styles.methodRow}>
              {SUPPORTED_PAYMENT_MODES.map((m) => (
                <TouchableOpacity
                  key={m}
                  style={[styles.methodChip, paymentMode === m && styles.methodChipActive]}
                  onPress={() => updateIntentField(setPaymentMode, m)}
                  disabled={recording || isIntentFrozen}
                >
                  <Text style={[styles.methodChipText, paymentMode === m && styles.methodChipTextActive]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Input
              label="Reference / Notes (optional, max 500 chars)"
              placeholder="e.g. UPI ref #12345"
              value={notes}
              onChangeText={(v) => updateIntentField(setNotes, v)}
              editable={!isIntentFrozen && !recording}
              accentColor="#05DF72"
            />

            {submitFeedback && (
              <View style={[styles.feedbackBox, submitFeedback.retryable ? styles.feedbackWarn : styles.feedbackErr]}>
                <Text style={submitFeedback.retryable ? styles.feedbackWarnText : styles.feedbackErrText}>
                  {submitFeedback.message}
                </Text>
              </View>
            )}

            {reconcileSummary && (
              <View style={[styles.feedbackBox, reconcileSummary.found ? styles.feedbackOk : styles.feedbackWarn]}>
                <Text style={reconcileSummary.found ? styles.feedbackOkText : styles.feedbackWarnText}>
                  {reconcileSummary.message}
                </Text>
              </View>
            )}

            {!isReconciliationRequired && (
              <Button
                title={isIntentFrozen || submitFeedback?.retryable ? 'Retry Same Payment Safely' : 'Confirm Payment Entry'}
                onPress={handleRecordPayment}
                loading={recording}
                disabled={recording || isReconciling}
                accentColor="#05DF72"
                style={styles.modalConfirmBtn}
              />
            )}

            {isIntentFrozen && (
              <Button
                title={isReconciling ? 'Checking Server...' : 'Check Server Status'}
                onPress={handleReconcile}
                variant="outline"
                disabled={recording || isReconciling}
                accentColor="#FBBF24"
                style={styles.modalConfirmBtn}
              />
            )}

            {reconcileSummary && (
              <Button
                title="Acknowledge & Clear"
                onPress={handleAcknowledgeClear}
                variant="outline"
                disabled={recording || isReconciling}
                accentColor="#05DF72"
                style={styles.modalConfirmBtn}
              />
            )}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 16, marginTop: 8 },
  title: { fontSize: 24, fontWeight: '800', color: '#F9FAFB' },
  subtitle: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  storageErrorBanner: {
    marginBottom: 14,
    borderColor: 'rgba(239, 68, 68, 0.5)',
    borderWidth: 1,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
  },
  storageErrorTitle: { fontSize: 14, fontWeight: '800', color: '#F87171', marginBottom: 4 },
  storageErrorText: { fontSize: 12, color: '#FCA5A5', marginBottom: 10 },
  unresolvedBanner: {
    marginBottom: 14,
    borderColor: 'rgba(251, 191, 36, 0.5)',
    borderWidth: 1,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
  },
  unresolvedHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  unresolvedTitle: { fontSize: 14, fontWeight: '800', color: '#FBBF24' },
  unresolvedText: { fontSize: 12, color: '#FDE68A', marginBottom: 10 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  filterChip: {
    paddingVertical: 6, paddingHorizontal: 14, borderRadius: 20,
    backgroundColor: '#121816', borderWidth: 1, borderColor: '#1F2A25',
  },
  filterChipActive: { backgroundColor: 'rgba(5, 223, 114, 0.2)', borderColor: '#05DF72' },
  filterChipText: { fontSize: 12, fontWeight: '600', color: '#94A3B8' },
  filterChipTextActive: { color: '#05DF72' },
  card: { marginBottom: 12 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  borrowerName: { fontSize: 15, fontWeight: '700', color: '#F9FAFB' },
  loanRef: { fontSize: 12, color: '#94A3B8', marginTop: 2 },
  badge: { paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  pendingBadge: { backgroundColor: 'rgba(245, 158, 11, 0.15)' },
  pendingText: { color: '#F59E0B', fontSize: 11, fontWeight: '700' },
  overdueBadge: { backgroundColor: 'rgba(239, 68, 68, 0.15)' },
  overdueText: { color: '#EF4444', fontSize: 11, fontWeight: '700' },
  cardBody: {
    flexDirection: 'row', justifyContent: 'space-between',
    backgroundColor: '#090D0C', borderRadius: 8, padding: 10, marginBottom: 12,
  },
  dueCol: {},
  amountCol: { alignItems: 'flex-end' },
  detailLabel: { fontSize: 11, color: '#64748B', marginBottom: 2 },
  dueDate: { fontSize: 13, fontWeight: '600', color: '#E2E8F0' },
  amountText: { fontSize: 15, fontWeight: '700', color: '#05DF72' },
  actionBtn: { marginTop: 2 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: '#121816', borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, borderWidth: 1, borderColor: '#1F2A25',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#F9FAFB' },
  modalSubtitle: { fontSize: 13, color: '#94A3B8', marginBottom: 16 },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#E2E8F0', marginBottom: 6 },
  methodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  methodChip: {
    paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8,
    backgroundColor: '#090D0C', borderWidth: 1, borderColor: '#1F2A25',
  },
  methodChipActive: { borderColor: '#05DF72', backgroundColor: 'rgba(5, 223, 114, 0.15)' },
  methodChipText: { fontSize: 12, fontWeight: '600', color: '#64748B' },
  methodChipTextActive: { color: '#05DF72' },
  feedbackBox: { borderRadius: 8, padding: 10, marginBottom: 10, borderWidth: 1 },
  feedbackWarn: { backgroundColor: 'rgba(245, 158, 11, 0.12)', borderColor: 'rgba(245, 158, 11, 0.4)' },
  feedbackErr: { backgroundColor: 'rgba(239, 68, 68, 0.12)', borderColor: 'rgba(239, 68, 68, 0.4)' },
  feedbackOk: { backgroundColor: 'rgba(5, 223, 114, 0.12)', borderColor: 'rgba(5, 223, 114, 0.4)' },
  feedbackWarnText: { color: '#FBBF24', fontSize: 12 },
  feedbackErrText: { color: '#F87171', fontSize: 12 },
  feedbackOkText: { color: '#4ADE80', fontSize: 12 },
  modalConfirmBtn: { marginTop: 10 },
});

import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { radius, spacing, typography } from '../../theme/theme';
import { Input } from '../../components/Input';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import {
  apiRecordPaymentWithRetry,
  apiGetPaymentByIdempotencyKey,
  classifyLegacyPaymentError,
  apiGetLoans,
} from '../../api/client';
import { useAppTheme } from '../../context/ThemeContext';
import {
  MobileStoredPaymentIntent,
  createDurablePaymentKey,
  getPendingPaymentIntent,
  savePendingPaymentIntent,
  markPaymentIntentUncertain,
  markPaymentIntentReconciliationRequired,
  clearPendingPaymentIntent,
} from '../../../packages/shared/src/storage/paymentIntentStore';
import { PaymentMode } from '../../../packages/shared/src/types/payments';

const LEGACY_INTENT_SCOPE = 'legacy_record_payment';
const PAYMENT_MODES: PaymentMode[] = ['Cash', 'UPI', 'Bank Transfer', 'Cheque'];

export const RecordPaymentScreen: React.FC<{ navigation: any; route: any }> = ({ navigation, route }) => {
  const { user } = useAuth();
  const ownerUserId = user?.id || '';
  const { success, error } = useToast();
  const { colors } = useAppTheme();
  const styles = useStyles();

  const loanId = route?.params?.loanId || '';
  const [isLoading, setIsLoading] = useState(false);
  const [isReconciling, setIsReconciling] = useState(false);
  const [reconcileMsg, setReconcileMsg] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [retryNotice, setRetryNotice] = useState<{ retryable: boolean; message: string } | null>(null);
  const [unresolvedIntent, setUnresolvedIntent] = useState<MobileStoredPaymentIntent | null>(null);
  const inFlightRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(createDurablePaymentKey('mob'));
  const [loans, setLoans] = useState<{ id: string; borrowerName: string }[]>([]);
  const [form, setForm] = useState({
    loanId: loanId,
    amount: '',
    interestPortion: '',
    principalPortion: '',
    paymentDate: new Date().toISOString().slice(0, 10),
    mode: 'Cash' as PaymentMode,
  });

  const isIntentFrozen = unresolvedIntent !== null;
  const isReconciliationRequired = unresolvedIntent?.status === 'reconciliation_required';

  useEffect(() => {
    let mounted = true;
    setUnresolvedIntent(null);
    setReconcileMsg(null);
    setRetryNotice(null);
    setStorageError(null);

    (async () => {
      if (ownerUserId) {
        try {
          const stored = await getPendingPaymentIntent(ownerUserId, LEGACY_INTENT_SCOPE);
          if (mounted && stored) {
            idempotencyKeyRef.current = stored.idempotencyKey;
            setUnresolvedIntent(stored);
            setForm({
              loanId: stored.payload.loanId,
              amount: String(stored.payload.amount),
              interestPortion: stored.payload.interestPortion !== undefined ? String(stored.payload.interestPortion) : '',
              principalPortion: stored.payload.principalPortion !== undefined ? String(stored.payload.principalPortion) : '',
              paymentDate: stored.payload.paymentDate,
              mode: stored.payload.mode,
            });
            setRetryNotice({
              retryable: stored.status !== 'reconciliation_required',
              message:
                stored.lastErrorMessage ||
                'An earlier payment has an unknown outcome. Do not create a new payment — retry safely using the preserved reference.',
            });
          }
        } catch (err: any) {
          if (mounted) {
            setStorageError(err?.message || 'Durable encrypted payment storage is unavailable.');
          }
        }
      }
      try {
        const response = await apiGetLoans({ status: 'active', limit: 100 });
        if (mounted) setLoans(response.data || []);
      } catch { /* ignore */ }
    })();
    return () => {
      mounted = false;
    };
  }, [ownerUserId]);

  const update = (key: string, val: string) => {
    if (isIntentFrozen || inFlightRef.current) return;
    idempotencyKeyRef.current = createDurablePaymentKey('mob');
    setRetryNotice(null);
    setForm(prev => ({ ...prev, [key]: val }));
  };

  const handleReconcile = async () => {
    if (!ownerUserId || !unresolvedIntent || isReconciling) return;
    setIsReconciling(true);
    try {
      const res = await apiGetPaymentByIdempotencyKey(unresolvedIntent.idempotencyKey);
      if (res?.found && res.payment) {
        setReconcileMsg(`Confirmed on server: ₹${res.payment.amount} (${res.payment.mode}). Safe to acknowledge & clear.`);
      } else {
        setReconcileMsg('No payment found on server for this reference. Safe to clear after reviewing your ledger.');
      }
    } catch (err: any) {
      error(err?.message || 'Unable to check server status.');
    } finally {
      setIsReconciling(false);
    }
  };

  const handleAcknowledgeClear = async () => {
    if (!ownerUserId || !reconcileMsg) return;
    try {
      await clearPendingPaymentIntent(ownerUserId, LEGACY_INTENT_SCOPE);
      setUnresolvedIntent(null);
      setReconcileMsg(null);
      setRetryNotice(null);
      idempotencyKeyRef.current = createDurablePaymentKey('mob');
      success('Pending payment reference cleared.');
    } catch (err: any) {
      setStorageError(err?.message || 'Unable to clear pending payment reference.');
    }
  };

  const handleSubmit = async () => {
    if (inFlightRef.current || isLoading || isReconciliationRequired) return;
    if (!ownerUserId) {
      error('Authenticated lender identity is required before recording a payment.');
      return;
    }

    let existing: MobileStoredPaymentIntent | null = unresolvedIntent;
    try {
      existing = existing || (await getPendingPaymentIntent(ownerUserId, LEGACY_INTENT_SCOPE));
    } catch (err: any) {
      const msg = err?.message || 'Durable encrypted payment storage is unavailable.';
      setStorageError(msg);
      error(msg);
      return;
    }

    const preservedKey = existing ? existing.idempotencyKey : idempotencyKeyRef.current;
    const immutablePayload = existing
      ? { ...existing.payload }
      : {
          loanId: form.loanId,
          amount: Number(form.amount),
          interestPortion: form.interestPortion ? Number(form.interestPortion) : undefined,
          principalPortion: form.principalPortion ? Number(form.principalPortion) : undefined,
          paymentDate: form.paymentDate,
          mode: form.mode,
        };

    if (!immutablePayload.loanId || !immutablePayload.amount || !immutablePayload.paymentDate) {
      error('Please fill all required fields.');
      return;
    }

    let saved: MobileStoredPaymentIntent;
    try {
      saved = await savePendingPaymentIntent(ownerUserId, LEGACY_INTENT_SCOPE, {
        idempotencyKey: preservedKey,
        payload: immutablePayload,
        status: 'submitting',
        lastErrorMessage: existing?.lastErrorMessage,
        lastErrorCode: existing?.lastErrorCode,
      });
      setStorageError(null);
    } catch (err: any) {
      const msg = err?.message || 'Durable payment storage write failed. Payment was NOT submitted.';
      setStorageError(msg);
      error(msg);
      return;
    }

    idempotencyKeyRef.current = saved.idempotencyKey;
    setUnresolvedIntent(saved);
    setReconcileMsg(null);

    inFlightRef.current = true;
    setIsLoading(true);
    setRetryNotice(null);
    try {
      const res = await apiRecordPaymentWithRetry({
        ...immutablePayload,
        idempotencyKey: preservedKey,
      }, { maxRetries: 1, baseDelayMs: 600 });
      await clearPendingPaymentIntent(ownerUserId, LEGACY_INTENT_SCOPE);
      setUnresolvedIntent(null);
      idempotencyKeyRef.current = createDurablePaymentKey('mob');
      success(res?.idempotentReplay ? 'Payment already recorded safely!' : 'Payment recorded successfully!');
      navigation.goBack();
    } catch (err: any) {
      const classified = classifyLegacyPaymentError(err);
      setRetryNotice({ retryable: classified.retryable, message: classified.message });
      if (classified.reconciliationRequired) {
        const locked = await markPaymentIntentReconciliationRequired(ownerUserId, LEGACY_INTENT_SCOPE, classified.message, err?.errorCode);
        if (locked) setUnresolvedIntent(locked);
      } else if (classified.mustPreserveIntent) {
        const frozen = await markPaymentIntentUncertain(ownerUserId, LEGACY_INTENT_SCOPE, classified.message, err?.errorCode);
        if (frozen) setUnresolvedIntent(frozen);
      } else if (classified.definitiveRejection) {
        await clearPendingPaymentIntent(ownerUserId, LEGACY_INTENT_SCOPE);
        setUnresolvedIntent(null);
        idempotencyKeyRef.current = createDurablePaymentKey('mob');
      }
      error(classified.message);
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

          {storageError && (
            <Card title="Durable Payment Storage Unavailable">
              <Text style={{ color: '#f87171', fontSize: typography.sizes.sm }}>{storageError}</Text>
            </Card>
          )}

          {isIntentFrozen && (
            <Card title={isReconciliationRequired ? 'Reconciliation Required' : 'Unresolved Payment — Editing Locked'}>
              <Text style={{ color: isReconciliationRequired ? '#fca5a5' : '#fbbf24', fontSize: typography.sizes.sm }}>
                Payment of ₹{unresolvedIntent.payload.amount} (ref: {unresolvedIntent.idempotencyKey}).{' '}
                {isReconciliationRequired
                  ? 'Reference conflict detected on server. Check server status below before taking any action.'
                  : 'Do not start a new payment — retry safely below.'}
              </Text>
              {reconcileMsg && (
                <Text style={{ color: '#fde68a', fontSize: typography.sizes.sm, marginTop: 8 }}>{reconcileMsg}</Text>
              )}
              <View style={{ marginTop: 10, gap: 8 }}>
                <Button onPress={handleReconcile} isLoading={isReconciling} disabled={isReconciling} fullWidth size="sm">
                  Check Server Status
                </Button>
                {reconcileMsg && (
                  <Button onPress={handleAcknowledgeClear} disabled={isReconciling} fullWidth size="sm">
                    Acknowledge & Clear
                  </Button>
                )}
              </View>
            </Card>
          )}

          {/* Loan Selector */}
          {!loanId && (
            <Card title="Select Loan">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -8 }}>
                {loans.map(loan => (
                  <TouchableOpacity
                    key={loan.id}
                    style={[styles.loanChip, form.loanId === loan.id && styles.loanChipActive]}
                    onPress={() => update('loanId', loan.id)}
                    disabled={isIntentFrozen || isLoading}
                  >
                    <Text style={[styles.loanChipText, form.loanId === loan.id && { color: colors.neon }]}>
                      {loan.borrowerName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </Card>
          )}

          <Card title="Payment Details">
            <View style={styles.form}>
              <Input label="Payment Amount (₹) *" value={form.amount} onChangeText={v => update('amount', v)} editable={!isIntentFrozen && !isLoading} placeholder="5000" keyboardType="numeric" fullWidth />
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Input label="Interest Portion (₹)" value={form.interestPortion} onChangeText={v => update('interestPortion', v)} editable={!isIntentFrozen && !isLoading} placeholder="1000" keyboardType="numeric" fullWidth />
                </View>
                <View style={{ flex: 1 }}>
                  <Input label="Principal Portion (₹)" value={form.principalPortion} onChangeText={v => update('principalPortion', v)} editable={!isIntentFrozen && !isLoading} placeholder="4000" keyboardType="numeric" fullWidth />
                </View>
              </View>
              <Input label="Payment Date *" value={form.paymentDate} onChangeText={v => update('paymentDate', v)} editable={!isIntentFrozen && !isLoading} placeholder="YYYY-MM-DD" fullWidth />

              {/* Mode Selector */}
              <Text style={styles.modeLabel}>PAYMENT MODE</Text>
              <View style={styles.modeRow}>
                {PAYMENT_MODES.map(m => (
                  <TouchableOpacity key={m} style={[styles.modeBtn, form.mode === m && styles.modeBtnActive]} onPress={() => update('mode', m)} disabled={isIntentFrozen || isLoading}>
                    <Text style={[styles.modeText, form.mode === m && { color: colors.neon }]}>{m}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Card>

          {retryNotice && !isIntentFrozen && (
            <Card title="Payment Not Recorded">
              <Text style={{ color: '#f87171', fontSize: typography.sizes.sm }}>
                {retryNotice.message}
              </Text>
            </Card>
          )}

          <Button onPress={handleSubmit} isLoading={isLoading} disabled={isLoading || isReconciliationRequired || !ownerUserId} fullWidth size="lg">
            {isReconciliationRequired
              ? 'Reconciliation Required'
              : isIntentFrozen
                ? 'Retry Same Payment Safely'
                : 'Record Payment'}
          </Button>
          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const useStyles = () => {
  const { colors } = useAppTheme();
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.darkBg },
    scroll: { padding: spacing.lg, paddingBottom: 100 },
    form: { gap: 14 },
    row: { flexDirection: 'row', gap: 12 },
    loanChip: {
      paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.full,
      backgroundColor: colors.darkBg, borderWidth: 1, borderColor: colors.border, marginHorizontal: 4,
    },
    loanChipActive: { backgroundColor: colors.neonFaint, borderColor: colors.neonBorder },
    loanChipText: { fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyMedium, color: colors.textDark },
    modeLabel: { fontSize: typography.sizes.xs, fontFamily: typography.fontFamilySemiBold, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
    modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    modeBtn: {
      paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full,
      backgroundColor: colors.darkBg, borderWidth: 1, borderColor: colors.border,
    },
    modeBtnActive: { backgroundColor: colors.neonFaint, borderColor: colors.neonBorder },
    modeText: { fontSize: typography.sizes.sm, fontFamily: typography.fontFamilyMedium, color: colors.textDark },
  });
};

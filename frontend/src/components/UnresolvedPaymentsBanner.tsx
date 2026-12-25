import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  StoredPaymentIntent,
  PAYMENT_INTENT_CHANGED_EVENT,
  PENDING_PAYMENT_INTENTS_STORAGE_KEY,
  listPendingPaymentIntentsForOwner,
} from '../utils/paymentIntentStore';

/**
 * Global lender-side recovery banner.
 * Displays any unresolved (`submitting`, `uncertain`, or `reconciliation_required`)
 * payment intents owned strictly by the currently authenticated lender so they
 * can discover and safely recover them from any screen after navigation/refresh.
 */
export const UnresolvedPaymentsBanner: React.FC = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [intents, setIntents] = useState<StoredPaymentIntent[]>([]);

  const refresh = useCallback(() => {
    if (!user?.id || role !== 'lender') {
      setIntents([]);
      return;
    }
    try {
      setIntents(listPendingPaymentIntentsForOwner(user.id));
    } catch {
      // Do not crash navigation shell if storage is blocked; payment pages surface the fail-closed alert
      setIntents([]);
    }
  }, [user?.id, role]);

  useEffect(() => {
    refresh();
  }, [refresh, location.pathname]);

  useEffect(() => {
    const onChange = () => refresh();
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === PENDING_PAYMENT_INTENTS_STORAGE_KEY) refresh();
    };
    window.addEventListener(PAYMENT_INTENT_CHANGED_EVENT, onChange);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(PAYMENT_INTENT_CHANGED_EVENT, onChange);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  if (role !== 'lender' || intents.length === 0) return null;

  const hasConflict = intents.some((i) => i.status === 'reconciliation_required');
  const firstIntent = intents[0];
  const targetRoute = firstIntent.scope === 'web_record_payment'
    ? '/lender/record-payment'
    : '/lender/active-loans';

  // Hide redundant banner when already on the exact target recovery page for a single intent
  if (intents.length === 1 && location.pathname === targetRoute && targetRoute === '/lender/record-payment') {
    return null;
  }

  return (
    <div
      role="status"
      data-testid="global-unresolved-payments-banner"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        padding: '0.7rem 1.1rem',
        margin: '0.75rem 1.25rem 0',
        borderRadius: '10px',
        background: hasConflict ? 'var(--ira-alert-error-bg)' : 'var(--ira-alert-warn-bg)',
        border: `1px solid ${hasConflict ? 'var(--ira-alert-error-border)' : 'var(--ira-alert-warn-border)'}`,
        color: hasConflict ? 'var(--ira-alert-error-fg)' : 'var(--ira-alert-warn-fg)',
        fontSize: '0.88rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <AlertTriangle size={18} aria-hidden="true" />
        <span>
          <strong>
            {intents.length} unresolved payment{intents.length > 1 ? 's' : ''}
            {hasConflict ? ' (reconciliation required)' : ' awaiting confirmation'}.
          </strong>{' '}
          Do not submit a duplicate payment — review and retry or reconcile using the preserved reference.
        </span>
      </div>
      <button
        type="button"
        onClick={() => navigate(targetRoute)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.35rem',
          background: hasConflict ? '#dc2626' : '#d97706',
          color: '#ffffff',
          border: 'none',
          borderRadius: '8px',
          padding: '0.4rem 0.8rem',
          fontWeight: 700,
          fontSize: '0.82rem',
          cursor: 'pointer',
        }}
      >
        Resolve Now <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  );
};

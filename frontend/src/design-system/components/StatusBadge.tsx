import React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  MinusCircle,
  PieChart
} from 'lucide-react';

interface StatusBadgeProps {
  status: string;
  label?: string;
}

const getMeta = (raw: string) => {
  const s = (raw || '').toLowerCase();
  if (['active', 'completed', 'paid', 'success', 'healthy'].some((k) => s.includes(k))) {
    return { bg: 'var(--ira-success-bg)', fg: 'var(--ira-success)', border: 'rgba(47,224,176,0.28)', Icon: CheckCircle2 };
  }
  if (['partial'].some((k) => s.includes(k))) {
    return { bg: 'var(--ira-pending-bg)', fg: 'var(--ira-pending)', border: 'rgba(245,185,81,0.28)', Icon: PieChart };
  }
  if (['pending', 'processing', 'due soon', 'due_soon', 'upcoming'].some((k) => s.includes(k))) {
    return { bg: 'var(--ira-pending-bg)', fg: 'var(--ira-pending)', border: 'rgba(245,185,81,0.28)', Icon: Clock };
  }
  if (['overdue', 'late', 'critical'].some((k) => s.includes(k))) {
    return { bg: 'var(--ira-overdue-bg)', fg: 'var(--ira-overdue)', border: 'rgba(243,154,125,0.34)', Icon: AlertTriangle };
  }
  if (['failed', 'error', 'deleted'].some((k) => s.includes(k))) {
    return { bg: 'var(--ira-error-bg)', fg: 'var(--ira-error)', border: 'rgba(242,109,109,0.3)', Icon: XCircle };
  }
  return { bg: 'var(--ira-neutral-bg)', fg: 'var(--ira-neutral)', border: 'rgba(154,163,181,0.24)', Icon: MinusCircle };
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const { bg, fg, border, Icon } = getMeta(status);

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: '0.28rem 0.65rem',
        borderRadius: 'var(--ira-radius-full)',
        background: bg,
        color: fg,
        border: `1px solid ${border}`,
        fontSize: '0.73rem',
        fontWeight: 600,
        letterSpacing: '0.02em',
        whiteSpace: 'nowrap',
        lineHeight: 1.2
      }}
    >
      <Icon size={12} aria-hidden="true" />
      <span>{label || status}</span>
    </span>
  );
};

import React from 'react';
import { GlassPanel } from './GlassPanel';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  subtext?: string;
  tone?: 'mint' | 'coral' | 'teal' | 'amber' | 'neutral' | 'error';
  featured?: boolean;
}

const TONE_MAP = {
  mint: { bg: 'var(--ira-mint-tint)', fg: 'var(--ira-mint)', border: 'var(--ira-glass-border-mint)' },
  teal: { bg: 'rgba(18, 191, 160, 0.12)', fg: 'var(--ira-teal)', border: 'rgba(18, 191, 160, 0.25)' },
  coral: { bg: 'var(--ira-coral-tint)', fg: 'var(--ira-coral)', border: 'var(--ira-glass-border-coral)' },
  amber: { bg: 'var(--ira-pending-bg)', fg: 'var(--ira-pending)', border: 'rgba(245, 185, 81, 0.28)' },
  error: { bg: 'var(--ira-error-bg)', fg: 'var(--ira-error)', border: 'rgba(242, 109, 109, 0.28)' },
  neutral: { bg: 'var(--ira-neutral-bg)', fg: 'var(--ira-text-secondary)', border: 'var(--ira-glass-border)' }
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  subtext,
  tone = 'mint',
  featured = false
}) => {
  const c = TONE_MAP[tone];

  return (
    <GlassPanel
      variant={featured ? 'mint' : tone === 'coral' ? 'coral' : 'default'}
      padding="md"
      radius="lg"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.9rem',
        minWidth: 0
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--ira-text-secondary)', letterSpacing: '0.01em' }}>
          {label}
        </span>
        <span
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '11px',
            background: c.bg,
            border: `1px solid ${c.border}`,
            color: c.fg,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          {icon}
        </span>
      </div>

      <div>
        <div
          className="ira-tabular"
          style={{
            fontSize: 'clamp(1.4rem, 2.2vw, 1.85rem)',
            fontWeight: 700,
            color: tone === 'error' ? 'var(--ira-error)' : 'var(--ira-text-primary)',
            letterSpacing: '-0.025em',
            lineHeight: 1.15,
            wordBreak: 'break-word'
          }}
        >
          {value}
        </div>
        {subtext && (
          <div style={{ marginTop: '0.35rem', fontSize: '0.78rem', color: 'var(--ira-text-muted)' }}>
            {subtext}
          </div>
        )}
      </div>
    </GlassPanel>
  );
};

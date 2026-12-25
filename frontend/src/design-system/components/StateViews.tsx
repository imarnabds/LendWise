import React from 'react';
import { AlertCircle, RefreshCw, Inbox } from 'lucide-react';
import { GlassPanel } from './GlassPanel';
import { Button } from '../../components/Button';

export const SkeletonCards: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
    {Array.from({ length: count }).map((_, i) => (
      <GlassPanel key={i} padding="md" radius="lg" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="ira-skeleton" style={{ width: '55%', height: '14px' }} />
          <div className="ira-skeleton" style={{ width: '36px', height: '36px', borderRadius: '10px' }} />
        </div>
        <div className="ira-skeleton" style={{ width: '70%', height: '28px' }} />
        <div className="ira-skeleton" style={{ width: '40%', height: '12px' }} />
      </GlassPanel>
    ))}
  </div>
);

export const SkeletonTable: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="ira-skeleton" style={{ width: '100%', height: '48px', borderRadius: '10px' }} />
    ))}
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, icon, action }) => (
  <div
    style={{
      padding: '3rem 1.5rem',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.75rem'
    }}
  >
    <div
      style={{
        width: '54px',
        height: '54px',
        borderRadius: '16px',
        background: 'var(--ira-mint-tint)',
        border: '1px solid var(--ira-glass-border-mint)',
        color: 'var(--ira-mint)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '0.25rem'
      }}
    >
      {icon || <Inbox size={24} />}
    </div>
    <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--ira-text-primary)', margin: 0 }}>
      {title}
    </h3>
    <p style={{ fontSize: '0.88rem', color: 'var(--ira-text-muted)', maxWidth: '380px', margin: 0, lineHeight: 1.5 }}>
      {description}
    </p>
    {action && <div style={{ marginTop: '0.75rem' }}>{action}</div>}
  </div>
);

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load data',
  message,
  onRetry
}) => (
  <GlassPanel
    variant="default"
    padding="lg"
    radius="lg"
    style={{
      textAlign: 'center',
      borderColor: 'rgba(242, 109, 109, 0.35)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.75rem'
    }}
  >
    <div
      style={{
        width: '48px',
        height: '48px',
        borderRadius: '14px',
        background: 'var(--ira-error-bg)',
        color: 'var(--ira-error)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <AlertCircle size={24} />
    </div>
    <h3 style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--ira-text-primary)', margin: 0 }}>
      {title}
    </h3>
    <p style={{ fontSize: '0.88rem', color: 'var(--ira-text-secondary)', maxWidth: '420px', margin: 0 }}>
      {message}
    </p>
    {onRetry && (
      <Button variant="secondary" onClick={onRetry} style={{ marginTop: '0.5rem' }}>
        <RefreshCw size={15} /> Try Again
      </Button>
    )}
  </GlassPanel>
);

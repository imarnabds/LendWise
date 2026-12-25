import React from 'react';
import { LucideIcon } from 'lucide-react';

interface FeatureCardProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  delay?: number;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({ icon: Icon, title, subtitle }) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.8rem',
        padding: '0.9rem 1rem',
        borderRadius: 'var(--ira-radius-md)',
        background: 'var(--ira-overlay-subtle)',
        border: '1px solid var(--ira-glass-border)'
      }}
    >
      <div
        style={{
          flexShrink: 0,
          width: '38px',
          height: '38px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--ira-mint-tint)',
          border: '1px solid var(--ira-glass-border-mint)',
          color: 'var(--ira-mint)'
        }}
      >
        <Icon size={18} aria-hidden="true" />
      </div>
      <div style={{ minWidth: 0 }}>
        <h4 style={{ color: 'var(--ira-text-primary)', fontWeight: 600, fontSize: '0.88rem', margin: '0 0 0.2rem' }}>
          {title}
        </h4>
        <p style={{ color: 'var(--ira-text-muted)', fontSize: '0.78rem', lineHeight: 1.45, margin: 0 }}>
          {subtitle}
        </p>
      </div>
    </div>
  );
};

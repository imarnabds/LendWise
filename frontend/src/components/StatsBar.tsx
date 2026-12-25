import React from 'react';
import { ShieldCheck, Layers, FileSpreadsheet, Zap } from 'lucide-react';

const capabilities = [
  { icon: ShieldCheck, title: 'Role-Isolated Access', subtitle: 'Separate Lender & Borrower workspaces' },
  { icon: Layers, title: 'Server-Verified Ledger', subtitle: 'Balances enforced by MongoDB API' },
  { icon: Zap, title: 'Real-Time Sync', subtitle: 'Instant Socket.IO payment updates' },
  { icon: FileSpreadsheet, title: 'Export Ready', subtitle: 'Downloadable PDF & Excel reports' },
];

export const StatsBar: React.FC = () => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
        gap: '1rem',
        padding: '1.1rem 0'
      }}
    >
      {capabilities.map((item, index) => {
        const Icon = item.icon;
        return (
          <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'var(--ira-mint-tint)',
                border: '1px solid var(--ira-glass-border-mint)',
                color: 'var(--ira-mint)',
                flexShrink: 0
              }}
            >
              <Icon size={16} aria-hidden="true" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h5 style={{ color: 'var(--ira-text-primary)', fontWeight: 600, fontSize: '0.82rem', margin: 0, lineHeight: 1.25 }}>
                {item.title}
              </h5>
              <p style={{ color: 'var(--ira-text-muted)', fontSize: '0.73rem', margin: '0.15rem 0 0', lineHeight: 1.3 }}>
                {item.subtitle}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

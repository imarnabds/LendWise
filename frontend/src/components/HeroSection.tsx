import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, TrendingUp, CalendarCheck } from 'lucide-react';
import { IraLogo } from '../design-system/components/IraLogo';
import { FeatureCard } from './FeatureCard';

export const HeroSection: React.FC = () => {
  return (
    <div className="w-full h-full flex flex-col justify-between gap-8 relative z-10">
      {/* Brand header */}
      <div className="flex flex-col gap-2">
        <Link to="/" className="inline-flex items-center w-fit no-underline" aria-label="IRA Home">
          <IraLogo size="md" />
        </Link>
        <p style={{ color: 'var(--ira-text-muted)', fontSize: '0.82rem', margin: 0 }}>
          Intelligent Lending & Repayment Operations
        </p>
      </div>

      {/* Headline */}
      <div className="flex flex-col gap-4">
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            width: 'fit-content',
            padding: '0.28rem 0.75rem',
            borderRadius: '999px',
            background: 'var(--ira-mint-tint)',
            border: '1px solid var(--ira-glass-border-mint)',
            color: 'var(--ira-mint)',
            fontSize: '0.72rem',
            fontWeight: 600,
            letterSpacing: '0.04em',
            textTransform: 'uppercase'
          }}
        >
          Secure Financial Workspace
        </span>
        <h2
          style={{
            fontSize: 'clamp(1.9rem, 3.2vw, 2.8rem)',
            fontWeight: 700,
            color: 'var(--ira-text-primary)',
            lineHeight: 1.12,
            letterSpacing: '-0.03em',
            margin: 0
          }}
        >
          Your Lending Business.{' '}
          <span style={{ color: 'var(--ira-mint)' }}>Beautifully in Control.</span>
        </h2>
        <p
          style={{
            fontSize: '0.95rem',
            color: 'var(--ira-text-secondary)',
            lineHeight: 1.6,
            maxWidth: '460px',
            margin: 0
          }}
        >
          Manage borrowers, record repayments with audit clarity, track overdue schedules, and review your entire portfolio in one unified workspace.
        </p>
      </div>

      {/* Illustrative Glass Summary Card Preview (No fake customer/volume claims) */}
      <div
        className="hidden sm:block"
        style={{
          padding: '1.15rem 1.25rem',
          borderRadius: 'var(--ira-radius-lg)',
          background: 'linear-gradient(145deg, rgba(47, 224, 176, 0.1), rgba(23, 27, 39, 0.85))',
          border: '1px solid var(--ira-glass-border-mint)',
          boxShadow: 'var(--ira-shadow-md)',
          maxWidth: '440px'
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ira-text-muted)', fontWeight: 600 }}>
            Workspace Highlights
          </span>
          <span style={{ fontSize: '0.68rem', color: 'var(--ira-mint)', fontWeight: 600 }}>
            Lender &amp; Borrower
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: '10px', background: 'var(--ira-overlay-subtle)', border: '1px solid var(--ira-glass-border)' }}>
            <TrendingUp size={15} style={{ color: 'var(--ira-mint)', marginBottom: '0.35rem' }} aria-hidden="true" />
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ira-text-primary)' }}>Portfolio Reports</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--ira-text-muted)' }}>PDF &amp; Excel exports</div>
          </div>
          <div style={{ padding: '0.7rem 0.85rem', borderRadius: '10px', background: 'var(--ira-overlay-subtle)', border: '1px solid var(--ira-glass-border)' }}>
            <CalendarCheck size={15} style={{ color: 'var(--ira-coral)', marginBottom: '0.35rem' }} aria-hidden="true" />
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--ira-text-primary)' }}>Due Tracking</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--ira-text-muted)' }}>Overdue &amp; upcoming alerts</div>
          </div>
        </div>
      </div>

      {/* Feature row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FeatureCard
          icon={ShieldCheck}
          title="Isolated Access"
          subtitle="Strict JWT authorization protects every financial record"
        />
        <FeatureCard
          icon={Users}
          title="Shared Clarity"
          subtitle="Synced views for both lenders and borrowers"
        />
      </div>
    </div>
  );
};

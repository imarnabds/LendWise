import React from 'react';

interface IraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, text: '1.05rem', gap: '0.5rem' },
  md: { icon: 34, text: '1.25rem', gap: '0.625rem' },
  lg: { icon: 42, text: '1.55rem', gap: '0.75rem' }
};

/**
 * Minimal geometric IRA brand mark + wordmark.
 * Vector SVG (<1 KB) — crisp on dark and light surfaces, zero raster dependency.
 */
export const IraLogo: React.FC<IraLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = ''
}) => {
  const s = SIZE_MAP[size];

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: s.gap,
        userSelect: 'none',
        lineHeight: 1
      }}
    >
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="ira-mark-grad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#42EAC0" />
            <stop offset="100%" stopColor="#087C6B" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="11" fill="rgba(47, 224, 176, 0.12)" stroke="url(#ira-mark-grad)" strokeWidth="1.5" />
        {/* Stylized ascending ledger pillar + arc */}
        <path d="M13 27V17" stroke="url(#ira-mark-grad)" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M20 27V12.5" stroke="var(--ira-text-primary, #F5F6FA)" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M27 27V19.5" stroke="#F39A7D" strokeWidth="2.8" strokeLinecap="round" />
        <circle cx="20" cy="9.5" r="1.75" fill="#2FE0B0" />
      </svg>

      {showWordmark && (
        <span
          style={{
            fontSize: s.text,
            fontWeight: 800,
            letterSpacing: '0.12em',
            color: 'var(--ira-text-primary)',
            fontFamily: 'var(--font-family-heading)'
          }}
        >
          IRA
        </span>
      )}
    </span>
  );
};

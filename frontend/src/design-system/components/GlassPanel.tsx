import React from 'react';

export type GlassVariant = 'default' | 'elevated' | 'subtle' | 'interactive' | 'active' | 'mint' | 'coral';

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: GlassVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  radius?: 'sm' | 'md' | 'lg' | 'xl';
}

const PADDING_MAP = {
  none: '0',
  sm: '1rem',
  md: '1.375rem',
  lg: '1.75rem'
};

const RADIUS_MAP = {
  sm: 'var(--ira-radius-sm)',
  md: 'var(--ira-radius-md)',
  lg: 'var(--ira-radius-lg)',
  xl: 'var(--ira-radius-xl)'
};

const VARIANT_STYLE: Record<GlassVariant, React.CSSProperties> = {
  default: {
    background: 'var(--ira-glass-bg)',
    border: '1px solid var(--ira-glass-border)',
    boxShadow: 'var(--ira-shadow-sm)'
  },
  elevated: {
    background: 'var(--ira-glass-bg-elevated)',
    border: '1px solid var(--ira-glass-border-strong)',
    boxShadow: 'var(--ira-shadow-md)'
  },
  subtle: {
    background: 'var(--ira-glass-bg-subtle)',
    border: '1px solid var(--ira-glass-border)',
    boxShadow: 'none'
  },
  interactive: {
    background: 'var(--ira-glass-bg)',
    border: '1px solid var(--ira-glass-border)',
    boxShadow: 'var(--ira-shadow-sm)',
    transition: 'transform var(--ira-t-base) var(--ira-ease), border-color var(--ira-t-base) var(--ira-ease), box-shadow var(--ira-t-base) var(--ira-ease)'
  },
  active: {
    background: 'var(--ira-glass-active-grad)',
    border: '1px solid var(--ira-glass-border-mint)',
    boxShadow: 'var(--ira-shadow-mint)'
  },
  mint: {
    background: 'var(--ira-glass-mint-grad)',
    border: '1px solid var(--ira-glass-border-mint)',
    boxShadow: 'var(--ira-shadow-md)'
  },
  coral: {
    background: 'var(--ira-glass-coral-grad)',
    border: '1px solid var(--ira-glass-border-coral)',
    boxShadow: 'var(--ira-shadow-md)'
  }
};

export const GlassPanel: React.FC<GlassPanelProps> = ({
  variant = 'default',
  padding = 'md',
  radius = 'lg',
  style,
  className = '',
  children,
  ...props
}) => {
  return (
    <div
      className={className}
      style={{
        borderRadius: RADIUS_MAP[radius],
        padding: PADDING_MAP[padding],
        backdropFilter: variant === 'subtle' ? undefined : 'blur(var(--ira-blur-md))',
        WebkitBackdropFilter: variant === 'subtle' ? undefined : 'blur(var(--ira-blur-md))',
        ...VARIANT_STYLE[variant],
        ...style
      }}
      {...props}
    >
      {children}
    </div>
  );
};

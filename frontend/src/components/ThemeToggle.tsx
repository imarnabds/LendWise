import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export const ThemeToggle: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.45rem',
        padding: '0.45rem 0.85rem',
        borderRadius: '999px',
        background: 'var(--ira-glass-bg)',
        border: '1px solid var(--ira-glass-border-strong)',
        color: 'var(--ira-text-secondary)',
        fontSize: '0.8rem',
        fontWeight: 500,
        cursor: 'pointer',
        minHeight: '38px',
        transition: 'border-color 150ms ease, color 150ms ease'
      }}
    >
      {theme === 'dark' ? (
        <>
          <Sun size={15} style={{ color: '#F5B951' }} aria-hidden="true" />
          <span>Light</span>
        </>
      ) : (
        <>
          <Moon size={15} style={{ color: 'var(--ira-mint)' }} aria-hidden="true" />
          <span>Dark</span>
        </>
      )}
    </button>
  );
};

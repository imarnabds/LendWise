import React from 'react';
import { Menu, Moon, Sun, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';
import { IraLogo } from '../design-system/components/IraLogo';
import styles from './Header.module.css';

interface HeaderProps {
  title: string;
  userName?: string;
  role?: 'lender' | 'borrower';
  onOpenMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  userName = 'User',
  role,
  onOpenMenu
}) => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        {onOpenMenu && (
          <button
            type="button"
            className={styles.menuBtn}
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={20} />
          </button>
        )}
        <span className={styles.mobileLogo}>
          <IraLogo size="sm" showWordmark={false} />
        </span>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>{title}</h1>
          {role && (
            <span className={styles.subtitle}>
              {role === 'lender' ? 'Lender Workspace' : 'Borrower Workspace'}
            </span>
          )}
        </div>
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <button
          type="button"
          className={styles.profile}
          onClick={() => navigate('/settings')}
          aria-label="Open account settings"
        >
          <span className={styles.avatar}>
            {initials || <User size={16} />}
          </span>
          <span className={styles.userName}>{userName}</span>
        </button>
      </div>
    </header>
  );
};

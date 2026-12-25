import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  Wallet,
  Clock,
  History,
  BarChart3,
  Settings,
  LogOut,
  Archive,
  PanelLeftClose,
  PanelLeftOpen,
  X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { IraLogo } from '../design-system/components/IraLogo';
import styles from './Sidebar.module.css';

interface SidebarProps {
  role: 'lender' | 'borrower';
  onLogout: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

interface NavItem {
  to: string;
  icon: React.ReactNode;
  label: string;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  role,
  onLogout,
  collapsed = false,
  onToggleCollapse,
  isDrawer = false,
  onCloseDrawer
}) => {
  const { t } = useTranslation();

  const lenderGroups: NavGroup[] = [
    {
      title: 'Workspace',
      items: [
        { to: '/lender/dashboard', icon: <LayoutDashboard size={19} />, label: t('common.dashboard', 'Overview') },
        { to: '/lender/active-loans', icon: <Wallet size={19} />, label: t('sidebar.activeLoans', 'Active Loans') },
        { to: '/lender/add-borrower', icon: <UserPlus size={19} />, label: t('sidebar.addBorrower', 'Add Borrower') },
        { to: '/lender/pending-payments', icon: <Clock size={19} />, label: t('sidebar.pendingPayments', 'Pending Payments') },
        { to: '/lender/history', icon: <History size={19} />, label: t('sidebar.history', 'Payment History') }
      ]
    },
    {
      title: 'Analytics',
      items: [
        { to: '/lender/reports', icon: <BarChart3 size={19} />, label: t('sidebar.reports', 'Reports') },
        { to: '/lender/borrower-history', icon: <Archive size={19} />, label: 'Borrower History' }
      ]
    },
    {
      title: 'Account',
      items: [
        { to: '/settings', icon: <Settings size={19} />, label: t('common.settings', 'Settings') }
      ]
    }
  ];

  const borrowerGroups: NavGroup[] = [
    {
      title: 'Workspace',
      items: [
        { to: '/borrower/dashboard', icon: <LayoutDashboard size={19} />, label: t('common.dashboard', 'Overview') },
        { to: '/borrower/my-loans', icon: <Wallet size={19} />, label: t('sidebar.myLoans', 'My Loans') },
        { to: '/borrower/upcoming-dues', icon: <Clock size={19} />, label: t('sidebar.upcomingDues', 'Upcoming Dues') },
        { to: '/borrower/payment-history', icon: <History size={19} />, label: t('sidebar.history', 'Payment History') }
      ]
    },
    {
      title: 'Analytics',
      items: [
        { to: '/borrower/reports', icon: <BarChart3 size={19} />, label: t('sidebar.reports', 'Reports') }
      ]
    },
    {
      title: 'Account',
      items: [
        { to: '/settings', icon: <Settings size={19} />, label: t('common.settings', 'Settings') }
      ]
    }
  ];

  const groups = role === 'lender' ? lenderGroups : borrowerGroups;
  const showCompact = collapsed && !isDrawer;

  return (
    <aside
      className={`${styles.sidebar} ${showCompact ? styles.collapsed : ''} ${isDrawer ? styles.drawer : ''}`}
      aria-label="Primary navigation"
    >
      <div className={styles.brandRow}>
        <IraLogo size="sm" showWordmark={!showCompact} />
        {isDrawer && onCloseDrawer && (
          <button
            type="button"
            className={styles.collapseBtn}
            onClick={onCloseDrawer}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
        {!isDrawer && onToggleCollapse && (
          <button
            type="button"
            className={styles.collapseBtn}
            onClick={onToggleCollapse}
            aria-label={showCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            title={showCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {showCompact ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>
        )}
      </div>

      <nav className={styles.nav}>
        {groups.map((group) => (
          <div key={group.title} className={styles.group}>
            {!showCompact && <div className={styles.groupTitle}>{group.title}</div>}
            <div className={styles.groupList}>
              {group.items.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  title={showCompact ? link.label : undefined}
                  onClick={isDrawer ? onCloseDrawer : undefined}
                  className={({ isActive }) =>
                    `${styles.navLink} ${isActive ? styles.active : ''}`
                  }
                >
                  <span className={styles.iconWrap}>{link.icon}</span>
                  {!showCompact && <span className={styles.navLabel}>{link.label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className={styles.footer}>
        <div className={styles.rolePill}>
          {!showCompact && (
            <span className={styles.roleText}>
              {role === 'lender' ? 'Lender Portal' : 'Borrower Portal'}
            </span>
          )}
        </div>
        <button
          type="button"
          className={styles.logoutBtn}
          onClick={() => {
            if (isDrawer && onCloseDrawer) onCloseDrawer();
            onLogout();
          }}
          title={showCompact ? t('common.logout', 'Logout') : undefined}
          aria-label={t('common.logout', 'Logout')}
        >
          <span className={styles.iconWrap}><LogOut size={19} /></span>
          {!showCompact && <span>{t('common.logout', 'Logout')}</span>}
        </button>
      </div>
    </aside>
  );
};

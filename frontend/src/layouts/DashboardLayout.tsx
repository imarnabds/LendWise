import React, { useState, useEffect, lazy, Suspense } from 'react';
import { Outlet, Navigate, useLocation, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard,
  Wallet,
  History,
  BarChart3,
  Clock,
  MoreHorizontal
} from 'lucide-react';
import { Sidebar } from '../components/Sidebar';
import { Header } from '../components/Header';
import { UnresolvedPaymentsBanner } from '../components/UnresolvedPaymentsBanner';
import { useAuth } from '../context/AuthContext';
import styles from './DashboardLayout.module.css';

const LendWiseAIBot = lazy(() =>
  import('../components/AIBot/LendWiseAIBot').then((m) => ({ default: m.LendWiseAIBot }))
);

export const DashboardLayout: React.FC = () => {
  const { isAuthenticated, role, user, logout } = useAuth();
  const location = useLocation();
  const { t } = useTranslation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close drawer on route change or Escape
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  if (!isAuthenticated || !user || !role) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  const getPageTitle = (path: string) => {
    const pathParts = path.split('/').filter(Boolean);
    const lastPart = pathParts[pathParts.length - 1] || 'dashboard';

    const titleMap: Record<string, string> = {
      'dashboard': t('common.dashboard', 'Overview'),
      'settings': t('common.settings', 'Settings'),
      'add-borrower': t('sidebar.addBorrower', 'Add Borrower'),
      'active-loans': t('sidebar.activeLoans', 'Active Loans'),
      'pending-payments': t('sidebar.pendingPayments', 'Pending Payments'),
      'record-payment': t('sidebar.recordPayment', 'Record Payment'),
      'history': t('sidebar.history', 'Payment History'),
      'payment-history': t('sidebar.history', 'Payment History'),
      'borrower-history': 'Borrower History',
      'reports': t('sidebar.reports', 'Reports & Analytics'),
      'my-loans': t('sidebar.myLoans', 'My Loans'),
      'upcoming-dues': t('sidebar.upcomingDues', 'Upcoming Dues')
    };

    return titleMap[lastPart] || (lastPart.charAt(0).toUpperCase() + lastPart.slice(1).replace(/-/g, ' '));
  };

  const mobileTabs = role === 'lender'
    ? [
        { to: '/lender/dashboard', icon: <LayoutDashboard size={20} />, label: 'Home' },
        { to: '/lender/active-loans', icon: <Wallet size={20} />, label: 'Loans' },
        { to: '/lender/history', icon: <History size={20} />, label: 'Payments' },
        { to: '/lender/reports', icon: <BarChart3 size={20} />, label: 'Reports' }
      ]
    : [
        { to: '/borrower/dashboard', icon: <LayoutDashboard size={20} />, label: 'Home' },
        { to: '/borrower/my-loans', icon: <Wallet size={20} />, label: 'Loans' },
        { to: '/borrower/upcoming-dues', icon: <Clock size={20} />, label: 'Dues' },
        { to: '/borrower/reports', icon: <BarChart3 size={20} />, label: 'Reports' }
      ];

  return (
    <div className={styles.layoutContainer}>
      {/* Desktop persistent collapsible sidebar */}
      <div className={styles.desktopSidebar}>
        <Sidebar
          role={role}
          onLogout={logout}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        />
      </div>

      {/* Tablet / Mobile slide-over drawer */}
      {drawerOpen && (
        <div
          className={styles.drawerBackdrop}
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        >
          <div onClick={(e) => e.stopPropagation()}>
            <Sidebar
              role={role}
              onLogout={logout}
              isDrawer
              onCloseDrawer={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      <div className={`${styles.mainContent} ${sidebarCollapsed ? styles.mainCollapsed : ''}`}>
        <Header
          title={getPageTitle(location.pathname)}
          userName={user.name}
          role={role}
          onOpenMenu={() => setDrawerOpen(true)}
        />
        <UnresolvedPaymentsBanner />

        <main className={`page-fade-in ${styles.pageArea}`}>
          <div className={styles.contentInner}>
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav className={styles.bottomNav} aria-label="Mobile navigation">
        {mobileTabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) => `${styles.bottomTab} ${isActive ? styles.bottomTabActive : ''}`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          className={styles.bottomTab}
          onClick={() => setDrawerOpen(true)}
          aria-label="Open more navigation options"
        >
          <MoreHorizontal size={20} />
          <span>More</span>
        </button>
      </nav>

      {/* AI Assistant — authenticated workspace only */}
      <Suspense fallback={null}>
        <LendWiseAIBot />
      </Suspense>
    </div>
  );
};

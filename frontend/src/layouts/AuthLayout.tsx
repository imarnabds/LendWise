import React from 'react';
import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IraLogo } from '../design-system/components/IraLogo';
import styles from './AuthLayout.module.css';

export const AuthLayout: React.FC = () => {
    const { isAuthenticated, role } = useAuth();
    const location = useLocation();

    if (isAuthenticated && role) {
        return <Navigate to={`/${role}/dashboard`} replace />;
    }

    // Login renders its own full hero wordmark; avoid duplicate top-left logo there
    const hideTopBar = location.pathname === '/login';

    return (
        <div className={styles.container} style={hideTopBar ? { paddingTop: '1.5rem' } : undefined}>
            <div className={styles.glowMint} aria-hidden="true" />
            <div className={styles.glowCoral} aria-hidden="true" />
            {!hideTopBar && (
                <header className={styles.topBar}>
                    <Link to="/" className={styles.brandLink} aria-label="Back to IRA Home">
                        <IraLogo size="sm" />
                    </Link>
                </header>
            )}
            <main className={`${styles.authContainer} page-fade-in`}>
                <Outlet />
            </main>
        </div>
    );
};

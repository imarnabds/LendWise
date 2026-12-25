import React, { useEffect, useState } from 'react';
import { IraLogo } from '../design-system/components/IraLogo';

const BASE_TEXT = 'Preparing your workspace';

export const OfflinePage: React.FC = () => {
    const [dotCount, setDotCount] = useState(0);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setDotCount((prev) => (prev + 1) % 4);
        }, 420);
        return () => window.clearInterval(timer);
    }, []);

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '1.5rem',
                padding: '2rem',
                background: 'var(--ira-ambient-bg, #0B0D13)',
                color: 'var(--ira-text-primary, #F5F6FA)',
                textAlign: 'center'
            }}
        >
            <div
                style={{
                    padding: '2.25rem 2.75rem',
                    borderRadius: 'var(--ira-radius-xl, 24px)',
                    background: 'var(--ira-glass-bg-elevated, rgba(28, 33, 48, 0.78))',
                    border: '1px solid var(--ira-glass-border-mint, rgba(47, 224, 176, 0.28))',
                    boxShadow: 'var(--ira-shadow-lg, 0 24px 60px rgba(0, 0, 0, 0.5))',
                    backdropFilter: 'blur(18px)',
                    WebkitBackdropFilter: 'blur(18px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '1.25rem'
                }}
            >
                <IraLogo size="lg" />
                <div
                    style={{
                        width: '180px',
                        height: '3px',
                        borderRadius: '999px',
                        background: 'var(--ira-glass-bg-subtle)',
                        overflow: 'hidden'
                    }}
                >
                    <div
                        className="ira-skeleton"
                        style={{
                            width: '100%',
                            height: '100%',
                            background: 'linear-gradient(90deg, rgba(47,224,176,0.15) 0%, #2FE0B0 50%, rgba(47,224,176,0.15) 100%)',
                            backgroundSize: '200% 100%'
                        }}
                    />
                </div>
                <p
                    aria-live="polite"
                    style={{
                        margin: 0,
                        fontSize: '0.92rem',
                        color: 'var(--ira-text-secondary, #B0B7C5)',
                        letterSpacing: '0.02em',
                        minWidth: '210px'
                    }}
                >
                    {BASE_TEXT}
                    {'.'.repeat(dotCount)}
                </p>
            </div>
        </div>
    );
};

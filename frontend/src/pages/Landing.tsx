import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    ShieldCheck, Eye, LayoutDashboard, CheckCircle2,
    ArrowRight, Lock, TrendingUp, CreditCard, ChevronRight,
    UserCheck, Users, Send, RefreshCw, BadgeCheck,
    FileSpreadsheet, Wifi, Landmark, Layers, Menu, X
} from 'lucide-react';
import { IraLogo } from '../design-system/components/IraLogo';
import { Modal } from '../components/Modal';

export const Landing: React.FC = () => {
    const navigate = useNavigate();
    const { user, setRoleSelection } = useAuth();
    const [activeModal, setActiveModal] = useState<'about' | 'privacy' | 'support' | 'guide' | null>(null);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleRoleSelect = (role: 'lender' | 'borrower') => {
        setRoleSelection(role);
        navigate(`/signup?role=${role.toUpperCase()}`);
    };

    return (
        <div
            className="min-h-screen font-sans overflow-x-hidden relative"
            style={{ background: 'var(--ira-ambient-bg)', color: 'var(--ira-text-primary)' }}
        >
            {/* Ambient radial atmosphere */}
            <div
                aria-hidden="true"
                className="fixed -top-40 -right-40 w-[560px] h-[560px] rounded-full pointer-events-none z-0"
                style={{ background: 'radial-gradient(circle, rgba(47, 224, 176, 0.14) 0%, transparent 68%)' }}
            />
            <div
                aria-hidden="true"
                className="fixed bottom-[-180px] -left-32 w-[520px] h-[520px] rounded-full pointer-events-none z-0"
                style={{ background: 'radial-gradient(circle, rgba(243, 154, 125, 0.09) 0%, transparent 68%)' }}
            />

            {/* ── NAVBAR ── */}
            <header
                className="sticky top-0 z-50"
                style={{
                    background: 'rgba(11, 13, 19, 0.78)',
                    backdropFilter: 'blur(18px)',
                    WebkitBackdropFilter: 'blur(18px)',
                    borderBottom: '1px solid var(--ira-glass-border)'
                }}
            >
                <nav className="max-w-7xl mx-auto px-5 sm:px-8 h-[72px] flex items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        className="bg-transparent border-0 p-0 cursor-pointer flex items-center"
                        aria-label="IRA Home"
                    >
                        <IraLogo size="md" />
                    </button>

                    <div className="hidden lg:flex items-center gap-8 text-sm font-medium">
                        <a href="#capabilities" className="hover:text-[#F5F6FA] transition-colors no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Capabilities</a>
                        <a href="#solutions" className="hover:text-[#F5F6FA] transition-colors no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Lenders &amp; Borrowers</a>
                        <a href="#workflow" className="hover:text-[#F5F6FA] transition-colors no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Workflow</a>
                        <a href="#security" className="hover:text-[#F5F6FA] transition-colors no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Security</a>
                    </div>

                    <div className="hidden sm:flex items-center gap-3">
                        {user ? (
                            <button
                                type="button"
                                onClick={() => navigate('/dashboard')}
                                className="px-5 min-h-[40px] rounded-xl text-sm font-semibold border-0 cursor-pointer inline-flex items-center gap-2"
                                style={{
                                    background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                                    color: '#06211B',
                                    boxShadow: 'var(--ira-shadow-mint)'
                                }}
                            >
                                Dashboard <ArrowRight size={15} />
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => navigate('/login')}
                                    className="px-4 min-h-[40px] rounded-xl text-sm font-medium cursor-pointer"
                                    style={{
                                        background: 'var(--ira-overlay-subtle)',
                                        border: '1px solid var(--ira-glass-border-strong)',
                                        color: 'var(--ira-text-primary)'
                                    }}
                                >
                                    Log In
                                </button>
                                <button
                                    type="button"
                                    onClick={() => navigate('/signup')}
                                    className="px-5 min-h-[40px] rounded-xl text-sm font-semibold border-0 cursor-pointer"
                                    style={{
                                        background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                                        color: '#06211B',
                                        boxShadow: 'var(--ira-shadow-mint)'
                                    }}
                                >
                                    Get Started
                                </button>
                            </>
                        )}
                    </div>

                    <button
                        type="button"
                        aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                        className="sm:hidden w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                        style={{
                            background: 'var(--ira-overlay-subtle)',
                            border: '1px solid var(--ira-glass-border)',
                            color: 'var(--ira-text-primary)'
                        }}
                        onClick={() => setMobileMenuOpen((v) => !v)}
                    >
                        {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
                    </button>
                </nav>

                {mobileMenuOpen && (
                    <div
                        className="sm:hidden px-5 pb-5 pt-2 flex flex-col gap-3"
                        style={{ borderTop: '1px solid var(--ira-glass-border)' }}
                    >
                        <a href="#capabilities" onClick={() => setMobileMenuOpen(false)} className="text-sm py-1.5 no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Capabilities</a>
                        <a href="#solutions" onClick={() => setMobileMenuOpen(false)} className="text-sm py-1.5 no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Lenders &amp; Borrowers</a>
                        <a href="#workflow" onClick={() => setMobileMenuOpen(false)} className="text-sm py-1.5 no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Workflow</a>
                        <a href="#security" onClick={() => setMobileMenuOpen(false)} className="text-sm py-1.5 no-underline" style={{ color: 'var(--ira-text-secondary)' }}>Security</a>
                        <div className="flex gap-2.5 pt-2">
                            {user ? (
                                <button
                                    type="button"
                                    onClick={() => navigate('/dashboard')}
                                    className="flex-1 min-h-[42px] rounded-xl text-sm font-semibold border-0 cursor-pointer"
                                    style={{ background: 'var(--ira-mint)', color: '#06211B' }}
                                >
                                    Open Dashboard
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/login')}
                                        className="flex-1 min-h-[42px] rounded-xl text-sm font-medium cursor-pointer"
                                        style={{
                                            background: 'var(--ira-overlay-subtle)',
                                            border: '1px solid var(--ira-glass-border-strong)',
                                            color: 'var(--ira-text-primary)'
                                        }}
                                    >
                                        Log In
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/signup')}
                                        className="flex-1 min-h-[42px] rounded-xl text-sm font-semibold border-0 cursor-pointer"
                                        style={{ background: 'var(--ira-mint)', color: '#06211B' }}
                                    >
                                        Sign Up
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}
            </header>

            {/* ── HERO ── */}
            <section className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-16 sm:pt-20 pb-20 lg:pb-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                    {/* Left Copy */}
                    <div className="lg:col-span-6 flex flex-col items-start text-left">
                        <span
                            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide mb-6"
                            style={{
                                background: 'var(--ira-mint-tint)',
                                border: '1px solid var(--ira-glass-border-mint)',
                                color: 'var(--ira-mint)'
                            }}
                        >
                            <ShieldCheck size={14} aria-hidden="true" />
                            Loan Management &amp; Financial Operations
                        </span>

                        <h1
                            className="font-bold tracking-tight mb-5"
                            style={{
                                fontSize: 'clamp(2.25rem, 4.8vw, 3.85rem)',
                                lineHeight: 1.08,
                                letterSpacing: '-0.03em',
                                color: 'var(--ira-text-primary)',
                                margin: '0 0 1.25rem'
                            }}
                        >
                            Your Lending Business.{' '}
                            <span style={{ color: 'var(--ira-mint)' }}>Beautifully in Control.</span>
                        </h1>

                        <p
                            className="leading-relaxed mb-8 max-w-xl"
                            style={{
                                fontSize: 'clamp(0.98rem, 1.4vw, 1.12rem)',
                                color: 'var(--ira-text-secondary)',
                                margin: '0 0 2rem'
                            }}
                        >
                            Manage borrowers, track repayments, monitor outstanding balances, and understand your lending portfolio through one intelligent financial workspace.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-3.5 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => navigate('/signup')}
                                className="px-6 min-h-[48px] rounded-xl font-semibold text-sm border-0 cursor-pointer inline-flex items-center justify-center gap-2 transition-transform hover:-translate-y-0.5"
                                style={{
                                    background: 'linear-gradient(135deg, var(--ira-mint-bright) 0%, var(--ira-mint) 55%, var(--ira-teal) 100%)',
                                    color: '#06211B',
                                    boxShadow: 'var(--ira-shadow-mint)'
                                }}
                            >
                                Get Started Free <ArrowRight size={16} aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={() => navigate('/login')}
                                className="px-6 min-h-[48px] rounded-xl font-semibold text-sm cursor-pointer inline-flex items-center justify-center gap-2 transition-colors"
                                style={{
                                    background: 'var(--ira-glass-bg)',
                                    border: '1px solid var(--ira-glass-border-strong)',
                                    color: 'var(--ira-text-primary)'
                                }}
                            >
                                Log In to Workspace
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-x-6 gap-y-2 mt-8 text-xs font-medium" style={{ color: 'var(--ira-text-muted)' }}>
                            <span className="inline-flex items-center gap-1.5">
                                <Lock size={13} style={{ color: 'var(--ira-mint)' }} aria-hidden="true" /> Role-isolated accounts
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 size={13} style={{ color: 'var(--ira-mint)' }} aria-hidden="true" /> English &amp; Bengali UI
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <FileSpreadsheet size={13} style={{ color: 'var(--ira-mint)' }} aria-hidden="true" /> PDF &amp; Excel exports
                            </span>
                        </div>
                    </div>

                    {/* Right Layered Floating Preview (explicitly labeled illustrative static marketing visual) */}
                    <div className="lg:col-span-6 relative">
                        <div
                            className="rounded-[26px] p-5 sm:p-6 relative"
                            style={{
                                background: 'linear-gradient(150deg, rgba(28, 33, 48, 0.86) 0%, rgba(17, 20, 29, 0.92) 100%)',
                                backdropFilter: 'blur(20px)',
                                WebkitBackdropFilter: 'blur(20px)',
                                border: '1px solid var(--ira-glass-border-strong)',
                                boxShadow: 'var(--ira-shadow-lg)'
                            }}
                        >
                            <div className="flex items-center justify-between gap-2 pb-4 mb-5" style={{ borderBottom: '1px solid var(--ira-glass-border)' }}>
                                <div>
                                    <div className="text-[11px] uppercase tracking-widest font-semibold" style={{ color: 'var(--ira-text-muted)' }}>
                                        Illustrative Preview
                                    </div>
                                    <div className="text-base sm:text-lg font-bold" style={{ color: 'var(--ira-text-primary)' }}>
                                        IRA Portfolio Command
                                    </div>
                                </div>
                                <span
                                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                                    style={{
                                        background: 'var(--ira-mint-tint)',
                                        color: 'var(--ira-mint)',
                                        border: '1px solid var(--ira-glass-border-mint)'
                                    }}
                                >
                                    Sample Layout
                                </span>
                            </div>

                            <div className="grid grid-cols-2 gap-3 mb-5">
                                <div
                                    className="p-4 rounded-2xl"
                                    style={{
                                        background: 'linear-gradient(135deg, rgba(47, 224, 176, 0.14), rgba(8, 124, 107, 0.12))',
                                        border: '1px solid var(--ira-glass-border-mint)'
                                    }}
                                >
                                    <div className="text-[11px] mb-1" style={{ color: 'var(--ira-text-secondary)' }}>Total Lending</div>
                                    <div className="text-lg sm:text-xl font-bold ira-tabular" style={{ color: 'var(--ira-text-primary)' }}>Principal View</div>
                                    <div className="text-[11px] mt-1" style={{ color: 'var(--ira-mint)' }}>Server-verified ledger</div>
                                </div>
                                <div
                                    className="p-4 rounded-2xl"
                                    style={{
                                        background: 'linear-gradient(135deg, rgba(243, 154, 125, 0.12), rgba(29, 34, 48, 0.6))',
                                        border: '1px solid var(--ira-glass-border-coral)'
                                    }}
                                >
                                    <div className="text-[11px] mb-1" style={{ color: 'var(--ira-text-secondary)' }}>Due Monitoring</div>
                                    <div className="text-lg sm:text-xl font-bold ira-tabular" style={{ color: 'var(--ira-text-primary)' }}>Status Alerts</div>
                                    <div className="text-[11px] mt-1" style={{ color: 'var(--ira-coral)' }}>Overdue &amp; upcoming</div>
                                </div>
                            </div>

                            {/* Minimal geometric bar preview */}
                            <div
                                className="p-4 rounded-2xl mb-4"
                                style={{ background: 'var(--ira-overlay-subtle)', border: '1px solid var(--ira-glass-border)' }}
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-xs font-medium" style={{ color: 'var(--ira-text-secondary)' }}>
                                        Repayment Activity Overview
                                    </span>
                                    <span className="text-[11px]" style={{ color: 'var(--ira-text-muted)' }}>Monthly trend</span>
                                </div>
                                <div className="flex items-end gap-2 h-24">
                                    {[38, 56, 44, 72, 60, 84, 68].map((h, i) => (
                                        <div
                                            key={i}
                                            className="flex-1 rounded-t-md"
                                            style={{
                                                height: `${h}%`,
                                                background:
                                                    i === 5
                                                        ? 'linear-gradient(180deg, var(--ira-mint-bright), var(--ira-teal-deep))'
                                                        : i === 6
                                                        ? 'linear-gradient(180deg, var(--ira-coral), rgba(243, 154, 125, 0.35))'
                                                        : 'rgba(255, 255, 255, 0.09)'
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>

                            {/* Mini ledger rows */}
                            <div className="space-y-2">
                                {[
                                    { label: 'Active Loan Tracking', tag: 'Synced', color: 'var(--ira-mint)' },
                                    { label: 'Borrower Repayment History', tag: 'Audited', color: 'var(--ira-teal)' },
                                    { label: 'Idempotent Payment Capture', tag: 'Protected', color: 'var(--ira-coral)' }
                                ].map((row) => (
                                    <div
                                        key={row.label}
                                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs"
                                        style={{ background: 'var(--ira-overlay-subtle)', border: '1px solid var(--ira-glass-border)' }}
                                    >
                                        <span style={{ color: 'var(--ira-text-secondary)' }}>{row.label}</span>
                                        <span style={{ color: row.color, fontWeight: 600 }}>{row.tag}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── CAPABILITIES ── */}
            <section id="capabilities" className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-20 scroll-mt-20">
                <div className="text-center max-w-2xl mx-auto mb-12">
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3" style={{ color: 'var(--ira-text-primary)' }}>
                        Built for Financial Clarity
                    </h2>
                    <p className="text-sm sm:text-base m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                        Core engineering capabilities powering IRA lending and repayment operations.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { icon: Landmark, title: 'Authoritative Ledger', tag: 'MongoDB Core', desc: 'Loan balances, repayments, and statuses are managed server-side.', accent: 'var(--ira-mint)' },
                        { icon: Wifi, title: 'Real-Time Sync', tag: 'Socket.IO', desc: 'Payment updates notify connected lender and borrower views immediately.', accent: 'var(--ira-teal)' },
                        { icon: FileSpreadsheet, title: 'Report Exports', tag: 'PDF & XLSX', desc: 'Download formatted portfolio summaries and transaction statements.', accent: 'var(--ira-coral)' },
                        { icon: Layers, title: 'Role Isolation', tag: 'JWT Auth', desc: 'Separate workflows and strict scoping prevent cross-account access.', accent: 'var(--ira-mint)' },
                    ].map((item) => {
                        const Icon = item.icon;
                        return (
                            <div
                                key={item.title}
                                className="p-6 rounded-2xl flex flex-col gap-3"
                                style={{
                                    background: 'var(--ira-glass-bg)',
                                    border: '1px solid var(--ira-glass-border)',
                                    backdropFilter: 'blur(var(--ira-blur-sm))'
                                }}
                            >
                                <div
                                    className="w-11 h-11 rounded-xl flex items-center justify-center"
                                    style={{
                                        background: 'var(--ira-overlay-subtle)',
                                        border: '1px solid var(--ira-glass-border-strong)',
                                        color: item.accent
                                    }}
                                >
                                    <Icon size={20} aria-hidden="true" />
                                </div>
                                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--ira-text-muted)' }}>
                                    {item.tag}
                                </span>
                                <h3 className="text-lg font-semibold m-0" style={{ color: 'var(--ira-text-primary)' }}>
                                    {item.title}
                                </h3>
                                <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                                    {item.desc}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ── LENDER & BORROWER SOLUTIONS ── */}
            <section id="solutions" className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-20 scroll-mt-20">
                <div className="text-center max-w-2xl mx-auto mb-12">
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3" style={{ color: 'var(--ira-text-primary)' }}>
                        Two Workspaces. One Shared Truth.
                    </h2>
                    <p className="text-sm sm:text-base m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                        Purpose-built experiences for lenders managing portfolios and borrowers tracking dues.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Lenders */}
                    <div
                        className="p-8 rounded-3xl flex flex-col"
                        style={{
                            background: 'linear-gradient(155deg, rgba(47, 224, 176, 0.1) 0%, rgba(23, 27, 39, 0.85) 60%)',
                            border: '1px solid var(--ira-glass-border-mint)',
                            boxShadow: 'var(--ira-shadow-md)'
                        }}
                    >
                        <div
                            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                            style={{ background: 'var(--ira-mint-tint)', color: 'var(--ira-mint)', border: '1px solid var(--ira-glass-border-mint)' }}
                        >
                            <TrendingUp size={22} aria-hidden="true" />
                        </div>
                        <h3 className="text-2xl font-bold mb-4 m-0" style={{ color: 'var(--ira-text-primary)' }}>For Lenders</h3>
                        <ul className="space-y-3 mb-8 list-none p-0 text-sm" style={{ color: 'var(--ira-text-secondary)' }}>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-mint)' }} /> Portfolio dashboard &amp; collection charts</li>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-mint)' }} /> Loan origination with borrower invitations</li>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-mint)' }} /> Protected payment recording with idempotency</li>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-mint)' }} /> Downloadable PDF &amp; Excel financial reports</li>
                        </ul>
                        <button
                            type="button"
                            onClick={() => handleRoleSelect('lender')}
                            className="mt-auto w-full min-h-[46px] px-5 rounded-xl font-semibold text-sm border-0 cursor-pointer flex items-center justify-between"
                            style={{
                                background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                                color: '#06211B'
                            }}
                        >
                            <span>Start as Lender</span>
                            <ChevronRight size={17} />
                        </button>
                    </div>

                    {/* Borrowers */}
                    <div
                        className="p-8 rounded-3xl flex flex-col"
                        style={{
                            background: 'linear-gradient(155deg, rgba(243, 154, 125, 0.09) 0%, rgba(23, 27, 39, 0.85) 60%)',
                            border: '1px solid var(--ira-glass-border-coral)',
                            boxShadow: 'var(--ira-shadow-md)'
                        }}
                    >
                        <div
                            className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                            style={{ background: 'var(--ira-coral-tint)', color: 'var(--ira-coral)', border: '1px solid var(--ira-glass-border-coral)' }}
                        >
                            <CreditCard size={22} aria-hidden="true" />
                        </div>
                        <h3 className="text-2xl font-bold mb-4 m-0" style={{ color: 'var(--ira-text-primary)' }}>For Borrowers</h3>
                        <ul className="space-y-3 mb-8 list-none p-0 text-sm" style={{ color: 'var(--ira-text-secondary)' }}>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-coral)' }} /> Clear My Loans view with repayment progress</li>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-coral)' }} /> Upcoming, Due Soon, and Overdue timeline</li>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-coral)' }} /> Verified payment history &amp; balances</li>
                            <li className="flex items-center gap-2.5"><CheckCircle2 size={16} style={{ color: 'var(--ira-coral)' }} /> Self-set password activation via secure invite</li>
                        </ul>
                        <button
                            type="button"
                            onClick={() => handleRoleSelect('borrower')}
                            className="mt-auto w-full min-h-[46px] px-5 rounded-xl font-semibold text-sm cursor-pointer flex items-center justify-between"
                            style={{
                                background: 'var(--ira-overlay-subtle)',
                                border: '1px solid var(--ira-glass-border-coral)',
                                color: 'var(--ira-text-primary)'
                            }}
                        >
                            <span>Start as Borrower</span>
                            <ChevronRight size={17} style={{ color: 'var(--ira-coral)' }} />
                        </button>
                    </div>
                </div>
            </section>

            {/* ── WORKFLOW ── */}
            <section id="workflow" className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 py-20 scroll-mt-20">
                <div className="text-center max-w-2xl mx-auto mb-14">
                    <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3" style={{ color: 'var(--ira-text-primary)' }}>
                        Clear Lending Workflow
                    </h2>
                    <p className="text-sm sm:text-base m-0" style={{ color: 'var(--ira-text-secondary)' }}>
                        From account setup to loan closure, every step is recorded cleanly.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {[
                        { icon: UserCheck, title: '1. Register', desc: 'Sign up as a Lender or Borrower securely.' },
                        { icon: Users, title: '2. Onboard', desc: 'Invite borrowers with one-time activation links.' },
                        { icon: Send, title: '3. Originate', desc: 'Create loan terms validated server-side.' },
                        { icon: RefreshCw, title: '4. Record', desc: 'Capture payments with live status updates.' },
                        { icon: BadgeCheck, title: '5. Reconcile', desc: 'Close loans cleanly when balance reaches zero.' },
                    ].map((step) => {
                        const Icon = step.icon;
                        return (
                            <div
                                key={step.title}
                                className="p-5 rounded-2xl text-center flex flex-col items-center gap-3"
                                style={{
                                    background: 'var(--ira-glass-bg)',
                                    border: '1px solid var(--ira-glass-border)'
                                }}
                            >
                                <div
                                    className="w-12 h-12 rounded-2xl flex items-center justify-center"
                                    style={{
                                        background: 'var(--ira-mint-tint)',
                                        border: '1px solid var(--ira-glass-border-mint)',
                                        color: 'var(--ira-mint)'
                                    }}
                                >
                                    <Icon size={21} aria-hidden="true" />
                                </div>
                                <h4 className="text-sm font-semibold m-0" style={{ color: 'var(--ira-text-primary)' }}>{step.title}</h4>
                                <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ira-text-muted)' }}>{step.desc}</p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ── SECURITY ── */}
            <section id="security" className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-20 scroll-mt-20">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[
                        { icon: Lock, title: 'Role & Tenant Scoping', desc: 'Every API route validates authenticated user identity and ownership before returning or updating financial records.' },
                        { icon: Eye, title: 'Transparent Balances', desc: 'Both parties see principal, paid amounts, remaining balance, and repayment progress derived from persisted records.' },
                        { icon: LayoutDashboard, title: 'Responsive Workspaces', desc: 'Desktop command sidebar, tablet drawer, and mobile bottom navigation keep essential tasks within reach.' },
                    ].map((card) => {
                        const Icon = card.icon;
                        return (
                            <div
                                key={card.title}
                                className="p-6 rounded-2xl"
                                style={{
                                    background: 'var(--ira-glass-bg)',
                                    border: '1px solid var(--ira-glass-border)'
                                }}
                            >
                                <div
                                    className="w-11 h-11 rounded-xl flex items-center justify-center mb-4"
                                    style={{ background: 'var(--ira-mint-tint)', color: 'var(--ira-mint)' }}
                                >
                                    <Icon size={20} aria-hidden="true" />
                                </div>
                                <h3 className="text-base font-semibold mb-2 m-0" style={{ color: 'var(--ira-text-primary)' }}>{card.title}</h3>
                                <p className="text-sm leading-relaxed m-0" style={{ color: 'var(--ira-text-secondary)' }}>{card.desc}</p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* ── CTA ── */}
            <section className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 pb-20">
                <div
                    className="rounded-3xl p-8 sm:p-12 text-center"
                    style={{
                        background: 'linear-gradient(135deg, rgba(47, 224, 176, 0.14) 0%, rgba(23, 27, 39, 0.88) 55%, rgba(243, 154, 125, 0.08) 100%)',
                        border: '1px solid var(--ira-glass-border-mint)',
                        boxShadow: 'var(--ira-shadow-lg)'
                    }}
                >
                    <h2 className="text-2xl sm:text-3xl font-bold mb-3 m-0" style={{ color: 'var(--ira-text-primary)' }}>
                        Ready to organize your lending operations?
                    </h2>
                    <p className="text-sm sm:text-base max-w-xl mx-auto mb-7" style={{ color: 'var(--ira-text-secondary)' }}>
                        Create your Lender or Borrower workspace on IRA in minutes.
                    </p>
                    <div className="flex flex-col sm:flex-row justify-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate('/signup')}
                            className="px-7 min-h-[46px] rounded-xl font-semibold text-sm border-0 cursor-pointer inline-flex items-center justify-center gap-2"
                            style={{
                                background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                                color: '#06211B',
                                boxShadow: 'var(--ira-shadow-mint)'
                            }}
                        >
                            Create Free Account <ArrowRight size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveModal('guide')}
                            className="px-7 min-h-[46px] rounded-xl font-medium text-sm cursor-pointer"
                            style={{
                                background: 'var(--ira-overlay-subtle)',
                                border: '1px solid var(--ira-glass-border-strong)',
                                color: 'var(--ira-text-primary)'
                            }}
                        >
                            Read Platform Guide
                        </button>
                    </div>
                </div>
            </section>

            {/* ── FOOTER ── */}
            <footer className="relative z-10 px-5 sm:px-8 pb-12">
                <div
                    className="max-w-7xl mx-auto rounded-3xl p-8 sm:p-10"
                    style={{
                        background: 'var(--ira-glass-bg)',
                        border: '1px solid var(--ira-glass-border)'
                    }}
                >
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
                        <div className="md:col-span-2">
                            <IraLogo size="md" />
                            <p className="text-sm max-w-sm mt-4 leading-relaxed" style={{ color: 'var(--ira-text-muted)' }}>
                                Clear, accountable loan management and repayment tracking for lenders and borrowers.
                            </p>
                        </div>
                        <div>
                            <h5 className="text-sm font-semibold mb-3" style={{ color: 'var(--ira-text-primary)' }}>Platform</h5>
                            <ul className="space-y-2.5 list-none p-0 text-sm">
                                <li><a href="#capabilities" className="no-underline hover:underline" style={{ color: 'var(--ira-text-muted)' }}>Capabilities</a></li>
                                <li><a href="#solutions" className="no-underline hover:underline" style={{ color: 'var(--ira-text-muted)' }}>Solutions</a></li>
                                <li><button type="button" onClick={() => setActiveModal('guide')} className="bg-transparent border-0 p-0 cursor-pointer text-sm hover:underline" style={{ color: 'var(--ira-text-muted)' }}>User Guide</button></li>
                            </ul>
                        </div>
                        <div>
                            <h5 className="text-sm font-semibold mb-3" style={{ color: 'var(--ira-text-primary)' }}>Information</h5>
                            <ul className="space-y-2.5 list-none p-0 text-sm">
                                <li><button type="button" onClick={() => setActiveModal('about')} className="bg-transparent border-0 p-0 cursor-pointer text-sm hover:underline" style={{ color: 'var(--ira-text-muted)' }}>About IRA</button></li>
                                <li><button type="button" onClick={() => setActiveModal('privacy')} className="bg-transparent border-0 p-0 cursor-pointer text-sm hover:underline" style={{ color: 'var(--ira-text-muted)' }}>Privacy &amp; Security</button></li>
                                <li><button type="button" onClick={() => setActiveModal('support')} className="bg-transparent border-0 p-0 cursor-pointer text-sm hover:underline" style={{ color: 'var(--ira-text-muted)' }}>Support &amp; FAQ</button></li>
                            </ul>
                        </div>
                    </div>
                    <div
                        className="pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs"
                        style={{ borderTop: '1px solid var(--ira-glass-border)', color: 'var(--ira-text-muted)' }}
                    >
                        <span>© 2026 IRA. All rights reserved.</span>
                        <span>Secure · Transparent · Built for Financial Clarity</span>
                    </div>
                </div>
            </footer>

            {/* Modals */}
            <Modal isOpen={activeModal === 'about'} onClose={() => setActiveModal(null)} title="About IRA">
                <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--ira-text-secondary)' }}>
                    <p><strong style={{ color: 'var(--ira-text-primary)' }}>IRA</strong> is a two-sided loan management platform built for clarity, accountability, and clean financial tracking between lenders and borrowers.</p>
                    <p>Loan records, repayment histories, and reporting exports are backed by a role-isolated server API so both parties view consistent balances.</p>
                </div>
            </Modal>

            <Modal isOpen={activeModal === 'privacy'} onClose={() => setActiveModal(null)} title="Privacy & Security">
                <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--ira-text-secondary)' }}>
                    <p>Sessions use JWT authentication with strict server-side role and owner checks on every loan and payment endpoint.</p>
                    <p>Borrowers invited by lenders activate their own accounts using a short-lived, hashed one-time activation token and choose their own password.</p>
                </div>
            </Modal>

            <Modal isOpen={activeModal === 'support'} onClose={() => setActiveModal(null)} title="Support & FAQ">
                <div className="space-y-3 text-sm leading-relaxed" style={{ color: 'var(--ira-text-secondary)' }}>
                    <p>Once signed in, open the <strong style={{ color: 'var(--ira-mint)' }}>IRA Assistant</strong> inside your dashboard to query loan balances, active EMIs, or navigation help.</p>
                </div>
            </Modal>

            <Modal isOpen={activeModal === 'guide'} onClose={() => setActiveModal(null)} title="IRA Platform Guide">
                <div className="space-y-4 text-sm leading-relaxed" style={{ color: 'var(--ira-text-secondary)' }}>
                    <div>
                        <h4 className="font-semibold mb-1" style={{ color: 'var(--ira-text-primary)' }}>For Lenders</h4>
                        <p className="text-xs m-0">1. Sign up as a Lender. 2. Add borrowers and originate loans. 3. Record verified repayments with idempotency protection. 4. Review charts and export PDF/Excel reports.</p>
                    </div>
                    <div>
                        <h4 className="font-semibold mb-1" style={{ color: 'var(--ira-text-primary)' }}>For Borrowers</h4>
                        <p className="text-xs m-0">1. Activate your invite or sign up as a Borrower. 2. Review active loans and progress in My Loans. 3. Check monthly deadlines in Upcoming Dues. 4. Inspect receipts in Payment History.</p>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default Landing;

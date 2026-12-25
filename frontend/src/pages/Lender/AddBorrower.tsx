import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    UserPlus,
    User,
    Phone,
    MapPin,
    IndianRupee,
    Percent,
    Calendar,
    ShieldCheck,
    FileText,
    Sparkles,
    Loader2,
    RotateCcw,
    CheckCircle2,
    Users
} from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useTranslation } from 'react-i18next';
import { apiCreateLoan, apiGetLoans, apiInviteBorrower } from '../../api';
import { calculateFlatMonthlyPreview } from '../../utils/interest';
import styles from './AddBorrower.module.css';

interface ExistingBorrowerOption {
    name: string;
    phone: string;
    address?: string;
}

export const AddBorrower: React.FC = () => {
    const navigate = useNavigate();
    const { success, error, info } = useToast();
    const { t } = useTranslation();

    const getToday = () => new Date().toISOString().split('T')[0];

    const [formData, setFormData] = useState({
        name: '',
        phone: '',
        address: '',
        principalAmount: '50000',
        interestRate: '2',
        startDate: getToday(),
        duration: '6',
        collateral: '',
        notes: ''
    });

    const [autoRegister, setAutoRegister] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [inviteLinkInfo, setInviteLinkInfo] = useState<{ name: string; phone: string; inviteUrl: string } | null>(null);
    const [existingBorrowers, setExistingBorrowers] = useState<ExistingBorrowerOption[]>([]);

    // Fetch existing borrowers for one-click populate
    useEffect(() => {
        apiGetLoans({ limit: 50 })
            .then(res => {
                const list = res.data || [];
                const map = new Map<string, ExistingBorrowerOption>();
                list.forEach((l: { borrowerPhone?: string; phone?: string; borrowerName?: string; name?: string; borrowerAddress?: string; address?: string }) => {
                    const phone = l.borrowerPhone || l.phone;
                    const name = l.borrowerName || l.name;
                    if (phone && name && !map.has(phone)) {
                        map.set(phone, {
                            name,
                            phone,
                            address: l.borrowerAddress || l.address || ''
                        });
                    }
                });
                setExistingBorrowers(Array.from(map.values()));
            })
            .catch(() => { /* silent */ });
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectExisting = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedPhone = e.target.value;
        if (!selectedPhone) return;
        const found = existingBorrowers.find(b => b.phone === selectedPhone);
        if (found) {
            setFormData(prev => ({
                ...prev,
                name: found.name,
                phone: found.phone,
                address: found.address || prev.address
            }));
            info(`Selected ${found.name}`);
        }
    };

    // Real-time preview mirroring canonical backend FLAT_MONTHLY_SIMPLE engine
    const {
        principal,
        rate,
        duration,
        monthlyInterest,
        totalInterest,
        totalPayable,
        emi,
        principalPercent,
        interestPercent,
        firstDueDate,
        maturityDate
    } = useMemo(() => {
        const calc = calculateFlatMonthlyPreview(
            formData.principalAmount,
            formData.interestRate,
            formData.duration
        );
        const p = calc.principal;
        const r = calc.rate;
        const n = calc.duration;
        const mInterest = calc.monthlyInterest;
        const tInterest = calc.totalInterest;
        const tPayable = calc.totalPayable;
        const calculatedEmi = calc.emi;

        const pPct = tPayable > 0 ? Math.round((p / tPayable) * 100) : 100;
        const iPct = 100 - pPct;

        // Date calculations
        let fDue = '—';
        let mDate = '—';
        if (formData.startDate) {
            const start = new Date(formData.startDate);
            if (!isNaN(start.getTime())) {
                const first = new Date(start);
                first.setMonth(first.getMonth() + 1);
                fDue = first.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

                const finalDate = new Date(start);
                finalDate.setMonth(finalDate.getMonth() + n);
                mDate = finalDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
            }
        }

        return {
            principal: p,
            rate: r,
            duration: n,
            monthlyInterest: mInterest,
            totalInterest: tInterest,
            totalPayable: tPayable,
            emi: calculatedEmi,
            principalPercent: pPct,
            interestPercent: iPct,
            firstDueDate: fDue,
            maturityDate: mDate
        };
    }, [formData.principalAmount, formData.interestRate, formData.duration, formData.startDate]);

    const handleReset = () => {
        setFormData({
            name: '',
            phone: '',
            address: '',
            principalAmount: '50000',
            interestRate: '2',
            startDate: getToday(),
            duration: '6',
            collateral: '',
            notes: ''
        });
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validations
        if (!formData.name.trim()) {
            error('Please enter the borrower full name.');
            return;
        }

        const cleanPhone = formData.phone.replace(/\D/g, '');
        if (cleanPhone.length !== 10) {
            error('Please enter a valid 10-digit mobile number.');
            return;
        }

        if (principal <= 0) {
            error('Principal amount must be greater than zero.');
            return;
        }

        if (duration <= 0) {
            error('Loan duration must be at least 1 month.');
            return;
        }

        setIsSaving(true);

        const payload = {
            borrowerName: formData.name.trim(),
            borrowerPhone: cleanPhone,
            borrowerAddress: formData.address.trim(),
            principalAmount: principal,
            interestRate: rate,
            startDate: formData.startDate,
            durationMonths: duration,
            collateral: formData.collateral.trim(),
            notes: formData.notes.trim()
        };

        try {
            const res = await apiCreateLoan(payload);
            success(res.message || 'Loan created and borrower onboarded successfully!');
            navigate('/lender/active-loans');
        } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : '';

            // Handle non-registered borrower securely via one-time activation invite (no predictable password)
            if (errorMsg.includes('Borrower user not found') && autoRegister) {
                try {
                    info('Borrower is new to IRA. Creating secure invitation...');
                    const inviteRes = await apiInviteBorrower({
                        name: formData.name.trim(),
                        phone: cleanPhone,
                        address: formData.address.trim() || undefined
                    });

                    // Retry creating the loan now that the unactivated borrower record exists
                    const retryRes = await apiCreateLoan(payload);
                    success(retryRes.message || 'Borrower invited and loan created!');

                    if (inviteRes?.invitePath) {
                        setInviteLinkInfo({
                            name: formData.name.trim(),
                            phone: cleanPhone,
                            inviteUrl: `${window.location.origin}${inviteRes.invitePath}`
                        });
                        return;
                    }

                    navigate('/lender/active-loans');
                    return;
                } catch (regErr: unknown) {
                    error(regErr instanceof Error ? regErr.message : 'Failed to invite borrower. Please ensure phone number is valid.');
                }
            } else {
                error(errorMsg || 'Failed to create loan.');
            }
        } finally {
            setIsSaving(false);
        }
    };

    const principalPresets = [10000, 25000, 50000, 100000, 250000];
    const interestPresets = [1.5, 2.0, 2.5, 3.0, 5.0];
    const durationPresets = [3, 6, 12, 24, 36];

    return (
        <div className={styles.container}>
            {/* ── Hero Header ─────────────────────────────── */}
            <div className={styles.heroHeader}>
                <div className={styles.heroContent}>
                    <div className={styles.badge}>
                        <Sparkles size={14} />
                        <span>Loan Origination Studio</span>
                    </div>
                    <h1 className={styles.heroTitle}>{t('addBorrower.title', 'Add Borrower & Issue Loan')}</h1>
                    <p className={styles.heroSubtitle}>
                        Onboard new or existing borrowers, configure repayment terms, and inspect real-time amortization schedules before issuing funds.
                    </p>
                </div>
                <div className={styles.heroActions}>
                    <button type="button" onClick={handleReset} className={styles.chipBtn} title="Reset form">
                        <RotateCcw size={14} style={{ display: 'inline', marginRight: '4px' }} />
                        Reset
                    </button>
                </div>
            </div>

            <form onSubmit={handleSave}>
                <div className={styles.layoutGrid}>
                    {/* ── Left Column: Form Fields ────────────────── */}
                    <div className={styles.formColumn}>

                        {/* Card 1: Borrower Information */}
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.cardIcon}>
                                    <UserPlus size={20} />
                                </div>
                                <div>
                                    <h3 className={styles.cardTitle}>{t('addBorrower.borrowerInfo', 'Borrower Information')}</h3>
                                    <p className={styles.cardSubtitle}>Identity and residential contact details</p>
                                </div>
                            </div>

                            {/* Existing Borrower Quick Select */}
                            {existingBorrowers.length > 0 && (
                                <div className={styles.borrowerSelectBanner}>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                        <Users size={16} /> Quick-fill existing borrower:
                                    </span>
                                    <select
                                        className={styles.selectInput}
                                        onChange={handleSelectExisting}
                                        defaultValue=""
                                    >
                                        <option value="" disabled>Select registered borrower...</option>
                                        {existingBorrowers.map(b => (
                                            <option key={b.phone} value={b.phone}>
                                                {b.name} ({b.phone})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className={styles.fieldRow + ' ' + styles.fieldRow2}>
                                <div className={styles.fieldGroup}>
                                    <label className={styles.label}>
                                        <span>{t('addBorrower.fullName', 'Full Name').replace(/\s*\*$/, '')}<span className={styles.requiredStar}>*</span></span>
                                    </label>
                                    <div className={styles.inputWrapper}>
                                        <User size={18} className={styles.inputIcon} />
                                        <input
                                            type="text"
                                            name="name"
                                            value={formData.name}
                                            onChange={handleChange}
                                            placeholder="e.g. Rahul Sharma"
                                            required
                                            className={styles.input}
                                        />
                                    </div>
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label className={styles.label}>
                                        <span>{t('addBorrower.mobileNumber', 'Mobile Number').replace(/\s*\*$/, '')}<span className={styles.requiredStar}>*</span></span>
                                    </label>
                                    <div className={styles.inputWrapper}>
                                        <Phone size={18} className={styles.inputIcon} />
                                        <input
                                            type="tel"
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleChange}
                                            placeholder="10-digit mobile number"
                                            maxLength={10}
                                            required
                                            className={styles.input}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className={styles.fieldGroup}>
                                <label className={styles.label}>
                                    <span>{t('addBorrower.address', 'Residential / Business Address')}</span>
                                </label>
                                <div className={styles.inputWrapper}>
                                    <MapPin size={18} className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleChange}
                                        placeholder="Street, locality, city and pin code"
                                        className={styles.input}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Card 2: Loan Financial Terms */}
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.cardIcon}>
                                    <IndianRupee size={20} />
                                </div>
                                <div>
                                    <h3 className={styles.cardTitle}>{t('addBorrower.loanDetails', 'Financial Terms & Loan Structure')}</h3>
                                    <p className={styles.cardSubtitle}>Principal amount, interest rate, and duration terms</p>
                                </div>
                            </div>

                            {/* Principal Amount */}
                            <div className={styles.fieldGroup}>
                                <label className={styles.label}>
                                    <span>{t('addBorrower.principalAmount', 'Principal Amount (₹)').replace(/\s*\*$/, '')}<span className={styles.requiredStar}>*</span></span>
                                    <span style={{ color: 'var(--ira-mint)', fontWeight: 600 }}>₹{principal.toLocaleString('en-IN')}</span>
                                </label>
                                <div className={styles.inputWrapper}>
                                    <IndianRupee size={18} className={styles.inputIcon} />
                                    <input
                                        type="number"
                                        name="principalAmount"
                                        value={formData.principalAmount}
                                        onChange={handleChange}
                                        placeholder="50000"
                                        min="1"
                                        required
                                        className={styles.input}
                                    />
                                </div>
                                <div className={styles.chipsContainer}>
                                    {principalPresets.map(val => (
                                        <button
                                            key={val}
                                            type="button"
                                            onClick={() => setFormData(p => ({ ...p, principalAmount: String(val) }))}
                                            className={`${styles.chipBtn} ${principal === val ? styles.chipActive : ''}`}
                                        >
                                            ₹{val >= 100000 ? `${val / 100000}L` : `${val / 1000}k`}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Interest & Duration Row */}
                            <div className={styles.fieldRow + ' ' + styles.fieldRow2}>
                                <div className={styles.fieldGroup}>
                                    <label className={styles.label}>
                                        <span>{t('addBorrower.interestRateMonthly', 'Interest Rate (% per month)').replace(/\s*\*$/, '')}<span className={styles.requiredStar}>*</span></span>
                                    </label>
                                    <div className={styles.inputWrapper}>
                                        <Percent size={18} className={styles.inputIcon} />
                                        <input
                                            type="number"
                                            step="0.1"
                                            name="interestRate"
                                            value={formData.interestRate}
                                            onChange={handleChange}
                                            placeholder="2"
                                            min="0"
                                            required
                                            className={styles.input}
                                        />
                                    </div>
                                    <div className={styles.chipsContainer}>
                                        {interestPresets.map(r => (
                                            <button
                                                key={r}
                                                type="button"
                                                onClick={() => setFormData(p => ({ ...p, interestRate: String(r) }))}
                                                className={`${styles.chipBtn} ${rate === r ? styles.chipActive : ''}`}
                                            >
                                                {r}%
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label className={styles.label}>
                                        <span>{t('addBorrower.durationMonths', 'Duration (Months)').replace(/\s*\*$/, '')}<span className={styles.requiredStar}>*</span></span>
                                    </label>
                                    <div className={styles.inputWrapper}>
                                        <Calendar size={18} className={styles.inputIcon} />
                                        <input
                                            type="number"
                                            name="duration"
                                            value={formData.duration}
                                            onChange={handleChange}
                                            placeholder="6"
                                            min="1"
                                            required
                                            className={styles.input}
                                        />
                                    </div>
                                    <div className={styles.chipsContainer}>
                                        {durationPresets.map(d => (
                                            <button
                                                key={d}
                                                type="button"
                                                onClick={() => setFormData(p => ({ ...p, duration: String(d) }))}
                                                className={`${styles.chipBtn} ${duration === d ? styles.chipActive : ''}`}
                                            >
                                                {d} Mo
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Disbursement Date */}
                            <div className={styles.fieldGroup}>
                                <label className={styles.label}>
                                    <span>{t('addBorrower.startDate', 'Disbursement / Start Date').replace(/\s*\*$/, '')}<span className={styles.requiredStar}>*</span></span>
                                </label>
                                <div className={styles.inputWrapper}>
                                    <Calendar size={18} className={styles.inputIcon} />
                                    <input
                                        type="date"
                                        name="startDate"
                                        value={formData.startDate}
                                        onChange={handleChange}
                                        required
                                        className={styles.input}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Card 3: Security & Collateral */}
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div className={styles.cardIcon}>
                                    <ShieldCheck size={20} />
                                </div>
                                <div>
                                    <h3 className={styles.cardTitle}>{t('addBorrower.additionalDetails', 'Security & Agreement Notes')}</h3>
                                    <p className={styles.cardSubtitle}>Collateral pledged, guarantees, and agreement clauses</p>
                                </div>
                            </div>

                            <div className={styles.fieldGroup}>
                                <label className={styles.label}>
                                    <span>{t('addBorrower.collateral', 'Collateral / Asset Guarantee (Optional)')}</span>
                                </label>
                                <div className={styles.inputWrapper}>
                                    <ShieldCheck size={18} className={styles.inputIcon} />
                                    <input
                                        type="text"
                                        name="collateral"
                                        value={formData.collateral}
                                        onChange={handleChange}
                                        placeholder="e.g. Gold jewelry (15g), Post-dated cheque #40291, Vehicle RC"
                                        className={styles.input}
                                    />
                                </div>
                            </div>

                            <div className={styles.fieldGroup}>
                                <label className={styles.label}>
                                    <span>{t('addBorrower.notes', 'Administrative Notes (Optional)')}</span>
                                </label>
                                <textarea
                                    name="notes"
                                    value={formData.notes}
                                    onChange={handleChange}
                                    placeholder="Add any special conditions, guarantor contact details, or verbal agreements..."
                                    className={styles.textarea}
                                />
                            </div>
                        </div>
                    </div>

                    {/* ── Right Column: Sticky Live Amortization Calculator ── */}
                    <div className={styles.stickyColumn}>
                        <div className={styles.previewCard}>
                            <div className={styles.previewTitleRow}>
                                <div className={styles.previewTitle}>
                                    <FileText size={18} style={{ color: 'var(--ira-mint)' }} />
                                    <span>Live Amortization Ledger</span>
                                </div>
                                <div className={styles.liveTag}>
                                    <span className={styles.liveDot} />
                                    <span>Live</span>
                                </div>
                            </div>

                            {/* Highlight Box: Estimated EMI */}
                            <div className={styles.emiHeroBox}>
                                <div className={styles.emiHeroLabel}>{t('addBorrower.estimatedEmi', 'Estimated Monthly EMI')}</div>
                                <div className={styles.emiHeroAmount}>
                                    <span>₹</span>
                                    <span>{emi.toLocaleString('en-IN', { minimumFractionDigits: emi % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}</span>
                                </div>
                                <div className={styles.emiHeroSub}>
                                    Flat Monthly Simple ({rate}% / month) · {duration} months
                                </div>
                            </div>

                            {/* Key Financial Metrics 2x2 Grid */}
                            <div className={styles.metricsGrid}>
                                <div className={styles.metricTile}>
                                    <span className={styles.metricTileLabel}>Principal</span>
                                    <span className={styles.metricTileValue}>₹{principal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                                </div>
                                <div className={styles.metricTile}>
                                    <span className={styles.metricTileLabel}>Monthly Interest</span>
                                    <span className={styles.metricTileValue}>₹{monthlyInterest.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</span>
                                </div>
                                <div className={styles.metricTile}>
                                    <span className={styles.metricTileLabel}>Total Interest</span>
                                    <span className={styles.metricTileValue} style={{ color: 'var(--ira-coral)' }}>
                                        ₹{totalInterest.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                    </span>
                                </div>
                                <div className={styles.metricTile}>
                                    <span className={styles.metricTileLabel}>Total Repayment</span>
                                    <span className={styles.metricTileValue} style={{ color: 'var(--ira-mint)' }}>
                                        ₹{totalPayable.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                                    </span>
                                </div>
                            </div>

                            {/* Proportion Breakdown Bar */}
                            <div className={styles.proportionContainer}>
                                <div className={styles.proportionHeader}>
                                    <span>Principal vs Interest Proportion</span>
                                    <span>{principalPercent}% / {interestPercent}%</span>
                                </div>
                                <div className={styles.proportionBar}>
                                    <div className={styles.principalSegment} style={{ width: `${principalPercent}%` }} />
                                    <div className={styles.interestSegment} style={{ width: `${interestPercent}%` }} />
                                </div>
                                <div className={styles.proportionLegend}>
                                    <div className={styles.legendItem}>
                                        <span className={styles.legendDot} style={{ background: 'var(--ira-mint)' }} />
                                        <span>Principal (₹{principal.toLocaleString('en-IN')})</span>
                                    </div>
                                    <div className={styles.legendItem}>
                                        <span className={styles.legendDot} style={{ background: 'var(--ira-coral)' }} />
                                        <span>Interest (₹{Math.round(totalInterest).toLocaleString('en-IN')})</span>
                                    </div>
                                </div>
                            </div>

                            {/* Timeline Details */}
                            <div className={styles.timelineBox}>
                                <div className={styles.timelineRow}>
                                    <span>First EMI Due Date:</span>
                                    <span className={styles.timelineVal}>{firstDueDate}</span>
                                </div>
                                <div className={styles.timelineRow}>
                                    <span>Loan Maturity Date:</span>
                                    <span className={styles.timelineVal}>{maturityDate}</span>
                                </div>
                                <div className={styles.timelineRow}>
                                    <span>Total Scheduled Installments:</span>
                                    <span className={styles.timelineVal}>{duration} cycles</span>
                                </div>
                            </div>

                            {/* Auto-Register Borrower Checkbox */}
                            <label className={styles.autoRegisterBox}>
                                <input
                                    type="checkbox"
                                    checked={autoRegister}
                                    onChange={e => setAutoRegister(e.target.checked)}
                                    className={styles.checkboxInput}
                                />
                                <div>
                                    <strong>Invite borrower securely</strong>
                                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.74rem', marginTop: '0.15rem' }}>
                                        Creates an unactivated borrower profile and generates a single-use 24-hour link so the borrower sets their own password.
                                    </div>
                                </div>
                            </label>

                            {/* Primary Action Button */}
                            <button
                                type="submit"
                                disabled={isSaving}
                                className={styles.submitBtn}
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 size={18} className="spin" />
                                        <span>Processing Loan...</span>
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 size={18} />
                                        <span>{t('addBorrower.saveLoan', 'Confirm & Issue Loan')}</span>
                                    </>
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className={styles.resetBtn}
                            >
                                Cancel & Return
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {inviteLinkInfo && (
                <div
                    role="dialog"
                    aria-modal="true"
                    style={{
                        position: 'fixed', inset: 0, background: 'rgba(6, 8, 12, 0.78)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem'
                    }}
                >
                    <div style={{ maxWidth: '480px', width: '100%', background: 'var(--ira-bg-elevated)', border: '1px solid var(--ira-glass-border-mint)', borderRadius: '20px', padding: '1.75rem', color: 'var(--ira-text-primary)', boxShadow: 'var(--ira-shadow-lg)' }}>
                        <h3 style={{ marginBottom: '0.5rem', color: 'var(--ira-mint)' }}>Borrower Invited — Share One-Time Link</h3>
                        <p style={{ fontSize: '0.86rem', color: 'var(--ira-text-secondary)', marginBottom: '1rem', lineHeight: 1.5 }}>
                            Loan created for <strong>{inviteLinkInfo.name}</strong> ({inviteLinkInfo.phone}). Share this single-use link (expires in 24 hours) so they can set their own password on IRA:
                        </p>
                        <input
                            type="text"
                            readOnly
                            value={inviteLinkInfo.inviteUrl}
                            style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '10px', background: 'var(--ira-bg-surface)', border: '1px solid var(--ira-glass-border-strong)', color: 'var(--ira-mint-bright)', fontSize: '0.78rem', marginBottom: '1rem' }}
                            onFocus={(e) => e.target.select()}
                        />
                        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                            <button
                                type="button"
                                className={styles.chipBtn}
                                onClick={() => {
                                    navigator.clipboard?.writeText(inviteLinkInfo.inviteUrl);
                                    success('Activation link copied to clipboard.');
                                }}
                            >
                                Copy Link
                            </button>
                            <button
                                type="button"
                                className={styles.submitBtn}
                                style={{ width: 'auto', padding: '0.6rem 1.25rem' }}
                                onClick={() => {
                                    setInviteLinkInfo(null);
                                    navigate('/lender/active-loans');
                                }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

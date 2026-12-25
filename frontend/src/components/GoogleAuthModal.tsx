import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { apiFirebaseGoogleAuth, apiFirebaseGoogleVerifyOtp, apiFirebaseGoogleResendOtp } from '../api';
import {
  Mail, Briefcase, User, ArrowRight, ShieldCheck,
  RefreshCw, X, Loader, AlertCircle
} from 'lucide-react';

export interface GoogleProfileData {
  name?: string;
  email?: string;
  photoURL?: string;
}

interface GoogleAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  idToken: string;
  initialRole?: 'lender' | 'borrower' | null;
  googleProfile?: GoogleProfileData | null;
  initialStep?: 'role' | 'otp';
  onSuccess?: (user: unknown, token: string) => void;
}

export const GoogleAuthModal: React.FC<GoogleAuthModalProps> = ({
  isOpen,
  onClose,
  idToken,
  initialRole = null,
  googleProfile = null,
  initialStep = 'role',
  onSuccess
}) => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { addToast } = useToast();

  const [step, setStep] = useState<'role' | 'otp'>(initialStep);
  const [selectedRole, setSelectedRole] = useState<'lender' | 'borrower' | null>(initialRole);
  const [otp, setOtp] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState<number>(60);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (initialRole) setSelectedRole(initialRole);
    if (initialStep) setStep(initialStep);
  }, [initialRole, initialStep]);

  const isCountingDown = countdown > 0;
  useEffect(() => {
    if (step === 'otp' && isCountingDown) {
      timerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [step, isCountingDown]);

  useEffect(() => {
    if (step === 'otp') {
      const t = window.setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 150);
      return () => window.clearTimeout(t);
    }
  }, [step]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleRoleSubmit = async () => {
    if (!selectedRole) {
      setErrorMsg('Please choose whether you are a Lender or Borrower.');
      return;
    }
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await apiFirebaseGoogleAuth({ idToken, role: selectedRole });

      if (!res.isNewUser && res.token && res.user) {
        const userRole = res.user.role?.toLowerCase() === 'lender' ? 'lender' : 'borrower';
        login(
          {
            id: res.user.id || res.user._id,
            name: res.user.name,
            role: userRole,
            email: res.user.email,
            phone: res.user.phone || ''
          },
          res.token
        );
        addToast('success', res.message || `Welcome back, ${res.user.name}!`);
        onClose();
        if (onSuccess) onSuccess(res.user, res.token);
        else navigate(`/${userRole}/dashboard`);
        return;
      }

      if (res.requiresOtp) {
        setStep('otp');
        setCountdown(60);
        addToast('success', res.message || `Verification code sent to ${googleProfile?.email || 'your email'}`);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to initialize verification. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = useCallback(async () => {
    const code = otp.join('').trim();
    if (code.length !== 6) {
      setErrorMsg('Please enter all 6 digits of the verification code.');
      return;
    }
    if (!selectedRole) {
      setErrorMsg('Role selection is missing. Please go back.');
      return;
    }

    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await apiFirebaseGoogleVerifyOtp({ idToken, role: selectedRole, otp: code });
      const userRole = res.user.role?.toLowerCase() === 'lender' ? 'lender' : 'borrower';
      login(
        {
          id: res.user.id || res.user._id,
          name: res.user.name,
          role: userRole,
          email: res.user.email,
          phone: res.user.phone || ''
        },
        res.token
      );

      addToast('success', res.message || 'Email verified! Welcome to IRA!');
      onClose();
      if (onSuccess) onSuccess(res.user, res.token);
      else navigate(`/${userRole}/dashboard`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid verification code. Please check your email.');
    } finally {
      setIsLoading(false);
    }
  }, [otp, selectedRole, idToken, login, addToast, onClose, onSuccess, navigate]);

  const handleResendOtp = async () => {
    if (countdown > 0 || isLoading) return;
    setErrorMsg(null);
    setIsLoading(true);

    try {
      const res = await apiFirebaseGoogleResendOtp({ idToken, role: selectedRole || undefined });
      setCountdown(60);
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
      addToast('success', res.message || 'A new verification code has been dispatched.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to resend code. Please try again shortly.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = useCallback((index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) otpRefs.current[index + 1]?.focus();
  }, []);

  const handleOtpKeyDown = useCallback((index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
    if (e.key === 'Enter' && otp.join('').length === 6) {
      handleVerifyOtp();
    }
  }, [otp, handleVerifyOtp]);

  const handleOtpPaste = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted.length) return;
    const digits = pasted.split('');
    setOtp((prev) => {
      const next = [...prev];
      digits.forEach((d, i) => { next[i] = d; });
      return next;
    });
    otpRefs.current[Math.min(digits.length, 5)]?.focus();
  }, []);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Google Account Setup">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0"
          style={{ background: 'rgba(6, 8, 12, 0.78)', backdropFilter: 'blur(8px)' }}
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          className="relative w-full max-w-[480px] rounded-[24px] overflow-hidden z-10"
          style={{
            background: 'var(--ira-bg-elevated)',
            border: '1px solid var(--ira-glass-border-strong)',
            boxShadow: 'var(--ira-shadow-lg)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            aria-hidden="true"
            style={{
              height: '3px',
              background: 'linear-gradient(90deg, var(--ira-mint), var(--ira-teal), var(--ira-coral))'
            }}
          />

          <button
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{
              background: 'var(--ira-overlay-subtle)',
              border: '1px solid var(--ira-glass-border)',
              color: 'var(--ira-text-secondary)'
            }}
          >
            <X size={16} />
          </button>

          <div className="p-6 sm:p-7">
            {googleProfile && (
              <div
                className="flex items-center gap-3 p-3 mb-5 rounded-2xl"
                style={{ background: 'var(--ira-overlay-subtle)', border: '1px solid var(--ira-glass-border)' }}
              >
                {googleProfile.photoURL ? (
                  <img
                    src={googleProfile.photoURL}
                    alt={googleProfile.name || 'User'}
                    className="w-9 h-9 rounded-full object-cover"
                    style={{ border: '1px solid var(--ira-glass-border-mint)' }}
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm"
                    style={{ background: 'var(--ira-mint-tint)', color: 'var(--ira-mint)' }}
                  >
                    {googleProfile.name?.[0] || 'G'}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: 'var(--ira-text-primary)' }}>
                    {googleProfile.name || 'Google Account'}
                  </div>
                  <div className="text-[11px] truncate" style={{ color: 'var(--ira-text-muted)' }}>
                    {googleProfile.email}
                  </div>
                </div>
                <span
                  className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                  style={{
                    background: 'var(--ira-mint-tint)',
                    color: 'var(--ira-mint)',
                    border: '1px solid var(--ira-glass-border-mint)'
                  }}
                >
                  Verified
                </span>
              </div>
            )}

            {errorMsg && (
              <div
                className="mb-4 p-3 rounded-xl text-xs flex items-center gap-2"
                style={{
                  background: 'var(--ira-error-bg)',
                  border: '1px solid rgba(242, 109, 109, 0.35)',
                  color: 'var(--ira-error)'
                }}
              >
                <AlertCircle size={15} className="shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {step === 'role' && (
              <div>
                <div className="text-center mb-5">
                  <h3 className="text-lg font-bold m-0 mb-1" style={{ color: 'var(--ira-text-primary)' }}>
                    Choose Your Role
                  </h3>
                  <p className="text-xs m-0" style={{ color: 'var(--ira-text-muted)' }}>
                    Select how you will use IRA.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('lender')}
                    className="p-4 rounded-2xl cursor-pointer text-left flex flex-col justify-between transition-all"
                    style={{
                      background: selectedRole === 'lender' ? 'var(--ira-mint-tint)' : 'var(--ira-overlay-subtle)',
                      border: `1.5px solid ${selectedRole === 'lender' ? 'var(--ira-mint)' : 'var(--ira-glass-border)'}`
                    }}
                  >
                    <div>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                        style={{
                          background: selectedRole === 'lender' ? 'var(--ira-mint)' : 'var(--ira-bg-surface)',
                          color: selectedRole === 'lender' ? 'var(--ira-btn-primary-fg)' : 'var(--ira-mint)'
                        }}
                      >
                        <Briefcase size={19} />
                      </div>
                      <div className="font-bold text-sm mb-1" style={{ color: 'var(--ira-text-primary)' }}>Lender</div>
                      <div className="text-[11px] leading-relaxed" style={{ color: 'var(--ira-text-muted)' }}>
                        Create loans, manage borrowers, and record repayments.
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedRole('borrower')}
                    className="p-4 rounded-2xl cursor-pointer text-left flex flex-col justify-between transition-all"
                    style={{
                      background: selectedRole === 'borrower' ? 'var(--ira-mint-tint)' : 'var(--ira-overlay-subtle)',
                      border: `1.5px solid ${selectedRole === 'borrower' ? 'var(--ira-mint)' : 'var(--ira-glass-border)'}`
                    }}
                  >
                    <div>
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center mb-3"
                        style={{
                          background: selectedRole === 'borrower' ? 'var(--ira-mint)' : 'var(--ira-bg-surface)',
                          color: selectedRole === 'borrower' ? 'var(--ira-btn-primary-fg)' : 'var(--ira-mint)'
                        }}
                      >
                        <User size={19} />
                      </div>
                      <div className="font-bold text-sm mb-1" style={{ color: 'var(--ira-text-primary)' }}>Borrower</div>
                      <div className="text-[11px] leading-relaxed" style={{ color: 'var(--ira-text-muted)' }}>
                        Track active loans, upcoming dues, and payment receipts.
                      </div>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!selectedRole || isLoading}
                  onClick={handleRoleSubmit}
                  className="w-full min-h-[46px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                    color: 'var(--ira-btn-primary-fg)',
                    boxShadow: 'var(--ira-shadow-mint)'
                  }}
                >
                  {isLoading ? (
                    <Loader size={18} className="animate-spin" />
                  ) : (
                    <>
                      <span>Continue to Email Verification</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </div>
            )}

            {step === 'otp' && (
              <div>
                <div className="text-center mb-5">
                  <div
                    className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center"
                    style={{
                      background: 'var(--ira-mint-tint)',
                      border: '1px solid var(--ira-glass-border-mint)',
                      color: 'var(--ira-mint)'
                    }}
                  >
                    <Mail size={22} />
                  </div>
                  <h3 className="text-lg font-bold m-0 mb-1" style={{ color: 'var(--ira-text-primary)' }}>
                    Verify Your Email
                  </h3>
                  <p className="text-xs leading-relaxed m-0" style={{ color: 'var(--ira-text-muted)' }}>
                    Enter the 6-digit code sent to{' '}
                    <span style={{ color: 'var(--ira-mint)', fontWeight: 600 }}>
                      {googleProfile?.email || 'your Google email'}
                    </span>
                  </p>
                </div>

                <div className="flex justify-center gap-2 sm:gap-2.5 mb-5" onPaste={handleOtpPaste}>
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => { otpRefs.current[idx] = el; }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      autoComplete="one-time-code"
                      aria-label={`Verification digit ${idx + 1}`}
                      className="w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-xl outline-none"
                      style={{
                        background: 'var(--ira-bg-surface)',
                        border: `1.5px solid ${digit ? 'var(--ira-mint)' : 'var(--ira-glass-border-strong)'}`,
                        color: digit ? 'var(--ira-mint-bright)' : 'var(--ira-text-primary)',
                        caretColor: 'var(--ira-mint)'
                      }}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between text-xs px-1 mb-5">
                  <span style={{ color: 'var(--ira-text-muted)' }}>
                    {countdown > 0 ? `Resend code in ${countdown}s` : "Didn't receive a code?"}
                  </span>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={countdown > 0 || isLoading}
                    className="font-semibold flex items-center gap-1.5 bg-transparent border-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                    style={{ color: 'var(--ira-mint)' }}
                  >
                    <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
                    Resend Code
                  </button>
                </div>

                <button
                  type="button"
                  disabled={otp.join('').length !== 6 || isLoading}
                  onClick={handleVerifyOtp}
                  className="w-full min-h-[46px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 border-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  style={{
                    background: 'linear-gradient(135deg, var(--ira-mint-bright), var(--ira-mint), var(--ira-teal))',
                    color: 'var(--ira-btn-primary-fg)',
                    boxShadow: 'var(--ira-shadow-mint)'
                  }}
                >
                  {isLoading ? (
                    <Loader size={18} className="animate-spin" />
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Verify &amp; Complete Sign Up</span>
                    </>
                  )}
                </button>

                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('role');
                      setErrorMsg(null);
                    }}
                    className="text-xs bg-transparent border-0 cursor-pointer"
                    style={{ color: 'var(--ira-text-muted)' }}
                  >
                    ← Change role
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

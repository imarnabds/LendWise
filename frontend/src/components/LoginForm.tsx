import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { User, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { loginSchema, LoginFormValues } from '../utils/validators';
import { apiLogin } from '../api';
import { useAuth } from '../context/AuthContext';
import { SocialLogin } from './SocialLogin';
import { useToast } from '../context/ToastContext';

export const LoginForm: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { login } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      const res = await apiLogin({
        mobileOrEmail: data.mobileOrEmail,
        password: data.password,
      });

      const userRole = res.user.role?.toLowerCase();
      login(
        {
          id: res.user.id || res.user._id,
          name: res.user.name,
          role: userRole === 'lender' ? 'lender' : 'borrower',
          email: res.user.email,
          phone: res.user.phone,
        },
        res.token,
        !!data.rememberMe
      );

      addToast('success', res.message || 'Logged in successfully!');

      if (userRole === 'lender') {
        navigate('/lender/dashboard');
      } else {
        navigate('/borrower/dashboard');
      }
    } catch (error: unknown) {
      addToast('error', error instanceof Error ? error.message : 'Login failed. Please check your credentials.');
    }
  };

  return (
    <div className="w-full max-w-[430px]">
      <div
        className="w-full rounded-[24px] p-6 sm:p-8 relative overflow-hidden"
        style={{
          background: 'var(--ira-glass-bg-elevated)',
          backdropFilter: 'blur(var(--ira-blur-lg))',
          WebkitBackdropFilter: 'blur(var(--ira-blur-lg))',
          border: '1px solid var(--ira-glass-border-strong)',
          boxShadow: 'var(--ira-shadow-lg)',
        }}
      >
        {/* Top icon */}
        <div className="flex justify-center mb-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{
              background: 'var(--ira-mint-tint)',
              border: '1px solid var(--ira-glass-border-mint)',
              color: 'var(--ira-mint)',
            }}
          >
            <Lock size={20} aria-hidden="true" />
          </div>
        </div>

        {/* Header */}
        <div className="text-center mb-6">
          <h1
            className="text-2xl font-bold tracking-tight"
            style={{ color: 'var(--ira-text-primary)', margin: 0 }}
          >
            Welcome Back
          </h1>
          <p style={{ color: 'var(--ira-text-muted)', fontSize: '0.86rem', margin: '0.35rem 0 0' }}>
            Sign in to your IRA account to continue
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Email or Mobile Number */}
          <div>
            <label
              htmlFor="mobileOrEmail"
              className="block text-xs font-medium mb-1.5"
              style={{ color: 'var(--ira-text-secondary)' }}
            >
              Email or Mobile Number
            </label>
            <div className="relative">
              <div
                className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"
                style={{ color: 'var(--ira-text-muted)' }}
              >
                <User size={16} aria-hidden="true" />
              </div>
              <input
                id="mobileOrEmail"
                type="text"
                inputMode="email"
                placeholder="Email or 10-digit mobile"
                {...register('mobileOrEmail')}
                className="w-full text-sm rounded-xl pl-10 pr-3.5 min-h-[46px] outline-none transition-all"
                style={{
                  backgroundColor: 'var(--ira-bg-elevated)',
                  border: '1px solid var(--ira-glass-border-strong)',
                  color: 'var(--ira-text-primary)',
                  caretColor: 'var(--ira-mint)',
                }}
              />
            </div>
            {errors.mobileOrEmail && (
              <p className="mt-1.5 text-xs" style={{ color: 'var(--ira-error)' }}>
                {errors.mobileOrEmail.message}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium"
                style={{ color: 'var(--ira-text-secondary)' }}
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium hover:underline"
                style={{ color: 'var(--ira-mint)' }}
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <div
                className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none"
                style={{ color: 'var(--ira-text-muted)' }}
              >
                <Lock size={16} aria-hidden="true" />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter password"
                {...register('password')}
                className="w-full text-sm rounded-xl pl-10 pr-11 min-h-[46px] outline-none transition-all"
                style={{
                  backgroundColor: 'var(--ira-bg-elevated)',
                  border: '1px solid var(--ira-glass-border-strong)',
                  color: 'var(--ira-text-primary)',
                  caretColor: 'var(--ira-mint)',
                }}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center"
                style={{ color: 'var(--ira-text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1.5 text-xs" style={{ color: 'var(--ira-error)' }}>
                {errors.password.message}
              </p>
            )}
          </div>

          {/* Remember me */}
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                {...register('rememberMe')}
                className="w-4 h-4 rounded cursor-pointer"
                style={{ accentColor: 'var(--ira-mint)' }}
              />
              <span className="text-xs" style={{ color: 'var(--ira-text-secondary)' }}>
                Remember me
              </span>
            </label>
            <Link to="/phone-login" className="text-xs font-medium hover:underline" style={{ color: 'var(--ira-text-secondary)' }}>
              Use OTP login
            </Link>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full font-semibold rounded-xl min-h-[46px] flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed border-0 cursor-pointer"
            style={{
              background: 'linear-gradient(135deg, var(--ira-mint-bright) 0%, var(--ira-mint) 55%, var(--ira-teal) 100%)',
              color: 'var(--ira-btn-primary-fg)',
              boxShadow: 'var(--ira-shadow-mint)',
              fontSize: '0.92rem'
            }}
          >
            {isSubmitting ? (
              <div
                className="w-5 h-5 border-2 rounded-full animate-spin"
                style={{ borderColor: 'var(--ira-btn-primary-fg)', borderTopColor: 'transparent' }}
              />
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight size={16} aria-hidden="true" />
              </>
            )}
          </button>
        </form>

        {/* Social Login */}
        <SocialLogin />

        {/* Register link */}
        <div className="mt-5 text-center text-xs" style={{ color: 'var(--ira-text-muted)' }}>
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-semibold hover:underline" style={{ color: 'var(--ira-mint)' }}>
            Create IRA Account
          </Link>
        </div>
      </div>
    </div>
  );
};

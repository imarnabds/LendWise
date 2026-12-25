import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../config/firebase';
import { apiFirebaseGoogleAuth } from '../api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { GoogleAuthModal, GoogleProfileData } from './GoogleAuthModal';

interface SocialLoginProps {
  initialRole?: 'lender' | 'borrower' | null;
  buttonText?: string;
  showDivider?: boolean;
}

export const SocialLogin: React.FC<SocialLoginProps> = ({
  initialRole = null,
  buttonText = 'Continue with Google',
  showDivider = true
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [idToken, setIdToken] = useState<string>('');
  const [googleProfile, setGoogleProfile] = useState<GoogleProfileData | null>(null);
  const [modalStep, setModalStep] = useState<'role' | 'otp'>('role');

  const navigate = useNavigate();
  const { login } = useAuth();
  const { addToast } = useToast();

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      const userCredential = await signInWithPopup(auth, googleProvider);
      const user = userCredential.user;
      const token = await user.getIdToken();
      setIdToken(token);

      const profile: GoogleProfileData = {
        name: user.displayName || user.email?.split('@')[0] || '',
        email: user.email || '',
        photoURL: user.photoURL || ''
      };
      setGoogleProfile(profile);

      try {
        const res = await apiFirebaseGoogleAuth({
          idToken: token,
          role: initialRole || undefined
        });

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
          navigate(`/${userRole}/dashboard`);
          return;
        }

        if (res.requiresOtp) {
          setModalStep('otp');
          setIsModalOpen(true);
          return;
        }

        if (res.needsRole) {
          setModalStep('role');
          setIsModalOpen(true);
          return;
        }
      } catch (backendErr: unknown) {
        const errObj = backendErr as { message?: string; status?: number };
        if (errObj.message?.includes('Role is required') || errObj.status === 400) {
          setModalStep('role');
          setIsModalOpen(true);
          return;
        }
        throw backendErr;
      }
    } catch (error: unknown) {
      const errObj = error as { code?: string; message?: string };
      if (errObj.code === 'auth/popup-closed-by-user') {
        return;
      }
      addToast('error', errObj.message || 'Google sign-in failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="w-full mt-3.5 relative z-10">
        {showDivider && (
          <div className="relative flex items-center my-3.5">
            <div className="flex-grow" style={{ borderTop: '1px solid var(--ira-glass-border)' }} />
            <span
              className="flex-shrink-0 mx-3 text-[11px] font-medium uppercase tracking-wider"
              style={{ color: 'var(--ira-text-muted)' }}
            >
              OR
            </span>
            <div className="flex-grow" style={{ borderTop: '1px solid var(--ira-glass-border)' }} />
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="w-full flex items-center justify-center gap-2.5 min-h-[44px] px-4 rounded-xl transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            background: 'var(--ira-overlay-subtle)',
            border: '1px solid var(--ira-glass-border-strong)',
            color: 'var(--ira-text-primary)'
          }}
        >
          {isLoading ? (
            <div
              className="w-4 h-4 rounded-full animate-spin"
              style={{ border: '2px solid var(--ira-mint)', borderTopColor: 'transparent' }}
            />
          ) : (
            <>
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
              </svg>
              <span className="font-medium text-sm">{buttonText}</span>
            </>
          )}
        </button>
      </div>

      <GoogleAuthModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        idToken={idToken}
        initialRole={initialRole}
        googleProfile={googleProfile}
        initialStep={modalStep}
      />
    </>
  );
};

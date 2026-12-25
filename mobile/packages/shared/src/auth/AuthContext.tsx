/**
 * LendWise Shared Auth Context — Role-Enforcing Authentication Provider
 *
 * Enforces role isolation at the context boundary:
 * If a user with role 'LENDER' logs into the Borrower app, the session is gated,
 * roleMismatch is set to true, and navigation routes to RoleMismatchScreen.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, Role, AppRole, LoginCredentials, SignupPayload, RoleValidationResult } from '../types/auth';
import { getSecureToken, setSecureToken, clearSession, getCachedUser, setCachedUser } from './session';
import { apiLogin, apiSignup, apiGetMe } from '../api/endpoints';
import { setUnauthorizedHandler } from '../api/client';
import { validateAppRole, normalizeRole } from './roleGuard';
import { socketService } from '../socket/socketService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoaded: boolean;
  role: Role | null;
  targetAppRole: AppRole;
  roleMismatch: boolean;
  roleMismatchError: string | null;
  login: (credentials: LoginCredentials) => Promise<RoleValidationResult>;
  signup: (payload: SignupPayload) => Promise<RoleValidationResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  clearRoleMismatch: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
  targetAppRole: AppRole;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children, targetAppRole }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [roleMismatch, setRoleMismatch] = useState(false);
  const [roleMismatchError, setRoleMismatchError] = useState<string | null>(null);

  const performRoleCheck = useCallback((userRole: string | null | undefined): RoleValidationResult => {
    const result = validateAppRole(userRole, targetAppRole);
    if (!result.authorized) {
      setRoleMismatch(true);
      setRoleMismatchError(result.error || 'Role mismatch');
    } else {
      setRoleMismatch(false);
      setRoleMismatchError(null);
    }
    return result;
  }, [targetAppRole]);

  // Handle automatic 401 token expiration
  const handleUnauthorized = useCallback(async () => {
    setUser(null);
    setRoleMismatch(false);
    setRoleMismatchError(null);
    socketService.disconnect();
    await clearSession();
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(handleUnauthorized);
    return () => setUnauthorizedHandler(null);
  }, [handleUnauthorized]);

  // Initial session hydration from SecureStore
  useEffect(() => {
    let isMounted = true;

    const hydrateSession = async () => {
      try {
        const cached = await getCachedUser();
        if (cached && isMounted) {
          setUser(cached);
          performRoleCheck(cached.role);
        }

        const token = await getSecureToken();
        if (token) {
          const profileRes = await apiGetMe();
          if (profileRes?.user && isMounted) {
            const canonicalUser: User = {
              id: (profileRes.user as any)._id || profileRes.user.id,
              name: profileRes.user.name,
              role: normalizeRole(profileRes.user.role) || 'BORROWER',
              email: profileRes.user.email,
              phone: profileRes.user.phone,
              address: profileRes.user.address,
              emailNotifications: profileRes.user.emailNotifications,
            };

            setUser(canonicalUser);
            await setCachedUser(canonicalUser);
            performRoleCheck(canonicalUser.role);

            // Connect real-time socket with valid session
            socketService.connect();
          }
        }
      } catch {
        if (isMounted) {
          await clearSession();
          setUser(null);
        }
      } finally {
        if (isMounted) setIsLoaded(true);
      }
    };

    hydrateSession();

    return () => {
      isMounted = false;
    };
  }, [performRoleCheck]);

  const login = async (credentials: LoginCredentials): Promise<RoleValidationResult> => {
    const res = await apiLogin(credentials);

    const canonicalUser: User = {
      id: (res.user as any)._id || (res.user as any).id,
      name: res.user.name,
      role: normalizeRole(res.user.role) || 'BORROWER',
      email: res.user.email,
      phone: res.user.phone,
      address: res.user.address,
      emailNotifications: res.user.emailNotifications,
    };

    await setSecureToken(res.token);
    await setCachedUser(canonicalUser);
    setUser(canonicalUser);

    const validation = performRoleCheck(canonicalUser.role);

    if (validation.authorized) {
      socketService.connect();
    }

    return validation;
  };

  const signup = async (payload: SignupPayload): Promise<RoleValidationResult> => {
    const res = await apiSignup(payload);

    const canonicalUser: User = {
      id: (res.user as any)._id || (res.user as any).id,
      name: res.user.name,
      role: normalizeRole(res.user.role) || 'BORROWER',
      email: res.user.email,
      phone: res.user.phone,
      address: res.user.address,
      emailNotifications: res.user.emailNotifications,
    };

    await setSecureToken(res.token);
    await setCachedUser(canonicalUser);
    setUser(canonicalUser);

    const validation = performRoleCheck(canonicalUser.role);

    if (validation.authorized) {
      socketService.connect();
    }

    return validation;
  };

  const logout = async (): Promise<void> => {
    socketService.disconnect();
    await clearSession();
    setUser(null);
    setRoleMismatch(false);
    setRoleMismatchError(null);
  };

  const refreshUser = async (): Promise<void> => {
    try {
      const res = await apiGetMe();
      if (res?.user) {
        const canonicalUser: User = {
          id: (res.user as any)._id || res.user.id,
          name: res.user.name,
          role: normalizeRole(res.user.role) || 'BORROWER',
          email: res.user.email,
          phone: res.user.phone,
          address: res.user.address,
          emailNotifications: res.user.emailNotifications,
        };
        setUser(canonicalUser);
        await setCachedUser(canonicalUser);
        performRoleCheck(canonicalUser.role);
      }
    } catch {
      // silent fallback
    }
  };

  const clearRoleMismatch = () => {
    setRoleMismatch(false);
    setRoleMismatchError(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user && !roleMismatch,
        isLoaded,
        role: user?.role || null,
        targetAppRole,
        roleMismatch,
        roleMismatchError,
        login,
        signup,
        logout,
        refreshUser,
        clearRoleMismatch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

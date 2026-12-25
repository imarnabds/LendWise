/**
 * IRA Shared Auth — Server-Enforced Role Validation
 *
 * Enforces role isolation across the two independent apps:
 * - IRA Lender requires role === 'LENDER'
 * - IRA Borrower requires role === 'BORROWER'
 *
 * If a user logs into the wrong app, access is strictly barred,
 * and they are prompted with a clear directive to open the designated application.
 */

import { Role, AppRole, RoleValidationResult } from '../types/auth';

export const normalizeRole = (role?: string | null): Role | 'ADMIN' | null => {
  if (!role) return null;
  const upper = role.trim().toUpperCase();
  if (upper === 'LENDER') return 'LENDER';
  if (upper === 'BORROWER') return 'BORROWER';
  if (upper === 'ADMIN') return 'ADMIN';
  return null;
};

export const validateAppRole = (
  userRole: string | null | undefined,
  requiredAppRole: AppRole
): RoleValidationResult => {
  if (!userRole) {
    return {
      authorized: false,
      userRole: null,
      requiredRole: requiredAppRole,
      targetAppRole: requiredAppRole,
      error: 'No role assigned to user account',
    };
  }

  const normalized = normalizeRole(userRole);

  if (!normalized) {
    return {
      authorized: false,
      userRole: null,
      requiredRole: requiredAppRole,
      targetAppRole: requiredAppRole,
      error: 'Unrecognized user role. Please sign in again.',
    };
  }

  // Admins are granted management access to Lender app
  if (normalized === 'ADMIN' && requiredAppRole === 'LENDER') {
    return {
      authorized: true,
      userRole: 'ADMIN' as any,
      requiredRole: requiredAppRole,
      targetAppRole: requiredAppRole,
    };
  }

  if (normalized !== requiredAppRole) {
    const targetAppName = requiredAppRole === 'LENDER' ? 'IRA Lender' : 'IRA Borrower';
    const otherAppName = normalized === 'LENDER' ? 'IRA Lender' : 'IRA Borrower';

    return {
      authorized: false,
      userRole: normalized as Role,
      requiredRole: requiredAppRole,
      targetAppRole: requiredAppRole,
      error: `Access Denied: This account is registered as a ${normalized}. Please use the ${otherAppName} app instead of ${targetAppName}.`,
    };
  }

  return {
    authorized: true,
    userRole: normalized as Role,
    requiredRole: requiredAppRole,
    targetAppRole: requiredAppRole,
  };
};

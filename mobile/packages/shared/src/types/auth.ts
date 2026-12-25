/**
 * LendWise Shared Types — Authentication & User Identity
 *
 * Server-enforced role contracts:
 * - 'LENDER': Authorized for loan origination, disbursements, portfolio management.
 * - 'BORROWER': Authorized for viewing active loans, payment schedules, and dues.
 */

export type Role = 'LENDER' | 'BORROWER' | 'ADMIN';
export type AppRole = 'LENDER' | 'BORROWER';

export interface User {
  id: string;
  name: string;
  role: Role;
  email?: string;
  phone?: string;
  address?: string;
  emailNotifications?: boolean;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: {
    _id?: string;
    id?: string;
    name: string;
    role: Role | string;
    email?: string;
    phone?: string;
    address?: string;
    emailNotifications?: boolean;
  };
}

export interface LoginCredentials {
  email?: string;
  mobileOrEmail?: string;
  password: string;
}

export interface SignupPayload {
  name: string;
  phone: string;
  email?: string;
  password: string;
  address?: string;
  role: Role;
}

export interface RoleValidationResult {
  authorized: boolean;
  userRole: Role | null;
  requiredRole: AppRole;
  targetAppRole?: AppRole;
  error?: string;
}


/**
 * Unit Tests: Role Isolation & App Guard Logic
 */

import { validateAppRole, normalizeRole } from '../auth/roleGuard';

describe('Role Guard & Isolation System', () => {
  describe('normalizeRole', () => {
    it('normalizes lowercase roles to canonical uppercase', () => {
      expect(normalizeRole('borrower')).toBe('BORROWER');
      expect(normalizeRole('lender')).toBe('LENDER');
      expect(normalizeRole('ADMIN')).toBe('ADMIN');
    });

    it('returns null for empty or invalid roles', () => {
      expect(normalizeRole(null)).toBeNull();
      expect(normalizeRole(undefined)).toBeNull();
      expect(normalizeRole('')).toBeNull();
      expect(normalizeRole('guest')).toBeNull();
    });
  });

  describe('validateAppRole for IRA Borrower (targetAppRole: BORROWER)', () => {
    it('authorizes user with role BORROWER', () => {
      const result = validateAppRole('BORROWER', 'BORROWER');
      expect(result.authorized).toBe(true);
      expect(result.userRole).toBe('BORROWER');
      expect(result.targetAppRole).toBe('BORROWER');
      expect(result.error).toBeUndefined();
    });

    it('authorizes lowercase borrower role', () => {
      const result = validateAppRole('borrower', 'BORROWER');
      expect(result.authorized).toBe(true);
      expect(result.userRole).toBe('BORROWER');
    });

    it('denies user with role LENDER and generates clear directive', () => {
      const result = validateAppRole('LENDER', 'BORROWER');
      expect(result.authorized).toBe(false);
      expect(result.userRole).toBe('LENDER');
      expect(result.targetAppRole).toBe('BORROWER');
      expect(result.error).toContain('IRA Lender');
      expect(result.error).toContain('IRA Borrower');
    });

    it('denies unauthenticated / missing role', () => {
      const result = validateAppRole(null, 'BORROWER');
      expect(result.authorized).toBe(false);
      expect(result.error).toBe('No role assigned to user account');
    });
  });

  describe('validateAppRole for IRA Lender (targetAppRole: LENDER)', () => {
    it('authorizes user with role LENDER', () => {
      const result = validateAppRole('LENDER', 'LENDER');
      expect(result.authorized).toBe(true);
      expect(result.userRole).toBe('LENDER');
      expect(result.targetAppRole).toBe('LENDER');
      expect(result.error).toBeUndefined();
    });

    it('authorizes lowercase lender role', () => {
      const result = validateAppRole('lender', 'LENDER');
      expect(result.authorized).toBe(true);
      expect(result.userRole).toBe('LENDER');
    });

    it('authorizes ADMIN users in Lender app', () => {
      const result = validateAppRole('ADMIN', 'LENDER');
      expect(result.authorized).toBe(true);
      expect(result.userRole).toBe('ADMIN');
    });

    it('denies user with role BORROWER and directs to Borrower app', () => {
      const result = validateAppRole('BORROWER', 'LENDER');
      expect(result.authorized).toBe(false);
      expect(result.userRole).toBe('BORROWER');
      expect(result.targetAppRole).toBe('LENDER');
      expect(result.error).toContain('IRA Borrower');
      expect(result.error).toContain('IRA Lender');
    });
  });
});

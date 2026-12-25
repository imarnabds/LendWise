/**
 * Unit Tests: Secure Session Storage & Token Isolation
 */

import {
  setSecureToken,
  getSecureToken,
  removeSecureToken,
  setCachedUser,
  getCachedUser,
  clearSession,
} from '../auth/session';
import { User } from '../types/auth';

describe('Secure Session Management', () => {
  beforeEach(async () => {
    await clearSession();
  });

  it('stores and retrieves JWT token securely', async () => {
    const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.mockTokenPayload';
    await setSecureToken(mockToken);

    const retrieved = await getSecureToken();
    expect(retrieved).toBe(mockToken);
  });

  it('removes token when explicitly requested', async () => {
    const mockToken = 'mock-jwt-token-123';
    await setSecureToken(mockToken);
    await removeSecureToken();

    const retrieved = await getSecureToken();
    expect(retrieved).toBeNull();
  });

  it('caches and clears user session profile', async () => {
    const mockUser: User = {
      id: 'user_123',
      name: 'Test Borrower',
      email: 'borrower@test.com',
      role: 'BORROWER',
    };

    await setCachedUser(mockUser);
    const cached = await getCachedUser();
    expect(cached).toEqual(mockUser);

    await clearSession();
    const afterClear = await getCachedUser();
    const tokenAfterClear = await getSecureToken();

    expect(afterClear).toBeNull();
    expect(tokenAfterClear).toBeNull();
  });
});

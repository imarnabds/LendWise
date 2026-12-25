/**
 * Unit Tests: API Client & Header Injection & 401 Handler
 */

import { apiFetch, setUnauthorizedHandler } from '../api/client';
import { setSecureToken, clearSession } from '../auth/session';

// Mock global fetch
const originalFetch = global.fetch;

describe('API Client', () => {
  beforeEach(async () => {
    await clearSession();
    jest.clearAllMocks();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('injects Bearer token in Authorization header when session is active', async () => {
    const mockToken = 'jwt-bearer-xyz-123';
    await setSecureToken(mockToken);

    let capturedHeaders: any = null;
    (global as any).fetch = jest.fn().mockImplementation((url, options) => {
      capturedHeaders = options.headers;
      return Promise.resolve({
        ok: true,
        status: 200,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'application/json' : null),
        },
        json: () => Promise.resolve({ data: [] }),
      });
    });

    await apiFetch('/loans');

    expect(capturedHeaders).toBeDefined();
    expect(capturedHeaders['Authorization']).toBe(`Bearer ${mockToken}`);
    expect(capturedHeaders['Content-Type']).toBe('application/json');
  });

  it('skips Authorization header when skipAuth is true', async () => {
    const mockToken = 'jwt-bearer-xyz-123';
    await setSecureToken(mockToken);

    let capturedHeaders: any = null;
    (global as any).fetch = jest.fn().mockImplementation((url, options) => {
      capturedHeaders = options.headers;
      return Promise.resolve({
        ok: true,
        status: 200,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'application/json' : null),
        },
        json: () => Promise.resolve({ success: true }),
      });
    });

    await apiFetch('/auth/login', { skipAuth: true });

    expect(capturedHeaders['Authorization']).toBeUndefined();
  });

  it('invokes unauthorized handler on 401 response', async () => {
    const mockUnauthorizedHandler = jest.fn();
    setUnauthorizedHandler(mockUnauthorizedHandler);

    (global as any).fetch = jest.fn().mockImplementation(() => {
      return Promise.resolve({
        ok: false,
        status: 401,
        headers: {
          get: (name: string) => (name.toLowerCase() === 'content-type' ? 'application/json' : null),
        },
        json: () => Promise.resolve({ message: 'Token expired' }),
      });
    });

    await expect(apiFetch('/loans')).rejects.toThrow('Token expired');
    expect(mockUnauthorizedHandler).toHaveBeenCalledTimes(1);
  });
});

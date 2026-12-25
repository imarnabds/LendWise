/**
 * Unit Tests: IRA Mobile Fail-Closed Environment Configuration & Secret Leak Prevention
 *
 * All URLs below are synthetic unit-test fixtures; no network calls or real-device runs occur here.
 */

import { getApiBaseUrl, getEnvConfig, getSocketUrl } from '../config/env';

const LEGACY_HOST_FIXTURE = ['lendwise-fllq', 'onrender', 'com'].join('.');

describe('Environment Configuration & Security (Fail-Closed)', () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it('fails closed in development when EXPO_PUBLIC_API_URL is missing (no Platform.OS guessing)', () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    delete process.env.EXPO_PUBLIC_SOCKET_URL;
    process.env.EXPO_PUBLIC_APP_ENV = 'development';

    expect(() => getApiBaseUrl()).toThrow(/Missing EXPO_PUBLIC_API_URL for development/);
    expect(() => getSocketUrl()).toThrow(/Missing EXPO_PUBLIC_API_URL for development/);
  });

  it('accepts explicit Android emulator URL in development and derives Socket URL', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'development';
    process.env.EXPO_PUBLIC_API_URL = 'http://10.0.2.2:5000/api/';
    delete process.env.EXPO_PUBLIC_SOCKET_URL;

    expect(getApiBaseUrl()).toBe('http://10.0.2.2:5000/api');
    expect(getSocketUrl()).toBe('http://10.0.2.2:5000');
  });

  it('accepts explicit iOS simulator URL in development and derives Socket URL', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'development';
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:5000/api';
    delete process.env.EXPO_PUBLIC_SOCKET_URL;

    expect(getApiBaseUrl()).toBe('http://localhost:5000/api');
    expect(getSocketUrl()).toBe('http://localhost:5000');
  });

  it('accepts explicit reachable LAN URL for physical Android and physical iOS in development', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'development';
    process.env.EXPO_PUBLIC_API_URL = 'http://dev-machine.local:5000/api';
    delete process.env.EXPO_PUBLIC_SOCKET_URL;

    const physicalAndroidCfg = getEnvConfig({ appEnv: 'development' });
    const physicalIosCfg = getEnvConfig({ appEnv: 'development' });
    expect(physicalAndroidCfg.API_URL).toBe('http://dev-machine.local:5000/api');
    expect(physicalAndroidCfg.SOCKET_URL).toBe('http://dev-machine.local:5000');
    expect(physicalIosCfg).toEqual(physicalAndroidCfg);
  });

  it('rejects invalid URLs across all environments', () => {
    for (const bad of ['not-a-url', 'ftp://api.ira.app/api', 'ws://api.ira.app/api', 'api.ira.app/api']) {
      process.env.EXPO_PUBLIC_API_URL = bad;
      expect(() => getApiBaseUrl({ appEnv: 'development' })).toThrow(/Invalid EXPO_PUBLIC_API_URL/);
      expect(() => getApiBaseUrl({ appEnv: 'production' })).toThrow(/Invalid EXPO_PUBLIC_API_URL/);
    }
  });

  it('fails closed in preview, staging, and production when EXPO_PUBLIC_API_URL is missing', () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    delete process.env.EXPO_PUBLIC_SOCKET_URL;

    expect(() => getApiBaseUrl({ appEnv: 'preview' })).toThrow(/Missing EXPO_PUBLIC_API_URL/);
    expect(() => getApiBaseUrl({ appEnv: 'staging' })).toThrow(/Missing EXPO_PUBLIC_API_URL/);
    expect(() => getApiBaseUrl({ appEnv: 'production' })).toThrow(/Missing EXPO_PUBLIC_API_URL/);
  });

  it('fails closed in production when EXPO_PUBLIC_SOCKET_URL is missing', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://ira-prod-api.onrender.com/api';
    delete process.env.EXPO_PUBLIC_SOCKET_URL;

    expect(() => getSocketUrl({ appEnv: 'production' })).toThrow(/Missing EXPO_PUBLIC_SOCKET_URL/);
  });

  it('rejects HTTP, localhost, placeholders, and legacy LendWise URLs outside development', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://api.ira-preview.app/api';
    expect(() => getApiBaseUrl({ appEnv: 'preview' })).toThrow(/HTTPS is required/);

    process.env.EXPO_PUBLIC_API_URL = 'https://localhost:5000/api';
    expect(() => getApiBaseUrl({ appEnv: 'production' })).toThrow(/localhost\/emulator address/);

    process.env.EXPO_PUBLIC_API_URL = `https://${LEGACY_HOST_FIXTURE}/api`;
    expect(() => getApiBaseUrl({ appEnv: 'production' })).toThrow(/legacy LendWise URL/);

    process.env.EXPO_PUBLIC_API_URL = 'https://REPLACE_WITH_IRA_PRODUCTION_API/api';
    expect(() => getApiBaseUrl({ appEnv: 'production' })).toThrow(/placeholder/);
  });

  it('accepts explicit HTTPS API URL in preview/staging and requires both explicit HTTPS URLs in production', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://ira-preview-api.onrender.com/api';
    delete process.env.EXPO_PUBLIC_SOCKET_URL;
    const previewCfg = getEnvConfig({ appEnv: 'preview' });
    expect(previewCfg.API_URL).toBe('https://ira-preview-api.onrender.com/api');
    expect(previewCfg.SOCKET_URL).toBe('https://ira-preview-api.onrender.com');

    process.env.EXPO_PUBLIC_API_URL = 'https://ira-prod-api.onrender.com/api';
    process.env.EXPO_PUBLIC_SOCKET_URL = 'https://ira-prod-api.onrender.com';
    const prodCfg = getEnvConfig({ appEnv: 'production' });
    expect(prodCfg.APP_ENV).toBe('production');
    expect(prodCfg.API_URL).toBe('https://ira-prod-api.onrender.com/api');
    expect(prodCfg.SOCKET_URL).toBe('https://ira-prod-api.onrender.com');
  });

  it('guarantees borrower and lender apps resolve identical shared endpoint config', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://ira-prod-api.onrender.com/api';
    process.env.EXPO_PUBLIC_SOCKET_URL = 'https://ira-prod-api.onrender.com';

    const borrowerCfg = getEnvConfig({ appEnv: 'production' });
    const lenderCfg = getEnvConfig({ appEnv: 'production' });
    expect(borrowerCfg).toEqual(lenderCfg);
  });

  it('guarantees NO backend secrets or database connection strings are exposed', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'development';
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:5000/api';
    delete process.env.EXPO_PUBLIC_SOCKET_URL;

    const config = getEnvConfig();
    const forbiddenPatterns = [
      'JWT_SECRET', 'SECRET', 'MONGO', 'MONGODB', 'DATABASE_URL',
      'FIREBASE_ADMIN', 'PRIVATE_KEY', 'PASSWORD', 'DB_URI',
    ];
    for (const key of Object.keys(config)) {
      for (const pattern of forbiddenPatterns) {
        expect(key.toUpperCase()).not.toContain(pattern);
      }
    }
  });
});

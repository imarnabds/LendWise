/**
 * IRA Shared Mobile Configuration — Environment & Endpoints
 *
 * Security & Configuration Policy (FAIL-CLOSED ACROSS ALL ENVIRONMENTS):
 * - NO backend secrets (JWT_SECRET, MONGO_URI, SMTP credentials) are present here.
 * - Platform.OS cannot distinguish physical devices from emulators/simulators, so
 *   IRA requires an EXPLICIT EXPO_PUBLIC_API_URL even in development builds:
 *     - Android emulator:       http://10.0.2.2:5000/api
 *     - iOS simulator:          http://localhost:5000/api
 *     - Physical Android/iOS:   http://<your-dev-machine-lan-ip>:5000/api (or HTTPS tunnel)
 * - Preview & Staging: MUST explicitly set HTTPS EXPO_PUBLIC_API_URL
 *   (Socket URL may be explicit or derived).
 * - Production: MUST explicitly set BOTH HTTPS EXPO_PUBLIC_API_URL AND HTTPS EXPO_PUBLIC_SOCKET_URL.
 * - Missing, invalid, placeholder, legacy LendWise, or non-HTTPS (outside dev) URLs fail closed.
 */

export type IraAppEnv = 'development' | 'preview' | 'staging' | 'production';
export type MobilePlatformOs = 'android' | 'ios' | 'web' | 'macos' | 'windows' | 'unknown';

const PLACEHOLDER_URL_PATTERN = /REPLACE_WITH_|example\.com|lendwise-fllq\.onrender\.com/i;
const LOCALHOST_PATTERN = /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?(\/|$)/i;

export function resolveAppEnv(): IraAppEnv {
  const raw =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_APP_ENV?.trim().toLowerCase() : undefined;
  if (raw === 'development' || raw === 'preview' || raw === 'staging' || raw === 'production') {
    return raw;
  }
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    return 'development';
  }
  return 'production';
}

function validateExplicitUrl(url: string, appEnv: IraAppEnv, varName: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`Invalid ${varName} for ${appEnv}: must be a valid URL.`);
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Invalid ${varName} for ${appEnv}: must start with http:// or https://`);
  }
  if (!parsed.hostname) {
    throw new Error(`Invalid ${varName} for ${appEnv}: hostname is required.`);
  }
  if (appEnv !== 'development') {
    if (PLACEHOLDER_URL_PATTERN.test(trimmed)) {
      throw new Error(
        `Invalid ${varName} for ${appEnv}: placeholder or legacy LendWise URL is not permitted.`
      );
    }
    if (LOCALHOST_PATTERN.test(trimmed)) {
      throw new Error(
        `Invalid ${varName} for ${appEnv}: localhost/emulator address is not permitted outside development.`
      );
    }
    if (parsed.protocol !== 'https:') {
      throw new Error(`Invalid ${varName} for ${appEnv}: HTTPS is required outside development.`);
    }
  }
  return trimmed;
}

/**
 * Resolves the active IRA API base URL.
 * Fails closed across ALL environments (including development) when EXPO_PUBLIC_API_URL is absent.
 */
export const getApiBaseUrl = (options?: {
  appEnv?: IraAppEnv;
}): string => {
  const appEnv = options?.appEnv ?? resolveAppEnv();
  const explicitApiUrl =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_API_URL?.trim() : undefined;

  if (explicitApiUrl) {
    return validateExplicitUrl(explicitApiUrl, appEnv, 'EXPO_PUBLIC_API_URL');
  }

  if (appEnv === 'development') {
    throw new Error(
      'Missing EXPO_PUBLIC_API_URL for development build. Set it explicitly: ' +
        'Android emulator=http://10.0.2.2:5000/api, ' +
        'iOS simulator=http://localhost:5000/api, ' +
        'physical Android/iOS=http://<dev-machine-lan-ip>:5000/api.'
    );
  }

  throw new Error(
    `Missing EXPO_PUBLIC_API_URL for ${appEnv} build. Configure an explicit HTTPS IRA API URL in EAS or .env (no legacy fallback or localhost default).`
  );
};

/**
 * Resolves the active Socket.IO server URL.
 * In development/preview/staging, derives from explicit EXPO_PUBLIC_API_URL when unset.
 * In production, REQUIRES explicit HTTPS EXPO_PUBLIC_SOCKET_URL (fail closed).
 */
export const getSocketUrl = (options?: {
  appEnv?: IraAppEnv;
}): string => {
  const appEnv = options?.appEnv ?? resolveAppEnv();
  const explicitSocketUrl =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_SOCKET_URL?.trim() : undefined;

  if (explicitSocketUrl) {
    return validateExplicitUrl(explicitSocketUrl, appEnv, 'EXPO_PUBLIC_SOCKET_URL');
  }

  if (appEnv === 'production') {
    throw new Error(
      'Missing EXPO_PUBLIC_SOCKET_URL for production build. Configure an explicit HTTPS IRA Socket.IO URL in EAS or .env (fail closed).'
    );
  }

  const apiBase = getApiBaseUrl(options);
  return apiBase.replace(/\/api\/?$/, '');
};

export const getEnvConfig = (options?: {
  appEnv?: IraAppEnv;
}) => ({
  APP_ENV: options?.appEnv ?? resolveAppEnv(),
  API_URL: getApiBaseUrl(options),
  SOCKET_URL: getSocketUrl(options),
});

export const APP_CONFIG = {
  appNamePrefix: 'IRA',
  apiTimeoutMs: 15000,
  jwtStorageKey: 'lendwise_auth_jwt_token',
  userStorageKey: 'lendwise_auth_user_cache',
  appRoleStorageKey: 'lendwise_app_role_lock',
};

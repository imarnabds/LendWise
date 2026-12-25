/**
 * LendWise Shared API Client — HTTP Request Pipeline
 *
 * Implements:
 * - Authoritative REST API communication with Render/Local backend
 * - Automatic JWT bearer injection from platform SecureStore
 * - Robust error classification and HTTP timeout protection
 * - Automatic 401 session expiration handling
 */

import { getApiBaseUrl, APP_CONFIG } from '../config/env';
import { getSecureToken, clearSession } from '../auth/session';

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
}

let unauthorizedHandler: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
  unauthorizedHandler = handler;
};

export const apiFetch = async <T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> => {
  const { timeoutMs = APP_CONFIG.apiTimeoutMs, skipAuth = false, ...fetchOpts } = options;

  const baseUrl = getApiBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(fetchOpts.headers as Record<string, string> || {}),
  };

  if (!skipAuth) {
    const token = await getSecureToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...fetchOpts,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const contentType = response.headers.get('content-type') || '';
    let responseData: any = {};

    if (contentType.includes('application/json')) {
      try {
        responseData = await response.json();
      } catch {
        responseData = { message: 'Invalid JSON response from server' };
      }
    } else {
      const text = await response.text();
      responseData = { message: response.ok ? text : `Server error (${response.status})` };
    }

    if (!response.ok) {
      // Handle session expiration
      if (response.status === 401 && !endpoint.includes('/auth/login')) {
        await clearSession();
        if (unauthorizedHandler) {
          unauthorizedHandler();
        }
      }

      const errorMessage =
        responseData?.message ||
        responseData?.error ||
        `Request failed with status ${response.status}`;
      const err = new Error(errorMessage) as any;
      err.status = response.status;
      err.errorCode = responseData?.errorCode;
      err.retryable = Boolean(responseData?.retryable);
      const retryAfter = response.headers.get('retry-after');
      if (retryAfter) {
        const parsed = parseInt(retryAfter, 10);
        if (Number.isFinite(parsed) && parsed > 0) err.retryAfterSec = parsed;
      }
      err.data = responseData;
      throw err;
    }

    return responseData as T;
  } catch (err: any) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`Network request timed out after ${timeoutMs}ms`) as any;
      timeoutErr.status = 408;
      throw timeoutErr;
    }

    throw err;
  }
};

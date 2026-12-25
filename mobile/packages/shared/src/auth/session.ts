/**
 * LendWise Shared Auth — Platform-Appropriate Secure Session Storage
 *
 * Persists JWT credentials securely using Expo SecureStore (Keychain on iOS, Keystore on Android).
 * Non-sensitive user profile cache is stored alongside to facilitate offline fast-boot.
 */

import * as SecureStore from 'expo-secure-store';
import { APP_CONFIG } from '../config/env';
import { User } from '../types/auth';

// In-memory fallback for unit testing environments where native module is absent
let inMemoryStore: Record<string, string> = {};

const isSecureStoreAvailable = async (): Promise<boolean> => {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
};

export const getSecureToken = async (): Promise<string | null> => {
  try {
    if (await isSecureStoreAvailable()) {
      return await SecureStore.getItemAsync(APP_CONFIG.jwtStorageKey);
    }
  } catch {
    // fallback
  }
  return inMemoryStore[APP_CONFIG.jwtStorageKey] || null;
};

export const setSecureToken = async (token: string): Promise<void> => {
  try {
    if (await isSecureStoreAvailable()) {
      await SecureStore.setItemAsync(APP_CONFIG.jwtStorageKey, token, {
        keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
      });
      return;
    }
  } catch {
    // fallback
  }
  inMemoryStore[APP_CONFIG.jwtStorageKey] = token;
};

export const removeSecureToken = async (): Promise<void> => {
  try {
    if (await isSecureStoreAvailable()) {
      await SecureStore.deleteItemAsync(APP_CONFIG.jwtStorageKey);
    }
  } catch {
    // fallback
  }
  delete inMemoryStore[APP_CONFIG.jwtStorageKey];
};

export const getCachedUser = async (): Promise<User | null> => {
  try {
    let json: string | null = null;
    if (await isSecureStoreAvailable()) {
      json = await SecureStore.getItemAsync(APP_CONFIG.userStorageKey);
    } else {
      json = inMemoryStore[APP_CONFIG.userStorageKey] || null;
    }
    return json ? JSON.parse(json) : null;
  } catch {
    return null;
  }
};

export const setCachedUser = async (user: User): Promise<void> => {
  const json = JSON.stringify(user);
  try {
    if (await isSecureStoreAvailable()) {
      await SecureStore.setItemAsync(APP_CONFIG.userStorageKey, json);
      return;
    }
  } catch {
    // fallback
  }
  inMemoryStore[APP_CONFIG.userStorageKey] = json;
};

export const clearSession = async (): Promise<void> => {
  await removeSecureToken();
  try {
    if (await isSecureStoreAvailable()) {
      await SecureStore.deleteItemAsync(APP_CONFIG.userStorageKey);
    }
  } catch {
    // fallback
  }
  delete inMemoryStore[APP_CONFIG.userStorageKey];
};

// Exported for test harness reset
export const _resetInMemoryStore = () => {
  inMemoryStore = {};
};

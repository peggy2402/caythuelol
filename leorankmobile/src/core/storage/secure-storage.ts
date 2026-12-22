import * as SecureStore from 'expo-secure-store';

export interface SecureStorageContract {
  saveToken(token: string): Promise<void>;
  getToken(): Promise<string | null>;
  saveRefreshToken(token: string): Promise<void>;
  getRefreshToken(): Promise<string | null>;
  saveUserJson(raw: string): Promise<void>;
  getUserJson(): Promise<string | null>;
  getOrCreateDeviceUuid(): Promise<string>;
  getHasCompletedOnboarding(): Promise<boolean>;
  setHasCompletedOnboarding(completed: boolean): Promise<void>;
  clearSession(): Promise<void>;
}

const TOKEN_KEY = 'leorank_auth_token_v1';
const REFRESH_TOKEN_KEY = 'leorank_refresh_token_v1';
const USER_KEY = 'leorank_user_cache_v1';
const DEVICE_UUID_KEY = 'leorank_device_uuid_v1';
const ONBOARDING_COMPLETED_KEY = 'leorank_onboarding_completed_v1';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

function generateDeviceUuid(): string {
  try {
    const webCrypto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
    if (webCrypto && typeof webCrypto.randomUUID === 'function') {
      return `mob_${webCrypto.randomUUID()}`;
    }
  } catch {
    // Fallback below
  }
  return `mob_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

export const secureStorage: SecureStorageContract = {
  async saveToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(TOKEN_KEY, token, SECURE_OPTIONS);
  },

  async getToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async saveRefreshToken(token: string): Promise<void> {
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, token, SECURE_OPTIONS);
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async saveUserJson(raw: string): Promise<void> {
    await SecureStore.setItemAsync(USER_KEY, raw, SECURE_OPTIONS);
  },

  async getUserJson(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(USER_KEY);
    } catch {
      return null;
    }
  },

  async getOrCreateDeviceUuid(): Promise<string> {
    try {
      const existing = await SecureStore.getItemAsync(DEVICE_UUID_KEY);
      if (existing && existing.trim().length >= 8) {
        return existing.trim();
      }
      const created = generateDeviceUuid();
      await SecureStore.setItemAsync(DEVICE_UUID_KEY, created, SECURE_OPTIONS);
      return created;
    } catch {
      return generateDeviceUuid();
    }
  },

  async getHasCompletedOnboarding(): Promise<boolean> {
    try {
      const value = await SecureStore.getItemAsync(ONBOARDING_COMPLETED_KEY);
      return value === '1';
    } catch {
      return false;
    }
  },

  async setHasCompletedOnboarding(completed: boolean): Promise<void> {
    try {
      if (completed) {
        await SecureStore.setItemAsync(ONBOARDING_COMPLETED_KEY, '1', SECURE_OPTIONS);
      } else {
        await SecureStore.deleteItemAsync(ONBOARDING_COMPLETED_KEY);
      }
    } catch {
      // Non-fatal storage error
    }
  },

  async clearSession(): Promise<void> {
    await Promise.allSettled([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
  },
};

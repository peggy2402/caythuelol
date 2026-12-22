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

function getWebStorage(): Storage | null {
  try {
    const g = globalThis as { window?: { localStorage?: Storage } };
    if (g.window && g.window.localStorage) {
      return g.window.localStorage;
    }
  } catch {
    // Ignore restricted web storage access
  }
  return null;
}

async function setRawItem(key: string, value: string): Promise<void> {
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, SECURE_OPTIONS);
}

async function getRawItem(key: string): Promise<string | null> {
  const webStorage = getWebStorage();
  if (webStorage) {
    return webStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteRawItem(key: string): Promise<void> {
  const webStorage = getWebStorage();
  if (webStorage) {
    webStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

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
    await setRawItem(TOKEN_KEY, token);
  },

  async getToken(): Promise<string | null> {
    try {
      return await getRawItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async saveRefreshToken(token: string): Promise<void> {
    await setRawItem(REFRESH_TOKEN_KEY, token);
  },

  async getRefreshToken(): Promise<string | null> {
    try {
      return await getRawItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async saveUserJson(raw: string): Promise<void> {
    await setRawItem(USER_KEY, raw);
  },

  async getUserJson(): Promise<string | null> {
    try {
      return await getRawItem(USER_KEY);
    } catch {
      return null;
    }
  },

  async getOrCreateDeviceUuid(): Promise<string> {
    try {
      const existing = await getRawItem(DEVICE_UUID_KEY);
      if (existing && existing.trim().length >= 8) {
        return existing.trim();
      }
      const created = generateDeviceUuid();
      await setRawItem(DEVICE_UUID_KEY, created);
      return created;
    } catch {
      return generateDeviceUuid();
    }
  },

  async getHasCompletedOnboarding(): Promise<boolean> {
    try {
      const value = await getRawItem(ONBOARDING_COMPLETED_KEY);
      return value === '1';
    } catch {
      return false;
    }
  },

  async setHasCompletedOnboarding(completed: boolean): Promise<void> {
    try {
      if (completed) {
        await setRawItem(ONBOARDING_COMPLETED_KEY, '1');
      } else {
        await deleteRawItem(ONBOARDING_COMPLETED_KEY);
      }
    } catch {
      // Non-fatal storage error
    }
  },

  async clearSession(): Promise<void> {
    await Promise.allSettled([
      deleteRawItem(TOKEN_KEY),
      deleteRawItem(REFRESH_TOKEN_KEY),
      deleteRawItem(USER_KEY),
    ]);
  },
};

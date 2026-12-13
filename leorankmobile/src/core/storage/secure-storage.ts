import * as SecureStore from 'expo-secure-store';

export interface SecureStorageContract {
  saveToken(token: string): Promise<void>;
  getToken(): Promise<string | null>;
  saveRefreshToken(token: string): Promise<void>;
  getRefreshToken(): Promise<string | null>;
  saveUserJson(raw: string): Promise<void>;
  getUserJson(): Promise<string | null>;
  clearSession(): Promise<void>;
}

const TOKEN_KEY = 'leorank_auth_token_v1';
const REFRESH_TOKEN_KEY = 'leorank_refresh_token_v1';
const USER_KEY = 'leorank_user_cache_v1';

const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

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

  async clearSession(): Promise<void> {
    await Promise.allSettled([
      SecureStore.deleteItemAsync(TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
      SecureStore.deleteItemAsync(USER_KEY),
    ]);
  },
};

import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { create } from 'zustand';

import { ApiError, mobileApi } from '@/services/api';
import { connectLeoRankSocket, disconnectLeoRankSocket } from '@/services/socket';
import { secureStorage } from '@/services/storage';
import type { MobileUser } from '@/types/models';

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function toBase64Url(base64: string): string {
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function computePkceChallenge(verifier: string): Promise<string> {
  const b64 = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    verifier,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
  return toBase64Url(b64);
}

interface AuthStoreState {
  hydrated: boolean;
  authenticated: boolean;
  user: MobileUser | null;
  signingIn: boolean;
  googleSigningIn: boolean;
  error: string | null;

  hydrate: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  loginWithPassword: (identifier: string, password: string, rememberMe: boolean) => Promise<boolean>;
  loginWithGoogle: (rememberMe: boolean) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  hydrated: false,
  authenticated: false,
  user: null,
  signingIn: false,
  googleSigningIn: false,
  error: null,

  clearError: () => set({ error: null }),

  hydrate: async () => {
    try {
      const [token, cachedUserJson] = await Promise.all([
        secureStorage.getToken(),
        secureStorage.getUserJson(),
      ]);

      if (!token) {
        set({ hydrated: true, authenticated: false, user: null });
        return;
      }

      let cachedUser: MobileUser | null = null;
      if (cachedUserJson) {
        try {
          cachedUser = JSON.parse(cachedUserJson) as MobileUser;
        } catch {
          cachedUser = null;
        }
      }

      set({
        hydrated: true,
        authenticated: true,
        user: cachedUser,
      });

      void get().refreshProfile();
      if (cachedUser?.id) {
        void connectLeoRankSocket(cachedUser.id);
      }
    } catch {
      set({ hydrated: true, authenticated: false, user: null });
    }
  },

  refreshProfile: async () => {
    try {
      const user = await mobileApi.getProfile();
      await secureStorage.saveUserJson(JSON.stringify(user));
      set({ user, authenticated: true });
      void connectLeoRankSocket(user.id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        await get().logout();
      }
    }
  },

  loginWithPassword: async (identifier, password, rememberMe) => {
    set({ signingIn: true, error: null });
    try {
      const { token, user } = await mobileApi.login(identifier, password, rememberMe);
      await Promise.all([
        secureStorage.saveToken(token),
        secureStorage.saveUserJson(JSON.stringify(user)),
      ]);
      set({
        signingIn: false,
        authenticated: true,
        user,
        error: null,
      });
      void connectLeoRankSocket(user.id);
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Đăng nhập thất bại. Vui lòng thử lại.';
      set({ signingIn: false, error: message });
      return false;
    }
  },

  loginWithGoogle: async (rememberMe) => {
    set({ googleSigningIn: true, error: null });
    try {
      const state = bytesToHex(Crypto.getRandomBytes(24));
      const codeVerifier = bytesToHex(Crypto.getRandomBytes(32));
      const codeChallenge = await computePkceChallenge(codeVerifier);

      const { authUrl } = await mobileApi.startGoogleAuth(state, codeChallenge, rememberMe);

      // Mở trình duyệt hệ thống (Safari View Controller / Chrome Custom Tabs)
      const browserResult = await WebBrowser.openAuthSessionAsync(
        authUrl,
        'leorank://auth-callback'
      );

      let callbackCode: string | undefined;
      if (browserResult.type === 'success' && browserResult.url) {
        try {
          const parsed = new URL(browserResult.url);
          const c = parsed.searchParams.get('code');
          if (c) callbackCode = c;
        } catch {
          // Tiếp tục đổi bằng PKCE polling
        }
      }

      // Thử đổi mã PKCE (tối đa 5 lần cách nhau 1.2s phòng trường hợp người dùng đóng tab ngay sau callback)
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const res = await mobileApi.exchangeGoogleAuth(state, codeVerifier, callbackCode);
        if (res.status === 'COMPLETED' && res.token && res.user) {
          await Promise.all([
            secureStorage.saveToken(res.token),
            secureStorage.saveUserJson(JSON.stringify(res.user)),
          ]);
          set({
            googleSigningIn: false,
            authenticated: true,
            user: res.user,
            error: null,
          });
          void connectLeoRankSocket(res.user.id);
          return true;
        }

        if (res.status === 'FAILED') {
          set({
            googleSigningIn: false,
            error: res.message || 'Đăng nhập Google không thành công.',
          });
          return false;
        }

        if (browserResult.type === 'cancel' && attempt >= 1) {
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 1200));
      }

      set({
        googleSigningIn: false,
        error:
          browserResult.type === 'cancel'
            ? null
            : 'Chưa nhận được xác nhận từ Google. Vui lòng thử lại.',
      });
      return false;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể khởi tạo đăng nhập Google.';
      set({ googleSigningIn: false, error: message });
      return false;
    }
  },

  logout: async () => {
    disconnectLeoRankSocket();
    await secureStorage.clearSession();
    set({
      authenticated: false,
      user: null,
      error: null,
      signingIn: false,
      googleSigningIn: false,
    });
  },
}));

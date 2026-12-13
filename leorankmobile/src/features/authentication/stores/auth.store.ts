import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import { create } from 'zustand';

import { apiClient } from '@/core/api';
import { notifySessionReset } from '@/core/auth/session-reset';
import { AppError, toErrorMessage } from '@/core/errors';
import { logger } from '@/core/logger/logger';
import { secureStorage } from '@/core/storage/secure-storage';
import {
  connectLeoRankSocket,
  disconnectLeoRankSocket,
} from '@/infrastructure/realtime/socket.client';
import { authService } from '../services/auth.service';
import type { MobileUser } from '../types/auth.types';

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
  const b64 = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
    encoding: Crypto.CryptoEncoding.BASE64,
  });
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
  loginWithPassword: (
    identifier: string,
    password: string,
    rememberMe: boolean
  ) => Promise<boolean>;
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
    } catch (err) {
      logger.warn('Auth', 'Session hydration failed', { message: toErrorMessage(err) });
      set({ hydrated: true, authenticated: false, user: null });
    }
  },

  refreshProfile: async () => {
    try {
      const user = await authService.getProfile();
      await secureStorage.saveUserJson(JSON.stringify(user));
      set({ user, authenticated: true });
      void connectLeoRankSocket(user.id);
    } catch (err) {
      if (err instanceof AppError && err.isAuthError) {
        await get().logout();
      }
    }
  },

  loginWithPassword: async (identifier, password, rememberMe) => {
    set({ signingIn: true, error: null });
    try {
      const { token, refreshToken, user } = await authService.loginWithPassword(
        identifier,
        password,
        rememberMe
      );
      await Promise.all([
        secureStorage.saveToken(token),
        ...(refreshToken ? [secureStorage.saveRefreshToken(refreshToken)] : []),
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
      set({
        signingIn: false,
        error: toErrorMessage(err, 'Đăng nhập thất bại. Vui lòng thử lại.'),
      });
      return false;
    }
  },

  loginWithGoogle: async (rememberMe) => {
    set({ googleSigningIn: true, error: null });
    try {
      const state = bytesToHex(Crypto.getRandomBytes(24));
      const codeVerifier = bytesToHex(Crypto.getRandomBytes(32));
      const codeChallenge = await computePkceChallenge(codeVerifier);

      const { authUrl } = await authService.startGoogleAuth(state, codeChallenge, rememberMe);

      const browserResult = await WebBrowser.openAuthSessionAsync(
        authUrl,
        'leorank://auth-callback'
      );

      let callbackCode: string | undefined;
      if (browserResult.type === 'success' && browserResult.url) {
        try {
          const parsed = new URL(browserResult.url);
          const codeParam = parsed.searchParams.get('code');
          if (codeParam) callbackCode = codeParam;
        } catch {
          // Fallback to PKCE state polling
        }
      }

      for (let attempt = 0; attempt < 5; attempt += 1) {
        const res = await authService.exchangeGoogleAuth(state, codeVerifier, callbackCode);
        if (res.status === 'COMPLETED' && res.token && res.user) {
          await Promise.all([
            secureStorage.saveToken(res.token),
            ...(res.refreshToken ? [secureStorage.saveRefreshToken(res.refreshToken)] : []),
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
      set({
        googleSigningIn: false,
        error: toErrorMessage(err, 'Không thể khởi tạo đăng nhập Google.'),
      });
      return false;
    }
  },

  logout: async () => {
    disconnectLeoRankSocket();
    const refreshToken = await secureStorage.getRefreshToken();
    if (refreshToken) {
      void apiClient
        .post('/auth/token/logout', { refreshToken }, { auth: false })
        .catch(() => {});
    }
    await secureStorage.clearSession();
    notifySessionReset();
    set({
      authenticated: false,
      user: null,
      error: null,
      signingIn: false,
      googleSigningIn: false,
    });
  },
}));

// Bind centralized 401 handler + single-flight Refresh Token rotation.
apiClient.setTokenRefresher(async () => {
  const refreshToken = await secureStorage.getRefreshToken();
  if (!refreshToken) return null;
  try {
    const res = await apiClient.post<{ token?: string; refreshToken?: string }>(
      '/auth/token/refresh',
      { refreshToken },
      { auth: false }
    );
    if (!res?.token || !res?.refreshToken) return null;
    await Promise.all([
      secureStorage.saveToken(res.token),
      secureStorage.saveRefreshToken(res.refreshToken),
    ]);
    return res.token;
  } catch {
    return null;
  }
});

apiClient.setUnauthorizedHandler(() => {
  if (useAuthStore.getState().authenticated) {
    void useAuthStore.getState().logout();
  }
});

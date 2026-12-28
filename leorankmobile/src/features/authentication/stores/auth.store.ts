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
import type {
  DeviceOtpChallenge,
  EmailVerificationChallenge,
  MobileUser,
  RegisterAccountInput,
} from '../types/auth.types';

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
  registering: boolean;
  googleSigningIn: boolean;
  verifyingOtp: boolean;
  resendingOtp: boolean;
  pendingDeviceOtp: DeviceOtpChallenge | null;
  pendingEmailOtp: EmailVerificationChallenge | null;
  otpInfoMessage: string | null;
  error: string | null;

  hydrate: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  registerAccount: (input: RegisterAccountInput) => Promise<boolean>;
  loginWithPassword: (
    identifier: string,
    password: string,
    rememberMe: boolean
  ) => Promise<boolean>;
  verifyPendingOtp: (otp: string) => Promise<boolean>;
  resendPendingOtp: (preferEmail?: boolean) => Promise<boolean>;
  cancelPendingOtp: () => void;
  loginWithGoogle: (rememberMe: boolean) => Promise<boolean>;
  logout: (noticeMessage?: string) => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  hydrated: false,
  authenticated: false,
  user: null,
  signingIn: false,
  registering: false,
  googleSigningIn: false,
  verifyingOtp: false,
  resendingOtp: false,
  pendingDeviceOtp: null,
  pendingEmailOtp: null,
  otpInfoMessage: null,
  error: null,

  clearError: () => set({ error: null }),

  cancelPendingOtp: () =>
    set({
      pendingDeviceOtp: null,
      pendingEmailOtp: null,
      otpInfoMessage: null,
      error: null,
      verifyingOtp: false,
      resendingOtp: false,
    }),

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

  registerAccount: async (input) => {
    set({
      registering: true,
      error: null,
      otpInfoMessage: null,
      pendingDeviceOtp: null,
      pendingEmailOtp: null,
    });
    try {
      await secureStorage.clearSession();
      const result = await authService.registerAccount(input);
      set({
        registering: false,
        pendingDeviceOtp: null,
        pendingEmailOtp: {
          email: result.email,
          message: result.message,
        },
        otpInfoMessage: result.message,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        registering: false,
        error: toErrorMessage(err, 'Đăng ký tài khoản thất bại. Vui lòng thử lại.'),
      });
      return false;
    }
  },

  loginWithPassword: async (identifier, password, rememberMe) => {
    set({
      signingIn: true,
      error: null,
      otpInfoMessage: null,
      pendingDeviceOtp: null,
      pendingEmailOtp: null,
    });
    try {
      const deviceUuid = await secureStorage.getOrCreateDeviceUuid();
      const outcome = await authService.loginWithPassword(
        identifier,
        password,
        rememberMe,
        deviceUuid
      );

      if (outcome.kind === 'DEVICE_OTP') {
        set({
          signingIn: false,
          pendingDeviceOtp: outcome.challenge,
          pendingEmailOtp: null,
          otpInfoMessage: null,
          error: null,
        });
        return false;
      }

      if (outcome.kind === 'EMAIL_VERIFICATION') {
        set({
          signingIn: false,
          pendingDeviceOtp: null,
          pendingEmailOtp: outcome.challenge,
          otpInfoMessage: null,
          error: null,
        });
        return false;
      }

      const { token, refreshToken, user } = outcome.session;
      await Promise.all([
        secureStorage.saveToken(token),
        ...(refreshToken ? [secureStorage.saveRefreshToken(refreshToken)] : []),
        secureStorage.saveUserJson(JSON.stringify(user)),
      ]);
      set({
        signingIn: false,
        authenticated: true,
        user,
        pendingDeviceOtp: null,
        pendingEmailOtp: null,
        otpInfoMessage: null,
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

  verifyPendingOtp: async (otp) => {
    const cleanOtp = otp.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      set({ error: 'Vui lòng nhập đủ 6 chữ số mã OTP.' });
      return false;
    }

    const { pendingDeviceOtp, pendingEmailOtp } = get();
    if (!pendingDeviceOtp && !pendingEmailOtp) {
      return false;
    }

    set({ verifyingOtp: true, error: null, otpInfoMessage: null });
    try {
      const session = pendingDeviceOtp
        ? await authService.verifyDeviceOtp({
            challengeToken: pendingDeviceOtp.challengeToken,
            otp: cleanOtp,
            deviceUuid: pendingDeviceOtp.deviceUuid,
            rememberMe: pendingDeviceOtp.rememberMe,
          })
        : await authService.verifyEmailOtp(pendingEmailOtp!.email, cleanOtp);

      await Promise.all([
        secureStorage.saveToken(session.token),
        ...(session.refreshToken ? [secureStorage.saveRefreshToken(session.refreshToken)] : []),
        secureStorage.saveUserJson(JSON.stringify(session.user)),
      ]);

      set({
        verifyingOtp: false,
        authenticated: true,
        user: session.user,
        pendingDeviceOtp: null,
        pendingEmailOtp: null,
        otpInfoMessage: null,
        error: null,
      });
      void connectLeoRankSocket(session.user.id);
      return true;
    } catch (err) {
      set({
        verifyingOtp: false,
        error: toErrorMessage(err, 'Mã OTP không chính xác hoặc đã hết hạn.'),
      });
      return false;
    }
  },

  resendPendingOtp: async (preferEmail = false) => {
    const { pendingDeviceOtp, pendingEmailOtp } = get();
    if (!pendingDeviceOtp && !pendingEmailOtp) {
      return false;
    }

    set({ resendingOtp: true, error: null, otpInfoMessage: null });
    try {
      if (pendingDeviceOtp) {
        const res = await authService.resendDeviceOtp({
          challengeToken: pendingDeviceOtp.challengeToken,
          deviceUuid: pendingDeviceOtp.deviceUuid,
          preferEmail,
        });
        set({
          resendingOtp: false,
          pendingDeviceOtp: {
            ...pendingDeviceOtp,
            deliveryChannel: res.deliveryChannel,
            maskedEmail: res.maskedEmail || pendingDeviceOtp.maskedEmail,
            expiresAt: res.expiresAt,
            message: res.message,
          },
          otpInfoMessage: res.message,
          error: null,
        });
        return true;
      }

      const res = await authService.resendEmailOtp(pendingEmailOtp!.email);
      set({
        resendingOtp: false,
        otpInfoMessage: res.message,
        error: null,
      });
      return true;
    } catch (err) {
      set({
        resendingOtp: false,
        error: toErrorMessage(err, 'Không thể gửi lại mã OTP. Vui lòng thử lại.'),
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

  logout: async (noticeMessage) => {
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
      error: typeof noticeMessage === 'string' && noticeMessage.trim() ? noticeMessage.trim() : null,
      signingIn: false,
      googleSigningIn: false,
      verifyingOtp: false,
      resendingOtp: false,
      pendingDeviceOtp: null,
      pendingEmailOtp: null,
      otpInfoMessage: null,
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
    const currentUser = useAuthStore.getState().user;
    if (currentUser?.id) {
      void connectLeoRankSocket(currentUser.id);
    }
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

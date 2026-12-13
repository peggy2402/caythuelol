import { apiClient, asOptionalString, asRecord, asString } from '@/core/api';
import { AppError } from '@/core/errors';
import type {
  GoogleAuthExchangeResult,
  GoogleAuthStartResult,
  LoginResult,
  MobileUser,
} from '../types/auth.types';
import { mapMobileUser } from './auth.mapper';

export const authService = {
  async loginWithPassword(
    identifier: string,
    password: string,
    rememberMe = true
  ): Promise<LoginResult> {
    const res = asRecord(
      await apiClient.post(
        '/auth/login',
        { identifier: identifier.trim(), password, rememberMe, clientType: 'mobile' },
        { auth: false }
      )
    );

    if (res.requireVerification) {
      throw new AppError(
        'Tài khoản chưa xác thực email OTP. Vui lòng xác thực trên leorankgg.vn.',
        403,
        'EMAIL_UNVERIFIED'
      );
    }

    const token = asOptionalString(res.token);
    if (!token || !res.user) {
      throw new AppError(
        asString(res.message, 'Tên đăng nhập hoặc mật khẩu không chính xác.'),
        401,
        'LOGIN_FAILED'
      );
    }

    return {
      token,
      refreshToken: asOptionalString(res.refreshToken),
      user: mapMobileUser(res.user),
    };
  },

  async startGoogleAuth(
    state: string,
    codeChallenge: string,
    rememberMe = true
  ): Promise<GoogleAuthStartResult> {
    const res = asRecord(
      await apiClient.post(
        '/desktop/auth/google/start',
        { state, codeChallenge, rememberMe, clientType: 'mobile' },
        { auth: false }
      )
    );
    return {
      authUrl: asString(res.authUrl),
      expiresAt: asString(res.expiresAt),
    };
  },

  async exchangeGoogleAuth(
    state: string,
    codeVerifier: string,
    code?: string
  ): Promise<GoogleAuthExchangeResult> {
    const payload = code ? { state, codeVerifier, code } : { state, codeVerifier };
    const res = asRecord(
      await apiClient.post('/desktop/auth/google/exchange', payload, { auth: false })
    );

    const statusRaw = asString(res.status, 'PENDING').toUpperCase();
    const status: GoogleAuthExchangeResult['status'] =
      statusRaw === 'COMPLETED' || statusRaw === 'FAILED' ? statusRaw : 'PENDING';

    return {
      status,
      message: asOptionalString(res.message),
      token: asOptionalString(res.token),
      refreshToken: asOptionalString(res.refreshToken),
      user: res.user ? mapMobileUser(res.user) : null,
    };
  },

  async getProfile(): Promise<MobileUser> {
    const res = asRecord(await apiClient.get('/user/profile'));
    return mapMobileUser(res.user ?? res.data ?? res);
  },
};

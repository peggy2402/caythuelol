import { apiClient, asOptionalString, asRecord, asString } from '@/core/api';
import { AppError } from '@/core/errors';
import type {
  GoogleAuthExchangeResult,
  GoogleAuthStartResult,
  IncomingDeviceOtpRequest,
  LoginResult,
  MobileUser,
  PasswordLoginOutcome,
  RegisterAccountInput,
  RegisterAccountResult,
  ResendDeviceOtpResult,
} from '../types/auth.types';
import { mapMobileUser } from './auth.mapper';

export const authService = {
  async registerAccount(input: RegisterAccountInput): Promise<RegisterAccountResult> {
    const cleanEmail = input.email.trim().toLowerCase();
    const res = asRecord(
      await apiClient.post(
        '/auth/register',
        {
          username: input.username.trim(),
          email: cleanEmail,
          phoneNumber: input.phoneNumber.replace(/\s+/g, ''),
          password: input.password,
          role: 'CUSTOMER',
        },
        { auth: false }
      )
    );

    return {
      email: asString(res.email, cleanEmail).trim().toLowerCase(),
      message: asString(
        res.message,
        'Đăng ký thành công! Vui lòng nhập mã OTP 6 chữ số đã gửi tới email của bạn.'
      ),
    };
  },

  async loginWithPassword(
    identifier: string,
    password: string,
    rememberMe = true,
    deviceUuid?: string
  ): Promise<PasswordLoginOutcome> {
    const res = asRecord(
      await apiClient.post(
        '/auth/login',
        {
          identifier: identifier.trim(),
          password,
          rememberMe,
          clientType: 'mobile',
          ...(deviceUuid ? { deviceUuid } : {}),
        },
        { auth: false }
      )
    );

    if (res.requireDeviceOtp) {
      const challengeToken = asString(res.challengeToken);
      if (!challengeToken) {
        throw new AppError(
          asString(res.message, 'Không thể khởi tạo phiên xác thực thiết bị mới.'),
          400,
          'DEVICE_OTP_INVALID'
        );
      }
      const rawChannel = asString(res.deliveryChannel, 'EMAIL').toUpperCase();
      return {
        kind: 'DEVICE_OTP',
        challenge: {
          challengeToken,
          deviceUuid: asString(res.deviceUuid, deviceUuid || ''),
          deliveryChannel: rawChannel === 'DEVICE' ? 'DEVICE' : 'EMAIL',
          oldDeviceLabel: asString(res.oldDeviceLabel, 'Thiết bị đang đăng nhập'),
          newDeviceLabel: asString(res.newDeviceLabel, 'Thiết bị hiện tại'),
          maskedEmail: asString(res.maskedEmail),
          expiresAt: asString(res.expiresAt, new Date(Date.now() + 5 * 60 * 1000).toISOString()),
          message: asString(
            res.message,
            'Vui lòng nhập mã OTP 6 chữ số để xác thực thiết bị mới.'
          ),
          rememberMe,
        },
      };
    }

    if (res.requireVerification) {
      const email = asString(res.email, identifier.trim());
      return {
        kind: 'EMAIL_VERIFICATION',
        challenge: {
          email,
          message: asString(
            res.message,
            'Tài khoản chưa được kích hoạt. Vui lòng nhập mã OTP 6 số đã gửi tới email của bạn.'
          ),
        },
      };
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
      kind: 'AUTHENTICATED',
      session: {
        token,
        refreshToken: asOptionalString(res.refreshToken),
        user: mapMobileUser(res.user),
      },
    };
  },

  async verifyDeviceOtp(params: {
    challengeToken: string;
    otp: string;
    deviceUuid?: string;
    rememberMe?: boolean;
  }): Promise<LoginResult> {
    const res = asRecord(
      await apiClient.post(
        '/auth/login/verify-device',
        {
          challengeToken: params.challengeToken,
          otp: params.otp.trim(),
          ...(params.deviceUuid ? { deviceUuid: params.deviceUuid } : {}),
          rememberMe: params.rememberMe ?? true,
          clientType: 'mobile',
        },
        { auth: false }
      )
    );

    const token = asOptionalString(res.token);
    if (!token || !res.user) {
      throw new AppError(
        asString(res.message, 'Mã OTP không chính xác hoặc đã hết hạn.'),
        400,
        'DEVICE_OTP_FAILED'
      );
    }

    return {
      token,
      refreshToken: asOptionalString(res.refreshToken),
      user: mapMobileUser(res.user),
    };
  },

  async resendDeviceOtp(params: {
    challengeToken: string;
    deviceUuid?: string;
    preferEmail?: boolean;
  }): Promise<ResendDeviceOtpResult> {
    const res = asRecord(
      await apiClient.post(
        '/auth/login/device-otp/resend',
        {
          challengeToken: params.challengeToken,
          ...(params.deviceUuid ? { deviceUuid: params.deviceUuid } : {}),
          ...(params.preferEmail ? { preferEmail: true } : {}),
        },
        { auth: false }
      )
    );
    const rawChannel = asString(res.deliveryChannel, params.preferEmail ? 'EMAIL' : 'DEVICE').toUpperCase();
    return {
      deliveryChannel: rawChannel === 'DEVICE' ? 'DEVICE' : 'EMAIL',
      maskedEmail: asString(res.maskedEmail),
      expiresAt: asString(res.expiresAt, new Date(Date.now() + 5 * 60 * 1000).toISOString()),
      message: asString(res.message, 'Đã gửi lại mã OTP 6 chữ số mới.'),
    };
  },

  async verifyEmailOtp(email: string, otp: string): Promise<LoginResult> {
    const res = asRecord(
      await apiClient.post(
        '/auth/verify',
        { email: email.trim().toLowerCase(), otp: otp.trim() },
        { auth: false }
      )
    );

    const token = asOptionalString(res.token);
    if (!token || !res.user) {
      throw new AppError(
        asString(res.message, 'Mã OTP kích hoạt không chính xác hoặc đã hết hạn.'),
        400,
        'EMAIL_OTP_FAILED'
      );
    }

    return {
      token,
      refreshToken: asOptionalString(res.refreshToken),
      user: mapMobileUser(res.user),
    };
  },

  async resendEmailOtp(email: string): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post(
        '/auth/resend',
        { email: email.trim().toLowerCase() },
        { auth: false }
      )
    );
    return {
      message: asString(res.message, 'Đã gửi lại mã OTP kích hoạt tới email của bạn.'),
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

  async getPendingDeviceOtp(): Promise<IncomingDeviceOtpRequest | null> {
    const res = asRecord(await apiClient.get('/auth/login/pending-device-otp'));
    const pending = res.pending ? asRecord(res.pending) : null;
    if (!pending) return null;
    const challengeToken = asString(pending.challengeToken);
    const otp = asString(pending.otp);
    if (!challengeToken || !/^\d{6}$/.test(otp)) return null;
    return {
      challengeToken,
      otp,
      deviceLabel: asString(pending.deviceLabel, 'Thiết bị mới'),
      ip: asString(pending.ip, 'Không rõ'),
      requestedAt: asString(pending.requestedAt, new Date().toISOString()),
      expiresAt: asString(pending.expiresAt, new Date(Date.now() + 5 * 60 * 1000).toISOString()),
    };
  },

  async denyDeviceOtp(challengeToken: string): Promise<{ message: string }> {
    const res = asRecord(
      await apiClient.post('/auth/login/deny-device', { challengeToken })
    );
    return {
      message: asString(res.message, 'Đã từ chối yêu cầu đăng nhập từ thiết bị lạ.'),
    };
  },
};

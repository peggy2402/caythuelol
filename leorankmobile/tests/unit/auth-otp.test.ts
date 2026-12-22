import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { apiClient } from '@/core/api';
import { secureStorage } from '@/core/storage/secure-storage';
import { authService } from '@/features/authentication/services/auth.service';

const originalPost = apiClient.post.bind(apiClient);

describe('authService — Device OTP & Email OTP native flows', () => {
  it('returns DEVICE_OTP challenge when backend requires single-device OTP', async () => {
    try {
      let capturedBody: Record<string, unknown> | undefined;
      apiClient.post = (async (_path: string, body?: unknown) => {
        capturedBody = body as Record<string, unknown>;
        return {
          success: false,
          requireDeviceOtp: true,
          challengeToken: 'chal_abc123',
          deviceUuid: 'mob_device_01',
          deliveryChannel: 'DEVICE',
          oldDeviceLabel: 'Safari trên iPhone',
          newDeviceLabel: 'LeoRank iOS',
          maskedEmail: 'vo***23@gmail.com',
          expiresAt: '2026-12-21T16:35:00.000Z',
          message: 'Tài khoản đang đăng nhập trên Safari trên iPhone.',
        };
      }) as typeof apiClient.post;

      const outcome = await authService.loginWithPassword('vietvq', 'secret123', true, 'mob_device_01');
      assert.equal(outcome.kind, 'DEVICE_OTP');
      assert.equal(outcome.challenge.challengeToken, 'chal_abc123');
      assert.equal(outcome.challenge.deliveryChannel, 'DEVICE');
      assert.equal(outcome.challenge.maskedEmail, 'vo***23@gmail.com');
      assert.equal(capturedBody?.clientType, 'mobile');
      assert.equal(capturedBody?.deviceUuid, 'mob_device_01');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('returns EMAIL_VERIFICATION challenge when account email is unverified', async () => {
    try {
      apiClient.post = (async () => ({
        success: false,
        requireVerification: true,
        email: 'player@leorankgg.vn',
        message: 'Tài khoản chưa được kích hoạt.',
      })) as typeof apiClient.post;

      const outcome = await authService.loginWithPassword('player', 'secret123', true);
      assert.equal(outcome.kind, 'EMAIL_VERIFICATION');
      assert.equal(outcome.challenge.email, 'player@leorankgg.vn');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('verifies 6-digit device OTP and returns mobile token pair + user', async () => {
    try {
      let capturedPath = '';
      let capturedBody: Record<string, unknown> | undefined;
      apiClient.post = (async (path: string, body?: unknown) => {
        capturedPath = path;
        capturedBody = body as Record<string, unknown>;
        return {
          success: true,
          token: 'jwt-access-token',
          refreshToken: 'refresh-token-xyz',
          user: {
            _id: 'u1',
            username: 'vietvq',
            email: 'viet@gmail.com',
            role: 'BOOSTER',
            isEmailVerified: true,
            wallet_balance: 500000,
          },
        };
      }) as typeof apiClient.post;

      const session = await authService.verifyDeviceOtp({
        challengeToken: 'chal_abc123',
        otp: '898502',
        deviceUuid: 'mob_device_01',
        rememberMe: true,
      });

      assert.equal(capturedPath, '/auth/login/verify-device');
      assert.equal(capturedBody?.otp, '898502');
      assert.equal(capturedBody?.clientType, 'mobile');
      assert.equal(session.token, 'jwt-access-token');
      assert.equal(session.refreshToken, 'refresh-token-xyz');
      assert.equal(session.user.username, 'vietvq');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('resends device OTP with preferEmail=true when switching to email fallback', async () => {
    try {
      let capturedBody: Record<string, unknown> | undefined;
      apiClient.post = (async (_path: string, body?: unknown) => {
        capturedBody = body as Record<string, unknown>;
        return {
          deliveryChannel: 'EMAIL',
          maskedEmail: 'vo***23@gmail.com',
          expiresAt: '2026-12-21T16:40:00.000Z',
          message: 'Đã gửi mã OTP qua email vo***23@gmail.com',
        };
      }) as typeof apiClient.post;

      const res = await authService.resendDeviceOtp({
        challengeToken: 'chal_abc123',
        deviceUuid: 'mob_device_01',
        preferEmail: true,
      });

      assert.equal(capturedBody?.preferEmail, true);
      assert.equal(res.deliveryChannel, 'EMAIL');
      assert.equal(res.maskedEmail, 'vo***23@gmail.com');
    } finally {
      apiClient.post = originalPost;
    }
  });

  it('persists device UUID across calls and keeps it after clearSession()', async () => {
    const first = await secureStorage.getOrCreateDeviceUuid();
    assert.ok(first.startsWith('mob_'));
    await secureStorage.clearSession();
    const second = await secureStorage.getOrCreateDeviceUuid();
    assert.equal(second, first);
  });

  it('fetches pending device OTP for old device foreground recovery', async () => {
    const originalGet = apiClient.get.bind(apiClient);
    try {
      apiClient.get = (async (path: string) => {
        assert.equal(path, '/auth/login/pending-device-otp');
        return {
          success: true,
          pending: {
            challengeToken: 'chal_pending_99',
            otp: '482915',
            deviceLabel: 'Chrome trên Windows',
            ip: '113.190.***.22',
            requestedAt: '2026-12-22T00:10:00.000Z',
            expiresAt: '2026-12-22T00:15:00.000Z',
          },
        };
      }) as typeof apiClient.get;

      const pending = await authService.getPendingDeviceOtp();
      assert.ok(pending);
      assert.equal(pending.otp, '482915');
      assert.equal(pending.deviceLabel, 'Chrome trên Windows');
      assert.equal(pending.challengeToken, 'chal_pending_99');
    } finally {
      apiClient.get = originalGet;
    }
  });

  it('denies suspicious device login request from old device', async () => {
    try {
      let capturedPath = '';
      let capturedBody: Record<string, unknown> | undefined;
      apiClient.post = (async (path: string, body?: unknown) => {
        capturedPath = path;
        capturedBody = body as Record<string, unknown>;
        return { success: true, message: 'Đã từ chối yêu cầu đăng nhập từ thiết bị lạ.' };
      }) as typeof apiClient.post;

      const res = await authService.denyDeviceOtp('chal_pending_99');
      assert.equal(capturedPath, '/auth/login/deny-device');
      assert.equal(capturedBody?.challengeToken, 'chal_pending_99');
      assert.match(res.message, /từ chối/i);
    } finally {
      apiClient.post = originalPost;
    }
  });
});

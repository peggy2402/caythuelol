import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import * as bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SessionService } from '../session/session.service';
import { parseDeviceLabel } from '../../common/utils/session-cache.util';

const JWT_SECRET = 'test-secret-device-otp-1234567890';

function createHarness() {
  process.env.JWT_SECRET = JWT_SECRET;
  const jwtService = new JwtService({ secret: JWT_SECRET, signOptions: { expiresIn: '7d' } });

  const passwordHash = bcrypt.hashSync('Password123!', 4);
  const userDoc: any = {
    _id: '507f1f77bcf86cd799439011',
    username: 'vietvq',
    email: 'voquocviet23@gmail.com',
    password_hash: passwordHash,
    role: 'BOOSTER',
    isEmailVerified: true,
    isBanned: false,
    wallet_balance: 0,
    profile: {},
    staff_permissions: [],
    active_session_id: null,
    active_device_id: null,
    active_device_label: null,
    active_session_updated_at: null,
    async save() {
      return this;
    },
  };

  const verificationDocs: any[] = [];
  const refreshDocs: any[] = [];
  const sentEmails: Array<{ email: string; otp: string; type: string }> = [];
  const sentPushes: Array<{ userIds: any[]; payload: any }> = [];
  const emittedSocketOtps: Array<{ userId: string; activeSid: string | null | undefined; payload: any }> = [];
  let onlineDeliveredSockets = 1;

  const userModel: any = {
    findOne: () => ({
      select: async () => userDoc,
    }),
    findById: () => ({
      select: () => ({ lean: async () => userDoc }),
      lean: async () => userDoc,
      then: (resolve: any, reject: any) => Promise.resolve(userDoc).then(resolve, reject),
    }),
  };

  const verificationCodeModel: any = {
    find: () => ({
      select: () => ({
        lean: async () => verificationDocs.filter((d) => d.type === 'NEW_DEVICE_LOGIN'),
      }),
    }),
    findOne: async (query: any) => {
      const found = verificationDocs.find((d) => {
        if (query.challengeToken && d.challengeToken !== query.challengeToken) return false;
        if (query.userId && String(d.userId) !== String(query.userId)) return false;
        if (query.type && d.type !== query.type) return false;
        if (query.expiresAt?.$gt && !(new Date(d.expiresAt) > new Date(query.expiresAt.$gt))) return false;
        return true;
      });
      if (!found) return null;
      found.save = async () => found;
      return found;
    },
    create: async (doc: any) => {
      const created = {
        _id: `vc_${verificationDocs.length + 1}`,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...doc,
        async save() {
          this.updatedAt = new Date();
          return this;
        },
      };
      verificationDocs.push(created);
      return created;
    },
    deleteMany: async (query: any) => {
      for (let i = verificationDocs.length - 1; i >= 0; i -= 1) {
        const d = verificationDocs[i];
        if (query.type && d.type !== query.type) continue;
        if (query.userId && String(d.userId) !== String(query.userId)) continue;
        verificationDocs.splice(i, 1);
      }
    },
    deleteOne: async (query: any) => {
      const idx = verificationDocs.findIndex((d) => {
        if (query._id && d._id !== query._id) return false;
        if (query.challengeToken && d.challengeToken !== query.challengeToken) return false;
        return true;
      });
      if (idx >= 0) verificationDocs.splice(idx, 1);
    },
  };

  const refreshModel: any = {
    create: async (doc: any) => {
      refreshDocs.push(doc);
      return doc;
    },
    updateMany: async () => ({ modifiedCount: 0 }),
  };

  const deviceModel: any = {
    findOne: () => ({ lean: async () => null }),
  };

  const mailService: any = {
    sendOtpEmail: async (email: string, otp: string, type: string) => {
      sentEmails.push({ email, otp, type });
    },
  };

  const expoPushService: any = {
    sendToUsers: async (userIds: any[], payload: any) => {
      sentPushes.push({ userIds, payload });
    },
  };

  const chatGateway: any = {
    emitDeviceLoginOtp: (userId: string, activeSid: string | null | undefined, payload: any) => {
      emittedSocketOtps.push({ userId, activeSid, payload });
      return onlineDeliveredSockets;
    },
    emitDeviceOtpDismissed: () => undefined,
    emitForceLogout: () => 0,
  };

  const marketingBotService: any = {};
  const desktopService: any = {};

  const sessionService = new SessionService(refreshModel, userModel, deviceModel, jwtService);
  const authService = new (AuthService as any)(
    userModel,
    verificationCodeModel,
    refreshModel,
    jwtService,
    mailService,
    marketingBotService,
    chatGateway,
    expoPushService,
  );
  const authController = new AuthController(authService, desktopService, sessionService);

  const mockRes: any = {
    cookie: () => undefined,
    clearCookie: () => undefined,
  };

  return {
    jwtService,
    userDoc,
    authService,
    authController,
    mockRes,
    sentEmails,
    sentPushes,
    emittedSocketOtps,
    setOnlineDeliveredSockets: (n: number) => {
      onlineDeliveredSockets = n;
    },
  };
}

test('Bug #2: Mobile login & verifyDeviceLogin JWTs must contain active_session_id (sid)', async () => {
  const h = createHarness();
  const reqMobile: any = {
    headers: { 'user-agent': 'Expo/1017800 CFNetwork/1498.700.2 Darwin/23.6.0' },
    ip: '113.190.10.22',
  };

  const loginRes: any = await h.authController.login(
    {
      identifier: 'vietvq',
      password: 'Password123!',
      rememberMe: true,
      clientType: 'mobile',
      deviceUuid: 'mob_iphone_1',
    },
    reqMobile,
    h.mockRes,
  );

  assert.equal(loginRes.success, true);
  assert.ok(h.userDoc.active_session_id, 'DB must have active_session_id');
  const decoded: any = h.jwtService.verify(loginRes.token);
  assert.equal(
    decoded.sid,
    h.userDoc.active_session_id,
    'Mobile access token from AuthController.login MUST contain sid === active_session_id (otherwise JwtAuthGuard returns 401 SESSION_REVOKED)',
  );

  // Now Web logs in from another device -> triggers Device OTP
  const reqWeb: any = {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' },
    ip: '113.190.10.22',
  };
  const webAttempt: any = await h.authController.login(
    {
      identifier: 'vietvq',
      password: 'Password123!',
      rememberMe: true,
      deviceUuid: 'web_chrome_1',
    },
    reqWeb,
    h.mockRes,
  );

  assert.equal(webAttempt.requireDeviceOtp, true);
  const otp = h.emittedSocketOtps[0]?.payload?.otp;
  assert.match(String(otp), /^\d{6}$/);

  // Verify on that same new device as a mobile client -> JWT MUST also carry the new active_session_id
  const verifyRes: any = await h.authController.verifyDeviceLogin(
    {
      challengeToken: webAttempt.challengeToken,
      otp,
      deviceUuid: 'web_chrome_1',
      rememberMe: true,
      clientType: 'mobile',
    },
    reqMobile,
    h.mockRes,
  );

  const decodedAfterVerify: any = h.jwtService.verify(verifyRes.token);
  assert.equal(
    decodedAfterVerify.sid,
    h.userDoc.active_session_id,
    'Mobile access token from verifyDeviceLogin MUST contain updated sid === active_session_id',
  );
});

test('Bug #3: Switching from Mobile to Web pushes Expo notification AND supports pending OTP recovery on active old device', async () => {
  const h = createHarness();
  const reqMobile: any = {
    headers: { 'user-agent': 'LeoRankMobile/0.1.0 (iOS; iPhone 15 Pro)' },
    ip: '113.190.10.22',
  };
  await h.authController.login(
    {
      identifier: 'vietvq',
      password: 'Password123!',
      rememberMe: true,
      clientType: 'mobile',
      deviceUuid: 'mob_iphone_1',
    },
    reqMobile,
    h.mockRes,
  );
  const mobileActiveSid = h.userDoc.active_session_id;

  // Even when socket is temporarily offline (e.g. phone locked/backgrounded)
  h.setOnlineDeliveredSockets(0);
  const reqWeb: any = {
    headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' },
    ip: '113.190.10.22',
  };
  const webAttempt: any = await h.authController.login(
    {
      identifier: 'vietvq',
      password: 'Password123!',
      rememberMe: true,
      deviceUuid: 'web_chrome_1',
    },
    reqWeb,
    h.mockRes,
  );

  assert.equal(webAttempt.requireDeviceOtp, true);
  // Push notification must be sent to old mobile device with the 6-digit OTP
  assert.equal(h.sentPushes.length, 1, 'ExpoPushService.sendToUsers MUST be called for device login OTP');
  const pushBody = String(h.sentPushes[0]?.payload?.body || '');
  assert.match(pushBody, /\d{6}/, 'Push notification body should contain the 6-digit OTP');

  // Pending OTP recovery endpoint must return the exact OTP ONLY to the active old device session
  assert.equal(
    typeof h.authService.getPendingDeviceLoginOtp,
    'function',
    'AuthService.getPendingDeviceLoginOtp must exist for old-device foreground/reconnect recovery',
  );
  const pendingActive = await h.authService.getPendingDeviceLoginOtp(h.userDoc._id, mobileActiveSid);
  assert.ok(pendingActive.pending, 'Active old device must retrieve pending OTP');
  assert.match(pendingActive.pending.otp, /^\d{6}$/);
  assert.equal(pendingActive.pending.challengeToken, webAttempt.challengeToken);

  // Wrong / revoked sid must NOT receive the OTP
  const pendingWrong = await h.authService.getPendingDeviceLoginOtp(h.userDoc._id, 'wrong_sid');
  assert.equal(pendingWrong.pending, null, 'Non-active session must NEVER read pending OTP');
});

test('Bug #5: parseDeviceLabel recognizes Mobile native clients cleanly', () => {
  assert.match(
    parseDeviceLabel('Expo/1017800 CFNetwork/1498.700.2 Darwin/23.6.0', 'mobile'),
    /LeoRank Mobile|iOS|iPhone/i,
  );
  assert.match(
    parseDeviceLabel('okhttp/4.12.0', 'mobile'),
    /LeoRank Mobile|Android/i,
  );
});

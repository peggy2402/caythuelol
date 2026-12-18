import * as assert from 'assert';
import * as bcrypt from 'bcryptjs';
import {
  AuthService,
  generateSecureOtpCode,
  shouldRequireDeviceOtp,
} from '../src/modules/auth/auth.service';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard';
import {
  getCachedActiveSessionId,
  invalidateActiveSessionCache,
  maskEmailAddress,
  maskIpAddress,
  parseDeviceLabel,
  setCachedActiveSessionId,
} from '../src/common/utils/session-cache.util';

async function run() {
  console.log('=== [QA] Verifying Single-Device Login & Old-Device OTP ===');

  // 1. Pure helpers
  assert.strictEqual(shouldRequireDeviceOtp({ activeSessionId: null, activeDeviceId: null, incomingDeviceId: 'dev-a' }), false);
  assert.strictEqual(shouldRequireDeviceOtp({ activeSessionId: 'sid-1', activeDeviceId: 'dev-a', incomingDeviceId: 'dev-a' }), false);
  assert.strictEqual(shouldRequireDeviceOtp({ activeSessionId: 'sid-1', activeDeviceId: 'dev-a', incomingDeviceId: 'dev-b' }), true);
  assert.strictEqual(shouldRequireDeviceOtp({ activeSessionId: 'sid-1', activeDeviceId: 'dev-a', incomingDeviceId: '' }), true);

  for (let i = 0; i < 20; i += 1) {
    const code = generateSecureOtpCode();
    assert.match(code, /^\d{6}$/, 'OTP must be 6 digits');
  }

  assert.strictEqual(
    parseDeviceLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36'),
    'Chrome trên Windows',
  );
  assert.strictEqual(
    parseDeviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1'),
    'Safari trên iPhone',
  );
  assert.strictEqual(parseDeviceLabel(''), 'Thiết bị không xác định');
  assert.strictEqual(maskIpAddress('113.190.45.22, 10.0.0.1'), '113.190.***.22');
  assert.strictEqual(maskIpAddress('::1'), '127.0.0.1 (Local)');
  assert.strictEqual(maskEmailAddress('tranvanchien@gmail.com'), 'tr***en@gmail.com');
  assert.strictEqual(maskEmailAddress('ab@gmail.com'), 'a***@gmail.com');

  setCachedActiveSessionId('u-cache', 'sid-x');
  assert.deepStrictEqual(getCachedActiveSessionId('u-cache'), { hit: true, sid: 'sid-x' });
  invalidateActiveSessionCache('u-cache');
  assert.deepStrictEqual(getCachedActiveSessionId('u-cache'), { hit: false, sid: null });
  console.log('[PASS] 1. Pure helpers (device matching, OTP generator, UA parser, masking, cache)');

  // 2. End-to-end AuthService & JwtAuthGuard flow with in-memory mocks
  const passwordHash = await bcrypt.hash('Secret123!', 6);
  const userDoc: any = {
    _id: '507f1f77bcf86cd799439011',
    username: 'vietvq',
    email: 'vietvq@gmail.com',
    password_hash: passwordHash,
    role: 'CUSTOMER',
    isEmailVerified: true,
    isBanned: false,
    wallet_balance: 500000,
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

  let otpStore: any[] = [];
  const emittedOtps: any[] = [];
  const dismissedTokens: string[] = [];
  const kickedEvents: any[] = [];
  const sentEmails: any[] = [];
  const revokedQueries: any[] = [];
  let onlineSocketCount = 1;

  const mockUserModel: any = {
    findOne: () => ({
      select: async () => userDoc,
      then: (resolve: any) => resolve(userDoc),
    }),
    findById: (id: string) => ({
      select: () => ({
        lean: async () => (String(id) === String(userDoc._id) ? { active_session_id: userDoc.active_session_id } : null),
      }),
      then: (resolve: any) => resolve(String(id) === String(userDoc._id) ? userDoc : null),
    }),
    updateOne: async (filter: any, update: any) => {
      if (filter._id && String(filter._id) !== String(userDoc._id)) return { modifiedCount: 0 };
      if (filter.active_session_id && filter.active_session_id !== userDoc.active_session_id) {
        return { modifiedCount: 0 };
      }
      Object.assign(userDoc, update.$set || {});
      return { modifiedCount: 1 };
    },
  };

  const mockOtpModel: any = {
    find: (query: any) => ({
      select: () => ({
        lean: async () => otpStore.filter((r) => String(r.userId) === String(query.userId) && r.type === query.type),
      }),
    }),
    findOne: async (query: any) => {
      return (
        otpStore.find(
          (r) =>
            (!query.challengeToken || r.challengeToken === query.challengeToken) &&
            (!query.type || r.type === query.type),
        ) || null
      );
    },
    deleteMany: async (query: any) => {
      otpStore = otpStore.filter(
        (r) => !(String(r.userId) === String(query.userId) && r.type === query.type),
      );
    },
    deleteOne: async (query: any) => {
      otpStore = otpStore.filter((r) => {
        if (query._id && r._id === query._id) return false;
        if (query.challengeToken && r.challengeToken === query.challengeToken && String(r.userId) === String(query.userId)) return false;
        return true;
      });
    },
    create: async (doc: any) => {
      const created = {
        ...doc,
        _id: `otp_${Date.now()}_${Math.random()}`,
        createdAt: new Date(),
        updatedAt: new Date(),
        async save() {
          this.updatedAt = new Date();
          return this;
        },
      };
      otpStore.push(created);
      return created;
    },
  };

  const mockRefreshModel: any = {
    updateMany: async (filter: any, update: any) => {
      revokedQueries.push({ filter, update });
    },
  };

  const mockJwtService: any = {
    sign: (payload: any) => Buffer.from(JSON.stringify(payload)).toString('base64'),
    verifyAsync: async (token: string) => JSON.parse(Buffer.from(token, 'base64').toString('utf8')),
  };

  const mockMailService: any = {
    sendOtpEmail: async (to: string, otp: string, type: string) => {
      sentEmails.push({ to, otp, type });
      return true;
    },
  };

  const mockChatGateway: any = {
    emitDeviceLoginOtp: (_uid: string, _sid: string, payload: any) => {
      if (onlineSocketCount > 0) {
        emittedOtps.push(payload);
      }
      return onlineSocketCount;
    },
    emitDeviceOtpDismissed: (_uid: string, token: string) => {
      dismissedTokens.push(token);
    },
    emitForceLogout: (_uid: string, keepSid: string, payload: any) => {
      kickedEvents.push({ keepSid, payload });
      return 1;
    },
  };

  const authService = new AuthService(
    mockUserModel,
    mockOtpModel,
    mockRefreshModel,
    mockJwtService,
    mockMailService,
    { notifyNewUserRealtime: async () => undefined } as any,
    mockChatGateway,
  );

  // Test A: First login on Device A
  const loginA: any = await authService.login(
    { identifier: 'vietvq', password: 'Secret123!', deviceUuid: 'device-A' },
    { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0', ip: '113.190.1.2' },
  );
  assert.strictEqual(loginA.success, true);
  assert.ok(loginA.token);
  const payloadA = JSON.parse(Buffer.from(loginA.token, 'base64').toString('utf8'));
  assert.ok(payloadA.sid);
  assert.strictEqual(userDoc.active_device_id, 'device-A');
  assert.strictEqual(emittedOtps.length, 0);
  console.log('[PASS] 2. First login on Device A activates single session');

  // Test B: Re-login on SAME Device A -> no OTP
  const reloginA: any = await authService.login(
    { identifier: 'vietvq', password: 'Secret123!', deviceUuid: 'device-A' },
    { userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0', ip: '113.190.1.2' },
  );
  assert.strictEqual(reloginA.success, true);
  assert.strictEqual(reloginA.requireDeviceOtp, undefined);
  console.log('[PASS] 3. Re-login on same Device A skips OTP');

  // Test C: Login on Device B while Device A is ONLINE
  onlineSocketCount = 1;
  const loginB: any = await authService.login(
    { identifier: 'vietvq', password: 'Secret123!', deviceUuid: 'device-B' },
    { userAgent: 'Mozilla/5.0 (iPhone) Version/18.0 Safari/604.1', ip: '42.112.9.8' },
  );
  assert.strictEqual(loginB.success, false);
  assert.strictEqual(loginB.requireDeviceOtp, true);
  assert.strictEqual(loginB.deliveryChannel, 'DEVICE');
  assert.strictEqual(loginB.token, undefined, 'Must NOT issue token before OTP verified');
  assert.strictEqual(loginB.otp, undefined, 'Must NEVER leak OTP in HTTP response');
  assert.strictEqual(emittedOtps.length, 1);
  assert.strictEqual(sentEmails.length, 0);
  const otpForB = emittedOtps[0].otp;
  assert.match(otpForB, /^\d{6}$/);
  console.log('[PASS] 4. Device B login triggers realtime OTP on Device A (zero token/OTP leak)');

  // Test D: Stolen challengeToken from Device C rejected
  await assert.rejects(
    () =>
      authService.verifyDeviceLoginOtp({
        challengeToken: loginB.challengeToken,
        otp: otpForB,
        deviceUuid: 'device-C',
      }),
    /không khớp/,
  );
  console.log('[PASS] 5. Stolen challengeToken rejected on different Device C');

  // Test E: Wrong OTP attempts
  const wrongOtp = otpForB === '000000' ? '111111' : '000000';
  await assert.rejects(
    () =>
      authService.verifyDeviceLoginOtp({
        challengeToken: loginB.challengeToken,
        otp: wrongOtp,
        deviceUuid: 'device-B',
      }),
    /còn lại 4 lần thử/,
  );

  // Test F: Correct OTP on Device B -> activates session B & kicks Device A
  const verifiedB = await authService.verifyDeviceLoginOtp({
    challengeToken: loginB.challengeToken,
    otp: otpForB,
    deviceUuid: 'device-B',
  });
  assert.strictEqual(verifiedB.success, true);
  assert.ok(verifiedB.token);
  const payloadB = JSON.parse(Buffer.from(verifiedB.token, 'base64').toString('utf8'));
  assert.notStrictEqual(payloadB.sid, payloadA.sid);
  assert.strictEqual(userDoc.active_session_id, payloadB.sid);
  assert.strictEqual(userDoc.active_device_id, 'device-B');
  assert.strictEqual(kickedEvents.length, 1);
  assert.strictEqual(kickedEvents[0].keepSid, payloadB.sid);
  assert.strictEqual(revokedQueries.length, 1);
  console.log('[PASS] 6. Correct OTP logs in Device B, revokes Device A & emits session_revoked');

  // Test G: JwtAuthGuard rejects old Device A token & pre-deploy token, accepts Device B
  const guard = new JwtAuthGuard({ getAllAndOverride: () => false } as any, mockJwtService, mockUserModel);
  const makeCtx = (token: string) =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({ headers: { authorization: `Bearer ${token}` } }),
      }),
    }) as any;

  assert.strictEqual(await guard.canActivate(makeCtx(verifiedB.token)), true);
  await assert.rejects(
    () => guard.canActivate(makeCtx(reloginA.token)),
    (err: any) => err?.response?.code === 'SESSION_REVOKED',
  );
  const legacyToken = mockJwtService.sign({ userId: userDoc._id, isEmailVerified: true });
  await assert.rejects(
    () => guard.canActivate(makeCtx(legacyToken)),
    (err: any) => err?.response?.code === 'SESSION_REVOKED',
  );
  console.log('[PASS] 7. JwtAuthGuard accepts Device B and rejects old/legacy tokens with SESSION_REVOKED');

  // Test H: Login on Device C while Device B is OFFLINE -> auto Email fallback
  onlineSocketCount = 0;
  const loginC: any = await authService.login(
    { identifier: 'vietvq', password: 'Secret123!', deviceUuid: 'device-C' },
    { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/131.0', ip: '14.161.2.3' },
  );
  assert.strictEqual(loginC.requireDeviceOtp, true);
  assert.strictEqual(loginC.deliveryChannel, 'EMAIL');
  assert.strictEqual(sentEmails.length, 1);
  assert.strictEqual(sentEmails[0].type, 'NEW_DEVICE_LOGIN');
  console.log('[PASS] 8. Offline old device auto-falls back to Email OTP');

  // Test I: Device B denies Device C login attempt
  await authService.denyDeviceLoginOtp(userDoc._id, { challengeToken: loginC.challengeToken });
  await assert.rejects(
    () =>
      authService.verifyDeviceLoginOtp({
        challengeToken: loginC.challengeToken,
        otp: sentEmails[0].otp,
        deviceUuid: 'device-C',
      }),
    /hết hạn hoặc đã bị từ chối/,
  );
  console.log('[PASS] 9. Old device deny-device immediately invalidates challenge');

  // Test J: Stale Device A logout does NOT wipe Device B session; Device B logout DOES clear it
  await authService.logoutSession(userDoc._id, payloadA.sid);
  assert.strictEqual(userDoc.active_session_id, payloadB.sid);
  await authService.logoutSession(userDoc._id, payloadB.sid);
  assert.strictEqual(userDoc.active_session_id, null);

  // After clean logout, Device C logs in without OTP
  const loginCAfterLogout: any = await authService.login(
    { identifier: 'vietvq', password: 'Secret123!', deviceUuid: 'device-C' },
    { userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/131.0', ip: '14.161.2.3' },
  );
  assert.strictEqual(loginCAfterLogout.success, true);
  assert.strictEqual(loginCAfterLogout.requireDeviceOtp, undefined);
  console.log('[PASS] 10. Safe logout isolation & clean re-login without OTP');

  console.log('=== ALL 10 SINGLE-DEVICE AUTH QA SUITES PASSED (0 DEFECTS) ===');
}

run().catch((err) => {
  console.error('QA FAILED:', err);
  process.exit(1);
});

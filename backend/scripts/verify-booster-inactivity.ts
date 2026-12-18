import * as assert from 'assert';
import { Types } from 'mongoose';
import {
  AdminBoosterInactivityService,
  createDefaultInactivityConfig,
  evaluateBoosterInactivityState,
  formatInactivityThresholdLabel,
  getInactivityThresholdDays,
  sanitizeInactivityConfig,
} from '../src/modules/admin/services/admin-booster-inactivity.service';

const DAY_MS = 24 * 60 * 60 * 1000;

async function run() {
  console.log('=== [QA] Verifying Booster Inactivity Warning & Temp-Lock Engine ===');

  const now = new Date('2026-12-18T02:00:00.000Z');
  const defCfg = createDefaultInactivityConfig();

  // 1. Default config MUST be OFF (enabled: false)
  assert.strictEqual(defCfg.enabled, false, 'Feature MUST default to disabled (enabled: false)');
  assert.strictEqual(defCfg.inactivityValue, 1);
  assert.strictEqual(defCfg.inactivityUnit, 'MONTHS');
  assert.strictEqual(getInactivityThresholdDays(defCfg), 30);
  assert.strictEqual(formatInactivityThresholdLabel(defCfg), '1 tháng (30 ngày)');
  assert.strictEqual(defCfg.responseWindowDays, 3);
  console.log('[PASS] 1. Default config is safely OFF (1 tháng / 3 ngày phản hồi)');

  // 2. Config validation (Months, Days, Response Window, Temp Lock Duration)
  assert.throws(() => sanitizeInactivityConfig({ inactivityUnit: 'MONTHS', inactivityValue: 0 }));
  assert.throws(() => sanitizeInactivityConfig({ inactivityUnit: 'MONTHS', inactivityValue: 13 }));
  assert.throws(() => sanitizeInactivityConfig({ inactivityUnit: 'DAYS', inactivityValue: 0 }));
  assert.throws(() => sanitizeInactivityConfig({ inactivityUnit: 'DAYS', inactivityValue: 400 }));
  assert.throws(() => sanitizeInactivityConfig({ responseWindowDays: 0 }));
  assert.throws(() => sanitizeInactivityConfig({ responseWindowDays: 31 }));
  assert.throws(() => sanitizeInactivityConfig({ tempLockDurationDays: -1 }));
  assert.throws(() => sanitizeInactivityConfig({ tempLockDurationDays: 400 }));

  const customCfg = sanitizeInactivityConfig({
    enabled: true,
    inactivityUnit: 'DAYS',
    inactivityValue: 15,
    responseWindowDays: 5,
    tempLockDurationDays: 14,
  });
  assert.strictEqual(getInactivityThresholdDays(customCfg), 15);
  assert.strictEqual(formatInactivityThresholdLabel(customCfg), '15 ngày');
  console.log('[PASS] 2. Config validation for Months/Days/ResponseWindow/TempLock');

  // 3. 2-Stage state machine (ACTIVE -> OVERDUE -> WARNED -> LOCK_DUE -> TEMP_LOCKED)
  assert.strictEqual(
    evaluateBoosterInactivityState({
      now,
      hasActiveOrder: true,
      isBanned: false,
      lastOrderAt: new Date(now.getTime() - 45 * DAY_MS),
      config: defCfg,
    }).status,
    'ACTIVE',
  );

  assert.strictEqual(
    evaluateBoosterInactivityState({
      now,
      hasActiveOrder: false,
      isBanned: false,
      lastOrderAt: null,
      profileCreatedAt: new Date(now.getTime() - 5 * DAY_MS),
      config: defCfg,
    }).status,
    'ACTIVE',
  );

  assert.strictEqual(
    evaluateBoosterInactivityState({
      now,
      hasActiveOrder: false,
      isBanned: false,
      lastOrderAt: new Date(now.getTime() - 35 * DAY_MS),
      config: defCfg,
    }).status,
    'OVERDUE',
  );

  const warnedState = evaluateBoosterInactivityState({
    now,
    hasActiveOrder: false,
    isBanned: false,
    lastOrderAt: new Date(now.getTime() - 35 * DAY_MS),
    warningMeta: {
      status: 'WARNED',
      warnedAt: new Date(now.getTime() - 1 * DAY_MS),
      responseDeadlineAt: new Date(now.getTime() + 2 * DAY_MS),
    },
    config: defCfg,
  });
  assert.strictEqual(warnedState.status, 'WARNED');
  assert.strictEqual(warnedState.hoursUntilLock, 48);

  const lockDueState = evaluateBoosterInactivityState({
    now,
    hasActiveOrder: false,
    isBanned: false,
    lastOrderAt: new Date(now.getTime() - 38 * DAY_MS),
    warningMeta: {
      status: 'WARNED',
      warnedAt: new Date(now.getTime() - 4 * DAY_MS),
      responseDeadlineAt: new Date(now.getTime() - 1 * DAY_MS),
    },
    config: defCfg,
  });
  assert.strictEqual(lockDueState.status, 'LOCK_DUE');

  // Responded after warning -> immediately back to ACTIVE!
  const respondedState = evaluateBoosterInactivityState({
    now,
    hasActiveOrder: false,
    isBanned: false,
    lastOrderAt: new Date(now.getTime() - 40 * DAY_MS),
    warningMeta: {
      status: 'WARNED',
      warnedAt: new Date(now.getTime() - 2 * DAY_MS),
      responseDeadlineAt: new Date(now.getTime() + 1 * DAY_MS),
      acknowledgedAt: new Date(now.getTime() - 1 * DAY_MS),
    },
    config: defCfg,
  });
  assert.strictEqual(respondedState.status, 'ACTIVE');
  assert.strictEqual(respondedState.daysInactive, 1);

  assert.strictEqual(
    evaluateBoosterInactivityState({
      now,
      hasActiveOrder: false,
      isBanned: true,
      lastOrderAt: new Date(now.getTime() - 45 * DAY_MS),
      warningMeta: { status: 'TEMP_LOCKED', lockedAt: new Date(now.getTime() - 1 * DAY_MS) },
      config: defCfg,
    }).status,
    'TEMP_LOCKED',
  );
  console.log('[PASS] 3. State machine (ACTIVE, OVERDUE, WARNED, LOCK_DUE, responded recovery, TEMP_LOCKED)');

  // 4. End-to-end Service test (OFF guard, ON scan -> Warn + Email + TempLock + Kick + Unlock)
  const idActive = new Types.ObjectId();
  const idOverdue = new Types.ObjectId();
  const idWarnedWaiting = new Types.ObjectId();
  const idLockDue = new Types.ObjectId();
  const idAdmin = new Types.ObjectId();

  const users: any[] = [
    {
      _id: idActive,
      username: 'b_active',
      email: 'active@leorank.vn',
      role: 'BOOSTER',
      isBanned: false,
      booster_info: { isReady: true },
      active_session_id: 'sid-active',
      createdAt: new Date(Date.now() - 60 * DAY_MS),
    },
    {
      _id: idOverdue,
      username: 'b_overdue',
      email: 'overdue@leorank.vn',
      role: 'BOOSTER',
      isBanned: false,
      booster_info: { isReady: true },
      active_session_id: 'sid-overdue',
      createdAt: new Date(Date.now() - 60 * DAY_MS),
    },
    {
      _id: idWarnedWaiting,
      username: 'b_waiting',
      email: 'waiting@leorank.vn',
      role: 'BOOSTER',
      isBanned: false,
      booster_info: { isReady: true },
      active_session_id: 'sid-waiting',
      createdAt: new Date(Date.now() - 60 * DAY_MS),
    },
    {
      _id: idLockDue,
      username: 'b_lockdue',
      email: 'lockdue@leorank.vn',
      role: 'BOOSTER',
      isBanned: false,
      booster_info: { isReady: true },
      active_session_id: 'sid-lockdue',
      createdAt: new Date(Date.now() - 60 * DAY_MS),
    },
    {
      _id: idAdmin,
      username: 'admin_boss',
      email: 'admin@leorank.vn',
      role: 'ADMIN',
      isBanned: false,
    },
  ];

  const profiles: any[] = [
    {
      userId: idActive,
      displayName: 'Active',
      games: [{ gameCode: 'LOL' }],
      createdAt: users[0].createdAt,
      inactivityWarning: { status: 'NONE', warnCount: 0 },
    },
    {
      userId: idOverdue,
      displayName: 'Overdue',
      games: [{ gameCode: 'VALORANT' }],
      createdAt: users[1].createdAt,
      inactivityWarning: { status: 'NONE', warnCount: 0 },
    },
    {
      userId: idWarnedWaiting,
      displayName: 'Waiting',
      games: [{ gameCode: 'AOV' }],
      createdAt: users[2].createdAt,
      inactivityWarning: {
        status: 'WARNED',
        warnCount: 1,
        warnedAt: new Date(Date.now() - 1 * DAY_MS),
        responseDeadlineAt: new Date(Date.now() + 2 * DAY_MS),
      },
    },
    {
      userId: idLockDue,
      displayName: 'LockDue',
      games: [{ gameCode: 'TFT' }],
      createdAt: users[3].createdAt,
      inactivityWarning: {
        status: 'WARNED',
        warnCount: 1,
        warnedAt: new Date(Date.now() - 4 * DAY_MS),
        responseDeadlineAt: new Date(Date.now() - 1 * DAY_MS),
      },
    },
  ];

  const orderAgg = [
    { _id: idActive, lastOrderAt: new Date(Date.now() - 3 * DAY_MS), activeOrdersCount: 0, completedCount: 15 },
    { _id: idOverdue, lastOrderAt: new Date(Date.now() - 35 * DAY_MS), activeOrdersCount: 0, completedCount: 4 },
    { _id: idWarnedWaiting, lastOrderAt: new Date(Date.now() - 36 * DAY_MS), activeOrdersCount: 0, completedCount: 6 },
    { _id: idLockDue, lastOrderAt: new Date(Date.now() - 40 * DAY_MS), activeOrdersCount: 0, completedCount: 2 },
  ];

  const settingsStore = new Map<string, any>();
  const warnEmails: any[] = [];
  const lockEmails: any[] = [];
  const unlockEmails: any[] = [];
  const notifications: any[] = [];
  const adminNotices: any[] = [];
  const kickedUsers: string[] = [];

  const mockUserModel: any = {
    find: (filter: any) => ({
      select: () => ({
        lean: async () =>
          users.filter((u) => {
            if (filter.role && u.role !== filter.role) return false;
            if (filter._id?.$in) {
              return filter._id.$in.some((oid: any) => String(oid) === String(u._id));
            }
            return true;
          }),
      }),
    }),
    findById: (id: any) => ({
      select: () => ({
        lean: async () => users.find((u) => String(u._id) === String(id)) || null,
      }),
    }),
    updateOne: async (filter: any, update: any) => {
      const target = users.find((u) => String(u._id) === String(filter._id));
      if (!target) return { modifiedCount: 0 };
      for (const [k, v] of Object.entries(update.$set || {})) {
        if (k === 'booster_info.isReady') {
          target.booster_info = target.booster_info || {};
          target.booster_info.isReady = v;
        } else {
          target[k] = v;
        }
      }
      return { modifiedCount: 1 };
    },
  };

  const mockProfileModel: any = {
    find: (filter: any) => ({
      select: () => ({
        lean: async () =>
          profiles.filter((p) =>
            filter.userId?.$in.some((oid: any) => String(oid) === String(p.userId)),
          ),
      }),
    }),
    updateOne: async (filter: any, update: any) => {
      const p = profiles.find((x) => String(x.userId) === String(filter.userId));
      if (!p) return { modifiedCount: 0 };
      p.inactivityWarning = p.inactivityWarning || { status: 'NONE', warnCount: 0 };
      for (const [k, v] of Object.entries(update.$set || {})) {
        if (k.startsWith('inactivityWarning.')) {
          p.inactivityWarning[k.replace('inactivityWarning.', '')] = v;
        }
      }
      if (update.$inc?.['inactivityWarning.warnCount']) {
        p.inactivityWarning.warnCount += update.$inc['inactivityWarning.warnCount'];
      }
      return { modifiedCount: 1 };
    },
  };

  const mockSettingModel: any = {
    findOne: (q: any) => ({
      lean: async () =>
        settingsStore.has(q.key) ? { key: q.key, value: settingsStore.get(q.key) } : null,
    }),
    findOneAndUpdate: async (q: any, update: any) => {
      settingsStore.set(q.key, update.$set.value);
      return { key: q.key, value: update.$set.value };
    },
  };

  const service = new AdminBoosterInactivityService(
    mockUserModel,
    { aggregate: async () => orderAgg } as any,
    mockProfileModel,
    mockSettingModel,
    {
      notifyUser: async (input: any) => {
        notifications.push(input);
        return input;
      },
      notifyUsers: async (ids: string[], payload: any) => {
        adminNotices.push({ ids, payload });
        return [];
      },
    } as any,
    {
      sendBoosterInactivityWarningEmail: async (p: any) => {
        warnEmails.push(p);
        return true;
      },
      sendBoosterTempLockedEmail: async (p: any) => {
        lockEmails.push(p);
        return true;
      },
      sendBoosterUnlockedEmail: async (p: any) => {
        unlockEmails.push(p);
        return true;
      },
    } as any,
    {
      emitForceLogout: (uid: string) => {
        kickedUsers.push(uid);
        return 1;
      },
    } as any,
  );

  // Test 4a: When disabled (default) -> scan MUST do nothing!
  const scanOff: any = await service.runInactivityScan('CRON');
  assert.strictEqual(scanOff.skipped, true);
  assert.strictEqual(warnEmails.length, 0);
  assert.strictEqual(lockEmails.length, 0);
  assert.strictEqual(users[3].isBanned, false);
  console.log('[PASS] 4. Disabled state safely blocks all auto warnings & locks');

  // Test 4b: Admin enables feature (1 tháng / 3 ngày chờ phản hồi / khóa tạm 7 ngày)
  await service.updateConfig({
    enabled: true,
    inactivityUnit: 'MONTHS',
    inactivityValue: 1,
    responseWindowDays: 3,
    autoLockOnNoResponse: true,
    tempLockDurationDays: 7,
    notifyEmail: true,
    notifyInApp: true,
    notifyAdminsOnLock: true,
  });

  const scanOn: any = await service.runInactivityScan('MANUAL');
  assert.strictEqual(scanOn.success, true);
  assert.strictEqual(scanOn.warnedCount, 1, 'Only idOverdue should be newly warned');
  assert.strictEqual(scanOn.lockedCount, 1, 'Only idLockDue should be temp-locked');
  assert.strictEqual(warnEmails.length, 1);
  assert.strictEqual(warnEmails[0].to, 'overdue@leorank.vn');
  assert.strictEqual(profiles[1].inactivityWarning.status, 'WARNED');
  assert.ok(profiles[1].inactivityWarning.responseDeadlineAt);

  // Verify idLockDue is temporarily locked + kicked + emailed + Admin notified
  assert.strictEqual(users[3].isBanned, true);
  assert.strictEqual(users[3].booster_info.isReady, false);
  assert.strictEqual(users[3].active_session_id, null);
  assert.ok(users[3].banned_until instanceof Date);
  assert.strictEqual(profiles[3].inactivityWarning.status, 'TEMP_LOCKED');
  assert.strictEqual(lockEmails.length, 1);
  assert.strictEqual(lockEmails[0].to, 'lockdue@leorank.vn');
  assert.strictEqual(kickedUsers.length, 1);
  assert.strictEqual(kickedUsers[0], String(idLockDue));
  assert.strictEqual(adminNotices.length, 1);
  assert.strictEqual(adminNotices[0].payload.link, '/admin/auto-dispatch?tab=inactivity');

  // Verify idWarnedWaiting was NOT prematurely locked
  assert.strictEqual(users[2].isBanned, false);
  console.log('[PASS] 5. Enabled scan warns OVERDUE (+Email), temp-locks LOCK_DUE (+Kick +Email +Admin), spares WARNED & ACTIVE');

  // Test 4c: Waiting Booster responds -> status clears back to ACTIVE
  await service.acknowledgeWarning(String(idWarnedWaiting), true);
  assert.strictEqual(profiles[2].inactivityWarning.status, 'NONE');
  assert.ok(profiles[2].inactivityWarning.acknowledgedAt);
  const myStatusAfterAck = await service.getMyInactivityStatus(String(idWarnedWaiting));
  assert.strictEqual(myStatusAfterAck.status?.status, 'ACTIVE');
  console.log('[PASS] 6. Booster acknowledge clears pending lock deadline & resets to ACTIVE');

  // Test 4d: Admin unlocks temp-locked Booster -> restores access + sends Unlock Email
  await service.unlockBooster(String(idLockDue));
  assert.strictEqual(users[3].isBanned, false);
  assert.strictEqual(users[3].banned_until, null);
  assert.strictEqual(users[3].booster_info.isReady, true);
  assert.strictEqual(profiles[3].inactivityWarning.status, 'NONE');
  assert.strictEqual(unlockEmails.length, 1);
  assert.strictEqual(unlockEmails[0].to, 'lockdue@leorank.vn');
  console.log('[PASS] 7. Admin unlock restores Booster, resets cycle & sends Unlock Email');

  console.log('=== ALL 7 UPGRADED BOOSTER INACTIVITY & TEMP-LOCK QA SUITES PASSED (0 DEFECTS) ===');
}

run().catch((err) => {
  console.error('QA FAILED:', err);
  process.exit(1);
});

import {
  apiClient,
  asArray,
  asNumber,
  asRecord,
  asString,
} from '@/core/api';
import { normalizeGameCode, type GameCode } from '@/shared/constants/games';
import type {
  BoosterInactivityStatus,
  BoosterServiceEntry,
  BoosterServiceSettingsState,
} from '../types/booster.types';

export function mapBoosterServiceSettings(raw: unknown): BoosterServiceSettingsState {
  const root = asRecord(raw);
  const settings = asRecord(root.settings ?? root.data ?? root);
  const profile = asRecord(root.profile);

  const rawSelectedGames = asArray(settings.selectedGames);
  const selectedGames: GameCode[] = [];
  for (const g of rawSelectedGames) {
    const code = normalizeGameCode(
      typeof g === 'string' ? g : asString(asRecord(g).gameCode)
    );
    if (!selectedGames.includes(code)) selectedGames.push(code);
  }
  if (selectedGames.length === 0) selectedGames.push('LOL');

  const rawCustomServices = asArray(settings.customServices);
  const customServices: BoosterServiceEntry[] = rawCustomServices.map((item, idx) => {
    const rec = asRecord(item);
    return {
      id: asString(rec.id ?? rec._id, `svc-${idx}`),
      gameCode: normalizeGameCode(asString(rec.gameCode, 'LOL')),
      serviceType: asString(rec.serviceType ?? rec.slug, 'RANK_BOOST'),
      slug: asString(rec.slug ?? rec.serviceType, 'rank-boost'),
      name: asString(rec.name, 'Dịch vụ cày thuê'),
      isActive: rec.isActive !== false,
      unitPrice: asNumber(rec.unitPrice ?? rec.basePrice ?? rec.price, 30000),
      depositPercent: asNumber(rec.depositPercent, 100),
      raw: rec,
    };
  });

  const wh = asRecord(settings.workingHours ?? settings.schedule);
  const couponRaw = asRecord(settings.coupon);

  return {
    selectedGames,
    customServices,
    workingHours: {
      start: asString(wh.start ?? wh.startTime, '00:00'),
      end: asString(wh.end ?? wh.endTime, '23:59'),
      note: asString(wh.note ?? settings.scheduleNote, 'Làm Full-time 24/7 (Cả tuần)'),
    },
    coupon: {
      enabled: Boolean(couponRaw.enabled ?? couponRaw.isActive),
      code: asString(couponRaw.code, ''),
      discountPercent: asNumber(couponRaw.discountPercent ?? couponRaw.percent, 5),
    },
    currentRank: asString(profile.currentRank ?? settings.currentRank, ''),
    peakRank: asString(profile.peakRank ?? settings.peakRank, ''),
    rawSettings: settings,
  };
}

export const boosterService = {
  async toggleAvailability(isReady: boolean): Promise<{ isReady: boolean }> {
    const raw = asRecord(await apiClient.patch('/boosters/availability', { isReady }));
    return { isReady: Boolean(raw.isReady ?? isReady) };
  },

  async getInactivityStatus(): Promise<BoosterInactivityStatus> {
    const raw = asRecord(await apiClient.get('/boosters/inactivity-status'));
    const status = asRecord(raw.status ?? raw.data ?? raw);
    const hasWarning = Boolean(
      status.hasWarning ?? status.warningActive ?? status.isWarned
    );
    const isSuspended = Boolean(
      status.isSuspended ?? status.suspended ?? status.temporarilyLocked
    );
    return {
      hasWarning,
      isSuspended,
      daysInactive: asNumber(status.daysInactive, 0),
      daysRemaining: asNumber(status.daysRemaining ?? status.graceDaysRemaining, 0),
      message: asString(
        status.message ?? raw.message,
        isSuspended
          ? 'Tài khoản Booster đang tạm khóa nhận đơn do không hoạt động quá hạn.'
          : 'Bạn lâu ngày chưa nhận đơn mới. Xác nhận hoạt động để tránh bị tạm khóa!'
      ),
    };
  },

  async acknowledgeInactivity(resumeReady = true): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.post('/boosters/inactivity-status/acknowledge', { resumeReady })
    );
    return { message: asString(raw.message, 'Đã xác nhận tiếp tục hoạt động Booster!') };
  },

  async getServiceSettings(): Promise<BoosterServiceSettingsState> {
    const raw = await apiClient.get('/boosters/services');
    return mapBoosterServiceSettings(raw);
  },

  async saveServiceSettings(
    state: BoosterServiceSettingsState
  ): Promise<{ message: string }> {
    const mergedServices = state.customServices.map((s) => ({
      ...s.raw,
      id: s.id,
      gameCode: s.gameCode,
      serviceType: s.serviceType,
      slug: s.slug,
      name: s.name,
      isActive: s.isActive,
      unitPrice: s.unitPrice,
      depositPercent: s.depositPercent,
    }));

    const payload = {
      ...state.rawSettings,
      selectedGames: state.selectedGames,
      customServices: mergedServices,
      workingHours: {
        ...asRecord(state.rawSettings.workingHours),
        start: state.workingHours.start,
        end: state.workingHours.end,
        note: state.workingHours.note,
      },
      scheduleNote: state.workingHours.note,
      coupon: {
        ...asRecord(state.rawSettings.coupon),
        enabled: state.coupon.enabled,
        isActive: state.coupon.enabled,
        code: state.coupon.code.trim().toUpperCase(),
        discountPercent: Math.min(30, Math.max(1, state.coupon.discountPercent)),
      },
    };

    const raw = asRecord(await apiClient.post('/boosters/services', payload));
    return { message: asString(raw.message, 'Đã lưu toàn bộ cấu hình dịch vụ Booster!') };
  },

  async generateCouponCode(): Promise<string> {
    const raw = asRecord(await apiClient.post('/boosters/generate-coupon', {}));
    return asString(raw.code, '');
  },

  async updateRankShowcase(input: {
    currentRank: string;
    peakRank: string;
  }): Promise<{ message: string }> {
    const raw = asRecord(
      await apiClient.put('/user/booster-profile', {
        current_rank: input.currentRank.trim(),
        peak_rank: input.peakRank.trim(),
        highest_rank: input.peakRank.trim(),
      })
    );
    return { message: asString(raw.message, 'Đã cập nhật Rank hiển thị công khai!') };
  },
};

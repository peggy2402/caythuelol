import SystemSetting from '../../../database/schemas/SystemSetting';

const DEFAULT_ESCROW_HOLD_HOURS = 24;

/**
 * Đọc cấu hình "Thời gian tạm giữ tiền (giờ)" (key: WITHDRAWAL_LOCK_HOURS) từ Admin Settings.
 * Fallback về 24 giờ nếu chưa cấu hình.
 */
export async function getEscrowHoldHours(): Promise<number> {
  try {
    const doc = await SystemSetting.findOne({ key: 'WITHDRAWAL_LOCK_HOURS' }).lean<any>();
    const parsed = Number(doc?.value);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  } catch {
    // Fallback an toàn về 24h
  }
  return DEFAULT_ESCROW_HOLD_HOURS;
}

export async function getEscrowHoldMs(): Promise<number> {
  const hours = await getEscrowHoldHours();
  return hours * 60 * 60 * 1000;
}

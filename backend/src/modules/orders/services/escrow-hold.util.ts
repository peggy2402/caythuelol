import type { Connection } from 'mongoose';
import SystemSetting from '../../../database/schemas/SystemSetting';

const DEFAULT_ESCROW_HOLD_HOURS = 24;

/**
 * Đọc cấu hình "Thời gian tạm giữ tiền (giờ)" (key: WITHDRAWAL_LOCK_HOURS) từ Admin Settings
 * trên đúng MongoDB connection đang hoạt động của NestJS.
 */
export async function getEscrowHoldHours(connection?: Connection): Promise<number> {
  try {
    let doc: any = null;
    if (connection?.db) {
      doc = await connection.db
        .collection('systemsettings')
        .findOne({ key: 'WITHDRAWAL_LOCK_HOURS' });
    } else {
      doc = await SystemSetting.findOne({ key: 'WITHDRAWAL_LOCK_HOURS' }).lean<any>();
    }
    const parsed = Number(doc?.value);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return parsed;
    }
  } catch {
    // Fallback an toàn về 24h
  }
  return DEFAULT_ESCROW_HOLD_HOURS;
}

export async function getEscrowHoldMs(connection?: Connection): Promise<number> {
  const hours = await getEscrowHoldHours(connection);
  return hours * 60 * 60 * 1000;
}

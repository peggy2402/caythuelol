import { ClientSession, Model, Types } from 'mongoose';
import { IOrder, OrderStatus } from '../../database/schemas/Order';

export const COACHING_BUFFER_MINUTES = 15;

export interface CoachingBusySlot {
  orderId: string;
  orderCode: string;
  startAt: string;
  endAt: string;
  bufferEndAt: string;
  startLabel: string;
  endLabel: string;
  bufferEndLabel: string;
  hours: number;
  status: string;
  scheduleStatus: string;
}

export interface CoachingConflictResult {
  conflict: CoachingBusySlot;
  message: string;
}

const ACTIVE_COACHING_STATUSES = [
  OrderStatus.PAID,
  OrderStatus.APPROVED,
  OrderStatus.IN_PROGRESS,
];

function formatTimeVn(date: Date): string {
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function formatDateVn(date: Date): string {
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
}

function computeWindow(startAt: Date, hours: number) {
  const safeHours = Math.max(1, Number(hours || 1));
  const startMs = startAt.getTime();
  const endMs = startMs + safeHours * 60 * 60 * 1000;
  const bufferEndMs = endMs + COACHING_BUFFER_MINUTES * 60 * 1000;
  return { startMs, endMs, bufferEndMs, safeHours };
}

/**
 * Kiểm tra xem khung giờ [startAt, startAt + hours + 15p đệm] có trùng với bất kỳ đơn Coaching
 * đang hoạt động nào của Booster hay không (chạy được cả bên trong MongoDB Transaction session).
 */
export async function findCoachingScheduleConflict(params: {
  orderModel: Model<IOrder>;
  boosterId: string | Types.ObjectId;
  startAt: Date;
  hours: number;
  excludeOrderId?: string | Types.ObjectId;
  session?: ClientSession;
}): Promise<CoachingConflictResult | null> {
  const { orderModel, boosterId, startAt, hours, excludeOrderId, session } = params;
  if (!boosterId || Number.isNaN(startAt.getTime())) return null;

  const boosterObjId = Types.ObjectId.isValid(String(boosterId))
    ? new Types.ObjectId(String(boosterId))
    : null;
  if (!boosterObjId) return null;

  const newWin = computeWindow(startAt, hours);

  const filter: Record<string, any> = {
    boosterId: boosterObjId,
    status: { $in: ACTIVE_COACHING_STATUSES },
    $or: [{ serviceType: 'COACHING' }, { 'details.is_coaching': true }],
    'details.scheduled_start_at': { $exists: true, $ne: null },
  };
  if (excludeOrderId && Types.ObjectId.isValid(String(excludeOrderId))) {
    filter._id = { $ne: new Types.ObjectId(String(excludeOrderId)) };
  }

  let query = orderModel
    .find(filter)
    .select('_id orderCode status details.scheduled_start_at details.hours details.steps_count details.schedule_status');
  if (session) {
    query = query.session(session);
  }
  const existingOrders = await query.lean();

  for (const existing of existingOrders) {
    const rawStart = (existing as any)?.details?.scheduled_start_at;
    if (!rawStart) continue;
    const existStart = new Date(rawStart);
    if (Number.isNaN(existStart.getTime())) continue;

    const existHours = Number(
      (existing as any)?.details?.hours || (existing as any)?.details?.steps_count || 1,
    );
    const existWin = computeWindow(existStart, existHours);

    // Hai khoảng [S1, E1+15p] và [S2, E2+15p] trùng nhau khi S1 < E2+15p && E1+15p > S2
    if (newWin.startMs < existWin.bufferEndMs && newWin.bufferEndMs > existWin.startMs) {
      const endDate = new Date(existWin.endMs);
      const bufferEndDate = new Date(existWin.bufferEndMs);
      const startLabel = formatTimeVn(existStart);
      const endLabel = formatTimeVn(endDate);
      const bufferEndLabel = formatTimeVn(bufferEndDate);
      const dateLabel = formatDateVn(existStart);

      const conflict: CoachingBusySlot = {
        orderId: String(existing._id),
        orderCode: (existing as any).orderCode || String(existing._id).slice(-6).toUpperCase(),
        startAt: existStart.toISOString(),
        endAt: endDate.toISOString(),
        bufferEndAt: bufferEndDate.toISOString(),
        startLabel,
        endLabel,
        bufferEndLabel,
        hours: existWin.safeHours,
        status: String(existing.status),
        scheduleStatus: String((existing as any)?.details?.schedule_status || 'PENDING_CONFIRM'),
      };

      const message = `Coach đã có lịch Coaching từ ${startLabel} đến ${endLabel} ngày ${dateLabel} (nghỉ đệm ${COACHING_BUFFER_MINUTES}p tới ${bufferEndLabel}). Vui lòng chọn khung giờ khác hoặc chọn Coach khác!`;
      return { conflict, message };
    }
  }

  return null;
}

/**
 * Lấy danh sách các khung giờ Coaching Coach đã kín trong 1 ngày cụ thể (theo múi giờ GMT+7)
 */
export async function getBoosterCoachingBusySlots(params: {
  orderModel: Model<IOrder>;
  boosterId: string;
  dateStr?: string; // YYYY-MM-DD (GMT+7)
}): Promise<CoachingBusySlot[]> {
  const { orderModel, boosterId, dateStr } = params;
  if (!boosterId || !Types.ObjectId.isValid(boosterId)) return [];

  const targetDateStr =
    dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())
      ? dateStr.trim()
      : new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });

  const dayStartMs = new Date(`${targetDateStr}T00:00:00+07:00`).getTime();
  const dayEndMs = new Date(`${targetDateStr}T23:59:59+07:00`).getTime();
  if (Number.isNaN(dayStartMs) || Number.isNaN(dayEndMs)) return [];

  const orders = await orderModel
    .find({
      boosterId: new Types.ObjectId(boosterId),
      status: { $in: ACTIVE_COACHING_STATUSES },
      $or: [{ serviceType: 'COACHING' }, { 'details.is_coaching': true }],
      'details.scheduled_start_at': { $exists: true, $ne: null },
    })
    .select('_id orderCode status details.scheduled_start_at details.hours details.steps_count details.schedule_status')
    .lean();

  const nowMs = Date.now();
  const slots: CoachingBusySlot[] = [];
  for (const o of orders) {
    const rawStart = (o as any)?.details?.scheduled_start_at;
    if (!rawStart) continue;
    const existStart = new Date(rawStart);
    if (Number.isNaN(existStart.getTime())) continue;

    const existHours = Number((o as any)?.details?.hours || (o as any)?.details?.steps_count || 1);
    const win = computeWindow(existStart, existHours);

    // Bỏ qua các khung giờ đã kết thúc trong quá khứ (kể cả khi đơn cũ chưa bấm Hoàn thành)
    if (win.bufferEndMs <= nowMs) continue;

    // Hiển thị các buổi có phần thời gian nằm trong ngày đang xem
    if (win.startMs <= dayEndMs && win.bufferEndMs >= dayStartMs) {
      const endDate = new Date(win.endMs);
      const bufferEndDate = new Date(win.bufferEndMs);
      // Nếu buổi bắt đầu từ ngày hôm trước vắt qua nửa đêm -> hiển thị từ 00:00 của ngày đang xem để không gây hiểu nhầm sang tối hôm nay
      const displayStartDate = win.startMs < dayStartMs ? new Date(dayStartMs) : existStart;
      const displayBufferEndDate =
        win.bufferEndMs > dayEndMs ? new Date(dayEndMs) : bufferEndDate;
      slots.push({
        orderId: String(o._id),
        orderCode: (o as any).orderCode || String(o._id).slice(-6).toUpperCase(),
        startAt: existStart.toISOString(),
        endAt: endDate.toISOString(),
        bufferEndAt: bufferEndDate.toISOString(),
        startLabel: formatTimeVn(displayStartDate),
        endLabel: formatTimeVn(endDate),
        bufferEndLabel: formatTimeVn(displayBufferEndDate),
        hours: win.safeHours,
        status: String(o.status),
        scheduleStatus: String((o as any)?.details?.schedule_status || 'PENDING_CONFIRM'),
      });
    }
  }

  slots.sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  return slots;
}

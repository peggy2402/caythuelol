import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, ClientSession } from 'mongoose';
import * as crypto from 'crypto';

import { ISystemSetting } from '../database/schemas/SystemSetting';
import { IUser } from '../database/schemas/User';
import { IVoucher, VoucherStatus, VoucherType } from '../database/schemas/Voucher';
import { ITransaction, TransactionStatus, TransactionType } from '../database/schemas/Transaction';

export interface PlatformEventConfig {
  id: string;
  title: string;
  tag?: string;
  type: 'CASHBACK' | 'LEADERBOARD' | 'DISCOUNT' | 'GIFTCODE' | string;
  status: 'ACTIVE' | 'UPCOMING' | 'ENDED' | string;
  badge?: string;
  discountHighlight?: string;
  budgetTotal: number;
  budgetSpent: number;
  startDate?: string;
  endDate?: string;
  timeRange?: string;
  bannerUrl?: string;
  bannerImage?: string;
  description: string;
  rules?: string;
  ctaText?: string;
  ctaLink?: string;
  accentColor?: string;
  bgGradient?: string;
  isFeatured?: boolean;
  // Thông số ưu đãi tùy chọn (có thể mở rộng trong Admin)
  maxSlots?: number; // 0 hoặc không đặt = Không giới hạn slot tham gia
  discountPercent?: number;
  cashbackPercent?: number;
  maxCashback?: number;
  minDeposit?: number;
  rewardAmount?: number;
  minOrderAmount?: number;
  startHour?: number;
  endHour?: number;
  weekendOnly?: boolean;
  // Trường tính toán động trả về cho UI
  joinedCount?: number;
  slotsRemaining?: number | null;
  isSlotsFull?: boolean;
  budgetRemaining?: number;
  isBudgetExhausted?: boolean;
}

export const PLATFORM_EVENTS_SETTING_KEY = 'PLATFORM_EVENTS_CONFIG';

export const DEFAULT_PLATFORM_EVENTS: PlatformEventConfig[] = [
  {
    id: 'aic-golden-hour',
    title: 'Giờ Vàng Cày Thuê - Giảm 15% Toàn Sàn',
    tag: 'AIC 2026 • SIÊU SỰ KIỆN',
    type: 'DISCOUNT',
    status: 'ACTIVE',
    badge: 'GIỜ VÀNG 19:00 - 23:00',
    discountHighlight: 'GIẢM 15% TRỰC TIẾP',
    budgetTotal: 8000000,
    budgetSpent: 6200000,
    startDate: '2026-11-25',
    endDate: '2026-12-30',
    timeRange: '27.11 - 30.12.2026',
    bannerUrl:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
    description:
      'Vào khung giờ vàng mỗi tối từ 19:00 đến 23:00, toàn bộ đơn hàng đặt cày thuê trên sàn được Admin trợ giá trực tiếp 15% trích từ Quỹ phát triển LeoRank.',
    rules:
      'Hệ thống tự động trừ trực tiếp 15% vào tổng tiền khi bạn đặt đơn trong khung giờ vàng (19:00 - 23:00). Áp dụng song song với giảm giá VIP Pass.',
    ctaText: 'ĐẶT ĐƠN GIẢM 15% NGAY',
    ctaLink: '/services',
    accentColor: 'cyan',
    bgGradient: 'from-blue-900/40 via-cyan-900/30 to-purple-950/60',
    discountPercent: 15,
    startHour: 19,
    endHour: 23,
  },
  {
    id: 'top-challenger',
    title: 'Đua Top Thách Đấu - Nhận Thưởng Tiền Mặt',
    tag: 'ESPORTS LEAGUE • GIẢI ĐẤU',
    type: 'LEADERBOARD',
    status: 'ACTIVE',
    badge: 'TỔNG THƯỞNG 10 TRIỆU ĐỒNG',
    discountHighlight: 'TOP 1 NHẬN 5.000.000Đ',
    budgetTotal: 10000000,
    budgetSpent: 4500000,
    startDate: '2026-11-20',
    endDate: '2026-12-31',
    timeRange: '01.12 - 31.12.2026',
    bannerUrl:
      'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
    description:
      'Chương trình đua top thành tích quy mô toàn sàn. Khách hàng có chuỗi thắng cao nhất và Booster hoàn thành nhiều đơn nhất sẽ nhận thưởng tiền mặt.',
    rules:
      'Top 1 nhận 5M, Top 2 nhận 3M, Top 3-5 nhận 1M. Tiền thưởng được cộng trực tiếp vào ví LeoRank và cho phép rút về ngân hàng.',
    ctaText: 'XEM BẢNG XẾP HẠNG',
    ctaLink: '/vip',
    accentColor: 'amber',
    bgGradient: 'from-amber-950/50 via-yellow-950/30 to-zinc-950/70',
  },
  {
    id: 'newbie-gift',
    title: 'Quà Tân Thủ - Tặng 50.000đ Cho Đơn Đầu Tiên',
    tag: 'CHÀO BẠN MỚI • TÂN THỦ',
    type: 'GIFTCODE',
    status: 'ACTIVE',
    badge: 'TẶNG VOUCHER 50.000Đ',
    discountHighlight: 'VOUCHER TRỢ GIÁ 50K',
    budgetTotal: 5000000,
    budgetSpent: 2150000,
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    timeRange: 'DÀI HẠN • TOÀN SÀN',
    bannerUrl:
      'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
    description:
      'Khách hàng mới tạo tài khoản và hoàn tất nạp ví lần đầu sẽ được hệ thống tự động gửi tặng mã giảm giá trị giá 50.000đ vào kho voucher.',
    rules:
      'Mỗi tài khoản và số điện thoại được nhận ưu đãi 1 lần. Áp dụng cho mọi dịch vụ cày rank có giá trị từ 100.000đ trở lên.',
    ctaText: 'NHẬN 50.000Đ NGAY',
    ctaLink: '/services',
    accentColor: 'purple',
    bgGradient: 'from-purple-950/50 via-fuchsia-950/30 to-zinc-950/70',
    rewardAmount: 50000,
    minOrderAmount: 100000,
  },
  {
    id: 'cashback-deposit',
    title: 'Siêu Hoàn Tiền 10% Nạp Ví Qua Chuyển Khoản',
    tag: 'TRI ÂN KHÁCH HÀNG • HOÀN TIỀN',
    type: 'CASHBACK',
    status: 'ACTIVE',
    badge: 'TẶNG 10% VÀO SỐ DƯ VÍ',
    discountHighlight: 'CỘNG THÊM 10% VÍ',
    budgetTotal: 12000000,
    budgetSpent: 0,
    startDate: '2026-12-10',
    endDate: '2026-12-31',
    timeRange: 'ÁP DỤNG THỨ 6, 7 & CN',
    bannerUrl:
      'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
    description:
      'Chương trình tri ân cuối năm: Khách nạp ví từ 500.000đ qua VietQR được hoàn trực tiếp 10% vào ví LeoRank.',
    rules:
      'Tối đa hoàn 200.000đ/giao dịch. Tiền thưởng được sử dụng để thanh toán toàn bộ dịch vụ cày rank trên nền tảng.',
    ctaText: 'NẠP VÍ NHẬN 10% NGAY',
    ctaLink: '/wallet',
    accentColor: 'emerald',
    bgGradient: 'from-emerald-950/50 via-teal-950/30 to-zinc-950/70',
    cashbackPercent: 10,
    maxCashback: 200000,
    minDeposit: 500000,
    weekendOnly: true,
  },
];

@Injectable()
export class EventBudgetService {
  private readonly logger = new Logger(EventBudgetService.name);

  constructor(
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Voucher') private voucherModel: Model<IVoucher>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
  ) {}

  /** Lấy giờ và thứ hiện tại theo múi giờ Việt Nam (UTC+7) */
  private getVietnamNow() {
    const nowUtc = new Date();
    const vnMs = nowUtc.getTime() + 7 * 60 * 60 * 1000;
    const vnDate = new Date(vnMs);
    return {
      hour: vnDate.getUTCHours(),
      dayOfWeek: vnDate.getUTCDay(), // 0 = CN, 5 = Thứ 6, 6 = Thứ 7
    };
  }

  /** Đọc danh sách sự kiện chuẩn từ MongoDB (hoặc seed mặc định) */
  async getEventsRaw(session?: ClientSession): Promise<PlatformEventConfig[]> {
    const query = this.settingModel.findOne({ key: PLATFORM_EVENTS_SETTING_KEY });
    if (session) query.session(session);
    const setting = await query.lean();

    let events: any = setting?.value;
    if (typeof events === 'string') {
      try {
        events = JSON.parse(events);
      } catch {
        events = null;
      }
    }

    if (!setting || !Array.isArray(events)) {
      return DEFAULT_PLATFORM_EVENTS.map((e) => ({ ...e }));
    }

    return events.map((e: any) => ({
      ...e,
      budgetTotal: Math.max(0, Number(e?.budgetTotal) || 0),
      budgetSpent: Math.max(0, Number(e?.budgetSpent) || 0),
      maxSlots: Math.max(0, Math.floor(Number(e?.maxSlots) || 0)),
    }));
  }

  /** Đếm số lượng người dùng thực tế đã tham gia từng sự kiện từ User.listEventJoined */
  async getParticipantCountsMap(): Promise<Map<string, number>> {
    const map = new Map<string, number>();
    try {
      const agg = await this.userModel.aggregate([
        { $match: { listEventJoined: { $exists: true, $ne: [] } } },
        { $unwind: '$listEventJoined' },
        { $group: { _id: '$listEventJoined', count: { $sum: 1 } } },
      ]);
      for (const row of agg) {
        if (row?._id) {
          map.set(String(row._id), Number(row.count) || 0);
        }
      }
    } catch (err: any) {
      this.logger.warn(`Failed to aggregate event participant counts: ${err?.message}`);
    }
    return map;
  }

  /** Gắn chỉ số ngân sách còn lại, trạng thái hết ngân sách & số người tham gia thực tế */
  async getEnrichedEvents(onlyActive = false): Promise<PlatformEventConfig[]> {
    const [events, countsMap] = await Promise.all([
      this.getEventsRaw(),
      this.getParticipantCountsMap(),
    ]);

    const enriched = events.map((evt) => {
      const budgetTotal = Math.max(0, Number(evt.budgetTotal) || 0);
      const budgetSpent = Math.max(0, Number(evt.budgetSpent) || 0);
      const budgetRemaining = Math.max(0, budgetTotal - budgetSpent);
      const isBudgetExhausted = budgetTotal > 0 && budgetRemaining <= 0;
      const joinedCount = countsMap.get(evt.id) || 0;
      const maxSlots = Math.max(0, Math.floor(Number(evt.maxSlots) || 0));
      const slotsRemaining = maxSlots > 0 ? Math.max(0, maxSlots - joinedCount) : null;
      const isSlotsFull = maxSlots > 0 && joinedCount >= maxSlots;

      return {
        ...evt,
        budgetTotal,
        budgetSpent,
        budgetRemaining,
        isBudgetExhausted,
        joinedCount,
        maxSlots,
        slotsRemaining,
        isSlotsFull,
      };
    });

    return onlyActive ? enriched.filter((e) => e.status === 'ACTIVE') : enriched;
  }

  /**
   * Kiểm tra sự kiện có hợp lệ, còn ngân sách hệ thống và còn slot tham gia hay không
   */
  async validateEventForJoin(eventId: string): Promise<{
    event: PlatformEventConfig;
    budgetRemaining: number;
    slotsRemaining: number | null;
  }> {
    const [events, countsMap] = await Promise.all([
      this.getEventsRaw(),
      this.getParticipantCountsMap(),
    ]);
    const evt = events.find((e) => e.id === eventId);

    if (!evt) {
      throw new BadRequestException('Sự kiện không tồn tại hoặc đã bị gỡ bỏ.');
    }

    if (evt.status !== 'ACTIVE') {
      throw new BadRequestException('Sự kiện hiện chưa mở hoặc đã kết thúc.');
    }

    const budgetTotal = Math.max(0, Number(evt.budgetTotal) || 0);
    const budgetSpent = Math.max(0, Number(evt.budgetSpent) || 0);
    const budgetRemaining = Math.max(0, budgetTotal - budgetSpent);

    if (budgetTotal > 0 && budgetRemaining <= 0) {
      throw new BadRequestException(
        `Sự kiện "${evt.title}" đã hết ngân sách tài trợ từ hệ thống!`,
      );
    }

    const joinedCount = countsMap.get(evt.id) || 0;
    const maxSlots = Math.max(0, Math.floor(Number(evt.maxSlots) || 0));
    const slotsRemaining = maxSlots > 0 ? Math.max(0, maxSlots - joinedCount) : null;

    if (maxSlots > 0 && joinedCount >= maxSlots) {
      throw new BadRequestException(
        `Sự kiện "${evt.title}" đã đủ ${maxSlots.toLocaleString('vi-VN')} slot tham gia tối đa!`,
      );
    }

    return { event: evt, budgetRemaining, slotsRemaining };
  }

  /**
   * Trích ngân sách thực tế của 1 sự kiện trong PLATFORM_EVENTS_CONFIG (tăng budgetSpent)
   * Đảm bảo không bao giờ chi vượt quá budgetTotal.
   */
  async deductEventBudget(
    eventId: string,
    requestedAmount: number,
    session?: ClientSession,
  ): Promise<{
    deducted: number;
    remainingAfter: number;
    eventTitle?: string;
  }> {
    const amount = Math.round(Number(requestedAmount) || 0);
    if (!eventId || amount <= 0) {
      return { deducted: 0, remainingAfter: 0 };
    }

    const events = await this.getEventsRaw(session);
    const idx = events.findIndex((e) => e.id === eventId);
    if (idx === -1) {
      return { deducted: 0, remainingAfter: 0 };
    }

    const evt = events[idx];
    if (evt.status !== 'ACTIVE') {
      return { deducted: 0, remainingAfter: 0, eventTitle: evt.title };
    }

    const budgetTotal = Math.max(0, Number(evt.budgetTotal) || 0);
    const budgetSpent = Math.max(0, Number(evt.budgetSpent) || 0);
    const remaining = budgetTotal > 0 ? Math.max(0, budgetTotal - budgetSpent) : amount;

    const deducted = Math.min(amount, remaining);
    if (deducted <= 0) {
      return { deducted: 0, remainingAfter: 0, eventTitle: evt.title };
    }

    events[idx] = {
      ...evt,
      budgetSpent: budgetSpent + deducted,
    };

    const remainingAfter =
      budgetTotal > 0 ? Math.max(0, budgetTotal - events[idx].budgetSpent) : 0;

    await this.settingModel.findOneAndUpdate(
      { key: PLATFORM_EVENTS_SETTING_KEY },
      {
        $set: {
          value: events,
          description:
            'Danh sách các chương trình khuyến mãi & sự kiện kích cầu do Admin quản lý',
        },
      },
      { upsert: true, new: true, session },
    );

    this.logger.log(
      `[EventBudget] Deducted ${deducted.toLocaleString('vi-VN')} VND from event "${evt.id}" (Remaining: ${remainingAfter.toLocaleString('vi-VN')} VND)`,
    );

    return {
      deducted,
      remainingAfter,
      eventTitle: evt.title,
    };
  }

  /**
   * Trích ngân sách sự kiện khi phát sinh ĐƠN HÀNG THẬT:
   * 1. Nếu khách dùng Voucher sự kiện (rewardId bắt đầu bằng EVENT_) -> trừ ngân sách của sự kiện cấp voucher đó.
   * 2. Nếu khách đã tham gia sự kiện DISCOUNT đang chạy (VD: Giờ Vàng 19:00-23:00 giảm 15%) và còn ngân sách ->
   *    tự động tính mức trợ giá & trích từ ngân sách sự kiện hệ thống (không trừ vào thu nhập Booster).
   */
  async applyOrderEventBenefits(params: {
    userId: string;
    listEventJoined: string[];
    listedPrice: number;
    couponCode?: string;
    existingCouponDiscount?: number;
    session?: ClientSession;
  }): Promise<{
    eventDiscountAmount: number;
    eventId?: string;
    eventTitle?: string;
    voucherEventDeducted: number;
  }> {
    const {
      userId,
      listEventJoined,
      listedPrice,
      couponCode,
      existingCouponDiscount = 0,
      session,
    } = params;

    let voucherEventDeducted = 0;

    // 1. Nếu đơn hàng dùng Voucher được cấp từ Sự kiện (rewardId = EVENT_<eventId>) -> trừ ngân sách sự kiện
    if (couponCode && existingCouponDiscount > 0) {
      const normalizedCode = couponCode.trim().toUpperCase();
      const vQuery = this.voucherModel.findOne({
        userId: new Types.ObjectId(userId),
        code: normalizedCode,
      });
      if (session) vQuery.session(session);
      const voucher = await vQuery.lean();

      if (voucher?.rewardId && String(voucher.rewardId).startsWith('EVENT_')) {
        const sourceEventId = String(voucher.rewardId).replace(/^EVENT_/, '');
        const res = await this.deductEventBudget(
          sourceEventId,
          existingCouponDiscount,
          session,
        );
        voucherEventDeducted = res.deducted;
      }
    }

    // 2. Kiểm tra sự kiện DISCOUNT người dùng đã tham gia (listEventJoined)
    if (!Array.isArray(listEventJoined) || listEventJoined.length === 0 || listedPrice <= 0) {
      return { eventDiscountAmount: 0, voucherEventDeducted };
    }

    const events = await this.getEventsRaw(session);
    const { hour: vnHour } = this.getVietnamNow();

    for (const evt of events) {
      if (evt.status !== 'ACTIVE' || evt.type !== 'DISCOUNT') continue;
      if (!listEventJoined.includes(evt.id)) continue;

      const budgetTotal = Math.max(0, Number(evt.budgetTotal) || 0);
      const budgetSpent = Math.max(0, Number(evt.budgetSpent) || 0);
      const remaining = budgetTotal > 0 ? Math.max(0, budgetTotal - budgetSpent) : listedPrice;
      if (budgetTotal > 0 && remaining <= 0) continue;

      // Kiểm tra khung giờ vàng (mặc định 19:00 - 23:00 cho aic-golden-hour hoặc nếu có cấu hình startHour/endHour)
      const startHour =
        typeof evt.startHour === 'number'
          ? evt.startHour
          : evt.id === 'aic-golden-hour'
            ? 19
            : undefined;
      const endHour =
        typeof evt.endHour === 'number'
          ? evt.endHour
          : evt.id === 'aic-golden-hour'
            ? 23
            : undefined;

      if (startHour !== undefined && endHour !== undefined) {
        if (vnHour < startHour || vnHour >= endHour) {
          continue;
        }
      }

      // Parse % giảm giá từ cấu hình hoặc tiêu đề/highlight (mặc định 15% cho Giờ Vàng)
      let percent = typeof evt.discountPercent === 'number' ? evt.discountPercent : 0;
      if (percent <= 0) {
        const match = `${evt.discountHighlight || ''} ${evt.title || ''}`.match(/(\d+)\s*%/);
        if (match) percent = Number(match[1]);
      }
      if (percent <= 0 || percent > 50) continue;

      const rawDiscount = Math.round((listedPrice * percent) / 100);
      const cappedDiscount = Math.min(rawDiscount, remaining, Math.max(0, listedPrice - existingCouponDiscount));
      if (cappedDiscount <= 0) continue;

      const deductRes = await this.deductEventBudget(evt.id, cappedDiscount, session);
      if (deductRes.deducted > 0) {
        return {
          eventDiscountAmount: deductRes.deducted,
          eventId: evt.id,
          eventTitle: evt.title,
          voucherEventDeducted,
        };
      }
    }

    return { eventDiscountAmount: 0, voucherEventDeducted };
  }

  /**
   * Trích ngân sách sự kiện khi phát sinh GIAO DỊCH NẠP VÍ THẬT (SePay Webhook thành công):
   * 1. Sự kiện CASHBACK (VD: Siêu Hoàn Tiền 10% nạp từ 500k, tối đa 200k):
   *    - Trích ngân sách sự kiện, cộng trực tiếp tiền hoàn vào ví người dùng & ghi sổ Transaction.
   * 2. Sự kiện GIFTCODE (VD: Quà Tân Thủ 50k cho nạp lần đầu):
   *    - Cấp Voucher 50k vào kho voucher (khi khách áp voucher đặt đơn, ngân sách sẽ tự động trừ).
   */
  async applyDepositEventBenefits(params: {
    userId: string;
    depositAmount: number;
    depositTxId?: string;
  }): Promise<{
    cashbackCredited: number;
    newBalance?: number;
    cashbackEventTitle?: string;
    voucherIssuedCode?: string;
    voucherEventTitle?: string;
  }> {
    const { userId, depositAmount, depositTxId } = params;
    if (!userId || depositAmount <= 0) {
      return { cashbackCredited: 0 };
    }

    const user = await this.userModel
      .findById(userId)
      .select('username wallet_balance listEventJoined');
    if (!user) return { cashbackCredited: 0 };

    const joinedIds: string[] = Array.isArray((user as any).listEventJoined)
      ? (user as any).listEventJoined
      : [];
    if (joinedIds.length === 0) return { cashbackCredited: 0 };

    const events = await this.getEventsRaw();
    const { dayOfWeek } = this.getVietnamNow();

    let cashbackCredited = 0;
    let newBalance: number | undefined;
    let cashbackEventTitle: string | undefined;
    let voucherIssuedCode: string | undefined;
    let voucherEventTitle: string | undefined;

    for (const evt of events) {
      if (evt.status !== 'ACTIVE' || !joinedIds.includes(evt.id)) continue;

      const budgetTotal = Math.max(0, Number(evt.budgetTotal) || 0);
      const budgetSpent = Math.max(0, Number(evt.budgetSpent) || 0);
      const remaining = budgetTotal > 0 ? Math.max(0, budgetTotal - budgetSpent) : Number.MAX_SAFE_INTEGER;
      if (budgetTotal > 0 && remaining <= 0) continue;

      // 1. Hoàn tiền nạp ví (CASHBACK)
      if (evt.type === 'CASHBACK' && cashbackCredited === 0) {
        const minDeposit =
          typeof evt.minDeposit === 'number'
            ? evt.minDeposit
            : evt.id === 'cashback-deposit'
              ? 500000
              : 100000;
        const weekendOnly =
          evt.weekendOnly !== undefined
            ? evt.weekendOnly
            : evt.id === 'cashback-deposit';

        if (depositAmount < minDeposit) continue;
        if (weekendOnly && ![0, 5, 6].includes(dayOfWeek)) continue;

        let percent = typeof evt.cashbackPercent === 'number' ? evt.cashbackPercent : 0;
        if (percent <= 0) {
          const match = `${evt.discountHighlight || ''} ${evt.title || ''}`.match(/(\d+)\s*%/);
          percent = match ? Number(match[1]) : 10;
        }
        const maxCashback =
          typeof evt.maxCashback === 'number' ? evt.maxCashback : 200000;

        const rawCashback = Math.min(
          Math.round((depositAmount * percent) / 100),
          maxCashback,
          remaining,
        );
        if (rawCashback <= 0) continue;

        const deductRes = await this.deductEventBudget(evt.id, rawCashback);
        if (deductRes.deducted > 0) {
          const updatedUser = await this.userModel.findByIdAndUpdate(
            user._id,
            { $inc: { wallet_balance: deductRes.deducted } },
            { new: true },
          );
          if (updatedUser) {
            cashbackCredited = deductRes.deducted;
            newBalance = updatedUser.wallet_balance;
            cashbackEventTitle = evt.title;

            await this.transactionModel.create({
              userId: user._id,
              type: TransactionType.DEPOSIT,
              amount: deductRes.deducted,
              status: TransactionStatus.SUCCESS,
              balanceAfter: updatedUser.wallet_balance,
              description: `Hoàn tiền sự kiện "${evt.title}" (+${deductRes.deducted.toLocaleString('vi-VN')} đ trích từ ngân sách hệ thống)`,
              metadata: {
                isEventReward: true,
                eventId: evt.id,
                fundingSource: 'PLATFORM_EVENT_BUDGET',
                sourceDepositTxId: depositTxId,
                sourceDepositAmount: depositAmount,
              },
            });
          }
        }
      }

      // 2. Quà tân thủ / Voucher (GIFTCODE) khi hoàn tất nạp ví đầu tiên
      if (evt.type === 'GIFTCODE' && !voucherIssuedCode) {
        const rewardId = `EVENT_${evt.id}`;
        const alreadyHasVoucher = await this.voucherModel.exists({
          userId: user._id,
          rewardId,
        });
        if (alreadyHasVoucher) continue;

        const rewardAmount =
          typeof evt.rewardAmount === 'number' ? evt.rewardAmount : 50000;
        const minOrderAmount =
          typeof evt.minOrderAmount === 'number' ? evt.minOrderAmount : 100000;

        if (budgetTotal > 0 && remaining < rewardAmount) continue;

        // Kiểm tra nạp lần đầu (tính các giao dịch DEPOSIT thật, không tính tiền thưởng sự kiện)
        const realDepositCount = await this.transactionModel.countDocuments({
          userId: user._id,
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.SUCCESS,
          'metadata.isEventReward': { $ne: true },
        });
        if (realDepositCount > 1) continue;

        const code = `LRV-EVT-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

        await this.voucherModel.create({
          userId: user._id,
          code,
          rewardId,
          title: evt.title,
          type: VoucherType.FIXED,
          value: rewardAmount,
          minOrderAmount,
          pointsCost: 0,
          status: VoucherStatus.ACTIVE,
          expiresAt,
        });

        voucherIssuedCode = code;
        voucherEventTitle = evt.title;
        this.logger.log(
          `[EventBudget] Issued newbie event voucher ${code} (${rewardAmount} VND) to ${user.username} for event "${evt.id}"`,
        );
      }
    }

    return {
      cashbackCredited,
      newBalance,
      cashbackEventTitle,
      voucherIssuedCode,
      voucherEventTitle,
    };
  }
}

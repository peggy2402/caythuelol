import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types, ClientSession } from 'mongoose';
import * as crypto from 'crypto';

import { ISystemSetting } from '../database/schemas/SystemSetting';
import { IUser } from '../database/schemas/User';
import { IOrder, OrderStatus } from '../database/schemas/Order';
import { IVoucher, VoucherStatus, VoucherType } from '../database/schemas/Voucher';
import { ITransaction, TransactionStatus, TransactionType } from '../database/schemas/Transaction';

export interface EventBudgetBreakdown {
  /** Tổng tiền trợ giá trực tiếp trên đơn hàng hợp lệ (không bị hủy/hoàn) */
  orderDiscountSpent: number;
  /** Tổng tiền voucher sự kiện đã được sử dụng trên đơn hàng hợp lệ */
  voucherSpent: number;
  /** Tổng tiền hoàn ví / thưởng tiền mặt đã giải ngân (EVENT_REWARD) */
  cashRewardSpent: number;
  /** Số tiền đã tự động hoàn lại vào ngân sách do đơn hàng bị hủy/hoàn tiền */
  reclaimedFromCancelled: number;
  /** Giá trị voucher sự kiện đã phát cho khách nhưng chưa sử dụng (cam kết dự phòng, chưa tính vào thực chi) */
  pendingVoucherCommitted: number;
  /** Số lượt đơn hàng / giao dịch phát sinh giải ngân thực tế */
  disbursementCount: number;
}

export interface PlatformEventConfig {
  id: string;
  title: string;
  tag?: string;
  type: 'CASHBACK' | 'LEADERBOARD' | 'DISCOUNT' | 'GIFTCODE' | string;
  status: 'ACTIVE' | 'UPCOMING' | 'ENDED' | string;
  badge?: string;
  discountHighlight?: string;
  budgetTotal: number;
  /** LUÔN được tính tự động từ sổ cái Order + Transaction (không cho sửa tay) */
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
  // Thông số ưu đãi tùy chọn
  maxSlots?: number; // 0 = Không giới hạn slot tham gia
  discountPercent?: number;
  cashbackPercent?: number;
  maxCashback?: number;
  minDeposit?: number;
  rewardAmount?: number;
  minOrderAmount?: number;
  startHour?: number;
  endHour?: number;
  weekendOnly?: boolean;
  // Chỉ số tài chính & tham gia tính toán tự động từ DB
  joinedCount?: number;
  slotsRemaining?: number | null;
  isSlotsFull?: boolean;
  budgetRemaining?: number;
  isBudgetExhausted?: boolean;
  budgetBreakdown?: EventBudgetBreakdown;
}

export const PLATFORM_EVENTS_SETTING_KEY = 'PLATFORM_EVENTS_CONFIG';

export const EMPTY_BUDGET_BREAKDOWN: EventBudgetBreakdown = {
  orderDiscountSpent: 0,
  voucherSpent: 0,
  cashRewardSpent: 0,
  reclaimedFromCancelled: 0,
  pendingVoucherCommitted: 0,
  disbursementCount: 0,
};

/**
 * Hàm tính toán thuần túy (pure accounting function) phục vụ cả runtime & kiểm thử kế toán:
 * - Đảm bảo mọi giá trị là số nguyên VND không âm.
 * - budgetSpent = orderDiscountSpent + voucherSpent + cashRewardSpent (không sai lệch 1đ).
 * - budgetRemaining = max(0, budgetTotal - budgetSpent) khi budgetTotal > 0.
 * - isBudgetExhausted = budgetTotal > 0 && budgetSpent >= budgetTotal.
 */
export function computeEventFinancialSummary(params: {
  budgetTotal: number;
  breakdown?: Partial<EventBudgetBreakdown>;
  joinedCount?: number;
  maxSlots?: number;
}) {
  const budgetTotal = Math.max(0, Math.round(Number(params.budgetTotal) || 0));
  const orderDiscountSpent = Math.max(
    0,
    Math.round(Number(params.breakdown?.orderDiscountSpent) || 0),
  );
  const voucherSpent = Math.max(0, Math.round(Number(params.breakdown?.voucherSpent) || 0));
  const cashRewardSpent = Math.max(0, Math.round(Number(params.breakdown?.cashRewardSpent) || 0));
  const reclaimedFromCancelled = Math.max(
    0,
    Math.round(Number(params.breakdown?.reclaimedFromCancelled) || 0),
  );
  const pendingVoucherCommitted = Math.max(
    0,
    Math.round(Number(params.breakdown?.pendingVoucherCommitted) || 0),
  );
  const disbursementCount = Math.max(
    0,
    Math.floor(Number(params.breakdown?.disbursementCount) || 0),
  );

  const budgetSpent = orderDiscountSpent + voucherSpent + cashRewardSpent;
  const budgetRemaining = budgetTotal > 0 ? Math.max(0, budgetTotal - budgetSpent) : 0;
  const isBudgetExhausted = budgetTotal > 0 && budgetSpent >= budgetTotal;

  const joinedCount = Math.max(0, Math.floor(Number(params.joinedCount) || 0));
  const maxSlots = Math.max(0, Math.floor(Number(params.maxSlots) || 0));
  const slotsRemaining = maxSlots > 0 ? Math.max(0, maxSlots - joinedCount) : null;
  const isSlotsFull = maxSlots > 0 && joinedCount >= maxSlots;

  return {
    budgetTotal,
    budgetSpent,
    budgetRemaining,
    isBudgetExhausted,
    joinedCount,
    maxSlots,
    slotsRemaining,
    isSlotsFull,
    budgetBreakdown: {
      orderDiscountSpent,
      voucherSpent,
      cashRewardSpent,
      reclaimedFromCancelled,
      pendingVoucherCommitted,
      disbursementCount,
    },
  };
}

/**
 * Hàm tính chiết khấu/hoàn tiền chuẩn kế toán (không bao giờ vượt ngân sách còn lại hoặc giá trị đơn).
 */
export function calculateCappedEventSubsidy(params: {
  baseAmount: number;
  percent: number;
  budgetTotal: number;
  currentBudgetSpent: number;
  maxPerTransaction?: number;
  maxAllowedAmount?: number;
}): number {
  const base = Math.max(0, Math.round(Number(params.baseAmount) || 0));
  const pct = Number(params.percent) || 0;
  if (base <= 0 || pct <= 0 || pct > 100) return 0;

  const budgetTotal = Math.max(0, Math.round(Number(params.budgetTotal) || 0));
  const currentSpent = Math.max(0, Math.round(Number(params.currentBudgetSpent) || 0));
  const remaining =
    budgetTotal > 0 ? Math.max(0, budgetTotal - currentSpent) : Number.MAX_SAFE_INTEGER;
  if (budgetTotal > 0 && remaining <= 0) return 0;

  let calculated = Math.round((base * pct) / 100);
  if (typeof params.maxPerTransaction === 'number' && params.maxPerTransaction > 0) {
    calculated = Math.min(calculated, Math.round(params.maxPerTransaction));
  }
  if (typeof params.maxAllowedAmount === 'number') {
    calculated = Math.min(calculated, Math.max(0, Math.round(params.maxAllowedAmount)));
  }
  calculated = Math.min(calculated, remaining);

  return Math.max(0, Math.round(calculated));
}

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
    budgetSpent: 0,
    maxSlots: 0,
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
    budgetSpent: 0,
    maxSlots: 0,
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
    budgetSpent: 0,
    maxSlots: 0,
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
    maxSlots: 0,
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
    @InjectModel('Order') private orderModel: Model<IOrder>,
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

  /** Đọc cấu hình danh mục sự kiện từ MongoDB (không dùng số budgetSpent lưu tĩnh) */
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
      budgetTotal: Math.max(0, Math.round(Number(e?.budgetTotal) || 0)),
      budgetSpent: 0, // Luôn được ghi đè bằng số liệu tự động từ sổ cái Order + Transaction
      maxSlots: Math.max(0, Math.floor(Number(e?.maxSlots) || 0)),
    }));
  }

  /**
   * Làm sạch dữ liệu trước khi Admin lưu cấu hình sự kiện:
   * - Tuyệt đối KHÔNG cho phép client ghi đè số liệu kế toán tự động (budgetSpent, joinedCount, budgetBreakdown).
   */
  sanitizeEventsForStorage(events: any[]): any[] {
    if (!Array.isArray(events)) return [];
    return events.map((e) => {
      const {
        budgetSpent: _ignoredSpent,
        budgetRemaining: _ignoredRemaining,
        isBudgetExhausted: _ignoredExhausted,
        joinedCount: _ignoredJoined,
        slotsRemaining: _ignoredSlotsRem,
        isSlotsFull: _ignoredFull,
        budgetBreakdown: _ignoredBreakdown,
        ...cleanConfig
      } = e || {};

      return {
        ...cleanConfig,
        budgetTotal: Math.max(0, Math.round(Number(cleanConfig.budgetTotal) || 0)),
        maxSlots: Math.max(0, Math.floor(Number(cleanConfig.maxSlots) || 0)),
      };
    });
  }

  /**
   * SỔ CÁI KẾ TOÁN TỰ ĐỘNG (Single Source of Truth):
   * Tính chính xác 100% "Đã chi / Giải ngân" của từng sự kiện từ:
   * 1. Order.pricing.event_subsidy_amount (đơn không bị CANCELLED / REFUNDED)
   * 2. Order.pricing.event_voucher_amount (voucher sự kiện dùng trên đơn không bị CANCELLED / REFUNDED)
   * 3. Transaction (type = EVENT_REWARD hoặc metadata.isEventReward = true, status = SUCCESS)
   * Đồng thời theo dõi số tiền đã hoàn ngân sách từ các đơn CANCELLED / REFUNDED.
   */
  async getLedgerBreakdownByEvent(
    session?: ClientSession,
  ): Promise<Map<string, EventBudgetBreakdown>> {
    const map = new Map<string, EventBudgetBreakdown>();

    const ensureEntry = (eventId: string): EventBudgetBreakdown => {
      let entry = map.get(eventId);
      if (!entry) {
        entry = { ...EMPTY_BUDGET_BREAKDOWN };
        map.set(eventId, entry);
      }
      return entry;
    };

    const excludedStatuses = [
      OrderStatus.PENDING_PAYMENT,
      OrderStatus.CANCELLED,
      OrderStatus.REFUNDED,
      OrderStatus.REJECTED,
    ];
    const reclaimedStatuses = [
      OrderStatus.CANCELLED,
      OrderStatus.REFUNDED,
      OrderStatus.REJECTED,
    ];

    const runAgg = async <T = any>(model: Model<any>, pipeline: any[]): Promise<T[]> => {
      const agg = model.aggregate(pipeline);
      if (session) agg.session(session);
      return agg.exec();
    };

    const [
      orderDiscountAgg,
      orderDiscountReversedAgg,
      voucherSpentAgg,
      voucherReversedAgg,
      cashRewardAgg,
      pendingVoucherAgg,
    ] = await Promise.all([
      // 1a. Trợ giá đơn hàng hợp lệ (đang giữ / đang chạy / đã hoàn thành)
      runAgg(this.orderModel, [
        {
          $match: {
            'pricing.event_subsidy_id': { $exists: true, $nin: [null, ''] },
            'pricing.event_subsidy_amount': { $gt: 0 },
            status: { $nin: excludedStatuses },
          },
        },
        {
          $group: {
            _id: '$pricing.event_subsidy_id',
            total: { $sum: '$pricing.event_subsidy_amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      // 1b. Trợ giá đơn hàng đã được hoàn ngân sách (đơn CANCELLED / REFUNDED / REJECTED)
      runAgg(this.orderModel, [
        {
          $match: {
            'pricing.event_subsidy_id': { $exists: true, $nin: [null, ''] },
            'pricing.event_subsidy_amount': { $gt: 0 },
            status: { $in: reclaimedStatuses },
          },
        },
        {
          $group: {
            _id: '$pricing.event_subsidy_id',
            total: { $sum: '$pricing.event_subsidy_amount' },
          },
        },
      ]),
      // 2a. Voucher sự kiện đã sử dụng trên đơn hàng hợp lệ
      runAgg(this.orderModel, [
        {
          $match: {
            'pricing.event_voucher_event_id': { $exists: true, $nin: [null, ''] },
            'pricing.event_voucher_amount': { $gt: 0 },
            status: { $nin: excludedStatuses },
          },
        },
        {
          $group: {
            _id: '$pricing.event_voucher_event_id',
            total: { $sum: '$pricing.event_voucher_amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      // 2b. Voucher sự kiện trên đơn hàng bị hủy/hoàn/từ chối
      runAgg(this.orderModel, [
        {
          $match: {
            'pricing.event_voucher_event_id': { $exists: true, $nin: [null, ''] },
            'pricing.event_voucher_amount': { $gt: 0 },
            status: { $in: reclaimedStatuses },
          },
        },
        {
          $group: {
            _id: '$pricing.event_voucher_event_id',
            total: { $sum: '$pricing.event_voucher_amount' },
          },
        },
      ]),
      // 3. Tiền hoàn nạp ví / thưởng tiền mặt sự kiện đã giải ngân thực tế (SUCCESS)
      // Dùng $sum: '$amount' để hỗ trợ bút toán âm (clawback/thu hồi thưởng) nếu có
      runAgg(this.transactionModel, [
        {
          $match: {
            status: TransactionStatus.SUCCESS,
            'metadata.eventId': { $exists: true, $nin: [null, ''] },
            $or: [
              { type: TransactionType.EVENT_REWARD },
              { 'metadata.isEventReward': true },
            ],
          },
        },
        {
          $group: {
            _id: '$metadata.eventId',
            total: { $sum: '$amount' },
            count: { $sum: { $cond: [{ $gt: ['$amount', 0] }, 1, 0] } },
          },
        },
      ]),
      // 4. Voucher sự kiện đã phát hành nhưng chưa sử dụng (cam kết dự phòng — chưa tính vào thực chi)
      runAgg(this.voucherModel, [
        {
          $match: {
            status: VoucherStatus.ACTIVE,
            rewardId: { $regex: '^EVENT_' },
            expiresAt: { $gt: new Date() },
          },
        },
        {
          $group: {
            _id: '$rewardId',
            total: { $sum: { $ifNull: ['$maxDiscount', '$value'] } },
          },
        },
      ]),
    ]);

    for (const row of orderDiscountAgg) {
      if (!row?._id) continue;
      const entry = ensureEntry(String(row._id));
      entry.orderDiscountSpent += Math.round(Number(row.total) || 0);
      entry.disbursementCount += Number(row.count) || 0;
    }

    for (const row of orderDiscountReversedAgg) {
      if (!row?._id) continue;
      const entry = ensureEntry(String(row._id));
      entry.reclaimedFromCancelled += Math.round(Number(row.total) || 0);
    }

    for (const row of voucherSpentAgg) {
      if (!row?._id) continue;
      const entry = ensureEntry(String(row._id));
      entry.voucherSpent += Math.round(Number(row.total) || 0);
      entry.disbursementCount += Number(row.count) || 0;
    }

    for (const row of voucherReversedAgg) {
      if (!row?._id) continue;
      const entry = ensureEntry(String(row._id));
      entry.reclaimedFromCancelled += Math.round(Number(row.total) || 0);
    }

    for (const row of cashRewardAgg) {
      if (!row?._id) continue;
      const entry = ensureEntry(String(row._id));
      entry.cashRewardSpent += Math.round(Number(row.total) || 0);
      entry.disbursementCount += Number(row.count) || 0;
    }

    for (const row of pendingVoucherAgg) {
      if (!row?._id) continue;
      const eventId = String(row._id).replace(/^EVENT_/, '');
      if (!eventId) continue;
      const entry = ensureEntry(eventId);
      entry.pendingVoucherCommitted += Math.round(Number(row.total) || 0);
    }

    return map;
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

  /** Gắn chỉ số kế toán tự động (budgetSpent, budgetRemaining, budgetBreakdown) & số người tham gia thực tế */
  async getEnrichedEvents(onlyActive = false): Promise<PlatformEventConfig[]> {
    const [events, countsMap, ledgerMap] = await Promise.all([
      this.getEventsRaw(),
      this.getParticipantCountsMap(),
      this.getLedgerBreakdownByEvent(),
    ]);

    const enriched = events.map((evt) => {
      const breakdown = ledgerMap.get(evt.id) || EMPTY_BUDGET_BREAKDOWN;
      const metrics = computeEventFinancialSummary({
        budgetTotal: evt.budgetTotal,
        breakdown,
        joinedCount: countsMap.get(evt.id) || 0,
        maxSlots: evt.maxSlots || 0,
      });

      return {
        ...evt,
        ...metrics,
      };
    });

    return onlyActive ? enriched.filter((e) => e.status === 'ACTIVE') : enriched;
  }

  /**
   * Kiểm tra sự kiện có hợp lệ, còn ngân sách hệ thống (tính từ sổ cái thật) và còn slot tham gia hay không
   */
  async validateEventForJoin(eventId: string): Promise<{
    event: PlatformEventConfig;
    budgetRemaining: number;
    slotsRemaining: number | null;
  }> {
    const [events, countsMap, ledgerMap] = await Promise.all([
      this.getEventsRaw(),
      this.getParticipantCountsMap(),
      this.getLedgerBreakdownByEvent(),
    ]);
    const evt = events.find((e) => e.id === eventId);

    if (!evt) {
      throw new BadRequestException('Sự kiện không tồn tại hoặc đã bị gỡ bỏ.');
    }

    if (evt.status !== 'ACTIVE') {
      throw new BadRequestException('Sự kiện hiện chưa mở hoặc đã kết thúc.');
    }

    const metrics = computeEventFinancialSummary({
      budgetTotal: evt.budgetTotal,
      breakdown: ledgerMap.get(evt.id),
      joinedCount: countsMap.get(evt.id) || 0,
      maxSlots: evt.maxSlots || 0,
    });

    if (metrics.isBudgetExhausted) {
      throw new BadRequestException(
        `Sự kiện "${evt.title}" đã hết ngân sách tài trợ từ hệ thống!`,
      );
    }

    if (metrics.isSlotsFull) {
      throw new BadRequestException(
        `Sự kiện "${evt.title}" đã đủ ${metrics.maxSlots.toLocaleString('vi-VN')} slot tham gia tối đa!`,
      );
    }

    return {
      event: { ...evt, ...metrics },
      budgetRemaining: metrics.budgetRemaining,
      slotsRemaining: metrics.slotsRemaining,
    };
  }

  /**
   * Tính toán & ghi nhận ưu đãi sự kiện trên ĐƠN HÀNG THẬT trong cùng MongoDB Session:
   * 1. Nếu khách dùng Voucher sự kiện (rewardId = EVENT_<eventId>):
   *    - Xác định eventId cấp voucher & số tiền thực tế nằm trong hạn mức ngân sách còn lại của sự kiện đó.
   * 2. Nếu khách đã tham gia sự kiện DISCOUNT đang chạy (VD: Giờ Vàng 19:00-23:00 giảm 15%):
   *    - Tính đúng mức giảm giá không vượt quá ngân sách còn lại (đọc live từ sổ cái).
   * - Khi Order lưu với pricing.event_subsidy_* & pricing.event_voucher_*, sổ cái tự động tăng budgetSpent;
   *   nếu Order sau này bị CANCELLED / REFUNDED, sổ cái tự động hoàn trả đúng khoản này vào ngân sách!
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
    voucherEventId?: string;
    voucherEventAmount: number;
  }> {
    const {
      userId,
      listEventJoined,
      listedPrice,
      couponCode,
      existingCouponDiscount = 0,
      session,
    } = params;

    const [events, ledgerMap] = await Promise.all([
      this.getEventsRaw(session),
      this.getLedgerBreakdownByEvent(session),
    ]);

    const getLiveSpent = (id: string) => {
      const b = ledgerMap.get(id);
      if (!b) return 0;
      return b.orderDiscountSpent + b.voucherSpent + b.cashRewardSpent;
    };

    let voucherEventId: string | undefined;
    let voucherEventAmount = 0;

    // 1. Đối soát Voucher được cấp từ Sự kiện (rewardId = EVENT_<eventId>)
    if (couponCode && existingCouponDiscount > 0) {
      const normalizedCode = couponCode.trim().toUpperCase();
      const vQuery = this.voucherModel.findOne({
        userId: new Types.ObjectId(userId),
        code: normalizedCode,
        status: VoucherStatus.ACTIVE,
      });
      if (session) vQuery.session(session);
      const voucher = await vQuery.lean();

      if (voucher?.rewardId && String(voucher.rewardId).startsWith('EVENT_')) {
        const sourceEventId = String(voucher.rewardId).replace(/^EVENT_/, '');
        const sourceEvt = events.find((e) => e.id === sourceEventId);
        if (sourceEvt) {
          const maxVoucherCap =
            voucher.type === VoucherType.FIXED
              ? Math.round(Number(voucher.value) || existingCouponDiscount)
              : Math.round(Number(voucher.maxDiscount) || existingCouponDiscount);
          // Ghi nhận đúng số tiền thực tế Voucher sự kiện đã khấu trừ trên đơn (đảm bảo đối soát 0đ với platform_subsidy)
          voucherEventId = sourceEvt.id;
          voucherEventAmount = Math.max(
            0,
            Math.min(
              Math.round(existingCouponDiscount),
              maxVoucherCap,
              Math.max(0, Math.round(listedPrice)),
            ),
          );
        }
      }
    }

    // 2. Tính ưu đãi sự kiện DISCOUNT người dùng đã tham gia (listEventJoined)
    if (!Array.isArray(listEventJoined) || listEventJoined.length === 0 || listedPrice <= 0) {
      return { eventDiscountAmount: 0, voucherEventId, voucherEventAmount };
    }

    const { hour: vnHour } = this.getVietnamNow();

    for (const evt of events) {
      if (evt.status !== 'ACTIVE' || evt.type !== 'DISCOUNT') continue;
      if (!listEventJoined.includes(evt.id)) continue;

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

      let percent = typeof evt.discountPercent === 'number' ? evt.discountPercent : 0;
      if (percent <= 0) {
        const match = `${evt.discountHighlight || ''} ${evt.title || ''}`.match(/(\d+)\s*%/);
        if (match) percent = Number(match[1]);
      }
      if (percent <= 0 || percent > 50) continue;

      // Tính liveSpent cộng thêm voucherEventAmount nếu trùng chính event này
      const currentSpent =
        getLiveSpent(evt.id) + (voucherEventId === evt.id ? voucherEventAmount : 0);

      const eventDiscountAmount = calculateCappedEventSubsidy({
        baseAmount: listedPrice,
        percent,
        budgetTotal: evt.budgetTotal,
        currentBudgetSpent: currentSpent,
        maxAllowedAmount: Math.max(0, listedPrice - existingCouponDiscount),
      });

      if (eventDiscountAmount > 0) {
        this.logger.log(
          `[EventLedger] Reserved order subsidy ${eventDiscountAmount.toLocaleString('vi-VN')} VND from event "${evt.id}"`,
        );
        return {
          eventDiscountAmount,
          eventId: evt.id,
          eventTitle: evt.title,
          voucherEventId,
          voucherEventAmount,
        };
      }
    }

    return { eventDiscountAmount: 0, voucherEventId, voucherEventAmount };
  }

  /**
   * Trích ngân sách sự kiện khi phát sinh GIAO DỊCH NẠP VÍ THẬT (SePay Webhook thành công):
   * - Ghi nhận bằng TransactionType.EVENT_REWARD (tách bạch hoàn toàn với DEPOSIT tiền mặt ngân hàng
   *   để Bảng Cân Đối Kế Toán & Quỹ tiền mặt ngân hàng cân bằng tuyệt đối 0đ sai lệch).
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

    const [events, ledgerMap] = await Promise.all([
      this.getEventsRaw(),
      this.getLedgerBreakdownByEvent(),
    ]);
    const { dayOfWeek } = this.getVietnamNow();

    let cashbackCredited = 0;
    let newBalance: number | undefined;
    let cashbackEventTitle: string | undefined;
    let voucherIssuedCode: string | undefined;
    let voucherEventTitle: string | undefined;

    for (const evt of events) {
      if (evt.status !== 'ACTIVE' || !joinedIds.includes(evt.id)) continue;

      const breakdown = ledgerMap.get(evt.id);
      const currentSpent = breakdown
        ? breakdown.orderDiscountSpent + breakdown.voucherSpent + breakdown.cashRewardSpent
        : 0;
      const remaining =
        evt.budgetTotal > 0 ? Math.max(0, evt.budgetTotal - currentSpent) : Number.MAX_SAFE_INTEGER;
      if (evt.budgetTotal > 0 && remaining <= 0) continue;

      // 1. Hoàn tiền nạp ví (CASHBACK) — chống phát trùng bằng sourceDepositTxId
      if (evt.type === 'CASHBACK' && cashbackCredited === 0) {
        if (depositTxId) {
          const alreadyRewarded = await this.transactionModel.exists({
            userId: user._id,
            'metadata.eventId': evt.id,
            'metadata.sourceDepositTxId': depositTxId,
          });
          if (alreadyRewarded) continue;
        }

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
        const maxCashback = typeof evt.maxCashback === 'number' ? evt.maxCashback : 200000;

        const cashbackAmount = calculateCappedEventSubsidy({
          baseAmount: depositAmount,
          percent,
          budgetTotal: evt.budgetTotal,
          currentBudgetSpent: currentSpent,
          maxPerTransaction: maxCashback,
        });
        if (cashbackAmount <= 0) continue;

        const updatedUser = await this.userModel.findByIdAndUpdate(
          user._id,
          { $inc: { wallet_balance: cashbackAmount } },
          { new: true },
        );
        if (updatedUser) {
          cashbackCredited = cashbackAmount;
          newBalance = updatedUser.wallet_balance;
          cashbackEventTitle = evt.title;

          await this.transactionModel.create({
            userId: user._id,
            type: TransactionType.EVENT_REWARD,
            amount: cashbackAmount,
            status: TransactionStatus.SUCCESS,
            balanceAfter: updatedUser.wallet_balance,
            description: `Hoàn tiền sự kiện "${evt.title}" (+${cashbackAmount.toLocaleString('vi-VN')} đ trích từ ngân sách hệ thống)`,
            metadata: {
              isEventReward: true,
              eventId: evt.id,
              eventTitle: evt.title,
              fundingSource: 'PLATFORM_EVENT_BUDGET',
              sourceDepositTxId: depositTxId,
              sourceDepositAmount: depositAmount,
            },
          });

          this.logger.log(
            `[EventLedger] Credited EVENT_REWARD ${cashbackAmount.toLocaleString('vi-VN')} VND to ${user.username} for event "${evt.id}"`,
          );
        }
      }

      // 2. Quà tân thủ / Voucher (GIFTCODE) khi hoàn tất nạp ví thật lần đầu
      if (evt.type === 'GIFTCODE' && !voucherIssuedCode) {
        const rewardId = `EVENT_${evt.id}`;
        const alreadyHasVoucher = await this.voucherModel.exists({
          userId: user._id,
          rewardId,
        });
        if (alreadyHasVoucher) continue;

        const rewardAmount = typeof evt.rewardAmount === 'number' ? evt.rewardAmount : 50000;
        const minOrderAmount =
          typeof evt.minOrderAmount === 'number' ? evt.minOrderAmount : 100000;

        // Tránh phát hành vượt ngân sách: kiểm tra cả thực chi lẫn voucher đã phát nhưng chưa dùng
        const pendingCommitted = breakdown?.pendingVoucherCommitted || 0;
        const availableForIssuance =
          evt.budgetTotal > 0
            ? Math.max(0, evt.budgetTotal - currentSpent - pendingCommitted)
            : Number.MAX_SAFE_INTEGER;
        if (evt.budgetTotal > 0 && availableForIssuance < rewardAmount) continue;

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
          `[EventLedger] Issued newbie event voucher ${code} (${rewardAmount} VND) to ${user.username} for event "${evt.id}"`,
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

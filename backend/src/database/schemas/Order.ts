import mongoose, { Schema, Model, models } from "mongoose";

export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  AWAITING_QUOTE = 'AWAITING_QUOTE',
  QUOTE_SUBMITTED = 'QUOTE_SUBMITTED',
  QUOTE_REJECTED = 'QUOTE_REJECTED',
  PAID = 'PAID',
  APPROVED = 'APPROVED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  REJECTED = 'REJECTED',
  REFUNDED = 'REFUNDED',
  DISPUTED = 'DISPUTED',
  RANK_MISMATCH = 'RANK_MISMATCH',
  CANCELLED = 'CANCELLED',
}

export enum SettlementStatus {
  NOT_SETTLED = 'NOT_SETTLED',
  DEPOSIT_HELD = 'DEPOSIT_HELD',
  PENDING_CONFIRMATION = 'PENDING_CONFIRMATION',
  SETTLED = 'SETTLED',
  CUSTOMER_OWES = 'CUSTOMER_OWES',
  PARTIALLY_REFUNDED = 'PARTIALLY_REFUNDED',
  REFUND_NEEDED = 'REFUND_NEEDED',
  REFUNDED = 'REFUNDED',
  DISPUTED = 'DISPUTED',
}

export interface IOrderSnapshot {
  gameCode: string;
  serviceSlug: string;
  pricingModel: string;
  initialState: {
    rankId?: string;
    rankLabel?: string;
    lp?: number;
    level?: number;
  };
  targetState: {
    rankId?: string;
    rankLabel?: string;
    lp?: number;
    level?: number;
  };
  actualState?: {
    rankId?: string;
    rankLabel?: string;
    lp?: number;
    level?: number;
    reportedAt?: Date;
    note?: string;
  };
  unitPrice?: number;
  unitLabel?: string; // 'RR' | 'LP' | 'Sao'
  lpGainMultiplier?: number;
  platformFeePercent?: number;
  discountAmount?: number;
  priceRulesSnapshot?: any;
  addonsSnapshot?: Array<{
    slug: string;
    name: string;
    pricingType: string;
    price: number;
    calculationBase: string;
    cost: number;
  }>;
  depositPercent: number;
  estimatedAmount: number;
  depositAmount: number;
  actualAmount?: number;
  actualBoosterEarnings?: number;
  actualPlatformFee?: number;
  refundAmount?: number;
  additionalPayment?: number;
  boosterPenaltyAmount?: number;
  overTargetPolicySnapshot?: {
    allowOverTarget: boolean;
    maxOverTargetUnits?: number;
    chargeOverTarget: boolean;
  };
  createdAt: Date;
}

export interface IOrder {
  orderCode?: string; // Mã đơn hàng custom (VD: CTL-X8A9B2)
  game?: string; // Tựa game (VD: LOL, VALORANT, TFT, LIENQUAN...)
  customerId: mongoose.Types.ObjectId;
  boosterId?: mongoose.Types.ObjectId;
  serviceType: string;
  status: OrderStatus;
  pricing: {
    total_amount: number;
    deposit_amount: number; // Số tiền cọc
    deposit_percent?: number; // % đặt cọc (VD: 40)
    remaining_amount?: number; // Số tiền còn lại sau cọc
    service_amount?: number; // Giá trị thuần dịch vụ
    final_amount?: number; // Số tiền thực tế sau khi hoàn thành
    base_price: number;
    option_fees: number;
    platform_fee: number;
    service_fee?: number;
    platform_fee_percent?: number;
    original_price?: number;
    addons_cost?: number;
    booster_order_value?: number;
    booster_earnings: number;
    funding_source?: 'PLATFORM' | 'BOOSTER' | 'SHARED' | string;
    platform_subsidy?: number; // Số tiền sàn tài trợ bù cho voucher/sự kiện (Booster được nhận nguyên vẹn)
    event_subsidy_id?: string; // ID sự kiện DISCOUNT đã tài trợ cho đơn hàng
    event_subsidy_amount?: number; // Số tiền sự kiện DISCOUNT đã trợ giá cho đơn hàng
    event_voucher_event_id?: string; // ID sự kiện GIFTCODE đã phát voucher dùng trên đơn hàng
    event_voucher_amount?: number; // Số tiền voucher sự kiện đã khấu trừ trên đơn hàng
    booster_discount?: number; // Số tiền giảm do Booster tự chịu (nếu là coupon riêng của booster)
    coupon_code?: string;
    discount_amount?: number;
    listed_price?: number; // Giá niêm yết ban đầu
    settlement_status?: SettlementStatus | string;
    pricing_mode?: string;
    quote_amount?: number;
    quoted_at?: Date;
    quote_expires_at?: Date;
    quote_expiry_hours?: number;
    quote_expired?: boolean;
  };
  payment: {
    is_locked: boolean; // Tiền đang bị khóa?
    deposit_paid: boolean;
    final_paid: boolean;
    booster_received_pending?: boolean; // Booster đã nhận tiền vào ví chờ chưa?
    booster_hold_until?: Date; // Hạn chót tạm giữ Escrow 24h trước khi giải ngân tự động
    booster_released?: boolean; // Đã giải ngân từ ví chờ sang ví khả dụng chưa?
  };
  snapshot?: IOrderSnapshot; // Bất biến lưu toàn bộ giá & chính sách tại thời điểm đặt đơn
  isTest?: boolean; // Đơn hàng test/sandbox (từ tài khoản isTestAccount) - không tính vào doanh thu/sổ cái
  details: any;
  options?: any;
  // Tracking cho Net Wins
  match_history?: Array<{
    match_id?: string;
    mode: string;
    champion: string;
    result: 'WIN' | 'LOSS';
    lp_change: number;
    reason?: string; // Lý do nếu thua
    timestamp: Date;
    riotMatchId?: string;
    detail?: any;
  }>;
  dispute?: {
    reason: string;
    category?: string;
    evidence?: string; // URL ảnh/video
    status: 'PENDING' | 'RESOLVED' | 'REJECTED';
    adminNote?: string;
    fundsDeducted?: boolean;
    deductedAmount?: number;
    openedBy?: mongoose.Types.ObjectId;
    openedByRole?: 'CUSTOMER' | 'BOOSTER' | 'ADMIN';
    previousStatus?: string;
    createdAt?: Date;
    customerUpdatedAccountAt?: Date;
  };
  mismatch_info?: {
    declaredRank?: string;
    verifiedRank?: string;
    targetRank?: string;
    proofImage?: string;
    note?: string;
    isTargetExceeded?: boolean;
    recalculatedPrice?: number;
    extraAmountNeeded?: number;
    newClimbingStars?: number;
    starBreakdown?: Array<{
      tierId?: string;
      label: string;
      image?: string;
      stars: number;
      rate?: number;
      ratePerStar?: number;
      subtotal: number;
      fromStar?: number;
      toStar?: number;
    }>;
    startStars?: number;
    targetStars?: number;
    effectiveUnitPrice?: number;
    isProgressive?: boolean;
    newBasePrice?: number;
    newOptionFees?: number;
    newServiceAmount?: number;
    platformFee?: number;
    platformFeePercent?: number;
    newOrderTotal?: number;
    depositPercent?: number;
    requiredDeposit?: number;
    alreadyPaid?: number;
    additionalDepositNeeded?: number;
    refundAmount?: number;
    remainingPayment?: number;
    status?: string;
    reportedBy?: mongoose.Types.ObjectId;
    reportedAt?: Date;
    resolvedAt?: Date;
    resolutionAction?: 'CONFIRMED' | 'CANCELLED';
  };
  rating?: {
    stars: number;
    comment?: string;
    createdAt: Date;
  };
  admin_note?: string;
  timeline?: Array<{
    status: OrderStatus;
    timestamp: Date;
    actor?: mongoose.Types.ObjectId;
    note?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderCode: { type: String, unique: true, sparse: true },
    customerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    boosterId: { type: Schema.Types.ObjectId, ref: "User" },
    serviceType: { type: String, required: true },
    status: { 
      type: String, 
      enum: Object.values(OrderStatus),
      default: OrderStatus.PENDING_PAYMENT
    },
    pricing: {
      total_amount: { type: Number, required: true },
      deposit_amount: { type: Number, required: true },
      remaining_amount: { type: Number, default: 0 },
      service_amount: { type: Number, default: 0 },
      final_amount: Number,
      base_price: Number,
      option_fees: Number,
      platform_fee: Number,
      service_fee: { type: Number, default: 0 },
      platform_fee_percent: { type: Number, default: 0 },
      original_price: Number,
      addons_cost: Number,
      booster_order_value: Number,
      booster_earnings: Number,
      funding_source: { type: String, enum: ['PLATFORM', 'BOOSTER', 'SHARED', null], default: null },
      platform_subsidy: { type: Number, default: 0 },
      event_subsidy_id: { type: String, index: true, sparse: true },
      event_subsidy_amount: { type: Number, default: 0 },
      event_voucher_event_id: { type: String, index: true, sparse: true },
      event_voucher_amount: { type: Number, default: 0 },
      booster_discount: { type: Number, default: 0 },
      coupon_code: String,
      discount_amount: { type: Number, default: 0 },
      listed_price: Number,
      settlement_status: {
        type: String,
        enum: [...Object.values(SettlementStatus), 'PENDING'],
        default: SettlementStatus.DEPOSIT_HELD,
      },
    },
    payment: {
      is_locked: { type: Boolean, default: false },
      deposit_paid: { type: Boolean, default: false },
      final_paid: { type: Boolean, default: false },
      booster_received_pending: { type: Boolean, default: false },
      booster_hold_until: { type: Date },
      booster_released: { type: Boolean, default: false }
    },
    snapshot: { type: Schema.Types.Mixed },
    isTest: { type: Boolean, default: false, index: true },
    details: { type: Schema.Types.Mixed },
    options: { type: Schema.Types.Mixed },
    match_history: [{
      match_id: String,
      mode: String,
      champion: String,
      result: { type: String, enum: ['WIN', 'LOSS'] },
      lp_change: Number,
      reason: String,
      timestamp: { type: Date, default: Date.now },
      riotMatchId: String, // ✅ Thêm trường này
      detail: Schema.Types.Mixed // ✅ Thêm trường này để lưu full JSON từ Riot
    }],
    dispute: {
      reason: String,
      category: String,
      evidence: String,
      status: { type: String, enum: ['PENDING', 'RESOLVED', 'REJECTED'], default: 'PENDING' },
      resolution: {
        type: String,
        enum: [
          'WITHDRAWN',
          'ADMIN_RESUMED',
          'ADMIN_PAY_BOOSTER',
          'ADMIN_REFUND_CUSTOMER',
          'ADMIN_REJECTED_MISMATCH',
        ],
      },
      resolvedByRole: { type: String, enum: ['CUSTOMER', 'BOOSTER', 'ADMIN'] },
      resolvedAt: Date,
      adminNote: String,
      fundsDeducted: { type: Boolean, default: false }, // Đánh dấu đã trừ tiền Booster chưa
      deductedAmount: { type: Number, default: 0 },
      openedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      openedByRole: { type: String, enum: ['CUSTOMER', 'BOOSTER', 'ADMIN'] },
      previousStatus: String,
      createdAt: { type: Date, default: Date.now },
      customerUpdatedAccountAt: Date,
    },
    mismatch_info: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    rating: {
      stars: Number,
      comment: String,
      createdAt: Date
    },
    admin_note: { type: String },
    timeline: [{
      status: { type: String },
      timestamp: { type: Date, default: Date.now },
      actor: { type: Schema.Types.ObjectId, ref: 'User' },
      note: String
    }]
  },
  { timestamps: true }
);

// Compound Indexes tối ưu truy vấn cho Booster, Customer, Job Market và Admin
OrderSchema.index({ boosterId: 1, createdAt: -1 });
OrderSchema.index({ boosterId: 1, status: 1, createdAt: -1 });
OrderSchema.index({ customerId: 1, createdAt: -1 });
OrderSchema.index({ status: 1, boosterId: 1, createdAt: -1 });
OrderSchema.index({ status: 1, updatedAt: -1 });

const Order: Model<IOrder> = models.Order || mongoose.model("Order", OrderSchema);
export default Order;
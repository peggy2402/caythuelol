import { Injectable, NotFoundException, BadRequestException, Logger, Optional } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';
import { computeGameMetricsMap } from '../../../common/utils/game-metrics.util';

import { IUser, UserRole } from '../../../database/schemas/User';
import { IOrder, OrderStatus } from '../../../database/schemas/Order';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../../database/schemas/Transaction';
import { IBoosterApplication } from '../../../database/schemas/BoosterApplication';
import { ISystemSetting } from '../../../database/schemas/SystemSetting';
import { IBlog } from '../../../database/schemas/Blog';
import { IWithdrawal } from '../../../database/schemas/Withdrawal';
import { IAuditLog } from '../../../database/schemas/AuditLog';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import {
  IOperatingExpense,
  ExpenseCategory,
  ExpenseCycle,
} from '../../../database/schemas/OperatingExpense';
import { IOrderPayment, OrderPaymentStatus } from '../../../database/schemas/OrderPayment';
import { IPayoutRequest, PayoutRequestStatus } from '../../../database/schemas/PayoutRequest';
import { IRefundTransaction, RefundTransactionStatus } from '../../../database/schemas/RefundTransaction';
import { getClientIp } from '../../../common/utils/ip.util';
import { encryptSecret, decryptSecret } from '../../../common/utils/crypto.util';
import { LoyaltyService } from '../../loyalty/loyalty.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { MailService } from '../../../common/mail.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminAnalyticsService {
  private readonly logger = new Logger(AdminAnalyticsService.name);

  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('Transaction') private transactionModel: Model<ITransaction>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('BoosterApplication') private boosterAppModel: Model<IBoosterApplication>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('Blog') private blogModel: Model<IBlog>,
    @InjectModel('Withdrawal') private withdrawalModel: Model<IWithdrawal>,
    @InjectModel('AuditLog') private auditLogModel: Model<IAuditLog>,
    @InjectModel('OperatingExpense') private expenseModel: Model<IOperatingExpense>,
    @InjectConnection() private readonly connection: Connection,
    private loyaltyService: LoyaltyService,
    private notificationsService: NotificationsService,
    private mailService: MailService,
    @Optional() @InjectModel('OrderPayment') private orderPaymentModel?: Model<IOrderPayment>,
    @Optional() @InjectModel('PayoutRequest') private payoutRequestModel?: Model<IPayoutRequest>,
    @Optional() @InjectModel('RefundTransaction') private refundTransactionModel?: Model<IRefundTransaction>,
  ) {}

  private async getTestAccountFilter() {
    const testUserIds = await this.userModel.find({ isTestAccount: true }).distinct('_id');
    const orderNotTest: any = {
      isTest: { $ne: true },
      'details.isTest': { $ne: true },
      'details.is_test': { $ne: true },
    };
    const txNotTest: any = { isTest: { $ne: true } };
    const withdrawalNotTest: any = { isTest: { $ne: true } };
    if (testUserIds.length > 0) {
      orderNotTest.customerId = { $nin: testUserIds };
      orderNotTest.boosterId = { $nin: testUserIds };
      txNotTest.userId = { $nin: testUserIds };
      withdrawalNotTest.userId = { $nin: testUserIds };
    }
    return { orderNotTest, txNotTest, withdrawalNotTest };
  }

  async getStats(startDate?: string, endDate?: string): Promise<any> {
    const { orderNotTest, txNotTest, withdrawalNotTest } = await this.getTestAccountFilter();
    const dateFilter: any = {};
    if (startDate) {
      dateFilter.$gte = new Date(startDate);
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setDate(end.getDate() + 1);
      dateFilter.$lt = end;
    }
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    // 1. TÁCH RÕ CÁC NHÓM SỐ DƯ & CÔNG NỢ THEO ĐỐI TƯỢNG (Nhà cung cấp Booster vs Khách hàng) - Loại trừ tài khoản Test Sandbox
    const userWalletByRoleAgg = await this.userModel.aggregate([
      { $match: { isTestAccount: { $ne: true } } },
      {
        $group: {
          _id: '$role',
          availableWallet: {
            $sum: {
              $cond: [{ $gt: ['$wallet_balance', 0] }, '$wallet_balance', 0],
            },
          },
          pendingBalance: {
            $sum: {
              $cond: [{ $gt: ['$pending_balance', 0] }, '$pending_balance', 0],
            },
          },
          negativeDebt: {
            $sum: {
              $cond: [{ $lt: ['$wallet_balance', 0] }, { $abs: '$wallet_balance' }, 0],
            },
          },
          inDebtCount: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $lt: ['$wallet_balance', 0] },
                    { $eq: ['$debt_info.is_in_debt', true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);

    const boosterWalletRow = userWalletByRoleAgg.find((r) => r._id === UserRole.BOOSTER);
    const customerWalletRow = userWalletByRoleAgg.find((r) => r._id === UserRole.CUSTOMER);

    const boosterAvailableWallet = boosterWalletRow?.availableWallet || 0;
    const customerAvailableWallet = customerWalletRow?.availableWallet || 0;
    const totalAvailableUserWallet = userWalletByRoleAgg.reduce(
      (sum, r) => sum + (r.availableWallet || 0),
      0,
    );
    const totalPendingBoosterBalance = userWalletByRoleAgg.reduce(
      (sum, r) => sum + (r.pendingBalance || 0),
      0,
    );
    const totalBoosterDebt = userWalletByRoleAgg.reduce(
      (sum, r) => sum + (r.negativeDebt || 0),
      0,
    );
    const boostersInDebtCount = userWalletByRoleAgg.reduce(
      (sum, r) => sum + (r.inDebtCount || 0),
      0,
    );
    // Tổng nghĩa vụ ví User (không bị số âm công nợ làm giảm ảo nghĩa vụ trả các user khác)
    const totalUserBalance = totalAvailableUserWallet + totalPendingBoosterBalance;

    // 2. TIỀN CỌC ĐANG KÝ QUỸ (Active Escrow - Các đơn đang chạy & tranh chấp)
    const activeEscrowStatuses = [
      OrderStatus.PAID,
      OrderStatus.APPROVED,
      OrderStatus.IN_PROGRESS,
      OrderStatus.RANK_MISMATCH,
      OrderStatus.DISPUTED,
    ];
    const escrowAgg = await this.orderModel.aggregate([
      { $match: { ...orderNotTest, status: { $in: activeEscrowStatuses } } },
      {
        $group: {
          _id: null,
          total: {
            $sum: { $ifNull: ['$pricing.deposit_amount', '$pricing.total_amount'] },
          },
          count: { $sum: 1 },
        },
      },
    ]);
    const totalEscrow = escrowAgg[0]?.total || 0;
    const activeEscrowOrderCount = escrowAgg[0]?.count || 0;

    // 3. DÒNG TIỀN NGÂN HÀNG THẬT VS ADMIN CỘNG/TRỪ TAY (ALL-TIME cho Bảng cân đối thanh khoản)
    const allTimeTxAgg = await this.transactionModel.aggregate([
      { $match: { ...txNotTest, status: TransactionStatus.SUCCESS } },
      {
        $project: {
          type: 1,
          amount: 1,
          isAdminAdjusted: {
            $and: [
              { $ne: [{ $ifNull: ['$metadata.adjustedBy', null] }, null] },
              { $ne: ['$metadata.adjustedBy', ''] },
            ],
          },
          isEventReward: {
            $or: [
              { $eq: ['$type', TransactionType.EVENT_REWARD] },
              { $eq: ['$metadata.isEventReward', true] },
            ],
          },
          withdrawFee: { $ifNull: ['$metadata.fee', 0] },
        },
      },
      {
        $group: {
          _id: {
            type: '$type',
            isAdminAdjusted: '$isAdminAdjusted',
            isEventReward: '$isEventReward',
          },
          totalAmount: { $sum: '$amount' },
          totalAbsAmount: { $sum: { $abs: '$amount' } },
          totalWithdrawFee: { $sum: '$withdrawFee' },
          count: { $sum: 1 },
        },
      },
    ]);

    // Tiền thật từ ngân hàng nạp vào: loại trừ điều chỉnh tay của Admin và thưởng sự kiện (EVENT_REWARD)
    const realBankDeposits =
      allTimeTxAgg
        .filter(
          (t) =>
            t._id.type === TransactionType.DEPOSIT &&
            !t._id.isAdminAdjusted &&
            !t._id.isEventReward,
        )
        .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const allTimeBoosterRegFees = allTimeTxAgg
      .filter((t) => t._id.type === TransactionType.BOOSTER_REGISTRATION_FEE)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const allTimeEventCashRewards = allTimeTxAgg
      .filter((t) => t._id.isEventReward)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const adminManualAdds = allTimeTxAgg
      .filter((t) => t._id.type === TransactionType.DEPOSIT && t._id.isAdminAdjusted)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const adminManualSubtracts = allTimeTxAgg
      .filter((t) => t._id.type === TransactionType.DISPUTE_PENALTY && t._id.isAdminAdjusted)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);

    const withdrawAllTime = allTimeTxAgg.filter(
      (t) => t._id.type === TransactionType.WITHDRAWAL,
    );
    const totalWithdrawalsGross = withdrawAllTime.reduce(
      (sum, t) => sum + (t.totalAbsAmount || 0),
      0,
    );
    const totalWithdrawalFeesAllTime = withdrawAllTime.reduce(
      (sum, t) => sum + (t.totalWithdrawFee || 0),
      0,
    );
    // Tiền thật chuyển ra khỏi tài khoản ngân hàng Admin = Tổng rút trừ ví - Phí rút giữ lại
    const realBankWithdrawals = Math.max(0, totalWithdrawalsGross - totalWithdrawalFeesAllTime);

    // Chi phí vận hành (OPEX) All-time & trong kỳ + Lệnh rút tiền đang chờ duyệt (PENDING)
    const [allTimeOpexAgg, periodOpexByCategory, pendingWithdrawAgg] = await Promise.all([
      this.expenseModel.aggregate([
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      this.expenseModel.aggregate([
        ...(hasDateFilter ? [{ $match: { expenseDate: dateFilter } }] : []),
        {
          $group: {
            _id: '$category',
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { total: -1 } },
      ]),
      this.transactionModel.aggregate([
        {
          $match: {
            ...txNotTest,
            type: TransactionType.WITHDRAWAL,
            status: TransactionStatus.PENDING,
          },
        },
        {
          $group: {
            _id: null,
            totalGross: { $sum: { $abs: '$amount' } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);
    const allTimeOperatingExpenses = allTimeOpexAgg[0]?.total || 0;
    const periodOperatingExpenses = periodOpexByCategory.reduce(
      (sum, c) => sum + (c.total || 0),
      0,
    );
    const totalPendingWithdrawals = pendingWithdrawAgg[0]?.totalGross || 0;
    const pendingWithdrawalsCount = pendingWithdrawAgg[0]?.count || 0;

    const realBankInflows = realBankDeposits + allTimeBoosterRegFees;
    const realBankOutflows = realBankWithdrawals + allTimeOperatingExpenses;
    const realBankNetCash = realBankInflows - realBankOutflows;
    const adminManualNet = adminManualAdds - adminManualSubtracts;
    const totalLiabilities =
      totalAvailableUserWallet +
      totalPendingBoosterBalance +
      totalEscrow +
      totalPendingWithdrawals;
    const suppliersPayable = boosterAvailableWallet + totalPendingBoosterBalance;
    const suppliersReceivable = totalBoosterDebt;
    const customersPayable = customerAvailableWallet + totalEscrow;
    const bankSolvency = realBankNetCash - totalLiabilities;
    const ledgerSolvency = realBankNetCash + totalBoosterDebt - totalLiabilities;

    // 3b. DÒNG TIỀN TRONG KỲ LỌC (Period Cash Flow theo dateRange)
    const periodTxMatch: any = { ...txNotTest, status: TransactionStatus.SUCCESS };
    if (hasDateFilter) {
      periodTxMatch.createdAt = dateFilter;
    }
    const periodTxAgg = await this.transactionModel.aggregate([
      { $match: periodTxMatch },
      {
        $project: {
          type: 1,
          amount: 1,
          isAdminAdjusted: {
            $and: [
              { $ne: [{ $ifNull: ['$metadata.adjustedBy', null] }, null] },
              { $ne: ['$metadata.adjustedBy', ''] },
            ],
          },
          isEventReward: {
            $or: [
              { $eq: ['$type', TransactionType.EVENT_REWARD] },
              { $eq: ['$metadata.isEventReward', true] },
            ],
          },
          withdrawFee: { $ifNull: ['$metadata.fee', 0] },
        },
      },
      {
        $group: {
          _id: {
            type: '$type',
            isAdminAdjusted: '$isAdminAdjusted',
            isEventReward: '$isEventReward',
          },
          totalAbsAmount: { $sum: { $abs: '$amount' } },
          totalWithdrawFee: { $sum: '$withdrawFee' },
        },
      },
    ]);

    const periodBankDeposits = periodTxAgg
      .filter(
        (t) =>
          t._id.type === TransactionType.DEPOSIT &&
          !t._id.isAdminAdjusted &&
          !t._id.isEventReward,
      )
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const periodEventCashRewards = periodTxAgg
      .filter((t) => t._id.isEventReward)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const periodAdminManualAdds = periodTxAgg
      .filter((t) => t._id.type === TransactionType.DEPOSIT && t._id.isAdminAdjusted)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const periodAdminManualSubtracts = periodTxAgg
      .filter((t) => t._id.type === TransactionType.DISPUTE_PENALTY && t._id.isAdminAdjusted)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const periodWithdrawalsGross = periodTxAgg
      .filter((t) => t._id.type === TransactionType.WITHDRAWAL)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const totalWithdrawalFees = periodTxAgg
      .filter((t) => t._id.type === TransactionType.WITHDRAWAL)
      .reduce((sum, t) => sum + (t.totalWithdrawFee || 0), 0);
    const periodBankWithdrawals = Math.max(0, periodWithdrawalsGross - totalWithdrawalFees);

    // 4. DOANH THU & LỢI NHUẬN RÒNG ADMIN TRONG KỲ (Period P&L)
    const completedOrdersMatch: any = {
      ...orderNotTest,
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
    };
    if (hasDateFilter) {
      completedOrdersMatch.createdAt = dateFilter;
    }

    const completedOrdersAgg = await this.orderModel.aggregate([
      { $match: completedOrdersMatch },
      {
        $group: {
          _id: null,
          totalFee: {
            $sum: { $ifNull: ['$pricing.platform_fee', { $ifNull: ['$pricing.service_fee', 0] }] },
          },
          totalSubsidy: { $sum: { $ifNull: ['$pricing.platform_subsidy', 0] } },
          completedCount: { $sum: 1 },
          totalGmv: {
            $sum: { $ifNull: ['$pricing.final_amount', '$pricing.total_amount'] },
          },
        },
      },
    ]);
    const totalPlatformFees = completedOrdersAgg[0]?.totalFee || 0;
    const totalPlatformSubsidy = completedOrdersAgg[0]?.totalSubsidy || 0;
    const completedOrdersCount = completedOrdersAgg[0]?.completedCount || 0;
    const totalGmv = completedOrdersAgg[0]?.totalGmv || 0;

    // Doanh thu từ Gói Hội viên VIP & Phí kích hoạt Booster trong kỳ
    const vipMatch: any = {
      ...txNotTest,
      type: TransactionType.VIP_PURCHASE,
      status: TransactionStatus.SUCCESS,
    };
    const boosterRegMatch: any = {
      ...txNotTest,
      type: TransactionType.BOOSTER_REGISTRATION_FEE,
      status: TransactionStatus.SUCCESS,
    };
    if (hasDateFilter) {
      vipMatch.createdAt = dateFilter;
      boosterRegMatch.createdAt = dateFilter;
    }
    const [vipRevenueAgg, boosterRegAgg, taxConfigDoc] = await Promise.all([
      this.transactionModel.aggregate([
        { $match: vipMatch },
        { $group: { _id: null, total: { $sum: { $abs: '$amount' } }, count: { $sum: 1 } } },
      ]),
      this.transactionModel.aggregate([
        { $match: boosterRegMatch },
        { $group: { _id: null, total: { $sum: { $abs: '$amount' } }, count: { $sum: 1 } } },
      ]),
      this.settingModel.findOne({ key: 'ADMIN_TAX_CONFIG' }).lean(),
    ]);
    const totalVipRevenue = vipRevenueAgg[0]?.total || 0;
    const vipPurchaseCount = vipRevenueAgg[0]?.count || 0;
    const totalBoosterRegFees = boosterRegAgg[0]?.total || 0;
    const boosterRegCount = boosterRegAgg[0]?.count || 0;

    const grossAdminRevenue =
      totalPlatformFees + totalWithdrawalFees + totalVipRevenue + totalBoosterRegFees;
    // Doanh thu ròng sau khi trừ cả trợ giá đơn hàng (voucher/giờ vàng) lẫn hoàn tiền/thưởng sự kiện (EVENT_REWARD)
    const netAdminRevenue = grossAdminRevenue - totalPlatformSubsidy - periodEventCashRewards;
    const operatingProfitBeforeTax = netAdminRevenue - periodOperatingExpenses;

    // Cấu hình thuế (mặc định: 7% trên doanh thu hoặc 20% trên lợi nhuận)
    const rawTaxConfig = (taxConfigDoc?.value || {}) as any;
    const taxConfig = {
      mode:
        rawTaxConfig.mode === 'PROFIT_PERCENT'
          ? ('PROFIT_PERCENT' as const)
          : ('REVENUE_PERCENT' as const),
      revenueTaxRate:
        typeof rawTaxConfig.revenueTaxRate === 'number' ? rawTaxConfig.revenueTaxRate : 7,
      profitTaxRate:
        typeof rawTaxConfig.profitTaxRate === 'number' ? rawTaxConfig.profitTaxRate : 20,
    };
    const estimatedTax =
      taxConfig.mode === 'REVENUE_PERCENT'
        ? Math.round(Math.max(0, netAdminRevenue) * (taxConfig.revenueTaxRate / 100))
        : Math.round(Math.max(0, operatingProfitBeforeTax) * (taxConfig.profitTaxRate / 100));
    const netProfitAfterTax = operatingProfitBeforeTax - estimatedTax;
    const adminRevenue = netAdminRevenue;

    // 5. Doanh thu theo tháng (Monthly Revenue - Platform Fee ròng sau voucher sàn tài trợ)
    const monthlyRevenueMatch: any = {
      ...orderNotTest,
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
    };
    if (hasDateFilter) {
      monthlyRevenueMatch.createdAt = dateFilter;
    }

    const monthlyRevenue = await this.orderModel.aggregate([
      { $match: monthlyRevenueMatch },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          total: {
            $sum: {
              $subtract: [
                { $ifNull: ['$pricing.platform_fee', { $ifNull: ['$pricing.service_fee', 0] }] },
                { $ifNull: ['$pricing.platform_subsidy', 0] },
              ],
            },
          },
          gmv: {
            $sum: { $ifNull: ['$pricing.final_amount', '$pricing.total_amount'] },
          },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // 6. Thống kê theo loại dịch vụ & Tựa game (Chuẩn Multi-Game All-to-All, loại đơn hủy/chưa trả/từ chối báo giá)
    const ordersByServiceMatch: any = {
      ...orderNotTest,
      status: {
        $nin: [
          OrderStatus.CANCELLED,
          OrderStatus.REFUNDED,
          OrderStatus.PENDING_PAYMENT,
          OrderStatus.AWAITING_QUOTE,
          OrderStatus.QUOTE_REJECTED,
        ],
      },
    };
    if (hasDateFilter) {
      ordersByServiceMatch.createdAt = dateFilter;
    }
    const rawOrdersByService = await this.orderModel.aggregate([
      { $match: ordersByServiceMatch },
      {
        $group: {
          _id: {
            game: {
              $toUpper: {
                $ifNull: ['$snapshot.gameCode', { $ifNull: ['$details.game', 'LOL'] }],
              },
            },
            service: '$serviceType',
          },
          count: { $sum: 1 },
          totalAmount: {
            $sum: { $ifNull: ['$pricing.final_amount', '$pricing.total_amount'] },
          },
        },
      },
      { $sort: { count: -1 } },
    ]);

    const ordersByService = rawOrdersByService.map((item) => {
      const rawGame = (item._id?.game || 'LOL').toUpperCase();
      const rawService = (item._id?.service || 'RANK_BOOST').toUpperCase();

      let gameLabel = rawGame;
      if (rawGame === 'LOL' || rawGame === 'LMHT' || rawGame.includes('LEAGUE')) {
        gameLabel = 'LMHT';
      } else if (rawGame.includes('LIENQUAN') || rawGame.includes('AOV') || rawGame === 'LQM' || rawService.includes('LIENQUAN')) {
        gameLabel = 'Liên Quân';
      } else if (rawGame.includes('TOCCHIEN') || rawGame.includes('WILDRIFT') || rawGame === 'WR' || rawService.includes('TOCCHIEN')) {
        gameLabel = 'Tốc Chiến';
      } else if (rawGame.includes('VALORANT') || rawGame.includes('VAL')) {
        gameLabel = 'Valorant';
      } else if (rawGame === 'TFT' || rawGame.includes('TEAMFIGHT') || rawGame.includes('DTCL')) {
        gameLabel = 'TFT / ĐTCL';
      }

      let serviceLabel = 'Cày Rank';
      if (rawService.includes('TOP_TUONG') || rawService.includes('TOP-TUONG')) {
        serviceLabel = 'Cày Top Tướng';
      } else if (rawService.includes('STAR') || rawService.includes('SAO')) {
        serviceLabel = 'Cày Sao';
      } else if (rawService.includes('NET') || rawService.includes('WIN')) {
        serviceLabel = 'Cày Điểm / Net Wins';
      } else if (rawService.includes('PLACE') || rawService.includes('PHAN_HANG')) {
        serviceLabel = 'Đấu Phân Hạng';
      } else if (rawService.includes('MASTERY') || rawService.includes('THONG_THAO')) {
        serviceLabel = 'Cày Thông Thạo';
      } else if (rawService.includes('MATCH')) {
        serviceLabel = 'Cày Số Trận';
      } else if (rawService.includes('COACH')) {
        serviceLabel = 'Coaching 1-1';
      }

      return {
        _id: `${gameLabel} - ${serviceLabel}`,
        name: `${gameLabel} - ${serviceLabel}`,
        game: gameLabel,
        service: serviceLabel,
        rawService: item._id?.service,
        rawGame: item._id?.game,
        count: item.count,
        totalAmount: item.totalAmount || 0,
      };
    });

    // 7. Top Boosters by Earnings
    const topBoostersMatch: any = {
      ...orderNotTest,
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
      boosterId: orderNotTest.boosterId
        ? { ...orderNotTest.boosterId, $exists: true, $ne: null }
        : { $exists: true, $ne: null },
    };
    if (hasDateFilter) {
      topBoostersMatch.createdAt = dateFilter;
    }
    const topBoosters = await this.orderModel.aggregate([
      { $match: topBoostersMatch },
      {
        $group: {
          _id: '$boosterId',
          totalEarnings: { $sum: { $ifNull: ['$pricing.booster_earnings', 0] } },
          orderCount: { $sum: 1 },
        },
      },
      { $match: { totalEarnings: { $gt: 0 } } },
      { $sort: { totalEarnings: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'boosterInfo',
        },
      },
      { $unwind: '$boosterInfo' },
      {
        $project: {
          _id: 1,
          totalEarnings: 1,
          orderCount: 1,
          username: '$boosterInfo.username',
          avatar: '$boosterInfo.profile.avatar',
        },
      },
    ]);

    // 8. Top Users by Real Bank Deposit (không tính tiền Admin cộng tay hay thưởng sự kiện)
    const topDepositorsMatch: any = {
      ...txNotTest,
      type: TransactionType.DEPOSIT,
      status: TransactionStatus.SUCCESS,
      'metadata.adjustedBy': { $exists: false },
      'metadata.isEventReward': { $ne: true },
    };
    if (hasDateFilter) {
      topDepositorsMatch.createdAt = dateFilter;
    }
    const topDepositors = await this.transactionModel.aggregate([
      { $match: topDepositorsMatch },
      { $group: { _id: '$userId', totalDeposited: { $sum: { $abs: '$amount' } } } },
      { $sort: { totalDeposited: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo',
        },
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          _id: 1,
          totalDeposited: 1,
          username: '$userInfo.username',
          avatar: '$userInfo.profile.avatar',
        },
      },
    ]);

    // 9. Top Users by Actual Spending (dùng final_amount thực chi, loại đơn tụt điểm hoàn 100%)
    const topSpendersMatch: any = {
      ...orderNotTest,
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
    };
    if (hasDateFilter) {
      topSpendersMatch.createdAt = dateFilter;
    }
    const topSpenders = await this.orderModel.aggregate([
      { $match: topSpendersMatch },
      {
        $group: {
          _id: '$customerId',
          totalSpent: {
            $sum: { $ifNull: ['$pricing.final_amount', '$pricing.total_amount'] },
          },
          orderCount: { $sum: 1 },
        },
      },
      { $match: { totalSpent: { $gt: 0 } } },
      { $sort: { totalSpent: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userInfo',
        },
      },
      { $unwind: '$userInfo' },
      {
        $project: {
          _id: 1,
          totalSpent: 1,
          orderCount: 1,
          username: '$userInfo.username',
          avatar: '$userInfo.profile.avatar',
        },
      },
    ]);

    // 10. Counts, Operational Alerts & Debt Detail Snapshots
    const [
      activeOrders,
      pendingDisputes,
      pendingWithdrawals,
      totalUsers,
      totalBoosters,
      debtorsList,
      topSupplierPayables,
      topCustomerPayables,
    ] = await Promise.all([
      this.orderModel.countDocuments({
        ...orderNotTest,
        status: {
          $in: [
            OrderStatus.PAID,
            OrderStatus.APPROVED,
            OrderStatus.IN_PROGRESS,
          ],
        },
      }),
      this.orderModel.countDocuments({ ...orderNotTest, status: OrderStatus.DISPUTED }),
      this.withdrawalModel.countDocuments({ ...withdrawalNotTest, status: 'PENDING' }),
      this.userModel.countDocuments({ role: UserRole.CUSTOMER, isTestAccount: { $ne: true } }),
      this.userModel.countDocuments({ role: UserRole.BOOSTER, isTestAccount: { $ne: true } }),
      this.userModel
        .find({
          isTestAccount: { $ne: true },
          $or: [{ wallet_balance: { $lt: 0 } }, { 'debt_info.is_in_debt': true }],
        })
        .select('username email role wallet_balance pending_balance debt_info profile.avatar')
        .sort({ wallet_balance: 1 })
        .limit(20)
        .lean(),
      this.userModel
        .find({
          role: UserRole.BOOSTER,
          isTestAccount: { $ne: true },
          $or: [{ wallet_balance: { $gt: 0 } }, { pending_balance: { $gt: 0 } }],
        })
        .select('username email wallet_balance pending_balance profile.avatar')
        .sort({ wallet_balance: -1, pending_balance: -1 })
        .limit(15)
        .lean(),
      this.userModel
        .find({
          role: UserRole.CUSTOMER,
          isTestAccount: { $ne: true },
          wallet_balance: { $gt: 0 },
        })
        .select('username email wallet_balance profile.avatar')
        .sort({ wallet_balance: -1 })
        .limit(15)
        .lean(),
    ]);

    // 10b. Dòng tiền tách bạch V2 (Zero-Wallet: OrderPayment / PayoutRequest / RefundTransaction)
    const v2Setting = await this.settingModel.findOne({ key: 'FINANCE_MODEL_V2_ENABLED' }).lean();
    const v2Enabled = process.env.FINANCE_MODEL_V2_ENABLED === 'true' || v2Setting?.value === true;

    let financeV2 = {
      v2Enabled,
      allTimePaidOrders: 0,
      allTimePaidOrdersCount: 0,
      allTimePayoutsNet: 0,
      allTimePitWithheld: 0,
      allTimeRefundsOut: 0,
      allTimeNetCash: 0,
      periodPaidOrders: 0,
      periodPaidOrdersCount: 0,
      periodPayoutsNet: 0,
      periodPitWithheld: 0,
      periodRefundsOut: 0,
      periodNetCash: 0,
      awaitingPaymentsCount: 0,
    };

    if (this.orderPaymentModel && this.payoutRequestModel && this.refundTransactionModel) {
      const [
        v2PaidAll,
        v2PaidPeriod,
        v2PayoutAll,
        v2PayoutPeriod,
        v2RefundAll,
        v2RefundPeriod,
        v2AwaitingCount,
      ] = await Promise.all([
        this.orderPaymentModel.aggregate([
          { $match: { status: OrderPaymentStatus.PAID, isTest: { $ne: true } } },
          { $group: { _id: null, total: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
        ]),
        this.orderPaymentModel.aggregate([
          {
            $match: {
              status: OrderPaymentStatus.PAID,
              isTest: { $ne: true },
              ...(hasDateFilter ? { paidAt: dateFilter } : {}),
            },
          },
          { $group: { _id: null, total: { $sum: '$paidAmount' }, count: { $sum: 1 } } },
        ]),
        this.payoutRequestModel.aggregate([
          {
            $match: {
              status: { $in: [PayoutRequestStatus.APPROVED, PayoutRequestStatus.PAID] },
              isTest: { $ne: true },
            },
          },
          {
            $group: {
              _id: null,
              net: { $sum: '$netPayoutAmount' },
              pit: { $sum: '$pitTaxAmount' },
            },
          },
        ]),
        this.payoutRequestModel.aggregate([
          {
            $match: {
              status: { $in: [PayoutRequestStatus.APPROVED, PayoutRequestStatus.PAID] },
              isTest: { $ne: true },
              ...(hasDateFilter ? { createdAt: dateFilter } : {}),
            },
          },
          {
            $group: {
              _id: null,
              net: { $sum: '$netPayoutAmount' },
              pit: { $sum: '$pitTaxAmount' },
            },
          },
        ]),
        this.refundTransactionModel.aggregate([
          { $match: { status: RefundTransactionStatus.COMPLETED, isTest: { $ne: true } } },
          { $group: { _id: null, total: { $sum: '$refundAmount' } } },
        ]),
        this.refundTransactionModel.aggregate([
          {
            $match: {
              status: RefundTransactionStatus.COMPLETED,
              isTest: { $ne: true },
              ...(hasDateFilter ? { completedAt: dateFilter } : {}),
            },
          },
          { $group: { _id: null, total: { $sum: '$refundAmount' } } },
        ]),
        this.orderPaymentModel.countDocuments({
          status: OrderPaymentStatus.PENDING,
          isTest: { $ne: true },
        }),
      ]);

      const allPaid = v2PaidAll[0]?.total || 0;
      const allOutNet = v2PayoutAll[0]?.net || 0;
      const allRefund = v2RefundAll[0]?.total || 0;
      const perPaid = v2PaidPeriod[0]?.total || 0;
      const perOutNet = v2PayoutPeriod[0]?.net || 0;
      const perRefund = v2RefundPeriod[0]?.total || 0;

      financeV2 = {
        v2Enabled,
        allTimePaidOrders: allPaid,
        allTimePaidOrdersCount: v2PaidAll[0]?.count || 0,
        allTimePayoutsNet: allOutNet,
        allTimePitWithheld: v2PayoutAll[0]?.pit || 0,
        allTimeRefundsOut: allRefund,
        allTimeNetCash: allPaid - allOutNet - allRefund,
        periodPaidOrders: perPaid,
        periodPaidOrdersCount: v2PaidPeriod[0]?.count || 0,
        periodPayoutsNet: perOutNet,
        periodPitWithheld: v2PayoutPeriod[0]?.pit || 0,
        periodRefundsOut: perRefund,
        periodNetCash: perPaid - perOutNet - perRefund,
        awaitingPaymentsCount: v2AwaitingCount || 0,
      };
    }

    return {
      success: true,
      stats: {
        // Balance Sheet Snapshot (Point-in-time)
        totalUserBalance,
        totalAvailableUserWallet,
        boosterAvailableWallet,
        customerAvailableWallet,
        totalPendingBoosterBalance,
        totalBoosterDebt,
        boostersInDebtCount,
        totalEscrow,
        activeEscrowOrderCount,
        totalPendingWithdrawals,
        pendingWithdrawalsCount,
        totalLiabilities,
        suppliersPayable,
        suppliersReceivable,
        customersPayable,
        realBankDeposits,
        allTimeBoosterRegFees,
        realBankInflows,
        realBankWithdrawals,
        allTimeOperatingExpenses,
        realBankOutflows,
        realBankNetCash,
        adminManualAdds,
        adminManualSubtracts,
        adminManualNet,
        bankSolvency,
        ledgerSolvency,
        // Backwards-compatible aliases
        totalDeposits: realBankDeposits,
        totalWithdrawals: realBankWithdrawals,
        // Period Cash Flow, OPEX & Tax P&L (theo dateRange)
        periodBankDeposits,
        periodBankWithdrawals,
        periodAdminManualAdds,
        periodAdminManualSubtracts,
        periodOperatingExpenses,
        expensesByCategory: periodOpexByCategory || [],
        adminRevenue,
        grossAdminRevenue,
        netAdminRevenue,
        operatingProfitBeforeTax,
        taxConfig,
        estimatedTax,
        netProfitAfterTax,
        totalPlatformFees,
        totalWithdrawalFees,
        totalVipRevenue,
        vipPurchaseCount,
        totalBoosterRegFees,
        boosterRegCount,
        totalPlatformSubsidy,
        allTimeEventCashRewards,
        periodEventCashRewards,
        totalGmv,
        completedOrdersCount,
        // Operational Counters & Debt Snapshots
        activeOrders,
        pendingDisputes,
        pendingWithdrawals,
        totalUsers,
        totalBoosters,
        financeV2,
        debtorsList: debtorsList || [],
        topSupplierPayables: topSupplierPayables || [],
        topCustomerPayables: topCustomerPayables || [],
        // Charts & Leaderboards
        monthlyRevenue: monthlyRevenue || [],
        ordersByService: ordersByService || [],
        topBoosters: topBoosters || [],
        topDepositors: topDepositors || [],
        topSpenders: topSpenders || [],
      },
    };
  }

  // ==========================================================
  // CHI PHÍ VẬN HÀNH (OPEX) & CẤU HÌNH THUẾ & TOP 100 RANKINGS
  // ==========================================================

  async getTop100Rankings(
    type: 'customers' | 'boosters',
    sortBy: string,
    startDate?: string,
    endDate?: string,
  ) {
    const { orderNotTest, txNotTest } = await this.getTestAccountFilter();
    const dateFilter: any = {};
    if (startDate) dateFilter.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setDate(end.getDate() + 1);
      dateFilter.$lt = end;
    }
    const hasDateFilter = Object.keys(dateFilter).length > 0;

    if (type === 'customers') {
      if (sortBy === 'deposits') {
        const match: any = {
          ...txNotTest,
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.SUCCESS,
          'metadata.adjustedBy': { $exists: false },
          'metadata.isEventReward': { $ne: true },
        };
        if (hasDateFilter) match.createdAt = dateFilter;

        const items = await this.transactionModel.aggregate([
          { $match: match },
          {
            $group: {
              _id: '$userId',
              totalDeposited: { $sum: { $abs: '$amount' } },
              depositCount: { $sum: 1 },
            },
          },
          { $sort: { totalDeposited: -1 } },
          { $limit: 100 },
          {
            $lookup: {
              from: 'users',
              localField: '_id',
              foreignField: '_id',
              as: 'userInfo',
            },
          },
          { $unwind: '$userInfo' },
          {
            $project: {
              _id: 1,
              username: '$userInfo.username',
              email: '$userInfo.email',
              avatar: '$userInfo.profile.avatar',
              totalDeposited: 1,
              depositCount: 1,
            },
          },
        ]);
        return { success: true, type, sortBy, items };
      }

      // spent | orders
      const match: any = { ...orderNotTest, status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] } };
      if (hasDateFilter) match.createdAt = dateFilter;

      const sortStage: Record<string, 1 | -1> =
        sortBy === 'orders'
          ? { orderCount: -1, totalSpent: -1 }
          : { totalSpent: -1, orderCount: -1 };

      const items = await this.orderModel.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$customerId',
            totalSpent: {
              $sum: { $ifNull: ['$pricing.final_amount', '$pricing.total_amount'] },
            },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: sortStage },
        { $limit: 100 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'userInfo',
          },
        },
        { $unwind: '$userInfo' },
        {
          $project: {
            _id: 1,
            username: '$userInfo.username',
            email: '$userInfo.email',
            avatar: '$userInfo.profile.avatar',
            totalSpent: 1,
            orderCount: 1,
          },
        },
      ]);
      return { success: true, type, sortBy, items };
    }

    // type === 'boosters': rating | orders | earnings
    const match: any = {
      ...orderNotTest,
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
      boosterId: orderNotTest.boosterId
        ? { ...orderNotTest.boosterId, $exists: true, $ne: null }
        : { $exists: true, $ne: null },
    };
    if (hasDateFilter) match.createdAt = dateFilter;

    const sortStage: Record<string, 1 | -1> =
      sortBy === 'rating'
        ? { avgRating: -1, ratingCount: -1, orderCount: -1 }
        : sortBy === 'orders'
          ? { orderCount: -1, totalEarnings: -1 }
          : { totalEarnings: -1, orderCount: -1 };

    const items = await this.orderModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: '$boosterId',
          totalEarnings: { $sum: { $ifNull: ['$pricing.booster_earnings', 0] } },
          orderCount: { $sum: 1 },
          ratingSum: {
            $sum: {
              $cond: [{ $gt: ['$rating.stars', 0] }, '$rating.stars', 0],
            },
          },
          ratingCount: {
            $sum: {
              $cond: [{ $gt: ['$rating.stars', 0] }, 1, 0],
            },
          },
        },
      },
      {
        $addFields: {
          avgRating: {
            $cond: [
              { $gt: ['$ratingCount', 0] },
              { $round: [{ $divide: ['$ratingSum', '$ratingCount'] }, 2] },
              0,
            ],
          },
        },
      },
      { $sort: sortStage },
      { $limit: 100 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'boosterInfo',
        },
      },
      { $unwind: '$boosterInfo' },
      {
        $project: {
          _id: 1,
          username: '$boosterInfo.username',
          email: '$boosterInfo.email',
          avatar: '$boosterInfo.profile.avatar',
          totalEarnings: 1,
          orderCount: 1,
          avgRating: 1,
          ratingCount: 1,
        },
      },
    ]);

    return { success: true, type, sortBy, items };
  }


  async getGameMetrics(): Promise<Record<string, any>> {
    const { orderNotTest } = await this.getTestAccountFilter();
    return computeGameMetricsMap(
      this.orderModel,
      this.boosterProfileModel,
      this.userModel,
      orderNotTest,
    );
  }

  // 13. Tích hợp TrafficPeak API
  private getTrafficApiKey(): string {
    return process.env.PEAK_TRAFFIC_API_KEY || 'tp_live_GKMs5ZzrGUrk_EFf64UdhC278vuL2vJHJtAlkPXMEsF0d';
  }

  async getTrafficSummary(): Promise<any> {
    const apiKey = this.getTrafficApiKey();
    try {
      const headers = { Authorization: `Bearer ${apiKey}` };
      const [resMe, resBalance, resProjects] = await Promise.all([
        fetch('https://api.trafficpeak.io/v1/public/me', { headers }).then((r) => r.json()),
        fetch('https://api.trafficpeak.io/v1/public/balance', { headers }).then((r) => r.json()),
        fetch('https://api.trafficpeak.io/v1/public/projects', { headers }).then((r) => r.json()),
      ]);

      return {
        success: true,
        account: resMe,
        balance: resBalance,
        projects: resProjects?.data || [],
        totalProjects: resProjects?.pagination?.totalItems || 0,
      };
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Không thể kết nối TrafficPeak API',
      };
    }
  }

  async createTrafficProject(body: any): Promise<any> {
    const apiKey = this.getTrafficApiKey();
    const idempotencyKey = 'lr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

    const payload: any = {
      title: body.title || 'LeoRank Traffic Campaign',
      type: body.type || 'direct',
      domain: body.domain || 'leorankgg.vn',
      visitorsPerDay: Number(body.visitorsPerDay || 500),
    };

    if (body.countryCodes && Array.isArray(body.countryCodes)) {
      payload.countryCodes = body.countryCodes;
    }

    const res = await fetch('https://api.trafficpeak.io/v1/public/projects', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    // Nếu là chiến dịch SERP và có danh sách keywords
    if (res.ok && body.type === 'serp' && Array.isArray(body.keywords) && body.keywords.length > 0) {
      try {
        await fetch('https://api.trafficpeak.io/v1/public/serp/keywords', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            domain: body.domain || 'leorankgg.vn',
            keywords: body.keywords,
            countryCodes: body.countryCodes || ['VN'],
          }),
        });
      } catch (err) {
        console.error('Lỗi khi thêm keywords cho TrafficPeak project:', err);
      }
    }

    return {
      success: res.ok,
      data,
    };
  }

  async addTrafficKeywords(body: any): Promise<any> {
    const apiKey = this.getTrafficApiKey();
    const res = await fetch('https://api.trafficpeak.io/v1/public/serp/keywords', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        domain: body.domain || 'leorankgg.vn',
        keywords: body.keywords || [],
        countryCodes: body.countryCodes || ['VN'],
      }),
    });

    const data = await res.json();
    return {
      success: res.ok,
      data,
    };
  }

  /**
   * Lấy danh mục sự kiện (Admin)
   */
}

import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';

import { IUser, UserRole } from '../../database/schemas/User';
import { IOrder, OrderStatus } from '../../database/schemas/Order';
import {
  ITransaction,
  TransactionType,
  TransactionStatus,
} from '../../database/schemas/Transaction';
import { IBoosterApplication } from '../../database/schemas/BoosterApplication';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IBlog } from '../../database/schemas/Blog';
import { IWithdrawal } from '../../database/schemas/Withdrawal';
import { IAuditLog } from '../../database/schemas/AuditLog';
import { IBoosterProfile } from '../../database/schemas/BoosterProfile';
import {
  IOperatingExpense,
  ExpenseCategory,
  ExpenseCycle,
} from '../../database/schemas/OperatingExpense';
import { getClientIp } from '../../common/utils/ip.util';
import { encryptSecret, decryptSecret } from '../../common/utils/crypto.util';
import { LoyaltyService } from '../loyalty/loyalty.service';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../../common/mail.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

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
  ) {}

  async getStats(startDate?: string, endDate?: string): Promise<any> {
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

    // 1. TÁCH RÕ CÁC NHÓM SỐ DƯ & CÔNG NỢ THEO ĐỐI TƯỢNG (Nhà cung cấp Booster vs Khách hàng)
    const userWalletByRoleAgg = await this.userModel.aggregate([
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
      { $match: { status: { $in: activeEscrowStatuses } } },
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
      { $match: { status: TransactionStatus.SUCCESS } },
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
          withdrawFee: { $ifNull: ['$metadata.fee', 0] },
        },
      },
      {
        $group: {
          _id: { type: '$type', isAdminAdjusted: '$isAdminAdjusted' },
          totalAmount: { $sum: '$amount' },
          totalAbsAmount: { $sum: { $abs: '$amount' } },
          totalWithdrawFee: { $sum: '$withdrawFee' },
          count: { $sum: 1 },
        },
      },
    ]);

    const realBankDeposits =
      allTimeTxAgg.find(
        (t) => t._id.type === TransactionType.DEPOSIT && !t._id.isAdminAdjusted,
      )?.totalAbsAmount || 0;
    const allTimeBoosterRegFees = allTimeTxAgg
      .filter((t) => t._id.type === TransactionType.BOOSTER_REGISTRATION_FEE)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const adminManualAdds =
      allTimeTxAgg.find(
        (t) => t._id.type === TransactionType.DEPOSIT && t._id.isAdminAdjusted,
      )?.totalAbsAmount || 0;
    const adminManualSubtracts =
      allTimeTxAgg.find(
        (t) => t._id.type === TransactionType.DISPUTE_PENALTY && t._id.isAdminAdjusted,
      )?.totalAbsAmount || 0;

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
    const periodTxMatch: any = { status: TransactionStatus.SUCCESS };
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
          withdrawFee: { $ifNull: ['$metadata.fee', 0] },
        },
      },
      {
        $group: {
          _id: { type: '$type', isAdminAdjusted: '$isAdminAdjusted' },
          totalAbsAmount: { $sum: { $abs: '$amount' } },
          totalWithdrawFee: { $sum: '$withdrawFee' },
        },
      },
    ]);

    const periodBankDeposits =
      periodTxAgg.find(
        (t) => t._id.type === TransactionType.DEPOSIT && !t._id.isAdminAdjusted,
      )?.totalAbsAmount || 0;
    const periodAdminManualAdds =
      periodTxAgg.find(
        (t) => t._id.type === TransactionType.DEPOSIT && t._id.isAdminAdjusted,
      )?.totalAbsAmount || 0;
    const periodAdminManualSubtracts =
      periodTxAgg.find(
        (t) => t._id.type === TransactionType.DISPUTE_PENALTY && t._id.isAdminAdjusted,
      )?.totalAbsAmount || 0;
    const periodWithdrawalsGross = periodTxAgg
      .filter((t) => t._id.type === TransactionType.WITHDRAWAL)
      .reduce((sum, t) => sum + (t.totalAbsAmount || 0), 0);
    const totalWithdrawalFees = periodTxAgg
      .filter((t) => t._id.type === TransactionType.WITHDRAWAL)
      .reduce((sum, t) => sum + (t.totalWithdrawFee || 0), 0);
    const periodBankWithdrawals = Math.max(0, periodWithdrawalsGross - totalWithdrawalFees);

    // 4. DOANH THU & LỢI NHUẬN RÒNG ADMIN TRONG KỲ (Period P&L)
    const completedOrdersMatch: any = {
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
      type: TransactionType.VIP_PURCHASE,
      status: TransactionStatus.SUCCESS,
    };
    const boosterRegMatch: any = {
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
    const netAdminRevenue = grossAdminRevenue - totalPlatformSubsidy;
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

    // 6. Thống kê theo loại dịch vụ & Tựa game (Chuẩn Multi-Game All-to-All)
    const ordersByServiceMatch: any = {};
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
      if (rawService.includes('STAR') || rawService.includes('SAO')) {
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
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
      boosterId: { $exists: true, $ne: null },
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

    // 8. Top Users by Real Bank Deposit (không tính tiền Admin cộng tay)
    const topDepositorsMatch: any = {
      type: TransactionType.DEPOSIT,
      status: TransactionStatus.SUCCESS,
      'metadata.adjustedBy': { $exists: false },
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
        status: {
          $in: [
            OrderStatus.PAID,
            OrderStatus.APPROVED,
            OrderStatus.IN_PROGRESS,
          ],
        },
      }),
      this.orderModel.countDocuments({ status: OrderStatus.DISPUTED }),
      this.withdrawalModel.countDocuments({ status: 'PENDING' }),
      this.userModel.countDocuments({ role: UserRole.CUSTOMER }),
      this.userModel.countDocuments({ role: UserRole.BOOSTER }),
      this.userModel
        .find({
          $or: [{ wallet_balance: { $lt: 0 } }, { 'debt_info.is_in_debt': true }],
        })
        .select('username email role wallet_balance pending_balance debt_info profile.avatar')
        .sort({ wallet_balance: 1 })
        .limit(20)
        .lean(),
      this.userModel
        .find({
          role: UserRole.BOOSTER,
          $or: [{ wallet_balance: { $gt: 0 } }, { pending_balance: { $gt: 0 } }],
        })
        .select('username email wallet_balance pending_balance profile.avatar')
        .sort({ wallet_balance: -1, pending_balance: -1 })
        .limit(15)
        .lean(),
      this.userModel
        .find({
          role: UserRole.CUSTOMER,
          wallet_balance: { $gt: 0 },
        })
        .select('username email wallet_balance profile.avatar')
        .sort({ wallet_balance: -1 })
        .limit(15)
        .lean(),
    ]);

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
        totalGmv,
        completedOrdersCount,
        // Operational Counters & Debt Snapshots
        activeOrders,
        pendingDisputes,
        pendingWithdrawals,
        totalUsers,
        totalBoosters,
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
  async listOperatingExpenses(startDate?: string, endDate?: string, category?: string) {
    const filter: any = {};
    if (startDate || endDate) {
      filter.expenseDate = {};
      if (startDate) filter.expenseDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setDate(end.getDate() + 1);
        filter.expenseDate.$lt = end;
      }
    }
    if (category && category !== 'ALL') {
      filter.category = category;
    }

    const expenses = await this.expenseModel
      .find(filter)
      .sort({ expenseDate: -1, createdAt: -1 })
      .limit(200)
      .lean();
    const totalAmount = expenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    return { success: true, expenses, totalAmount };
  }

  async createOperatingExpense(
    dto: {
      title: string;
      category?: ExpenseCategory;
      amount: number;
      cycle?: ExpenseCycle;
      expenseDate?: string;
      note?: string;
    },
    adminId?: string,
  ) {
    const title = (dto.title || '').trim();
    const amount = Number(dto.amount);
    if (!title) throw new BadRequestException('Vui lòng nhập tên khoản chi phí');
    if (Number.isNaN(amount) || amount <= 0) {
      throw new BadRequestException('Số tiền chi phí phải lớn hơn 0 đ');
    }

    const expense = await this.expenseModel.create({
      title,
      category: dto.category || 'OTHER',
      amount: Math.round(amount),
      cycle: dto.cycle || 'ONE_TIME',
      expenseDate: dto.expenseDate ? new Date(dto.expenseDate) : new Date(),
      note: (dto.note || '').trim(),
      createdBy: adminId ? new Types.ObjectId(adminId) : undefined,
    });

    return { success: true, expense };
  }

  async deleteOperatingExpense(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('ID khoản chi không hợp lệ');
    }
    const deleted = await this.expenseModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Không tìm thấy khoản chi phí');
    return { success: true, message: 'Đã xóa khoản chi phí vận hành' };
  }

  async updateTaxConfig(dto: {
    mode?: 'REVENUE_PERCENT' | 'PROFIT_PERCENT';
    revenueTaxRate?: number;
    profitTaxRate?: number;
  }) {
    const mode = dto.mode === 'PROFIT_PERCENT' ? 'PROFIT_PERCENT' : 'REVENUE_PERCENT';
    const revenueTaxRate = Math.min(100, Math.max(0, Number(dto.revenueTaxRate ?? 7)));
    const profitTaxRate = Math.min(100, Math.max(0, Number(dto.profitTaxRate ?? 20)));

    const value = { mode, revenueTaxRate, profitTaxRate };
    await this.settingModel.findOneAndUpdate(
      { key: 'ADMIN_TAX_CONFIG' },
      {
        key: 'ADMIN_TAX_CONFIG',
        value,
        description: 'Cấu hình phương pháp tính thuế dự kiến trên Admin Dashboard',
      },
      { upsert: true, new: true },
    );
    return { success: true, taxConfig: value };
  }

  async getTop100Rankings(
    type: 'customers' | 'boosters',
    sortBy: string,
    startDate?: string,
    endDate?: string,
  ) {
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
          type: TransactionType.DEPOSIT,
          status: TransactionStatus.SUCCESS,
          'metadata.adjustedBy': { $exists: false },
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
      const match: any = { status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] } };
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
      status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
      boosterId: { $exists: true, $ne: null },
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

  private readonly FINANCIAL_RESET_PURGE_COLLECTIONS: Array<{ name: string; label: string }> = [
    { name: 'orders', label: 'Đơn hàng cày thuê' },
    { name: 'transactions', label: 'Lịch sử giao dịch ví & cọc' },
    { name: 'withdrawals', label: 'Yêu cầu rút tiền' },
    { name: 'pointtransactions', label: 'Giao dịch điểm tích lũy' },
    { name: 'unmatcheddeposits', label: 'Tiền nạp chờ khớp thủ công' },
    { name: 'webhooklogs', label: 'Nhật ký Webhook SePay' },
    { name: 'notifications', label: 'Thông báo hệ thống' },
    { name: 'messages', label: 'Tin nhắn chat trong đơn' },
    { name: 'rankhistories', label: 'Lịch sử biến động Rank' },
    { name: 'boosterrankinghistories', label: 'Lịch sử BXH Booster' },
  ];

  private readonly FINANCIAL_RESET_PROTECTED_COLLECTIONS: Array<{ name: string; label: string }> = [
    { name: 'users', label: 'Tài khoản Admin, Booster & Khách hàng' },
    { name: 'boosterprofiles', label: 'Hồ sơ Booster, Game & Bảng giá cá nhân' },
    { name: 'games', label: 'Danh mục Tựa Game' },
    { name: 'gameservicetemplates', label: 'Bảng giá & Mẫu dịch vụ chuẩn' },
    { name: 'systemsettings', label: 'Cấu hình hệ thống, phí sàn & ngân hàng' },
    { name: 'vouchers', label: 'Mã giảm giá / Khuyến mãi' },
    { name: 'blogs', label: 'Bài viết tin tức & hướng dẫn' },
    { name: 'rankingconfigs', label: 'Cấu hình VIP & Thưởng' },
  ];

  async previewFinancialReset(): Promise<any> {
    const db = this.connection.db;
    if (!db) {
      throw new BadRequestException('Không thể kết nối cơ sở dữ liệu để xem trước');
    }

    const purgeCollections = await Promise.all(
      this.FINANCIAL_RESET_PURGE_COLLECTIONS.map(async (item) => {
        try {
          const count = await db.collection(item.name).countDocuments();
          return { ...item, count };
        } catch {
          return { ...item, count: 0 };
        }
      }),
    );

    const protectedCollections = await Promise.all(
      this.FINANCIAL_RESET_PROTECTED_COLLECTIONS.map(async (item) => {
        try {
          const count = await db.collection(item.name).countDocuments();
          return { ...item, count };
        } catch {
          return { ...item, count: 0 };
        }
      }),
    );

    const walletSummaryAgg = await this.userModel.aggregate([
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          usersWithNonZeroBalance: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $ne: ['$wallet_balance', 0] },
                    { $ne: ['$pending_balance', 0] },
                    { $eq: ['$debt_info.is_in_debt', true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          totalAvailableWallet: {
            $sum: { $cond: [{ $gt: ['$wallet_balance', 0] }, '$wallet_balance', 0] },
          },
          totalPendingBalance: {
            $sum: { $cond: [{ $gt: ['$pending_balance', 0] }, '$pending_balance', 0] },
          },
          totalBoosterDebt: {
            $sum: { $cond: [{ $lt: ['$wallet_balance', 0] }, { $abs: '$wallet_balance' }, 0] },
          },
        },
      },
    ]);

    const totalPurgeDocs = purgeCollections.reduce((sum, c) => sum + c.count, 0);

    return {
      success: true,
      preview: {
        confirmPhrase: 'RESET LEORANK',
        totalPurgeDocs,
        purgeCollections,
        protectedCollections,
        wallets: {
          totalUsers: walletSummaryAgg[0]?.totalUsers || 0,
          usersWithNonZeroBalance: walletSummaryAgg[0]?.usersWithNonZeroBalance || 0,
          totalAvailableWallet: walletSummaryAgg[0]?.totalAvailableWallet || 0,
          totalPendingBalance: walletSummaryAgg[0]?.totalPendingBalance || 0,
          totalBoosterDebt: walletSummaryAgg[0]?.totalBoosterDebt || 0,
        },
      },
    };
  }

  async executeFinancialReset(
    confirmPhrase: string,
    adminId?: string,
    req?: any,
  ): Promise<any> {
    if ((confirmPhrase || '').trim().toUpperCase() !== 'RESET LEORANK') {
      throw new BadRequestException(
        'Cụm từ xác nhận không chính xác. Vui lòng nhập đúng: RESET LEORANK',
      );
    }

    const db = this.connection.db;
    if (!db) {
      throw new BadRequestException('Không thể kết nối cơ sở dữ liệu');
    }

    // Chụp snapshot số liệu trước khi xóa để lưu AuditLog
    const beforePreview = await this.previewFinancialReset();

    const deletedCounts: Record<string, number> = {};
    let totalDeleted = 0;

    for (const item of this.FINANCIAL_RESET_PURGE_COLLECTIONS) {
      try {
        const res = await db.collection(item.name).deleteMany({});
        const deleted = res.deletedCount || 0;
        deletedCounts[item.name] = deleted;
        totalDeleted += deleted;
      } catch (err: any) {
        this.logger.warn(`Failed to purge collection ${item.name}: ${err.message}`);
        deletedCounts[item.name] = 0;
      }
    }

    // Đặt lại toàn bộ số dư ví, công nợ và thống kê đơn test của User về 0 (giữ nguyên tài khoản, mật khẩu, role, cấu hình Booster)
    const userResetRes = await db.collection('users').updateMany(
      {},
      {
        $set: {
          wallet_balance: 0,
          pending_balance: 0,
          held_balance: 0,
          deposit_spent: 0,
          loyalty_points: 0,
          orders_completed: 0,
          orders_cancelled: 0,
          'debt_info.is_in_debt': false,
          'debt_info.reminder_count': 0,
          'booster_info.completed_orders': 0,
        },
        $unset: {
          'debt_info.ban_deadline': '',
          'debt_info.last_reminded_at': '',
        },
      },
    );

    // Đặt lại bộ đếm đơn hoàn thành trên BoosterProfile về 0 (giữ nguyên bảng giá, game, dịch vụ)
    try {
      await db.collection('boosterprofiles').updateMany(
        {},
        { $set: { completedOrders: 0 } },
      );
    } catch {
      // Non-blocking
    }

    const resetAt = new Date();
    if (adminId) {
      await this.createAuditLog({
        actorId: adminId,
        action: 'FINANCIAL_RESET',
        description: `Admin đã reset toàn bộ số liệu tài chính & đơn hàng test về 0 đ (đã xóa ${totalDeleted} bản ghi, đặt lại ví của ${userResetRes.modifiedCount} tài khoản).`,
        metadata: {
          totalDeleted,
          deletedCounts,
          usersModified: userResetRes.modifiedCount,
          beforeWallets: beforePreview.preview.wallets,
          resetAt,
        },
        ipAddress: req ? getClientIp(req) : '127.0.0.1',
      });
    }

    this.logger.warn(
      `🧹 [FINANCIAL_RESET] Admin ${adminId || 'unknown'} purged ${totalDeleted} docs and reset ${userResetRes.modifiedCount} user wallets to 0 VND.`,
    );

    return {
      success: true,
      message: `Đã reset sạch toàn bộ số liệu tài chính về 0 đ (${totalDeleted} bản ghi giao dịch/đơn test đã xóa).`,
      totalDeleted,
      deletedCounts,
      usersReset: userResetRes.modifiedCount,
      resetAt,
    };
  }

  async listUsers(
    page = 1,
    limit = 20,
    search?: string,
    startDate?: string,
    endDate?: string,
  ): Promise<any> {
    const skip = (page - 1) * limit;
    const filter: any = {};
    if (search && search.trim()) {
      const q = search.trim();
      filter.$or = [
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const [
      users,
      totalUsers,
      totalAllUsers,
      totalCustomers,
      totalBoosters,
      filteredCustomers,
      bannedCount,
    ] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-password_hash')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(filter),
      this.userModel.countDocuments({}),
      this.userModel.countDocuments({ role: UserRole.CUSTOMER }),
      this.userModel.countDocuments({ role: UserRole.BOOSTER }),
      this.userModel.countDocuments({ ...filter, role: UserRole.CUSTOMER }),
      this.userModel.countDocuments({ ...filter, isBanned: true }),
    ]);

    const usersWithStats = await Promise.all(
      users.map(async (user: any) => {
        const [totalOrders, completedOrders, totalSpentAgg] = await Promise.all([
          this.orderModel.countDocuments({ customerId: user._id }),
          this.orderModel.countDocuments({
            customerId: user._id,
            status: OrderStatus.COMPLETED,
          }),
          this.orderModel.aggregate([
            {
              $match: {
                customerId: user._id,
                status: { $in: [OrderStatus.COMPLETED, 'SETTLED'] },
              },
            },
            {
              $group: {
                _id: null,
                total: { $sum: { $ifNull: ['$pricing.final_amount', '$pricing.total_amount'] } },
              },
            },
          ]),
        ]);

        let isBanned = user.isBanned;
        if (isBanned && user.banned_until && new Date() > new Date(user.banned_until)) {
          isBanned = false;
        }

        return {
          ...user,
          isBanned,
          stats: {
            totalOrders: totalOrders || 0,
            completedOrders: completedOrders || 0,
            totalSpent: totalSpentAgg[0]?.total || 0,
          },
        };
      }),
    );

    const totalPages = Math.max(1, Math.ceil(totalUsers / limit));

    return {
      success: true,
      users: usersWithStats,
      pagination: { page, totalPages, totalUsers },
      summary: {
        totalAllUsers,
        totalCustomers,
        totalBoosters,
        filteredTotal: totalUsers,
        filteredCustomers,
        bannedCount,
      },
      total: totalUsers,
      totalPages,
      currentPage: page,
    };
  }

  async getBoosters(query: {
    tab?: string;
    page?: number;
    limit?: number;
    search?: string;
    sort?: string;
  }): Promise<any> {
    if (query.tab === 'applications') {
      const apps = await this.boosterAppModel
        .find()
        .populate('userId', 'username email profile')
        .sort({ createdAt: -1 })
        .lean();
      return { success: true, applications: apps };
    }

    const page = parseInt(String(query.page || '1'));
    const limit = parseInt(String(query.limit || '10'));
    const search = query.search || '';
    const sort = query.sort || 'newest';

    const filter: any = { role: UserRole.BOOSTER };
    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      filter.$or = [
        { username: searchRegex },
        { email: searchRegex },
        { phoneNumber: searchRegex },
        { 'booster_info.ingame_name': searchRegex },
      ];
    }

    let sortOption: any = { createdAt: -1 };
    if (sort === 'rating') sortOption = { 'booster_info.rating': -1 };
    if (sort === 'orders') sortOption = { 'booster_info.completed_orders': -1 };
    if (sort === 'oldest') sortOption = { createdAt: 1 };

    const skip = (page - 1) * limit;

    const [boosters, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select('-password_hash')
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      this.userModel.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);

    const boosterUserIds = boosters.map((b) => b._id);
    const profiles = await this.boosterProfileModel
      .find({ userId: { $in: boosterUserIds } })
      .lean();
    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]));
    const boostersWithProfile = boosters.map((b) => ({
      ...b,
      boosterProfile: profileMap.get(b._id.toString()) || null,
    }));

    return {
      success: true,
      boosters: boostersWithProfile,
      total,
      totalPages,
      currentPage: page,
    };
  }

  async createBooster(body: {
    userId?: string;
    username?: string;
    email?: string;
    password?: string;
    displayName?: string;
    bio?: string;
    rating?: number;
    completedOrders?: number;
    gameCode?: string;
    ranks?: string[];
    servers?: string[];
  }): Promise<any> {
    let targetUser: any;

    if (body.userId) {
      targetUser = await this.userModel.findById(body.userId);
      if (!targetUser) {
        throw new NotFoundException('Không tìm thấy người dùng được chọn');
      }
      targetUser.role = UserRole.BOOSTER;
      if (body.displayName) {
        if (!targetUser.profile) targetUser.profile = {};
        targetUser.profile.full_name = body.displayName;
      }
      await targetUser.save();
    } else {
      if (!body.username || !body.email || !body.password) {
        throw new BadRequestException('Vui lòng cung cấp username, email và password');
      }
      const existing = await this.userModel.findOne({
        $or: [{ email: body.email.toLowerCase() }, { username: body.username }],
      });
      if (existing) {
        throw new BadRequestException('Email hoặc tên đăng nhập đã được sử dụng');
      }
      const salt = await bcrypt.genSalt(10);
      const password_hash = await bcrypt.hash(body.password, salt);

      targetUser = await this.userModel.create({
        username: body.username,
        email: body.email.toLowerCase(),
        password_hash,
        role: UserRole.BOOSTER,
        isEmailVerified: true,
        profile: {
          full_name: body.displayName || body.username,
        },
      });
    }

    const defaultGame = {
      gameCode: body.gameCode || 'LOL',
      ranks: body.ranks && body.ranks.length > 0 ? body.ranks : ['CHALLENGER'],
      servers: body.servers && body.servers.length > 0 ? body.servers : ['VN'],
    };

    const profile = await this.boosterProfileModel.findOneAndUpdate(
      { userId: targetUser._id },
      {
        displayName: body.displayName || targetUser.profile?.full_name || targetUser.username,
        bio: body.bio || 'Booster LeoRank chuyên nghiệp',
        rating: body.rating ?? 5.0,
        completedOrders: body.completedOrders ?? 0,
        games: [defaultGame],
      },
      { upsert: true, new: true },
    );

    return {
      success: true,
      message: 'Tạo hoặc thăng cấp Booster thành công',
      user: targetUser,
      profile,
    };
  }

  async editBoosterProfile(
    userId: string,
    body: {
      displayName?: string;
      bio?: string;
      rating?: number;
      completedOrders?: number;
      games?: any[];
      isBanned?: boolean;
    },
  ): Promise<any> {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy Booster');

    if (body.isBanned !== undefined) {
      user.isBanned = body.isBanned;
      await user.save();
    }

    const updateData: any = {};
    if (body.displayName !== undefined) updateData.displayName = body.displayName;
    if (body.bio !== undefined) updateData.bio = body.bio;
    if (body.rating !== undefined) updateData.rating = body.rating;
    if (body.completedOrders !== undefined) updateData.completedOrders = body.completedOrders;
    if (body.games !== undefined) updateData.games = body.games;

    const profile = await this.boosterProfileModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId) },
      updateData,
      { upsert: true, new: true },
    );

    return {
      success: true,
      message: 'Cập nhật hồ sơ Booster thành công',
      profile,
    };
  }

  // --- QUẢN LÝ NHÂN VIÊN (STAFF & PERMISSIONS) ---

  async listStaffs(search?: string): Promise<any> {
    const filter: any = {
      role: { $in: [UserRole.STAFF, UserRole.ADMIN] },
    };
    if (search) {
      const searchRegex = { $regex: search, $options: 'i' };
      filter.$or = [{ username: searchRegex }, { email: searchRegex }];
    }

    const staffs = await this.userModel
      .find(filter)
      .select('-password_hash')
      .sort({ createdAt: -1 })
      .lean();

    return { success: true, staffs };
  }

  async assignStaff(body: {
    userId?: string;
    username?: string;
    email?: string;
    password?: string;
    permissions?: string[];
  }): Promise<any> {
    const defaultPermissions = [
      'users',
      'disputes',
      'deposits',
      'cron',
      'settings',
      'blogs',
      'orders',
      'boosters',
    ];
    const permissions = body.permissions || defaultPermissions;

    if (body.userId) {
      const user = await this.userModel.findById(body.userId);
      if (!user) throw new NotFoundException('Không tìm thấy người dùng');
      user.role = UserRole.STAFF;
      user.staff_permissions = permissions;
      await user.save();
      return { success: true, message: 'Đã phân quyền Nhân viên thành công', user };
    }

    if (!body.username || !body.email || !body.password) {
      throw new BadRequestException('Vui lòng cung cấp username, email và mật khẩu');
    }

    const existing = await this.userModel.findOne({
      $or: [{ email: body.email.toLowerCase() }, { username: body.username }],
    });
    if (existing) {
      throw new BadRequestException('Email hoặc tên đăng nhập đã tồn tại');
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(body.password, salt);

    const newUser = await this.userModel.create({
      username: body.username,
      email: body.email.toLowerCase(),
      password_hash,
      role: UserRole.STAFF,
      isEmailVerified: true,
      staff_permissions: permissions,
      profile: { full_name: body.username },
    });

    return { success: true, message: 'Tạo tài khoản Nhân viên thành công', user: newUser };
  }

  async updateStaffPermissions(userId: string, permissions: string[]): Promise<any> {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy nhân viên');
    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN) {
      throw new BadRequestException('Tài khoản này không phải nhân viên');
    }

    user.staff_permissions = permissions;
    await user.save();

    return {
      success: true,
      message: 'Cập nhật quyền hạn nhân viên thành công',
      staff_permissions: user.staff_permissions,
    };
  }

  async removeStaff(userId: string): Promise<any> {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy nhân viên');
    if (user.role === UserRole.ADMIN) {
      throw new BadRequestException('Không thể thu hồi quyền của Quản trị viên tối cao');
    }

    user.role = UserRole.CUSTOMER;
    user.staff_permissions = [];
    await user.save();

    return { success: true, message: 'Đã thu hồi quyền nhân viên, tài khoản về vai trò Khách hàng' };
  }

  async demoteBooster(userId: string, reason?: string): Promise<any> {
    await this.userModel.findByIdAndUpdate(userId, { role: UserRole.CUSTOMER });
    await this.boosterAppModel.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), status: 'approved' },
      {
        status: 'rejected',
        depositStatus: 'refunded',
        note: reason ? `Admin hủy tư cách: ${reason}` : 'Admin hủy tư cách Booster',
      },
    );
    return { success: true, message: 'Đã hủy tư cách Booster thành công' };
  }

  async toggleBanUser(
    userId: string,
    isBanned: boolean,
    options?: { durationHours?: number; bannedUntil?: string; reason?: string },
  ) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    if (!isBanned) {
      user.isBanned = false;
      user.banned_until = null;
      user.ban_reason = null;
      user.banned_at = null;
      await user.save();
      return { success: true, message: 'Đã mở khóa tài khoản thành công', isBanned: false, user };
    }

    let banDeadline: Date | null = null;
    if (options?.bannedUntil) {
      banDeadline = new Date(options.bannedUntil);
    } else if (options?.durationHours && options.durationHours > 0) {
      banDeadline = new Date(Date.now() + options.durationHours * 60 * 60 * 1000);
    }

    user.isBanned = true;
    user.banned_until = banDeadline;
    user.ban_reason = options?.reason?.trim() || 'Vi phạm chính sách cộng đồng LeoRank';
    user.banned_at = new Date();
    await user.save();

    return {
      success: true,
      message: banDeadline
        ? `Đã khóa tài khoản đến ${banDeadline.toLocaleString('vi-VN')}`
        : 'Đã khóa tài khoản vĩnh viễn',
      isBanned: true,
      bannedUntil: banDeadline,
      user,
    };
  }

  async adjustBalance(
    userId: string,
    amount: number,
    type: 'ADD' | 'SUBTRACT' = 'ADD',
    reason?: string,
    adminId?: string,
    req?: any,
  ) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    const numAmount = Math.abs(Number(amount));
    if (isNaN(numAmount) || numAmount <= 0) {
      throw new BadRequestException('Số tiền điều chỉnh không hợp lệ');
    }

    const isSubtract = type === 'SUBTRACT';
    if (isSubtract && user.wallet_balance < numAmount) {
      throw new BadRequestException(
        `Số dư hiện tại (${user.wallet_balance.toLocaleString()}đ) không đủ để trừ ${numAmount.toLocaleString()}đ`,
      );
    }

    const delta = isSubtract ? -numAmount : numAmount;
    user.wallet_balance = isSubtract
      ? Math.max(0, user.wallet_balance + delta)
      : user.wallet_balance + delta;

    // Tự động xóa công nợ nếu Admin cộng tiền giúp số dư >= 0
    if (!isSubtract && user.debt_info?.is_in_debt && user.wallet_balance >= 0) {
      user.debt_info.is_in_debt = false;
      user.debt_info.reminder_count = 0;
      user.debt_info.ban_deadline = undefined;
      user.markModified('debt_info');
    }
    await user.save();

    const txType = isSubtract ? TransactionType.DISPUTE_PENALTY : TransactionType.DEPOSIT;
    const desc = reason
      ? `Admin điều chỉnh ${isSubtract ? 'giảm' : 'tăng'} số dư: ${reason}`
      : `Admin điều chỉnh ${isSubtract ? 'giảm' : 'tăng'} số dư: ${isSubtract ? '-' : '+'}${numAmount.toLocaleString('vi-VN')} đ`;

    await this.transactionModel.create({
      userId: user._id,
      type: txType,
      amount: numAmount,
      balanceAfter: user.wallet_balance,
      status: TransactionStatus.SUCCESS,
      description: desc,
      metadata: {
        adjustedBy: adminId || 'admin',
        type,
        delta,
        reason,
        ip: req ? getClientIp(req) : '127.0.0.1',
      },
    });

    if (adminId) {
      this.createAuditLog({
        actorId: adminId,
        targetId: user._id,
        action: isSubtract ? 'SUBTRACT_BALANCE' : 'ADD_BALANCE',
        description: `Admin ${isSubtract ? 'trừ' : 'cộng'} ${numAmount.toLocaleString('vi-VN')} đ số dư của user ${user.username || user.email}${reason ? `: ${reason}` : ''}`,
        metadata: { userId, amount: numAmount, type, balanceAfter: user.wallet_balance },
        ipAddress: req ? getClientIp(req) : '127.0.0.1',
      });
    }

    return { success: true, balance: user.wallet_balance };
  }

  async listBoosterApplications() {
    const apps = await this.boosterAppModel
      .find()
      .populate('userId', 'username email profile')
      .sort({ createdAt: -1 })
      .lean();

    const activeBoostersCount = await this.userModel.countDocuments({ role: UserRole.BOOSTER });

    const totalRegistrationRevenue = apps
      .filter((a) => a.paymentStatus === 'PAID' || a.depositStatus === 'paid')
      .reduce((sum, a) => sum + (Number((a as any).paidAmount) || Number((a as any).depositAmount) || 50000), 0);

    return { 
      success: true, 
      applications: apps,
      totalRegistrationRevenue,
      activeBoostersCount,
    };
  }

  async approveBooster(appId: string) {
    const app = await this.boosterAppModel.findById(appId);
    if (!app) throw new NotFoundException('Không tìm thấy đơn ứng tuyển');

    const isPaid = app.paymentStatus === 'PAID' || app.depositStatus === 'paid';
    if (!isPaid) {
      throw new BadRequestException('Hồ sơ chưa thanh toán phí kích hoạt (paymentStatus != PAID). Không thể phê duyệt!');
    }

    app.status = 'approved';
    app.applicationStatus = 'APPROVED';
    app.depositStatus = 'paid';
    app.paymentStatus = 'PAID';
    await app.save();

    // 1. Cập nhật User với đầy đủ thông tin từ đơn ứng tuyển
    await this.userModel.findByIdAndUpdate(app.userId, {
      role: UserRole.BOOSTER,
      'profile.fullName': app.fullName,
      'profile.phoneNumber': app.phoneNumber,
      'profile.facebookUrl': app.facebookUrl,
      'profile.discordTag': app.discordTag,
      'profile.bank_info': {
        bankName: app.bankName,
        accountNumber: app.bankAccountNumber,
        accountHolder: app.bankAccountName,
      },
      'booster_info.currentRank': app.currentRank,
      'booster_info.highestRank': app.highestRank,
      'booster_info.isReady': true,
    });

    // 2. Đồng bộ hoàn chỉnh sang BoosterProfile
    const existingProfile = await this.boosterProfileModel.findOne({ userId: app.userId });
    const gameLOLProfile = {
      gameCode: 'LOL',
      ranks: [app.highestRank, app.currentRank].filter(Boolean),
      servers: ['VN'],
      champions: [],
      roles: [],
      metadata: {
        opggLink: app.opggLink,
        rankImageUrl: app.rankImageUrl,
      },
    };

    if (existingProfile) {
      existingProfile.displayName = existingProfile.displayName || app.fullName;
      const lolIndex = existingProfile.games.findIndex((g) => g.gameCode.toUpperCase() === 'LOL');
      if (lolIndex >= 0) {
        existingProfile.games[lolIndex].ranks = [app.highestRank, app.currentRank].filter(Boolean);
        existingProfile.games[lolIndex].metadata = {
          ...(existingProfile.games[lolIndex].metadata || {}),
          opggLink: app.opggLink,
          rankImageUrl: app.rankImageUrl,
        };
      } else {
        existingProfile.games.push(gameLOLProfile);
      }
      await existingProfile.save();
    } else {
      await this.boosterProfileModel.create({
        userId: app.userId,
        displayName: app.fullName,
        bio: `Booster ${app.fullName} - Rank cao nhất: ${app.highestRank}. Tỉ lệ thắng cao, phục vụ chuyên nghiệp.`,
        games: [gameLOLProfile],
        services: ['rank-boost'],
        rating: 5.0,
        completedOrders: 0,
        performanceScore: 50,
        tier: 'SILVER',
        tierName: 'Silver',
      });
    }

    // Bắn thông báo phê duyệt thành công vào chuông thông báo của User
    if (app.userId) {
      await this.notificationsService.notifyUser({
        userId: app.userId.toString(),
        title: 'Hồ sơ Booster đã được phê duyệt! 🎉',
        message: 'Chúc mừng bạn đã gia nhập đội ngũ Booster LeoRank chính thức. Bạn có thể bắt đầu nhận đơn và tăng thu nhập ngay.',
        type: 'SYSTEM',
        variant: 'success',
        link: '/booster/dashboard',
      });
    }

    return { success: true, message: 'Đã duyệt Booster và đồng bộ hồ sơ năng lực thành công' };
  }

  async rejectBooster(appId: string, note?: string) {
    const app = await this.boosterAppModel.findById(appId);
    if (!app) throw new NotFoundException('Không tìm thấy đơn ứng tuyển');

    const rejectionReason = note?.trim() || 'Hồ sơ chưa đạt tiêu chuẩn phê duyệt của Ban Quản Trị.';
    app.status = 'rejected';
    app.note = rejectionReason;
    (app as any).adminRejectionReason = rejectionReason;
    await app.save();

    // Bắn thông báo từ chối vào chuông thông báo của User
    if (app.userId) {
      await this.notificationsService.notifyUser({
        userId: app.userId.toString(),
        title: 'Hồ sơ ứng tuyển Booster bị từ chối',
        message: `Hồ sơ ứng tuyển Booster của bạn đã bị từ chối. Lý do: ${rejectionReason}`,
        type: 'SYSTEM',
        variant: 'error',
        link: '/boosters/apply',
      });
    }

    return { success: true, message: 'Đã từ chối đơn ứng tuyển' };
  }

  async listDisputes() {
    const disputes = await this.orderModel
      .find({ status: OrderStatus.DISPUTED })
      .populate('customerId', 'username email')
      .populate('boosterId', 'username email')
      .sort({ updatedAt: -1 })
      .lean();

    return { success: true, disputes };
  }

  async resolveDispute(
    orderId: string,
    decision: 'REFUND_CUSTOMER' | 'PAY_BOOSTER' | 'RESUME' | 'REJECT_DISPUTE_REQUIRE_ACTION',
  ) {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const order = await this.orderModel.findById(orderId).session(session);
      if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

      // Tìm tất cả các khoản PAYMENT_RELEASE đã từng giải ngân cho booster từ đơn này
      const boosterReleaseTxs = await this.transactionModel.find({
        orderId: order._id,
        type: TransactionType.PAYMENT_RELEASE,
        userId: order.boosterId,
      }).session(session);

      const totalPaidToBooster = boosterReleaseTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);
      const wasBoosterPaid = totalPaidToBooster > 0;

      if (decision === 'REFUND_CUSTOMER') {
        const customer = await this.userModel.findById(order.customerId).session(session);
        if (customer) {
          customer.wallet_balance += order.pricing.deposit_amount;
          await customer.save({ session });

          await this.transactionModel.create(
            [
              {
                userId: customer._id,
                orderId: order._id,
                type: TransactionType.REFUND,
                amount: order.pricing.deposit_amount,
                balanceAfter: customer.wallet_balance,
                status: TransactionStatus.SUCCESS,
                description: `Hoàn tiền khiếu nại đơn #${order.orderCode || order._id.toString().slice(-6)}`,
              },
            ],
            { session },
          );
        }

        order.status = OrderStatus.REFUNDED;
        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'RESOLVED',
          resolution: 'ADMIN_REFUND_CUSTOMER',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          fundsDeducted: Boolean(wasBoosterPaid),
        } as any;

        // Tự động thu hồi điểm tích lũy đã cộng từ đơn này khi hoàn tiền khiếu nại cho Customer
        await this.loyaltyService.revokeOrderPoints(
          order.customerId.toString(),
          order._id as Types.ObjectId,
          order.orderCode || order._id.toString().slice(-6),
          session,
        );

        // Penalty debt system if booster was paid (Chỉ thu hồi đúng số tiền thực tế đã giải ngân cho Booster)
        if (wasBoosterPaid && order.boosterId && totalPaidToBooster > 0) {
          const booster = await this.userModel.findById(order.boosterId).session(session);
          if (booster) {
            const amountToRevoke = totalPaidToBooster;
            if (order.dispute?.fundsDeducted) {
              // Tiền đã bị hold vào pending_balance lúc tạo khiếu nại, giờ chỉ cần hủy bỏ khỏi pending_balance
              booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - amountToRevoke);
            } else {
              // Chưa bị hold trước đó: trừ wallet_balance
              booster.wallet_balance -= amountToRevoke;
              if (booster.wallet_balance < 0) {
                booster.debt_info = booster.debt_info || { is_in_debt: false, reminder_count: 0 };
                booster.debt_info.is_in_debt = true;
                booster.debt_info.reminder_count = 0;
                booster.debt_info.ban_deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
              }
            }
            await booster.save({ session });

            const isDepositCompensation = amountToRevoke < (order.pricing?.booster_earnings || 0);
            await this.transactionModel.create(
              [
                {
                  userId: booster._id,
                  orderId: order._id,
                  type: TransactionType.DISPUTE_PENALTY,
                  amount: -amountToRevoke,
                  balanceAfter: booster.wallet_balance,
                  status: TransactionStatus.SUCCESS,
                  description: isDepositCompensation
                    ? `Thu hồi tiền bồi thường cọc do khiếu nại thành công đơn #${order.orderCode || order._id.toString().slice(-6)}`
                    : `Thu hồi tiền công do khiếu nại thành công đơn #${order.orderCode || order._id.toString().slice(-6)}`,
                },
              ],
              { session },
            );
          }
        }
      } else if (decision === 'PAY_BOOSTER') {
        if (order.dispute?.fundsDeducted && order.boosterId) {
          // Tiền công hoặc tiền bồi thường cọc đang bị hold ở pending_balance: giải phóng trở lại wallet_balance cho Booster
          const amountToRelease = (order.dispute as any)?.deductedAmount || totalPaidToBooster || order.pricing?.booster_earnings || 0;
          const booster = await this.userModel.findById(order.boosterId).session(session);
          if (booster && amountToRelease > 0) {
            booster.pending_balance = Math.max(0, (booster.pending_balance || 0) - amountToRelease);
            booster.wallet_balance += amountToRelease;
            await booster.save({ session });

            await this.transactionModel.create(
              [
                {
                  userId: booster._id,
                  orderId: order._id,
                  type: TransactionType.PAYMENT_RELEASE,
                  amount: amountToRelease,
                  balanceAfter: booster.wallet_balance,
                  status: TransactionStatus.SUCCESS,
                  description: `Giải tỏa tiền tạm giữ đơn hàng #${order.orderCode || order._id.toString().slice(-6)} sau khi khiếu nại được giải quyết`,
                },
              ],
              { session },
            );
          }
        } else if (!wasBoosterPaid && order.boosterId) {
          const booster = await this.userModel.findById(order.boosterId).session(session);
          if (booster) {
            // Sàn chỉ có thể chi trả tối đa trên số tiền thực tế khách đã đóng
            const totalCustomerPaid = order.pricing?.deposit_amount || order.pricing?.total_amount || 0;
            const platformFee = order.pricing?.service_fee || order.pricing?.platform_fee || Math.round((order.pricing?.base_price || totalCustomerPaid) * 0.02);
            const safeDepositEarnings = Math.max(0, totalCustomerPaid - platformFee);

            // Nếu đơn đã thanh toán toàn bộ: trả đúng booster_earnings
            // Nếu đơn mới cọc và khách bỏ đơn (mất cọc): trả tiền cọc sau khi trừ phí sàn an toàn
            const amount = order.payment?.final_paid
              ? (order.pricing?.booster_earnings || safeDepositEarnings)
              : (order.pricing?.booster_earnings && order.pricing.booster_earnings <= safeDepositEarnings
                  ? order.pricing.booster_earnings
                  : safeDepositEarnings);

            booster.wallet_balance += amount;
            await booster.save({ session });

            await this.transactionModel.create(
              [
                {
                  userId: booster._id,
                  orderId: order._id,
                  type: TransactionType.PAYMENT_RELEASE,
                  amount,
                  balanceAfter: booster.wallet_balance,
                  status: TransactionStatus.SUCCESS,
                  description: `Giải ngân khiếu nại (Khách mất cọc) đơn #${order.orderCode || order._id.toString().slice(-6)}: +${amount.toLocaleString('vi-VN')} đ (Phí sàn: ${platformFee.toLocaleString('vi-VN')} đ)`,
                },
              ],
              { session },
            );
          }
        }
        order.status = OrderStatus.COMPLETED;
        order.payment = order.payment || ({} as any);
        order.payment.booster_received_pending = true;
        order.payment.booster_released = true;
        (order.payment as any).hold_until = undefined;
        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'REJECTED',
          resolution: 'ADMIN_PAY_BOOSTER',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          fundsDeducted: false,
        } as any;
        const paidTotal = order.pricing?.final_amount || order.pricing?.total_amount || 0;
        if (paidTotal > 0) {
          await this.loyaltyService.awardOrderPoints(
            order.customerId.toString(),
            order._id as Types.ObjectId,
            order.orderCode || order._id.toString().slice(-6),
            paidTotal,
            session,
          );
        }
      } else if (decision === 'RESUME') {
        const prevStatus = (order.dispute as any)?.previousStatus;
        const hasMatches = Array.isArray(order.match_history) && order.match_history.length > 0;
        const hadInProgress =
          hasMatches ||
          (Array.isArray(order.timeline) &&
            order.timeline.some((t: any) => t.status === OrderStatus.IN_PROGRESS));

        order.status =
          prevStatus === OrderStatus.APPROVED || (!hadInProgress && prevStatus !== OrderStatus.IN_PROGRESS)
            ? OrderStatus.APPROVED
            : OrderStatus.IN_PROGRESS;

        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'RESOLVED',
          resolution: 'ADMIN_RESUMED',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          adminNote:
            (order.dispute?.adminNote ? order.dispute.adminNote + ' | ' : '') +
            'Admin phân xử: Mở lại đơn tiếp tục thực hiện',
        } as any;
      } else if (decision === 'REJECT_DISPUTE_REQUIRE_ACTION') {
        // Bác khiếu nại của khách, yêu cầu khách tiếp tục xử lý sai lệch rank
        if (order.mismatch_info) {
          order.status = OrderStatus.RANK_MISMATCH;
        } else {
          order.status = OrderStatus.IN_PROGRESS;
        }
        order.dispute = {
          ...(order.dispute || { reason: '' }),
          status: 'REJECTED',
          resolution: 'ADMIN_REJECTED_MISMATCH',
          resolvedByRole: 'ADMIN',
          resolvedAt: new Date(),
          adminNote: (order.dispute?.adminNote ? order.dispute.adminNote + ' | ' : '') + 'Admin đối soát xác nhận Booster đúng. Bác khiếu nại, chuyển về để Khách xử lý tiếp.',
        } as any;
      }

      const isFullPaymentOrder =
        order.serviceType === 'RANK_BOOST' ||
        (order.pricing?.deposit_amount || 0) >= (order.pricing?.total_amount || 0) ||
        Boolean(order.payment?.final_paid);
      const moneyLabel = isFullPaymentOrder ? 'tiền thanh toán' : 'tiền cọc';

      if (!order.timeline) order.timeline = [];
      order.timeline.push({
        status: order.status,
        timestamp: new Date(),
        note: `Admin phân xử khiếu nại [${decision}]: ${
          decision === 'REFUND_CUSTOMER'
            ? `Hoàn ${order.pricing.deposit_amount.toLocaleString('vi-VN')} đ ${moneyLabel} về ví khách.`
            : decision === 'PAY_BOOSTER'
            ? `Giải ngân ${moneyLabel} hợp lệ cho Booster.`
            : decision === 'REJECT_DISPUTE_REQUIRE_ACTION'
            ? 'Admin bác bỏ khiếu nại của khách. Giữ nguyên báo cáo lệch rank của Booster, chuyển về cho Khách xử lý tiếp.'
            : 'Admin phê duyệt mở lại đơn để tiếp tục thực hiện.'
        }`,
      });

      await order.save({ session });
      await session.commitTransaction();

      // Gửi thông báo minh bạch cho cả Khách hàng & Booster về quyết định của Ban Quản Trị
      const orderCodeDisplay = order.orderCode || order._id.toString().slice(-6).toUpperCase();
      if (decision === 'REJECT_DISPUTE_REQUIRE_ACTION') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Phán quyết khiếu nại - Đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã đối soát bằng chứng từ Booster và xác nhận báo cáo sai lệch Rank là chính xác. Khiếu nại đã đóng. Vui lòng vào đơn hàng để gửi lại tài khoản hoặc xác nhận bù cọc.`,
            type: 'ORDER_UPDATE',
            variant: 'warning',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
      } else if (decision === 'RESUME') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Ban Quản Trị đã mở lại đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã xem xét khiếu nại và mở lại đơn #${orderCodeDisplay} để Booster tiếp tục thực hiện. Bạn vẫn được bảo lưu đầy đủ quyền đối soát 24h sau khi đơn hoàn thành.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
        if (order.boosterId) {
          this.notificationsService
            .notifyUser({
              userId: order.boosterId,
              title: `Ban Quản Trị đã mở lại đơn #${orderCodeDisplay}`,
              message: `Ban Quản Trị đã phê duyệt mở lại đơn hàng #${orderCodeDisplay}. Vui lòng tiếp tục hoàn thành đơn theo đúng mục tiêu cam kết.`,
              type: 'ORDER_UPDATE',
              variant: 'info',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      } else if (decision === 'PAY_BOOSTER') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Phán quyết tranh chấp - Đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã đối soát bằng chứng và quyết định hoàn tất đơn #${orderCodeDisplay}, giải ngân tiền công cho Booster. Tranh chấp đã đóng dứt điểm.`,
            type: 'ORDER_UPDATE',
            variant: 'info',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
        if (order.boosterId) {
          this.notificationsService
            .notifyUser({
              userId: order.boosterId,
              title: `Tranh chấp đơn #${orderCodeDisplay} đã được giải quyết`,
              message: `Ban Quản Trị đã xác nhận hoàn thành đơn #${orderCodeDisplay} và giải ngân trực tiếp tiền công vào số dư khả dụng của bạn.`,
              type: 'PAYMENT',
              variant: 'success',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      } else if (decision === 'REFUND_CUSTOMER') {
        this.notificationsService
          .notifyUser({
            userId: order.customerId,
            title: `Hoàn tiền tranh chấp - Đơn #${orderCodeDisplay}`,
            message: `Ban Quản Trị đã chấp nhận khiếu nại và hoàn tiền đơn #${orderCodeDisplay} về ví của bạn.`,
            type: 'PAYMENT',
            variant: 'success',
            link: `/orders/${order._id}`,
          })
          .catch(() => {});
        if (order.boosterId) {
          this.notificationsService
            .notifyUser({
              userId: order.boosterId,
              title: `Phán quyết tranh chấp - Đơn #${orderCodeDisplay}`,
              message: `Ban Quản Trị đã quyết định hoàn tiền đơn #${orderCodeDisplay} cho Khách hàng sau khi đối soát bằng chứng.`,
              type: 'ORDER_UPDATE',
              variant: 'warning',
              link: `/orders/${order._id}`,
            })
            .catch(() => {});
        }
      }

      return { success: true, message: `Phân xử khiếu nại thành công [${decision}]` };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async getSettings() {
    const settings = await this.settingModel.find().lean();
    return settings;
  }

  async updateSetting(key: string, value: any, description?: string): Promise<any> {
    await this.settingModel.findOneAndUpdate(
      { key },
      { $set: { value, description } },
      { upsert: true, new: true },
    );
    return { success: true, key, value };
  }

  // 1. Quản lý Đơn hàng
  async getOrders(query: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
    game?: string;
    timeRange?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<any> {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 15);
    const skip = (page - 1) * limit;

    const andConditions: any[] = [];

    // Filter status
    if (query.status && query.status !== 'ALL') {
      andConditions.push({ status: query.status });
    }

    // Filter game
    if (query.game && query.game !== 'ALL') {
      const g = query.game.trim();
      const gRegex = new RegExp(`^${g}$`, 'i');
      andConditions.push({
        $or: [
          { 'snapshot.gameCode': gRegex },
          { 'details.game': gRegex },
          { 'details.gameCode': gRegex },
          { game: gRegex },
          { gameCode: gRegex },
        ],
      });
    }

    // Filter time range
    if (query.timeRange && query.timeRange !== 'ALL') {
      const now = new Date();
      let start: Date | null = null;
      let end: Date | null = null;

      if (query.timeRange === 'TODAY') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      } else if (query.timeRange === 'YESTERDAY') {
        start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0);
        end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59, 999);
      } else if (query.timeRange === '7DAYS') {
        start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (query.timeRange === '30DAYS') {
        start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      } else if (query.timeRange === 'THIS_MONTH') {
        start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      }

      const dateClause: any = {};
      if (start) dateClause.$gte = start;
      if (end) dateClause.$lte = end;
      if (start || end) {
        andConditions.push({ createdAt: dateClause });
      }
    } else if (query.startDate || query.endDate) {
      const dateClause: any = {};
      if (query.startDate) dateClause.$gte = new Date(query.startDate);
      if (query.endDate) {
        const e = new Date(query.endDate);
        e.setHours(23, 59, 59, 999);
        dateClause.$lte = e;
      }
      andConditions.push({ createdAt: dateClause });
    }

    // Search query
    if (query.search && query.search.trim()) {
      const trimmed = query.search.trim();
      const searchRegex = { $regex: trimmed, $options: 'i' };
      const searchOr: any[] = [
        { orderCode: searchRegex },
        { service_type: searchRegex },
        { 'game_account.ingame_name': searchRegex },
        { 'details.ingame_name': searchRegex },
        { 'details.current_rank': searchRegex },
        { 'details.desired_rank': searchRegex },
      ];

      if (Types.ObjectId.isValid(trimmed)) {
        searchOr.push({ _id: new Types.ObjectId(trimmed) });
      }

      // Check if matches user username / email
      const matchedUsers = await this.userModel.find({
        $or: [{ username: searchRegex }, { email: searchRegex }]
      }).select('_id').limit(20).lean();

      if (matchedUsers.length > 0) {
        const userIds = matchedUsers.map(u => u._id);
        searchOr.push({ customerId: { $in: userIds } });
        searchOr.push({ boosterId: { $in: userIds } });
      }

      andConditions.push({ $or: searchOr });
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};

    const [orders, total, statsCounts] = await Promise.all([
      this.orderModel
        .find(filter)
        .populate('customerId', 'username email profile avatar')
        .populate('boosterId', 'username email profile avatar')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.orderModel.countDocuments(filter),
      this.orderModel.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    // Convert aggregate stats to friendly key-value map
    const summaryStats: Record<string, number> = {
      TOTAL: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      DISPUTED: 0,
      RANK_MISMATCH: 0,
    };
    statsCounts.forEach((sc: any) => {
      summaryStats[sc._id] = sc.count;
      summaryStats.TOTAL += sc.count;
    });

    return {
      orders,
      summaryStats,
      pagination: {
        total,
        page,
        totalPages,
        limit,
      },
    };
  }

  // 2. Quản lý Bài viết (Blogs CMS)
  async getBlogs(): Promise<any> {
    const blogs = await this.blogModel
      .find()
      .populate('author', 'username email')
      .sort({ createdAt: -1 })
      .lean();
    return { success: true, blogs };
  }

  async createBlog(dto: any, authorId: string): Promise<any> {
    const slug =
      dto.slug ||
      dto.title
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-') +
        '-' +
        Date.now().toString().slice(-4);

    const blog = await this.blogModel.create({
      ...dto,
      slug,
      author: new Types.ObjectId(authorId),
    });
    return { success: true, blog };
  }

  async updateBlog(id: string, dto: any): Promise<any> {
    const blog = await this.blogModel.findByIdAndUpdate(id, { $set: dto }, { new: true });
    if (!blog) throw new NotFoundException('Không tìm thấy bài viết');
    return { success: true, blog };
  }

  async deleteBlog(id: string): Promise<any> {
    const res = await this.blogModel.findByIdAndDelete(id);
    if (!res) throw new NotFoundException('Không tìm thấy bài viết');
    return { success: true, message: 'Đã xóa bài viết thành công' };
  }

  // 3. Quản lý Rút tiền (Withdrawals)
  async getWithdrawals(query: {
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<any> {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 10);
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.status && query.status !== 'ALL') {
      filter.status = query.status;
    }

    const [withdrawals, total] = await Promise.all([
      this.withdrawalModel
        .find(filter)
        .populate('userId', 'username email role wallet_balance profile createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.withdrawalModel.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      withdrawals,
      pagination: {
        total,
        page,
        totalPages,
        limit,
      },
    };
  }

  async handleWithdrawalAction(dto: {
    withdrawalId: string;
    action: 'APPROVE' | 'REJECT';
    reason?: string;
  }): Promise<any> {
    const session = await this.connection.startSession();
    session.startTransaction();

    try {
      const withdrawal = await this.withdrawalModel.findById(dto.withdrawalId).session(session);
      if (!withdrawal) throw new NotFoundException('Không tìm thấy yêu cầu rút tiền');

      if (dto.action === 'APPROVE') {
        withdrawal.status = 'COMPLETED';
        withdrawal.note = dto.reason || 'Admin đã duyệt chuyển khoản thành công';
        await withdrawal.save({ session });

        await this.transactionModel.findOneAndUpdate(
          {
            userId: withdrawal.userId,
            type: TransactionType.WITHDRAWAL,
            amount: -withdrawal.amount,
            status: TransactionStatus.PENDING,
          },
          { status: TransactionStatus.SUCCESS },
          { session },
        );
      } else {
        // REJECT -> Hoàn lại tiền cho ví người dùng
        withdrawal.status = 'REJECTED';
        withdrawal.note = dto.reason || 'Admin từ chối yêu cầu rút tiền';
        await withdrawal.save({ session });

        const user = await this.userModel.findById(withdrawal.userId).session(session);
        if (user) {
          user.wallet_balance += withdrawal.amount;
          await user.save({ session });

          await this.transactionModel.create(
            [
              {
                userId: user._id,
                type: TransactionType.REFUND,
                amount: withdrawal.amount,
                balanceAfter: user.wallet_balance,
                status: TransactionStatus.SUCCESS,
                description: `Hoàn tiền yêu cầu rút tiền bị từ chối: ${dto.reason || 'Không hợp lệ'}`,
              },
            ],
            { session },
          );
        }
      }

      await session.commitTransaction();
      return { success: true, message: 'Xử lý yêu cầu rút tiền thành công' };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  // 4. Quản lý Tiền cọc (Escrow Deposits)
  async getDeposits(tab?: string): Promise<any> {
    const activeStatuses = [
      OrderStatus.PAID,
      OrderStatus.APPROVED,
      OrderStatus.IN_PROGRESS,
      OrderStatus.RANK_MISMATCH,
      OrderStatus.DISPUTED,
    ];

    let filter: any = {};
    if (tab === 'DISPUTED') {
      filter = { status: { $in: [OrderStatus.RANK_MISMATCH, OrderStatus.DISPUTED] } };
    } else if (tab === 'ALL') {
      filter = {};
    } else {
      // Mặc định hoặc 'ACTIVE': Chỉ lấy các đơn đang thực sự giữ cọc
      filter = { status: { $in: activeStatuses } };
    }

    const [orders, activeCount, disputedCount, activeTotalAgg] = await Promise.all([
      this.orderModel
        .find(filter)
        .populate('customerId', 'username email profile')
        .populate('boosterId', 'username email profile')
        .sort({ createdAt: -1 })
        .lean(),
      this.orderModel.countDocuments({ status: { $in: activeStatuses } }),
      this.orderModel.countDocuments({
        status: { $in: [OrderStatus.RANK_MISMATCH, OrderStatus.DISPUTED] },
      }),
      this.orderModel.aggregate([
        { $match: { status: { $in: activeStatuses } } },
        {
          $group: {
            _id: null,
            totalHeld: {
              $sum: { $ifNull: ['$pricing.deposit_amount', '$pricing.total_amount'] },
            },
          },
        },
      ]),
    ]);

    const totalHeld = activeTotalAgg[0]?.totalHeld || 0;

    return {
      success: true,
      orders,
      totalHeld,
      activeCount,
      disputedCount,
    };
  }

  // 5. Quản lý Giao dịch (Transactions)
  async getTransactions(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    type?: string;
  }): Promise<any> {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 10);
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (query.status && query.status !== 'ALL') filter.status = query.status;
    if (query.type && query.type !== 'ALL') filter.type = query.type;

    if (query.search) {
      const searchRegex = { $regex: query.search.trim(), $options: 'i' };
      filter.$or = [
        { description: searchRegex },
        { gateway_ref: searchRegex },
      ];
    }

    const [transactions, total] = await Promise.all([
      this.transactionModel
        .find(filter)
        .populate('userId', 'username email profile')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.transactionModel.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      transactions,
      pagination: {
        total,
        page,
        totalPages,
        limit,
      },
    };
  }

  async getTransactionById(id: string): Promise<any> {
    const transaction = await this.transactionModel
      .findById(id)
      .populate('userId', 'username email wallet_balance profile')
      .populate('orderId')
      .lean();

    if (!transaction) throw new NotFoundException('Không tìm thấy giao dịch');
    return { success: true, transaction };
  }

  async rejectTransaction(transactionId: string, reason?: string): Promise<any> {
    const tx = await this.transactionModel.findById(transactionId);
    if (!tx) throw new NotFoundException('Không tìm thấy giao dịch');

    tx.status = TransactionStatus.FAILED;
    tx.description = tx.description + ` [Từ chối: ${reason || 'Không hợp lệ'}]`;
    await tx.save();

    return { success: true, message: 'Đã từ chối giao dịch' };
  }

  // 6. Nhật ký hệ thống (Audit Logs)
  async createAuditLog(params: {
    actorId: string | Types.ObjectId;
    action: string;
    description: string;
    targetId?: string | Types.ObjectId;
    metadata?: any;
    ipAddress?: string;
  }): Promise<void> {
    try {
      await this.auditLogModel.create({
        actorId: new Types.ObjectId(params.actorId),
        targetId: params.targetId ? new Types.ObjectId(params.targetId) : undefined,
        action: params.action,
        description: params.description,
        metadata: params.metadata,
        ipAddress: params.ipAddress || '127.0.0.1',
      });
    } catch (err) {
      console.error('Failed to create audit log:', err);
    }
  }

  async getAuditLogs(page: number = 1, limit: number = 20): Promise<any> {
    const skip = (page - 1) * limit;
    const [logs, total] = await Promise.all([
      this.auditLogModel
        .find()
        .populate('actorId', 'username email')
        .populate('targetId', 'username email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.auditLogModel.countDocuments(),
    ]);

    // Fallback: nếu audit log trống, tự động sinh từ các transactions mới nhất
    if (logs.length === 0) {
      const txLogs = await this.transactionModel
        .find()
        .populate('userId', 'username email')
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      const fallbackLogs = txLogs.map((tx) => ({
        _id: tx._id,
        action: tx.type,
        description: tx.description || `Giao dịch ${tx.type}: ${tx.amount.toLocaleString()} đ`,
        actorId: tx.userId,
        ipAddress: (tx.metadata as any)?.ip || (tx.metadata as any)?.ipAddress || '127.0.0.1',
        createdAt: (tx as any).createdAt || new Date(),
      }));

      return {
        logs: fallbackLogs,
        pagination: {
          total: fallbackLogs.length,
          page: 1,
          totalPages: 1,
          limit,
        },
      };
    }

    const totalPages = Math.ceil(total / limit) || 1;
    return {
      logs,
      pagination: {
        total,
        page,
        totalPages,
        limit,
      },
    };
  }

  // 7. Chi tiết & Thống kê Người dùng
  async getUserById(id: string): Promise<any> {
    const user = await this.userModel.findById(id).select('-password_hash').lean();
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');
    return { success: true, user };
  }

  async getUserStats(id: string): Promise<any> {
    const userObjId = new Types.ObjectId(id);

    const [user, orderStats, txStats, recentTransactions, heldOrders] = await Promise.all([
      this.userModel.findById(userObjId).select('-password_hash').lean(),
      this.orderModel.aggregate([
        { $match: { customerId: userObjId } },
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            completedOrders: {
              $sum: {
                $cond: [{ $in: ['$status', [OrderStatus.COMPLETED, 'SETTLED']] }, 1, 0],
              },
            },
            totalSpent: {
              $sum: {
                $cond: [
                  { $in: ['$status', [OrderStatus.COMPLETED, 'SETTLED']] },
                  '$pricing.total_amount',
                  0,
                ],
              },
            },
          },
        },
      ]),
      this.transactionModel.aggregate([
        { $match: { userId: userObjId, status: TransactionStatus.SUCCESS } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
          },
        },
      ]),
      this.transactionModel
        .find({ userId: userObjId })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      this.orderModel
        .find({
          boosterId: userObjId,
          status: OrderStatus.COMPLETED,
          'payment.booster_released': false,
          'payment.booster_hold_until': { $gt: new Date() },
        })
        .select('orderCode pricing payment completedAt createdAt')
        .lean(),
    ]);

    const totalDeposits = txStats.find((t) => t._id === TransactionType.DEPOSIT)?.total || 0;
    const totalWithdrawals = Math.abs(
      txStats.find((t) => t._id === TransactionType.WITHDRAWAL)?.total || 0,
    );
    const totalEarned = txStats.find((t) => t._id === TransactionType.PAYMENT_RELEASE)?.total || 0;

    const formattedHeldOrders = (heldOrders || []).map((o: any) => {
      const val = Number(o.pricing?.booster_order_value)
        || Number(o.pricing?.booster_earnings)
        || (o.pricing?.service_fee > 0 ? Math.max(0, (o.pricing?.total_amount || 0) - o.pricing.service_fee) : 0)
        || (o.pricing?.total_amount || 0);
      return {
        orderCode: o.orderCode,
        amount: val,
        holdUntil: o.payment?.booster_hold_until,
        completedAt: o.completedAt || o.createdAt,
      };
    });

    const totalHeldEscrow = formattedHeldOrders.reduce((sum: number, o: any) => sum + (o.amount || 0), 0);

    return {
      success: true,
      user,
      stats: {
        totalOrders: orderStats[0]?.totalOrders || 0,
        completedOrders: orderStats[0]?.completedOrders || 0,
        totalSpent: orderStats[0]?.totalSpent || 0,
        totalDeposits,
        totalDeposit: totalDeposits,
        totalWithdrawals,
        totalWithdrawal: totalWithdrawals,
        totalEarned,
        walletBalance: user?.wallet_balance || 0,
        pendingBalance: user?.pending_balance || 0,
        totalBalance: (user?.wallet_balance || 0) + (user?.pending_balance || 0),
        totalHeldEscrow,
        heldOrders: formattedHeldOrders,
      },
      recentTransactions,
    };
  }

  // 8. Quản lý Khiếu nại
  async getDisputes(status?: string): Promise<any> {
    const filter: any = {};
    if (!status || status === 'PENDING') {
      filter.status = OrderStatus.DISPUTED;
    } else if (status === 'RESOLVED') {
      filter.status = {
        $in: [
          OrderStatus.REFUNDED,
          OrderStatus.CANCELLED,
          OrderStatus.COMPLETED,
          OrderStatus.IN_PROGRESS,
          OrderStatus.APPROVED,
          OrderStatus.RANK_MISMATCH,
        ],
      };
      filter.$or = [
        { 'dispute.status': { $in: ['RESOLVED', 'REJECTED'] } },
        { 'dispute.reason': { $exists: true } },
      ];
    } else if (status === 'ALL') {
      filter.$or = [
        { status: OrderStatus.DISPUTED },
        { 'dispute.status': { $exists: true } },
        { 'dispute.reason': { $exists: true } },
      ];
    }

    const disputes = await this.orderModel
      .find(filter)
      .populate('customerId', 'username email profile')
      .populate('boosterId', 'username email profile')
      .sort({ updatedAt: -1 })
      .lean();

    return { success: true, disputes };
  }

  async updateDisputeNote(orderId: string, note: string): Promise<any> {
    const order = await this.orderModel.findById(orderId);
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');

    order.admin_note = note;
    if (order.dispute) {
      order.dispute.adminNote = note;
    }
    await order.save();

    return { success: true, message: 'Đã cập nhật ghi chú nội bộ' };
  }

  // 9. Cấu hình Riot API
  async getRiotKey(): Promise<any> {
    const setting = await this.settingModel.findOne({ key: 'RIOT_API_KEY' }).lean();
    const rawVal = setting?.value || '';
    const decrypted = decryptSecret(rawVal);
    return { apiKey: decrypted };
  }

  async saveRiotKey(apiKey: string): Promise<any> {
    const trimmed = (apiKey || '').trim();
    const encrypted = trimmed ? encryptSecret(trimmed) : '';
    await this.settingModel.findOneAndUpdate(
      { key: 'RIOT_API_KEY' },
      { $set: { value: encrypted, description: 'Riot Games API Key (Encrypted)' } },
      { upsert: true, new: true },
    );
    return { success: true, apiKey: trimmed };
  }

  // 9.1 Cấu hình Valorant API (HenrikDev)
  async getValorantKey(): Promise<any> {
    const setting = await this.settingModel.findOne({
      key: { $in: ['VALORANT_API_KEY', 'HENRIKDEV_API_KEY'] },
    }).lean();
    const rawVal = setting?.value || process.env.HENRIKDEV_API_KEY || '';
    return { apiKey: decryptSecret(rawVal) };
  }

  async saveValorantKey(apiKey: string): Promise<any> {
    const trimmed = (apiKey || '').trim();
    const encrypted = trimmed ? encryptSecret(trimmed) : '';
    await this.settingModel.findOneAndUpdate(
      { key: 'VALORANT_API_KEY' },
      { $set: { value: encrypted, description: 'Valorant HenrikDev API Key (Encrypted)' } },
      { upsert: true, new: true },
    );
    return { success: true, apiKey: trimmed };
  }

  // 10. Phí rút tiền & Phí sàn
  async getWithdrawFee(): Promise<any> {
    const setting = await this.settingModel.findOne({ key: 'withdraw_fee' }).lean();
    return { fee: Number(setting?.value || 0) };
  }

  async updateWithdrawFee(fee: number): Promise<any> {
    await this.settingModel.findOneAndUpdate(
      { key: 'withdraw_fee' },
      { $set: { value: Number(fee), description: 'Phí rút tiền cố định (VND)' } },
      { upsert: true, new: true },
    );
    return { success: true, fee: Number(fee) };
  }

  async getPlatformFee(): Promise<any> {
    const setting = await this.settingModel.findOne({ key: 'PLATFORM_FEE' }).lean();
    return { fee: Number(setting?.value || 10) };
  }

  // 11. Thống kê chỉ số thực tế theo từng Tựa Game từ Database thực tế (Orders, Ratings, Boosters)
  async getGameMetrics(): Promise<Record<string, any>> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // 1. Thống kê đơn hàng và đánh giá thực tế từ Order collection
    const orderAgg = await this.orderModel.aggregate([
      {
        $project: {
          gameCode: {
            $toUpper: {
              $ifNull: [
                '$snapshot.gameCode',
                { $ifNull: ['$details.game', { $ifNull: ['$details.gameCode', '$serviceType'] }] },
              ],
            },
          },
          status: 1,
          rating: '$rating.stars',
          createdAt: 1,
        },
      },
      {
        $group: {
          _id: '$gameCode',
          totalOrders: { $sum: 1 },
          recentOrders: {
            $sum: {
              $cond: [{ $gte: ['$createdAt', thirtyDaysAgo] }, 1, 0],
            },
          },
          totalReviews: {
            $sum: {
              $cond: [{ $and: [{ $ne: ['$rating', null] }, { $gt: ['$rating', 0] }] }, 1, 0],
            },
          },
          ratingSum: {
            $sum: {
              $cond: [{ $and: [{ $ne: ['$rating', null] }, { $gt: ['$rating', 0] }] }, '$rating', 0],
            },
          },
        },
      },
    ]);

    // 2. Thống kê số lượng Booster đang hoạt động từ BoosterProfile
    const boosterAgg = await this.boosterProfileModel.aggregate([
      { $match: { is_active: true } },
      { $unwind: { path: '$games', preserveNullAndEmptyArrays: false } },
      {
        $group: {
          _id: { $toUpper: '$games.gameCode' },
          activeBoosters: { $sum: 1 },
        },
      },
    ]);

    const result: Record<string, any> = {};

    for (const item of orderAgg) {
      if (!item._id) continue;
      const code = String(item._id).toUpperCase();
      const avg = item.totalReviews > 0 ? Number((item.ratingSum / item.totalReviews).toFixed(1)) : 0;
      result[code] = {
        totalOrders: item.totalOrders || 0,
        recentOrders: item.recentOrders || 0,
        totalReviews: item.totalReviews || 0,
        averageRating: avg,
        activeBoosters: 0,
      };
    }

    for (const b of boosterAgg) {
      if (!b._id) continue;
      const code = String(b._id).toUpperCase();
      if (!result[code]) {
        result[code] = {
          totalOrders: 0,
          recentOrders: 0,
          totalReviews: 0,
          averageRating: 0,
          activeBoosters: b.activeBoosters || 0,
        };
      } else {
        result[code].activeBoosters = b.activeBoosters || 0;
      }
    }

    return result;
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
      domain: body.domain || 'leorank.site',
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
            domain: body.domain || 'leorank.site',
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
        domain: body.domain || 'leorank.site',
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
  async getAdminEvents(): Promise<{ success: boolean; data: any[] }> {
    const setting = await this.settingModel.findOne({ key: 'PLATFORM_EVENTS_CONFIG' }).lean();
    let events = setting?.value;
    if (typeof events === 'string') {
      try {
        events = JSON.parse(events);
      } catch {}
    }
    if (!setting || !Array.isArray(events)) {
      events = [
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
          endDate: '2026-12-05',
          timeRange: '27.11 - 30.12.2026',
          bannerUrl: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=1200&auto=format&fit=crop&q=80',
          description: 'Vào khung giờ vàng mỗi tối từ 19:00 đến 23:00, toàn bộ đơn hàng đặt cày thuê trên sàn được Admin trợ giá trực tiếp 15% trích từ Quỹ phát triển LeoRank.',
          rules: 'Hệ thống tự động trừ trực tiếp 15% vào tổng tiền khi bạn đặt đơn trong khung giờ vàng (19:00 - 23:00). Áp dụng song song với giảm giá VIP Pass.',
          ctaText: 'ĐẶT ĐƠN GIẢM 15% NGAY',
          ctaLink: '/services',
          accentColor: 'cyan',
          bgGradient: 'from-blue-900/40 via-cyan-900/30 to-purple-950/60',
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
          endDate: '2026-12-20',
          timeRange: '01.12 - 31.12.2026',
          bannerUrl: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1200&auto=format&fit=crop&q=80',
          description: 'Chương trình đua top thành tích quy mô toàn sàn. Khách hàng có chuỗi thắng cao nhất và Booster hoàn thành nhiều đơn nhất sẽ nhận thưởng tiền mặt.',
          rules: 'Top 1 nhận 5M, Top 2 nhận 3M, Top 3-5 nhận 1M. Tiền thưởng được cộng trực tiếp vào ví LeoRank và cho phép rút về ngân hàng.',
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
          bannerUrl: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=1200&auto=format&fit=crop&q=80',
          description: 'Khách hàng mới tạo tài khoản và hoàn tất nạp ví lần đầu sẽ được hệ thống tự động gửi tặng mã giảm giá trị giá 50.000đ vào kho voucher.',
          rules: 'Mỗi tài khoản và số điện thoại được nhận ưu đãi 1 lần. Áp dụng cho mọi dịch vụ cày rank có giá trị từ 100.000đ trở lên.',
          ctaText: 'NHẬN 50.000Đ NGAY',
          ctaLink: '/services',
          accentColor: 'purple',
          bgGradient: 'from-purple-950/50 via-fuchsia-950/30 to-zinc-950/70',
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
          endDate: '2026-12-25',
          timeRange: 'ÁP DỤNG THỨ 6, 7 & CN',
          bannerUrl: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=1200&auto=format&fit=crop&q=80',
          description: 'Chương trình tri ân cuối năm: Khách nạp ví từ 500.000đ qua VietQR được hoàn trực tiếp 10% vào ví LeoRank.',
          rules: 'Tối đa hoàn 200.000đ/giao dịch. Tiền thưởng được sử dụng để thanh toán toàn bộ dịch vụ cày rank trên nền tảng.',
          ctaText: 'NẠP VÍ NHẬN 10% NGAY',
          ctaLink: '/wallet',
          accentColor: 'emerald',
          bgGradient: 'from-emerald-950/50 via-teal-950/30 to-zinc-950/70',
        },
      ];
    }
    return {
      success: true,
      data: events,
    };
  }

  /**
   * Cập nhật danh mục sự kiện vào Database MongoDB (Admin)
   */
  async saveAdminEvents(events: any[]): Promise<{ success: boolean; message: string; data: any[] }> {
    await this.updateSetting(
      'PLATFORM_EVENTS_CONFIG',
      events,
      'Danh sách các chương trình khuyến mãi & sự kiện kích cầu do Admin quản lý'
    );
    return {
      success: true,
      message: 'Cập nhật danh mục sự kiện vào Database thành công!',
      data: events,
    };
  }

  /**
   * Broadcast email thông báo sự kiện / khuyến mãi tới toàn bộ khách hàng
   */
  async broadcastEventEmail(dto: {
    title: string;
    description: string;
    rules?: string;
    bannerUrl?: string;
    ctaLink?: string;
  }): Promise<{ success: boolean; totalUsers: number; message: string }> {
    const users = await this.userModel
      .find({
        email: { $exists: true, $ne: '' },
      })
      .select('_id email username')
      .lean();

    if (!users || users.length === 0) {
      return { success: true, totalUsers: 0, message: 'Không tìm thấy người dùng có email hợp lệ.' };
    }

    // 1. Gửi In-App Notification cho toàn bộ user
    const userIds = users.map((u) => u._id);
    this.notificationsService
      .notifyUsers(userIds, {
        title: `🔥 SỰ KIỆN MỚI: ${dto.title}`,
        message: dto.description || 'Tham gia ngay sự kiện để nhận ưu đãi cày rank hấp dẫn!',
        type: 'ORDER_UPDATE',
        variant: 'info',
        link: dto.ctaLink || '/#events',
      })
      .catch((err) => {
        this.logger.warn(`Lỗi gửi in-app notification broadcast: ${err?.message}`);
      });

    // 2. Gửi Email nền bất đồng bộ (batching để không block thread)
    const frontendUrl = process.env.FRONTEND_URL || 'https://leorank.site';
    const ctaLink = dto.ctaLink || `${frontendUrl}/#events`;

    (async () => {
      this.logger.log(`Bắt đầu broadcast email sự kiện "${dto.title}" tới ${users.length} khách hàng...`);
      for (const u of users) {
        if (!u.email) continue;
        try {
          await this.mailService.sendEventBroadcastEmail({
            to: u.email,
            username: u.username || 'Game thủ',
            eventTitle: dto.title,
            description: dto.description,
            rules: dto.rules,
            bannerUrl: dto.bannerUrl,
            ctaLink,
          });
        } catch (e: any) {
          this.logger.warn(`Lỗi gửi email sự kiện cho ${u.email}: ${e?.message}`);
        }
      }
      this.logger.log(`Hoàn tất broadcast email sự kiện "${dto.title}".`);
    })().catch(() => {});

    return {
      success: true,
      totalUsers: users.length,
      message: `Đã kích hoạt gửi email và thông báo sự kiện "${dto.title}" tới ${users.length} khách hàng!`,
    };
  }
}

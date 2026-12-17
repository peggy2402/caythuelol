import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel, InjectConnection } from '@nestjs/mongoose';
import { Model, Types, Connection } from 'mongoose';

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
import { getClientIp } from '../../../common/utils/ip.util';
import { encryptSecret, decryptSecret } from '../../../common/utils/crypto.util';
import { LoyaltyService } from '../../loyalty/loyalty.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { MailService } from '../../../common/mail.service';
import * as bcrypt from 'bcryptjs';
import { AdminCmsService } from './admin-cms.service';

@Injectable()
export class AdminFinanceService {
  private readonly logger = new Logger(AdminFinanceService.name);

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
    private readonly cmsService: AdminCmsService,
  ) {}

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
      await this.cmsService.createAuditLog({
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
      isTest: Boolean((user as any).isTestAccount),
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
      this.cmsService.createAuditLog({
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
}

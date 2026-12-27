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
  IContractorEarning,
  ContractorEarningStatus,
} from '../../../database/schemas/ContractorEarning';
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

@Injectable()
export class AdminUsersService {
  private readonly logger = new Logger(AdminUsersService.name);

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
    @InjectModel('ContractorEarning') private contractorEarningModel: Model<IContractorEarning>,
    @InjectConnection() private readonly connection: Connection,
    private loyaltyService: LoyaltyService,
    private notificationsService: NotificationsService,
    private mailService: MailService,
  ) {}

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

    const userIds = users.map((u: any) => u._id);
    const v2EarningsAgg =
      userIds.length > 0
        ? await this.contractorEarningModel.aggregate([
            { $match: { boosterId: { $in: userIds } } },
            {
              $group: {
                _id: { boosterId: '$boosterId', status: '$status' },
                total: { $sum: '$contractorShareAmount' },
              },
            },
          ])
        : [];

    const v2EarningsMap = new Map<
      string,
      { available: number; held: number; processing: number }
    >();
    for (const row of v2EarningsAgg) {
      const uid = String(row._id?.boosterId || '');
      if (!uid) continue;
      const entry = v2EarningsMap.get(uid) || { available: 0, held: 0, processing: 0 };
      if (row._id.status === ContractorEarningStatus.AVAILABLE) entry.available += row.total || 0;
      else if (row._id.status === ContractorEarningStatus.HELD) entry.held += row.total || 0;
      else if (
        row._id.status === ContractorEarningStatus.PAYOUT_REQUESTED ||
        row._id.status === ContractorEarningStatus.PAYOUT_PROCESSING
      ) {
        entry.processing += row.total || 0;
      }
      v2EarningsMap.set(uid, entry);
    }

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
          v2Earnings: v2EarningsMap.get(String(user._id)) || {
            available: 0,
            held: 0,
            processing: 0,
          },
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

  async toggleTestAccount(userId: string, isTestAccount: boolean) {
    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestException('ID người dùng không hợp lệ');
    }
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Không tìm thấy người dùng');

    if (user.role === UserRole.ADMIN) {
      throw new BadRequestException('Không thể gắn cờ Sandbox Test cho tài khoản Quản trị viên');
    }

    user.isTestAccount = Boolean(isTestAccount);
    await user.save();

    return {
      success: true,
      isTestAccount: user.isTestAccount,
      message: user.isTestAccount
        ? `Đã bật chế độ Tài khoản Test (Sandbox) cho ${user.email}. Đơn hàng & giao dịch sẽ không tính vào sổ cái doanh thu.`
        : `Đã tắt chế độ Tài khoản Test cho ${user.email}.`,
      user,
    };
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
      .reduce((sum, a) => sum + (Number((a as any).paidAmount) || Number((a as any).depositAmount) || 0), 0);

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

    const regSetting = await this.settingModel
      .findOne({ key: 'booster_registration_config' })
      .lean();
    const depositRequired = regSetting?.value?.depositRequired !== false;

    const isPaid = app.paymentStatus === 'PAID' || app.depositStatus === 'paid';
    if (depositRequired && !isPaid) {
      throw new BadRequestException('Hồ sơ chưa thanh toán phí kích hoạt (paymentStatus != PAID). Không thể phê duyệt!');
    }

    app.status = 'approved';
    app.applicationStatus = 'APPROVED';
    if (!depositRequired && !isPaid) {
      app.depositAmount = 0;
    }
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
}

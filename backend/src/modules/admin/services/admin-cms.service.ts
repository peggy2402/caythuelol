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
import axios from 'axios';
import { LoyaltyService } from '../../loyalty/loyalty.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { MailService } from '../../../common/mail.service';
import { DiscordVoiceTrackerService } from '../../../common/discord-voice-tracker.service';
import { DiscordService } from '../../../common/discord.service';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AdminCmsService {
  private readonly logger = new Logger(AdminCmsService.name);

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
    private discordVoiceTracker: DiscordVoiceTrackerService,
    private discordService: DiscordService,
  ) {}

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

  // 9.2 Cấu hình Discord Bot, OAuth2 & Webhook (Lưu mã hóa trong DB, không cần sửa .env hay redeploy)
  async getDiscordConfig(): Promise<any> {
    const keys = [
      'DISCORD_BOT_TOKEN',
      'DISCORD_GUILD_ID',
      'DISCORD_COACHING_CATEGORY_ID',
      'DISCORD_CLIENT_ID',
      'DISCORD_CLIENT_SECRET',
      'DISCORD_CUSTOMER_ROLE_ID',
      'DISCORD_BOOSTER_ROLE_ID',
      'DISCORD_WAITING_VOICE_CHANNEL_ID',
      'DISCORD_WEBHOOK_URL',
      'DISCORD_WEBHOOK_ORDERS',
      'DISCORD_WEBHOOK_DISPUTES',
      'DISCORD_WEBHOOK_BOOSTERS',
    ];
    const rows = await this.settingModel.find({ key: { $in: keys } }).lean();
    const map = new Map<string, string>();
    for (const r of rows) {
      map.set(r.key, typeof r.value === 'string' ? r.value : '');
    }

    const getDecrypted = (key: string, envKey: string) => {
      const dbVal = map.get(key);
      if (dbVal) return decryptSecret(dbVal);
      return (process.env[envKey] || '').trim();
    };

    return {
      botToken: getDecrypted('DISCORD_BOT_TOKEN', 'DISCORD_BOT_TOKEN'),
      guildId: (map.get('DISCORD_GUILD_ID') || process.env.DISCORD_GUILD_ID || '').trim(),
      coachingCategoryId: (
        map.get('DISCORD_COACHING_CATEGORY_ID') ||
        process.env.DISCORD_COACHING_CATEGORY_ID ||
        ''
      ).trim(),
      clientId: (map.get('DISCORD_CLIENT_ID') || process.env.DISCORD_CLIENT_ID || '').trim(),
      clientSecret: getDecrypted('DISCORD_CLIENT_SECRET', 'DISCORD_CLIENT_SECRET'),
      customerRoleId: (
        map.get('DISCORD_CUSTOMER_ROLE_ID') ||
        process.env.DISCORD_CUSTOMER_ROLE_ID ||
        ''
      ).trim(),
      boosterRoleId: (
        map.get('DISCORD_BOOSTER_ROLE_ID') ||
        process.env.DISCORD_BOOSTER_ROLE_ID ||
        ''
      ).trim(),
      waitingVoiceChannelId: (
        map.get('DISCORD_WAITING_VOICE_CHANNEL_ID') ||
        process.env.DISCORD_WAITING_VOICE_CHANNEL_ID ||
        ''
      ).trim(),
      webhookUrl: getDecrypted('DISCORD_WEBHOOK_URL', 'DISCORD_WEBHOOK_URL'),
      webhookOrders: getDecrypted('DISCORD_WEBHOOK_ORDERS', 'DISCORD_WEBHOOK_ORDERS'),
      webhookDisputes: getDecrypted('DISCORD_WEBHOOK_DISPUTES', 'DISCORD_WEBHOOK_DISPUTES'),
      webhookBoosters: getDecrypted('DISCORD_WEBHOOK_BOOSTERS', 'DISCORD_WEBHOOK_BOOSTERS'),
    };
  }

  async saveDiscordConfig(dto: {
    botToken?: string;
    guildId?: string;
    coachingCategoryId?: string;
    clientId?: string;
    clientSecret?: string;
    customerRoleId?: string;
    boosterRoleId?: string;
    waitingVoiceChannelId?: string;
    webhookUrl?: string;
    webhookOrders?: string;
    webhookDisputes?: string;
    webhookBoosters?: string;
  }): Promise<any> {
    const upsertKey = async (key: string, rawVal: string | undefined, encrypt: boolean, desc: string) => {
      if (rawVal === undefined) return;
      const trimmed = String(rawVal).trim();
      const stored = trimmed && encrypt ? encryptSecret(trimmed) : trimmed;
      await this.settingModel.findOneAndUpdate(
        { key },
        { $set: { value: stored, description: desc } },
        { upsert: true, new: true },
      );
    };

    await Promise.all([
      upsertKey('DISCORD_BOT_TOKEN', dto.botToken, true, 'Discord Bot Token (Encrypted)'),
      upsertKey('DISCORD_GUILD_ID', dto.guildId, false, 'Discord Server (Guild) ID'),
      upsertKey(
        'DISCORD_COACHING_CATEGORY_ID',
        dto.coachingCategoryId,
        false,
        'Discord Coaching Category Channel ID',
      ),
      upsertKey('DISCORD_CLIENT_ID', dto.clientId, false, 'Discord OAuth2 Client ID'),
      upsertKey('DISCORD_CLIENT_SECRET', dto.clientSecret, true, 'Discord OAuth2 Client Secret (Encrypted)'),
      upsertKey('DISCORD_CUSTOMER_ROLE_ID', dto.customerRoleId, false, 'Discord Customer Role ID'),
      upsertKey('DISCORD_BOOSTER_ROLE_ID', dto.boosterRoleId, false, 'Discord Booster/Coach Role ID'),
      upsertKey(
        'DISCORD_WAITING_VOICE_CHANNEL_ID',
        dto.waitingVoiceChannelId,
        false,
        'Discord Waiting Voice Channel ID',
      ),
      upsertKey('DISCORD_WEBHOOK_URL', dto.webhookUrl, true, 'Discord Default Webhook URL (Encrypted)'),
      upsertKey('DISCORD_WEBHOOK_ORDERS', dto.webhookOrders, true, 'Discord Orders Webhook URL (Encrypted)'),
      upsertKey('DISCORD_WEBHOOK_DISPUTES', dto.webhookDisputes, true, 'Discord Disputes Webhook URL (Encrypted)'),
      upsertKey('DISCORD_WEBHOOK_BOOSTERS', dto.webhookBoosters, true, 'Discord Boosters Webhook URL (Encrypted)'),
    ]);

    // Xóa cache cấu hình Discord ngay lập tức & khởi động lại Voice Tracker với token mới
    this.discordService.clearConfigCache();
    this.discordVoiceTracker.reloadBot().catch(() => {});

    return { success: true, message: 'Đã lưu cấu hình Discord Bot, OAuth2 & Webhook thành công!' };
  }

  async testDiscordBotConnection(dto?: { botToken?: string; guildId?: string }): Promise<any> {
    const saved = await this.getDiscordConfig();
    const token = (dto?.botToken ?? saved.botToken ?? '').trim();
    const guildId = (dto?.guildId ?? saved.guildId ?? '').trim();

    if (!token) {
      throw new BadRequestException('Vui lòng nhập DISCORD_BOT_TOKEN trước khi kiểm tra kết nối');
    }

    const headers = { Authorization: `Bot ${token}` };
    try {
      const meRes = await axios.get('https://discord.com/api/v10/users/@me', {
        headers,
        timeout: 6000,
      });
      const botTag = meRes.data?.username || 'LEORANK Bot';

      let guildName: string | null = null;
      if (guildId) {
        const guildRes = await axios.get(`https://discord.com/api/v10/guilds/${guildId}`, {
          headers,
          timeout: 6000,
        });
        guildName = guildRes.data?.name || guildId;
      }

      return {
        success: true,
        botUsername: botTag,
        guildName,
        message: guildName
          ? `Kết nối thành công! Bot "${botTag}" đã sẵn sàng trên Server "${guildName}".`
          : `Kết nối Bot "${botTag}" thành công! (Hãy điền thêm Server ID để bật tự tạo phòng Coaching).`,
      };
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        throw new BadRequestException('DISCORD_BOT_TOKEN không hợp lệ hoặc đã bị thu hồi.');
      }
      if (status === 403 || status === 404) {
        throw new BadRequestException(
          'Bot chưa được mời vào Server ID này hoặc sai DISCORD_GUILD_ID.',
        );
      }
      throw new BadRequestException(`Không thể kết nối Discord API: ${err?.message || 'Lỗi mạng'}`);
    }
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

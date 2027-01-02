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
import { EventBudgetService } from '../../../common/event-budget.service';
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
    private eventBudgetService: EventBudgetService,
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

  async bulkUpdateBlogs(
    ids: string[],
    action: 'PUBLISH' | 'UNPUBLISH' | 'DELETE',
  ): Promise<any> {
    const objectIds = (Array.isArray(ids) ? ids : [])
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));

    if (objectIds.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất một bài viết hợp lệ');
    }

    if (action === 'PUBLISH') {
      const res = await this.blogModel.updateMany(
        { _id: { $in: objectIds } },
        { $set: { isPublished: true } },
      );
      return {
        success: true,
        modifiedCount: res.modifiedCount || 0,
        message: `Đã xuất bản ${objectIds.length} bài viết`,
      };
    }

    if (action === 'UNPUBLISH') {
      const res = await this.blogModel.updateMany(
        { _id: { $in: objectIds } },
        { $set: { isPublished: false } },
      );
      return {
        success: true,
        modifiedCount: res.modifiedCount || 0,
        message: `Đã chuyển ${objectIds.length} bài viết sang Nháp (Ẩn khỏi trang công khai)`,
      };
    }

    if (action === 'DELETE') {
      const res = await this.blogModel.deleteMany({ _id: { $in: objectIds } });
      return {
        success: true,
        deletedCount: res.deletedCount || 0,
        message: `Đã xóa vĩnh viễn ${res.deletedCount || 0} bài viết`,
      };
    }

    throw new BadRequestException('Hành động hàng loạt không hợp lệ');
  }

  /**
   * Tự động ẩn (chuyển sang Draft) các bài tin tức AI đã cũ (> 90 ngày) & ít lượt đọc (< 50 views).
   * Không xóa cứng để tránh gãy link SEO 404 và giữ nguyên 100% bài Cẩm nang thủ công.
   */
  async archiveOldAiBlogs(days = 90, maxViews = 50): Promise<any> {
    const safeDays = Math.max(7, Math.min(365, Number(days) || 90));
    const safeMaxViews = Math.max(1, Number(maxViews) || 50);
    const cutoffDate = new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000);

    const res = await this.blogModel.updateMany(
      {
        isAiGenerated: true,
        isPublished: true,
        createdAt: { $lt: cutoffDate },
        $or: [{ views: { $lt: safeMaxViews } }, { views: { $exists: false } }],
      },
      { $set: { isPublished: false } },
    );

    const archivedCount = res.modifiedCount || 0;
    return {
      success: true,
      archivedCount,
      message:
        archivedCount > 0
          ? `Đã tự động ẩn ${archivedCount} tin AI cũ hơn ${safeDays} ngày (< ${safeMaxViews} lượt đọc)`
          : `Không có tin AI nào cũ hơn ${safeDays} ngày (< ${safeMaxViews} lượt đọc) cần ẩn`,
    };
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
    const events = await this.eventBudgetService.getEnrichedEvents(false);
    return {
      success: true,
      data: events,
    };
  }

  /**
   * Cập nhật danh mục sự kiện vào Database MongoDB (Admin)
   */
  async saveAdminEvents(events: any[]): Promise<{ success: boolean; message: string; data: any[] }> {
    const sanitized = this.eventBudgetService.sanitizeEventsForStorage(events);
    await this.updateSetting(
      'PLATFORM_EVENTS_CONFIG',
      sanitized,
      'Danh sách các chương trình khuyến mãi & sự kiện kích cầu do Admin quản lý'
    );
    const enriched = await this.eventBudgetService.getEnrichedEvents(false);
    return {
      success: true,
      message: 'Cập nhật danh mục sự kiện vào Database thành công!',
      data: enriched,
    };
  }

  /**
   * Bật / Tắt từng sự kiện (ACTIVE <-> ENDED) và tự động phát động gửi Email + Thông báo hệ thống LeoRank
   */
  async toggleAdminEventStatus(
    eventId: string,
    dto: { status?: 'ACTIVE' | 'ENDED' | 'UPCOMING'; notifyUsers?: boolean },
  ): Promise<{
    success: boolean;
    event: any;
    data: any[];
    broadcast: { success: boolean; totalUsers: number; emailRecipients: number; inAppRecipients: number; message: string } | null;
    message: string;
  }> {
    const rawEvents = await this.eventBudgetService.getEventsRaw();
    const targetIdx = rawEvents.findIndex((e) => e.id === eventId);
    if (targetIdx === -1) {
      throw new NotFoundException(`Không tìm thấy sự kiện "${eventId}" trên hệ thống.`);
    }

    const currentEvt = rawEvents[targetIdx];
    const nextStatus: 'ACTIVE' | 'ENDED' | 'UPCOMING' =
      dto?.status === 'ACTIVE' || dto?.status === 'ENDED' || dto?.status === 'UPCOMING'
        ? dto.status
        : currentEvt.status === 'ACTIVE'
          ? 'ENDED'
          : 'ACTIVE';

    const updatedRaw = rawEvents.map((e, idx) =>
      idx === targetIdx ? { ...e, status: nextStatus } : e,
    );

    const sanitized = this.eventBudgetService.sanitizeEventsForStorage(updatedRaw);
    await this.updateSetting(
      'PLATFORM_EVENTS_CONFIG',
      sanitized,
      'Danh sách các chương trình khuyến mãi & sự kiện kích cầu do Admin quản lý',
    );

    const enriched = await this.eventBudgetService.getEnrichedEvents(false);
    const updatedEvent = enriched.find((e) => e.id === eventId) || updatedRaw[targetIdx];

    const shouldNotify = dto?.notifyUsers !== false;
    let broadcast: {
      success: boolean;
      totalUsers: number;
      emailRecipients: number;
      inAppRecipients: number;
      message: string;
    } | null = null;

    if (shouldNotify) {
      const triggerAction: 'ACTIVATED' | 'PAUSED' =
        nextStatus === 'ACTIVE' ? 'ACTIVATED' : 'PAUSED';
      broadcast = await this.broadcastEventEmail({
        eventId: updatedEvent.id,
        title: updatedEvent.title,
        description: updatedEvent.description || '',
        rules: updatedEvent.rules,
        bannerUrl: updatedEvent.bannerUrl || updatedEvent.bannerImage,
        ctaLink: `/#events?eventId=${encodeURIComponent(updatedEvent.id)}${nextStatus === 'ENDED' ? '&status=ENDED' : ''}`,
        eventStatus: nextStatus,
        triggerAction,
      });
    }

    const actionText = nextStatus === 'ACTIVE' ? 'Đã BẬT sự kiện' : 'Đã TẮT sự kiện';
    const message = broadcast
      ? `${actionText} "${updatedEvent.title}" và phát động gửi Email (${broadcast.emailRecipients}) + Thông báo LeoRank (${broadcast.inAppRecipients} người dùng)!`
      : `${actionText} "${updatedEvent.title}" và lưu vào hệ thống.`;

    return {
      success: true,
      event: updatedEvent,
      data: enriched,
      broadcast,
      message,
    };
  }

  /**
   * Broadcast email & thông báo hệ thống LeoRank tới toàn bộ người dùng (hỗ trợ cả khi Bật/Tắt sự kiện)
   */
  async broadcastEventEmail(dto: {
    eventId?: string;
    title: string;
    description: string;
    rules?: string;
    bannerUrl?: string;
    ctaLink?: string;
    eventStatus?: string;
    triggerAction?: 'ACTIVATED' | 'PAUSED' | 'BROADCAST';
  }): Promise<{
    success: boolean;
    totalUsers: number;
    emailRecipients: number;
    inAppRecipients: number;
    message: string;
  }> {
    const users = await this.userModel
      .find({})
      .select('_id email username')
      .lean();

    if (!users || users.length === 0) {
      return {
        success: true,
        totalUsers: 0,
        emailRecipients: 0,
        inAppRecipients: 0,
        message: 'Không tìm thấy người dùng nào trên hệ thống.',
      };
    }

    const triggerAction = dto.triggerAction || 'BROADCAST';
    const isPaused = triggerAction === 'PAUSED' || dto.eventStatus === 'ENDED';
    const isActivated = triggerAction === 'ACTIVATED';

    // 1. Gửi In-App Notification trên hệ thống LeoRank cho toàn bộ người dùng
    const userIds = users.map((u) => u._id);
    const inAppEventLink = dto.eventId
      ? `/#events?eventId=${encodeURIComponent(dto.eventId)}${isPaused ? '&status=ENDED' : ''}`
      : dto.ctaLink || '/#events';

    const notiTitle =
      triggerAction === 'PAUSED'
        ? `TẠM DỪNG SỰ KIỆN: ${dto.title}`
        : isPaused
          ? `THÔNG BÁO SỰ KIỆN: ${dto.title}`
          : isActivated
            ? `SỰ KIỆN ĐÃ MỞ: ${dto.title}`
            : `SỰ KIỆN MỚI: ${dto.title}`;

    const notiMessage =
      triggerAction === 'PAUSED'
        ? `Sự kiện "${dto.title}" vừa được tạm dừng trên hệ thống LeoRank. Bấm để xem chi tiết thông báo và thể lệ.`
        : isPaused
          ? dto.description || `Thông báo từ hệ thống LeoRank về sự kiện "${dto.title}" (hiện đang tạm dừng).`
          : isActivated
            ? dto.description || `Sự kiện "${dto.title}" đã chính thức kích hoạt! Bấm để xem thể lệ và tham gia ngay.`
            : dto.description || 'Tham gia ngay sự kiện để nhận ưu đãi cày rank hấp dẫn!';

    const notiVariant: 'info' | 'success' | 'warning' = isPaused
      ? 'warning'
      : isActivated
        ? 'success'
        : 'info';

    this.notificationsService
      .notifyUsers(userIds, {
        title: notiTitle,
        message: notiMessage,
        type: 'ORDER_UPDATE',
        variant: notiVariant,
        link: inAppEventLink,
      })
      .catch((err) => {
        this.logger.warn(`Lỗi gửi in-app notification broadcast: ${err?.message}`);
      });

    // 2. Gửi Email nền bất đồng bộ tới toàn bộ tài khoản có email hợp lệ (lọc trùng & chống vượt rate-limit)
    const seenEmails = new Set<string>();
    const emailUsers: Array<{ email: string; username: string }> = [];
    for (const u of users) {
      if (typeof u.email !== 'string') continue;
      const normalized = u.email.trim().toLowerCase();
      if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) continue;
      if (seenEmails.has(normalized)) continue;
      seenEmails.add(normalized);
      emailUsers.push({
        email: normalized,
        username: u.username || 'Game thủ',
      });
    }

    const frontendUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    const rawCta = dto.ctaLink || inAppEventLink;
    const ctaLink =
      rawCta.startsWith('http://') || rawCta.startsWith('https://')
        ? rawCta
        : `${frontendUrl}${rawCta.startsWith('/') ? rawCta : `/${rawCta}`}`;

    (async () => {
      this.logger.log(
        `Bắt đầu broadcast [${triggerAction}/${dto.eventStatus || 'ACTIVE'}] email sự kiện "${dto.title}" tới ${emailUsers.length} email...`,
      );
      let sentCount = 0;
      let failedCount = 0;
      const shouldThrottle = emailUsers.length > 5;
      for (let i = 0; i < emailUsers.length; i++) {
        const recipient = emailUsers[i];
        try {
          const ok = await this.mailService.sendEventBroadcastEmail({
            to: recipient.email,
            username: recipient.username,
            eventTitle: dto.title,
            description: dto.description,
            rules: dto.rules,
            bannerUrl: dto.bannerUrl,
            ctaLink,
            eventStatus: dto.eventStatus,
            triggerAction,
          });
          if (ok) sentCount++;
          else failedCount++;
        } catch (e: any) {
          failedCount++;
          this.logger.warn(`Lỗi gửi email sự kiện cho ${recipient.email}: ${e?.message}`);
        }
        if (shouldThrottle && i < emailUsers.length - 1) {
          await new Promise((resolve) => setTimeout(resolve, 80));
        }
      }
      this.logger.log(
        `Hoàn tất broadcast email sự kiện "${dto.title}": thành công ${sentCount}/${emailUsers.length}, thất bại ${failedCount}.`,
      );
    })().catch(() => {});

    return {
      success: true,
      totalUsers: users.length,
      emailRecipients: emailUsers.length,
      inAppRecipients: userIds.length,
      message: `Đã phát động gửi Email (${emailUsers.length} email) và Thông báo hệ thống LeoRank (${userIds.length} người dùng) cho sự kiện "${dto.title}"!`,
    };
  }
}

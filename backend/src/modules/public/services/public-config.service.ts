import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import axios from 'axios';

import { ISystemSetting } from '../../../database/schemas/SystemSetting';
import { IBoosterProfile } from '../../../database/schemas/BoosterProfile';
import { decryptSecret } from '../../../common/utils/crypto.util';
import aovHeroesData from '../../../common/data/aov_heroes.json';
import {
  RiotPlayerLookupDto,
  RiotMatchLookupDto,
  ValorantPlayerLookupDto,
  ValorantMatchLookupDto,
} from '../dto/riot.dto';

@Injectable()
export class PublicConfigService {
  private readonly logger = new Logger(PublicConfigService.name);
  private systemConfigCache: { data: any; expiresAt: number } | null = null;
  private readonly SYSTEM_CONFIG_TTL_MS = 10_000;

  constructor(
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectModel('BoosterProfile') private boosterProfileModel: Model<IBoosterProfile>,
    @InjectModel('GameServiceTemplate') private templateModel: Model<any>,
  ) {
    if (process.env.CLOUDINARY_URL) {
      cloudinary.config(process.env.CLOUDINARY_URL);
    } else {
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    }
  }

  async getPublicSettings() {
    const settings = await this.settingModel.find().lean();
    const map: Record<string, any> = {
      platform_fee_percent: 15,
      bank_id: process.env.BANK_ID || 'MB',
      bank_account_no: process.env.BANK_ACCOUNT_NO || '',
      bank_account_name: process.env.BANK_ACCOUNT_NAME || '',
    };

    const SENSITIVE_KEYS = new Set([
      'RIOT_API_KEY',
      'riot_api_key',
      'VALORANT_API_KEY',
      'HENRIKDEV_API_KEY',
      'valorant_api_key',
      'henrikdev_api_key',
      'JWT_SECRET',
      'DATABASE_URL',
      'CLOUDINARY_API_SECRET',
      'SMTP_PASS',
      'MAIL_PASS',
      'SEPAY_API_KEY',
      'SEPAY_WEBHOOK_SECRET',
      'SEPAY_API_SECRET',
      'NEXT_PUBLIC_SITE_URL',
      'JWT_SECRET',
      'MONGODB_URI',
      'MONGODB_URI_PROD',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_CLOUD_NAME',
      'SMTP_USER',
      'SMTP_PASS',
      'MAIL_USER',
      'MAIL_PASS',
    ]);

    const isSensitive = (key: string) => {
      if (SENSITIVE_KEYS.has(key)) return true;
      const lower = key.toLowerCase();
      if (
        lower.includes('api_key') ||
        lower.includes('apikey') ||
        lower.includes('secret') ||
        lower.includes('password') ||
        lower.includes('token')
      ) {
        return true;
      }
      return false;
    };

    settings.forEach((s) => {
      if (!isSensitive(s.key)) {
        map[s.key] = s.value;
      }
    });
    return { success: true, settings: map };
  }

  async getServiceTemplates(gameCode: string = 'LOL') {
    const templates = await this.templateModel
      .find({ gameCode: gameCode.toUpperCase(), isActive: true })
      .sort({ createdAt: 1 })
      .lean();
    return { success: true, templates };
  }

  async getServiceTemplateDetail(gameCode: string, slug: string) {
    const template = await this.templateModel
      .findOne({ gameCode: gameCode.toUpperCase(), slug: slug.toLowerCase(), isActive: true })
      .lean();
    if (!template) {
      throw new NotFoundException(`Không tìm thấy mẫu dịch vụ ${slug} cho game ${gameCode}`);
    }
    return { success: true, template };
  }

  async validateCoupon(code: string, boosterId: string) {
    if (!code || !boosterId) {
      throw new BadRequestException('Mã giảm giá và Booster ID không được để trống');
    }

    const profile = await this.boosterProfileModel.findOne({ userId: boosterId }).lean();
    if (!profile) {
      throw new NotFoundException('Booster chưa cấu hình dịch vụ');
    }

    const lolProfile = profile.games?.find((g) => g.gameCode === 'LOL');
    const coupons = lolProfile?.metadata?.coupons || [];
    const coupon = coupons.find(
      (c: any) => c.code.toUpperCase() === code.toUpperCase() && c.isActive,
    );

    if (!coupon) {
      throw new BadRequestException('Mã giảm giá không hợp lệ hoặc đã hết hạn');
    }

    return {
      success: true,
      coupon: { code: coupon.code, value: coupon.value, type: coupon.type },
    };
  }

  private resolveUploadFolder(folder?: string): string {
    const raw = (folder || '').trim().toLowerCase().replace(/^\/+|\/+$/g, '');

    // Map các alias sang đường dẫn Cloudinary theo từng module chuyên biệt
    const FOLDER_MAP: Record<string, string> = {
      // 1. Hồ sơ ứng viên Booster
      'booster-rank': 'caythuelol/boosters/ranks',
      'booster-ranks': 'caythuelol/boosters/ranks',
      'boosters/ranks': 'caythuelol/boosters/ranks',
      'booster-bill': 'caythuelol/boosters/bills',
      'booster-bills': 'caythuelol/boosters/bills',
      'boosters/bills': 'caythuelol/boosters/bills',
      'booster-contract': 'caythuelol/boosters/contracts',
      'booster-contracts': 'caythuelol/boosters/contracts',
      'boosters/contracts': 'caythuelol/boosters/contracts',
      'contracts': 'caythuelol/boosters/contracts',

      // 2. Đơn hàng & Khiếu nại
      'order-proof': 'caythuelol/orders/rank-proofs',
      'order-proofs': 'caythuelol/orders/rank-proofs',
      'rank-proofs': 'caythuelol/orders/rank-proofs',
      'orders/rank-proofs': 'caythuelol/orders/rank-proofs',
      'order-completion': 'caythuelol/orders/completions',
      'orders/completions': 'caythuelol/orders/completions',

      // 3. Tin nhắn phòng chat đơn hàng
      'chat': 'caythuelol/chat',
      'caythuelol/chat': 'caythuelol/chat',

      // 4. Khách hàng gửi góp ý / báo lỗi
      'feedback': 'caythuelol/feedbacks',
      'feedbacks': 'caythuelol/feedbacks',

      // 5. Nội dung & Hệ thống
      'avatar': 'caythuelol/avatars',
      'avatars': 'caythuelol/avatars',
      'blog': 'caythuelol/blogs',
      'blogs': 'caythuelol/blogs',
      'event': 'caythuelol/events',
      'events': 'caythuelol/events',
      'game': 'caythuelol/games',
      'games': 'caythuelol/games',
    };

    if (FOLDER_MAP[raw]) {
      return FOLDER_MAP[raw];
    }

    if (raw.startsWith('caythuelol/')) {
      return raw;
    }

    if (raw && /^[a-z0-9_-]+(\/[a-z0-9_-]+)*$/.test(raw)) {
      return `caythuelol/${raw}`;
    }

    return 'caythuelol/general';
  }

  async uploadFileBuffer(
    buffer: Buffer,
    fileName: string,
    resourceType: 'auto' | 'raw' | 'image' = 'auto',
    folder?: string,
    mimeType?: string,
  ) {
    const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB
    if (buffer.length > MAX_UPLOAD_BYTES) {
      throw new BadRequestException('Dung lượng file tối đa là 10MB');
    }

    const targetFolder = this.resolveUploadFolder(folder);
    const normalizedMime = (mimeType || '').toLowerCase();
    const isImageMime = normalizedMime.startsWith('image/');
    const isPdfMime =
      normalizedMime === 'application/pdf' ||
      (fileName || '').toLowerCase().endsWith('.pdf');

    // Phân tách chặt chẽ theo mục đích thư mục:
    // - caythuelol/chat: chỉ cho phép ảnh gửi trong phòng chat
    // - caythuelol/uploads: cho phép ảnh (bằng chứng rank, bill, góp ý) và PDF hợp đồng Booster
    if (targetFolder === 'caythuelol/chat') {
      if (normalizedMime && !isImageMime) {
        throw new BadRequestException('Thư mục chat chỉ hỗ trợ tải lên file ảnh');
      }
    } else if (normalizedMime && !isImageMime && !isPdfMime) {
      throw new BadRequestException('Chỉ hỗ trợ file ảnh hoặc PDF');
    }

    const effectiveResourceType: 'auto' | 'raw' | 'image' =
      targetFolder === 'caythuelol/chat' ? 'image' : resourceType;

    // Chuẩn hóa tên file và tạo public_id có đuôi mở rộng rõ ràng (đặc biệt là .pdf cho hợp đồng)
    const rawBaseName = (fileName || 'file')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = isPdfMime ? '.pdf' : '';
    const publicId = `${rawBaseName}_${Date.now()}${ext}`;

    const uploadOptions: any = {
      folder: targetFolder,
      resource_type: effectiveResourceType,
      public_id: publicId,
    };

    if (effectiveResourceType === 'raw') {
      uploadOptions.use_filename = true;
      uploadOptions.unique_filename = false;
      uploadOptions.overwrite = true;
    }

    const result: any = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        uploadOptions,
        (error, res) => {
          if (error) reject(error);
          else resolve(res);
        },
      );
      uploadStream.end(buffer);
    });

    return { success: true, url: result.secure_url };
  }


  getAovHeroes() {
    return Array.isArray(aovHeroesData) ? aovHeroesData : [];
  }


  async getWithdrawFee() {
    const setting = await this.settingModel.findOne({ key: 'withdraw_fee' }).lean();
    return { fee: Number(setting?.value || 0) };
  }

  async updateWithdrawFee(fee: number) {
    await this.settingModel.findOneAndUpdate(
      { key: 'withdraw_fee' },
      { $set: { value: Number(fee), description: 'Phí rút tiền cố định (VND)' } },
      { upsert: true, new: true },
    );
    return { success: true, fee: Number(fee) };
  }

  async getPlatformFee() {
    const setting = await this.settingModel.findOne({ key: 'PLATFORM_FEE' }).lean();
    return { fee: Number(setting?.value || 10) };
  }

  async getSystemConfig() {
    const now = Date.now();
    if (this.systemConfigCache && now < this.systemConfigCache.expiresAt) {
      return this.systemConfigCache.data;
    }

    const keys = [
      'banner_config',
      'maintenance_mode',
      'ADMIN_BANK_INFO',
      'booster_registration_config',
    ];
    const docs = await this.settingModel.find({ key: { $in: keys } }).lean();
    const map = new Map<string, any>(docs.map((d) => [d.key, d.value]));

    const isMaintenance = Boolean(map.get('maintenance_mode') || false);

    const payload = {
      success: true,
      banner: map.get('banner_config') || null,
      maintenance: isMaintenance,
      maintenanceMode: isMaintenance,
      maintenance_mode: isMaintenance,
      adminBank: map.get('ADMIN_BANK_INFO') || null,
      boosterRegistration: map.get('booster_registration_config') || null,
    };

    this.systemConfigCache = {
      data: payload,
      expiresAt: now + this.SYSTEM_CONFIG_TTL_MS,
    };

    return payload;
  }

  async getPublicEvents() {
    try {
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

      // Chỉ lấy các sự kiện ĐANG HOẠT ĐỘNG (status === 'ACTIVE')
      const activeEvents = events.filter((e: any) => e.status === 'ACTIVE');

      return {
        success: true,
        data: activeEvents,
        total: activeEvents.length,
      };
    } catch {
      return { success: true, data: [], total: 0 };
    }
  }

  async submitContact(dto: any, req?: any) {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
    const name = (dto.name || 'Khách liên hệ').trim();
    const email = (dto.email || 'Chưa cung cấp email').trim();
    const message = (dto.message || dto.content || '').trim();

    let senderInfo = `${name} (${email})`;
    const authHeader = req?.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const payloadBase64 = token.split('.')[1];
        if (payloadBase64) {
          const payload = JSON.parse(Buffer.from(payloadBase64, 'base64').toString('utf8'));
          if (payload?.username) {
            senderInfo += ` • User: **${payload.username}** (ID: \`${payload.userId || ''}\`)`;
          }
        }
      } catch (err: any) {
        this.logger.warn(`Could not parse sender token in contact: ${err.message}`);
      }
    }

    this.logger.log(`[Contact Form Received] Sender: ${senderInfo} | Message: ${message}`);

    if (webhookUrl) {
      const payload = {
        username: 'LeoRank Contact Bot',
        avatar_url: 'https://www.leorank.site/logo.png',
        embeds: [
          {
            title: `📩 TIN NHẮN LIÊN HỆ MỚI TỪ KHÁCH HÀNG`,
            color: 0x3b82f6, // Blue
            fields: [
              { name: '👤 Họ và tên', value: name, inline: true },
              { name: '📧 Email liên hệ', value: email, inline: true },
              { name: '⏰ Thời gian', value: new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }), inline: true },
              { name: '📝 Nội dung liên hệ', value: message || '*(Không có nội dung)*' },
            ],
            footer: { text: 'LeoRank Esports Alert System • Customer Contact' },
            timestamp: new Date().toISOString(),
          },
        ],
      };

      try {
        await axios.post(webhookUrl, payload, { timeout: 5000 });
      } catch (err: any) {
        this.logger.warn(`Failed to push contact message to Discord: ${err.message}`);
      }
    }

    return { success: true, message: 'Cảm ơn bạn đã gửi liên hệ, chúng tôi sẽ phản hồi sớm nhất!' };
  }

  async submitFeedback(dto: any, req?: any) {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim();
    const isBug = dto.type === 'BUG';
    const typeLabel = isBug ? 'BÁO LỖI HỆ THỐNG' : 'GÓP Ý CẢI TIẾN';
    const content = (dto.message || dto.content || '').trim() || 'Không có nội dung';
    const imageUrl = dto.imageUrl || dto.image || '';

    let senderInfo = 'Khách vãng lai (Chưa đăng nhập)';
    const authHeader = req?.headers?.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const token = authHeader.substring(7);
        const payloadBase64 = token.split('.')[1];
        if (payloadBase64) {
          const payload = JSON.parse(Buffer.from(payloadBase64, 'base64').toString('utf8'));
          if (payload?.username) {
            senderInfo = `**${payload.username}** (${payload.email || 'Email N/A'}) • ID: \`${payload.userId || ''}\``;
          }
        }
      } catch (err: any) {
        this.logger.warn(`Could not parse sender token in feedback: ${err.message}`);
      }
    }

    this.logger.log(`[Feedback Received] Type: ${typeLabel} | Sender: ${senderInfo} | Content: ${content}`);

    if (webhookUrl) {
      const payload = {
        username: 'LeoRank Feedback Bot',
        avatar_url: 'https://www.leorank.site/logo.png',
        embeds: [
          {
            title: `📣 PHẢN HỒI MỚI TỪ NGƯỜI DÙNG [${typeLabel}]`,
            color: isBug ? 0xf43f5e : 0xf59e0b, // Rose or Amber
            fields: [
              { name: '👤 Người gửi', value: senderInfo, inline: false },
              { name: '🏷️ Phân loại', value: `\`${typeLabel}\``, inline: true },
              { name: '⏰ Thời gian', value: new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }), inline: true },
              { name: '📝 Nội dung phản hồi', value: content, inline: false },
            ],
            image: imageUrl ? { url: imageUrl } : undefined,
            footer: { text: 'LeoRank Esports Alert System • User Feedback' },
            timestamp: new Date().toISOString(),
          },
        ],
      };

      try {
        await axios.post(webhookUrl, payload, { timeout: 5000 });
      } catch (e: any) {
        this.logger.warn(`Failed to push feedback to Discord: ${e.message}`);
      }
    }

    return { success: true, message: 'Cảm ơn đánh giá quý giá của bạn!' };
  }

  async getRankStats() {
    return {
      success: true,
      stats: {
        IRON: { winRate: 52, averagePrice: 30000 },
        BRONZE: { winRate: 54, averagePrice: 40000 },
        SILVER: { winRate: 55, averagePrice: 50000 },
        GOLD: { winRate: 58, averagePrice: 70000 },
        PLATINUM: { winRate: 60, averagePrice: 100000 },
        EMERALD: { winRate: 62, averagePrice: 140000 },
        DIAMOND: { winRate: 65, averagePrice: 200000 },
        MASTER: { winRate: 68, averagePrice: 350000 },
      },
    };
  }

  /**
   * Ước lượng mức LP Gain & phân tích MMR cho LMHT từ dữ liệu Riot League-V4.
   * Chế độ khóa 1 chiều (FLOOR): Chặn khách chọn mức tốt hơn ước lượng MMR (chống gian lận Hell Elo).
   */

  detectGeoLocale(req: any) {
    const headers = req?.headers || {};

    // 1. Phân tích header Quốc gia từ Cloudflare, Vercel hoặc Reverse Proxy
    const rawCountry = (
      headers['cf-ipcountry'] ||
      headers['x-vercel-ip-country'] ||
      headers['x-country-code'] ||
      ''
    ).toString().toUpperCase().trim();

    // 2. Trích xuất Client IP thực tế
    const forwardedFor = headers['x-forwarded-for'];
    const clientIp = (
      (typeof forwardedFor === 'string' ? forwardedFor.split(',')[0] : '') ||
      headers['x-real-ip'] ||
      req?.socket?.remoteAddress ||
      req?.ip ||
      '127.0.0.1'
    ).trim();

    // 3. Mapping Quốc gia -> Ngôn ngữ & Tiền tệ tương ứng
    let country = rawCountry;
    let suggestedLanguage: 'vi' | 'en' | 'kr' | 'jp' = 'vi';
    let currency: 'VND' | 'USD' | 'KRW' | 'JPY' = 'VND';

    if (country === 'KR') {
      suggestedLanguage = 'kr';
      currency = 'KRW';
    } else if (country === 'JP') {
      suggestedLanguage = 'jp';
      currency = 'JPY';
    } else if (country === 'VN') {
      suggestedLanguage = 'vi';
      currency = 'VND';
    } else if (country && country !== 'XX' && country !== 'T1') {
      // Các quốc gia quốc tế khác (US, UK, CA, AU, SG, v.v.)
      suggestedLanguage = 'en';
      currency = 'USD';
    } else {
      // Môi trường Localhost hoặc không nhận diện được
      country = 'VN';
      suggestedLanguage = 'vi';
      currency = 'VND';
    }

    return {
      success: true,
      ip: clientIp,
      country,
      suggestedLanguage,
      currency,
    };
  }
}

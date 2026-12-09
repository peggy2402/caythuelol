import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import axios from 'axios';

import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IBoosterProfile } from '../../database/schemas/BoosterProfile';
import { decryptSecret } from '../../common/utils/crypto.util';
import aovHeroesData from '../../common/data/aov_heroes.json';
import {
  RiotPlayerLookupDto,
  RiotMatchLookupDto,
  ValorantPlayerLookupDto,
  ValorantMatchLookupDto,
  GamePlayerLookupDto,
  GameMatchLookupDto,
} from './dto/riot.dto';

@Injectable()
export class PublicService {
  private readonly logger = new Logger(PublicService.name);
  private systemConfigCache: { data: any; expiresAt: number } | null = null;
  private readonly SYSTEM_CONFIG_TTL_MS = 10_000;
  private valorantLeaderboardCache = new Map<
    string,
    { top1RR: number; top1Player?: string; source: 'live' | 'fallback'; expiresAt: number }
  >();
  private readonly VALORANT_LEADERBOARD_TTL_MS = 30 * 60 * 1000; // 30 phút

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

  private cachedDDragonVersion: string | null = null;
  private lastVersionFetchTime = 0;
  private championCache: Map<string, { data: any[]; timestamp: number }> = new Map();

  async getLatestDDragonVersion(): Promise<string> {
    const now = Date.now();
    // Cache version trong 6 giờ
    if (this.cachedDDragonVersion && now - this.lastVersionFetchTime < 6 * 3600 * 1000) {
      return this.cachedDDragonVersion;
    }

    try {
      const res = await axios.get('https://ddragon.leagueoflegends.com/api/versions.json', {
        timeout: 5000,
      });
      if (Array.isArray(res.data) && res.data.length > 0 && typeof res.data[0] === 'string') {
        this.cachedDDragonVersion = res.data[0];
        this.lastVersionFetchTime = now;
        return this.cachedDDragonVersion;
      }
    } catch (err: any) {
      // Fallback nếu Riot DDragon API tạm thời không phản hồi
    }

    return this.cachedDDragonVersion || '16.23.1';
  }

  async getDDragonVersions(): Promise<string[]> {
    try {
      const res = await axios.get('https://ddragon.leagueoflegends.com/api/versions.json', {
        timeout: 5000,
      });
      if (Array.isArray(res.data) && res.data.length > 0) {
        if (typeof res.data[0] === 'string') {
          this.cachedDDragonVersion = res.data[0];
          this.lastVersionFetchTime = Date.now();
        }
        return res.data;
      }
    } catch {
      // Fallback
    }
    return [this.cachedDDragonVersion || '16.23.1'];
  }

  async getChampions(lang?: string, customVersion?: string) {
    // Chuẩn hoá ngôn ngữ: hỗ trợ 'vi_VN', 'en_US', 'vi', 'en', mặc định ưu tiên 'vi_VN'
    let normalizedLang = 'vi_VN';
    if (lang) {
      const lower = lang.toLowerCase();
      if (lower.startsWith('en')) {
        normalizedLang = 'en_US';
      } else if (lower.startsWith('vi') || lower.startsWith('vn')) {
        normalizedLang = 'vi_VN';
      } else {
        normalizedLang = lang;
      }
    }

    const version = customVersion?.trim() || (await this.getLatestDDragonVersion());
    const cacheKey = `${version}_${normalizedLang}`;
    const now = Date.now();

    // Check in-memory cache (TTL: 6 giờ)
    const cached = this.championCache.get(cacheKey);
    if (cached && now - cached.timestamp < 6 * 3600 * 1000) {
      return cached.data;
    }

    try {
      // Tải danh sách tướng động theo phiên bản Riot mới nhất và ngôn ngữ
      const url = `https://ddragon.leagueoflegends.com/cdn/${version}/data/${normalizedLang}/champion.json`;
      let res;
      try {
        res = await axios.get(url, { timeout: 8000 });
      } catch (fetchErr) {
        // Nếu fetch bản tiếng Việt vi_VN lỗi (ví dụ patch mới chưa kịp có locale vi), tự động fallback sang en_US
        if (normalizedLang !== 'en_US') {
          const fallbackUrl = `https://ddragon.leagueoflegends.com/cdn/${version}/data/en_US/champion.json`;
          res = await axios.get(fallbackUrl, { timeout: 8000 });
        } else {
          throw fetchErr;
        }
      }

      const raw = res.data;
      const dataObj = raw?.data || {};
      const activeVersion = raw?.version || version;

      const list = Object.values(dataObj).map((c: any) => ({
        ...c,
        version: activeVersion,
        imageUrl: `https://ddragon.leagueoflegends.com/cdn/${activeVersion}/img/champion/${c.image?.full || c.id + '.png'}`,
      }));

      // Lưu vào cache
      this.championCache.set(cacheKey, { data: list, timestamp: now });
      return list;
    } catch (err: any) {
      // Nếu có cache cũ thì trả về tránh gián đoạn UI
      const stale = this.championCache.get(cacheKey);
      if (stale) return stale.data;
      return [];
    }
  }

  getAovHeroes() {
    return Array.isArray(aovHeroesData) ? aovHeroesData : [];
  }

  async getValorantAgents(lang?: string) {
    const isEn = (lang || '').toLowerCase().startsWith('en');
    const valorantLang = isEn ? 'en-US' : 'vi-VN';
    const cacheKey = `valorant_agents_${valorantLang}`;
    const now = Date.now();

    const cached = this.championCache.get(cacheKey);
    if (cached && now - cached.timestamp < 24 * 3600 * 1000) {
      return cached.data;
    }

    try {
      const url = `https://valorant-api.com/v1/agents?isPlayableCharacter=true&language=${valorantLang}`;
      const res = await axios.get(url, { timeout: 8000 });
      if (res.data?.status === 200 && Array.isArray(res.data?.data)) {
        const list = res.data.data
          .filter((a: any) => a.isPlayableCharacter !== false)
          .map((a: any) => ({
            id: a.displayName,
            uuid: a.uuid,
            name: a.displayName,
            title: a.role?.displayName || 'Đặc vụ',
            imageUrl: a.displayIconSmall || a.displayIcon,
            displayIcon: a.displayIcon,
            fullPortrait: a.fullPortrait || a.bustPortrait,
            tags: [a.role?.displayName || 'Đặc vụ'],
            role: a.role ? { name: a.role.displayName, description: a.role.description } : null,
            description: a.description,
            info: {
              difficulty: a.role?.displayName === 'Đối đầu' ? 7 : 5,
              attack: a.role?.displayName === 'Đối đầu' ? 9 : 6,
              magic: a.role?.displayName === 'Khởi tranh' ? 8 : 4,
              defense: a.role?.displayName === 'Hộ vệ' ? 9 : 5,
            },
          }));

        this.championCache.set(cacheKey, { data: list, timestamp: now });
        return list;
      }
    } catch (err: any) {
      this.logger.warn(`Failed to fetch Valorant agents from valorant-api.com: ${err?.message}`);
      const stale = this.championCache.get(cacheKey);
      if (stale) return stale.data;
    }

    // Fallback nếu API ngoài gặp sự cố hoặc timeout
    return [
      { id: 'Jett', name: 'Jett', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/add6443a-41bd-e414-f6ad-e58d267f4e95/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Reyna', name: 'Reyna', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/a3bfb854-4341-bb38-a779-d904e1b4a7e6/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Raze', name: 'Raze', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/f94c3b30-42be-e959-889c-5aa313dba261/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Phoenix', name: 'Phoenix', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/eb9333ab-405b-71b9-7e78-0f4016dd24c3/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Yoru', name: 'Yoru', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/7f94d92c-4234-0a36-9646-3a87eb8b5c89/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Neon', name: 'Neon', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/bb2a4828-46eb-8cd1-e765-15848195d73a/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Iso', name: 'Iso', title: 'Đối đầu', imageUrl: 'https://media.valorant-api.com/agents/0e38b510-41a8-5780-5e8f-568b2a4f2d6c/displayicon.png', tags: ['Đối đầu'] },
      { id: 'Omen', name: 'Omen', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/8e252d0a-4ee6-4ae8-a45b-49e40c50ca6e/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Brimstone', name: 'Brimstone', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/9f0d8ba9-42c0-b18e-7521-bd08b783aac1/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Viper', name: 'Viper', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/707eab51-4836-f488-046a-cda6bf494859/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Clove', name: 'Clove', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/1dbf2edd-4729-0984-3115-ffb5dde52212/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Astra', name: 'Astra', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/41fb69c4-4152-4e11-807e-399a0ed3514e/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Harbor', name: 'Harbor', title: 'Kiểm soát', imageUrl: 'https://media.valorant-api.com/agents/95b78d77-474e-98e4-20f3-618256e88918/displayicon.png', tags: ['Kiểm soát'] },
      { id: 'Sova', name: 'Sova', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/320745e4-4ed9-8888-4441-f09b4e02b785/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Fade', name: 'Fade', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/dade69b4-4f5a-8528-247b-219e5a1facd6/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Breach', name: 'Breach', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/5f8d3a7f-467b-97f3-062c-13acf203c006/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Skye', name: 'Skye', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/6f2a04ca-43e0-be17-7f36-b3908627744d/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'KAY/O', name: 'KAY/O', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/601db835-4377-804b-8ac4-e492df96330d/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Gekko', name: 'Gekko', title: 'Khởi tranh', imageUrl: 'https://media.valorant-api.com/agents/e370fa57-4757-3604-3648-499e1f642d3f/displayicon.png', tags: ['Khởi tranh'] },
      { id: 'Sage', name: 'Sage', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/569fdd95-4d10-43ab-ca70-79becc718b46/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Killjoy', name: 'Killjoy', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/1e58de9c-4950-5125-93e9-a0aee9f98746/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Cypher', name: 'Cypher', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/117ed9e3-49f3-6512-3ccf-0cada7e3823b/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Chamber', name: 'Chamber', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/22697a3d-45bf-8dd7-4fec-84a9e28c69d7/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Deadlock', name: 'Deadlock', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/cc8b64c8-4b25-4ff9-6e7f-37b4da43d235/displayicon.png', tags: ['Hộ vệ'] },
      { id: 'Vyse', name: 'Vyse', title: 'Hộ vệ', imageUrl: 'https://media.valorant-api.com/agents/efba5359-4016-a1e5-7626-b1ae76895940/displayicon.png', tags: ['Hộ vệ'] },
    ];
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
  private estimateLolLeagueGain(league: any) {
    const wins = Math.max(0, Number(league?.wins ?? 0));
    const losses = Math.max(0, Number(league?.losses ?? 0));
    const totalGames = wins + losses;
    const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 1000) / 10 : 50;
    const isVeteran = Boolean(league?.veteran);
    const isHotStreak = Boolean(league?.hotStreak);

    let recommendedGainId: '25_PLUS' | '20_24' | '15_19' | 'UNDER_15' = '20_24';
    let summary = '';

    if (totalGames < 10) {
      recommendedGainId = '20_24';
      summary =
        totalGames > 0
          ? `Mới đánh ${totalGames} trận (${wins}W/${losses}L) — áp dụng mức tiêu chuẩn 20–24 LP (không tự chiết khấu -10%).`
          : 'Chưa có lịch sử xếp hạng mùa này — áp dụng mức tiêu chuẩn 20–24 LP.';
    } else if ((totalGames >= 60 && winRate < 45) || (isVeteran && winRate < 46)) {
      recommendedGainId = 'UNDER_15';
      summary = `Cảnh báo Hell Elo (${wins}W/${losses}L · ${winRate}% WR${isVeteran ? ' · Kẹt bậc >100 trận' : ''}) — khóa tối đa mức < 15 LP.`;
    } else if ((totalGames >= 40 && winRate < 49) || (isVeteran && winRate < 50)) {
      recommendedGainId = '15_19';
      summary = `MMR dưới chuẩn (${wins}W/${losses}L · ${winRate}% WR${isVeteran ? ' · Veteran' : ''}) — khóa tối đa mức 15–19 LP.`;
    } else if ((winRate >= 58 && totalGames >= 12) || (isHotStreak && winRate >= 54 && totalGames >= 15)) {
      recommendedGainId = '25_PLUS';
      summary = `MMR cao (${wins}W/${losses}L · ${winRate}% WR${isHotStreak ? ' · Chuỗi thắng' : ''}) — đủ điều kiện mức ≥ 25 LP (-10%).`;
    } else {
      recommendedGainId = '20_24';
      summary = `MMR tiêu chuẩn (${wins}W/${losses}L · ${winRate}% WR) — khóa tối đa mức 20–24 LP.`;
    }

    return {
      recommendedGainId,
      lockMode: 'FLOOR' as const,
      source: totalGames > 0 ? ('lol_league_stats' as const) : ('lol_default' as const),
      sampleSize: totalGames,
      winRate,
      totalGames,
      isVeteran,
      isHotStreak,
      summary,
    };
  }

  /**
   * Phân tích mức RR Gain thực tế từ HenrikDev v1/mmr-history (20 trận Competitive gần nhất).
   * Dùng Trung vị (Median) RR thắng để tránh nhiễu 1 trận Performance Bonus.
   * Chế độ khóa cứng (STRICT): Tự động áp dụng mức RR thực tế, triệt tiêu 100% gian lận Hell Elo.
   */
  private analyzeValorantMmrHistory(historyItems: any[]) {
    const valid = Array.isArray(historyItems) ? historyItems : [];
    const winGains: number[] = [];
    const lossDrops: number[] = [];

    for (const item of valid) {
      const change = Number(item?.mmr_change_to_last_game ?? item?.rr_change ?? 0);
      if (!Number.isFinite(change) || change === 0) continue;
      if (change > 0 && winGains.length < 10) {
        winGains.push(change);
      } else if (change < 0 && lossDrops.length < 10) {
        lossDrops.push(Math.abs(change));
      }
    }

    if (winGains.length === 0) {
      return {
        recommendedGainId: '20_24' as const,
        lockMode: 'STRICT' as const,
        source: 'valorant_fallback' as const,
        sampleSize: 0,
        recentWinGains: [] as number[],
        summary: 'Chưa có lịch sử trận thắng Competitive gần đây — áp dụng mức tiêu chuẩn 20–24 RR (0%).',
      };
    }

    const sortedWins = [...winGains].sort((a, b) => a - b);
    const mid = Math.floor(sortedWins.length / 2);
    const medianWinGain = Math.round(
      sortedWins.length % 2 !== 0
        ? sortedWins[mid]
        : (sortedWins[mid - 1] + sortedWins[mid]) / 2,
    );
    const avgLossDrop =
      lossDrops.length > 0
        ? Math.round(lossDrops.reduce((sum, v) => sum + v, 0) / lossDrops.length)
        : undefined;

    let recommendedGainId: '25_PLUS' | '20_24' | '15_19' | 'UNDER_15';
    if (medianWinGain >= 25) {
      recommendedGainId = '25_PLUS';
    } else if (medianWinGain >= 20) {
      recommendedGainId = '20_24';
    } else if (medianWinGain >= 15) {
      recommendedGainId = '15_19';
    } else {
      recommendedGainId = 'UNDER_15';
    }

    // Cảnh báo Hell Elo bất đối xứng: thắng cộng thấp (<= 17 RR) nhưng thua trừ nặng hơn thắng >= 8 RR
    const isAsymmetricHellElo = Boolean(
      avgLossDrop && medianWinGain <= 17 && avgLossDrop - medianWinGain >= 8,
    );
    if (isAsymmetricHellElo && recommendedGainId === '15_19') {
      recommendedGainId = 'UNDER_15';
    }

    const lossNote = avgLossDrop ? ` · Thua TB -${avgLossDrop} RR` : '';
    const asymNote = isAsymmetricHellElo ? ' (Lệch MMR âm nặng)' : '';

    return {
      recommendedGainId,
      lockMode: 'STRICT' as const,
      source: 'valorant_mmr_history' as const,
      sampleSize: winGains.length,
      medianWinGain,
      avgLossDrop,
      recentWinGains: winGains.slice(0, 6),
      summary: `Xác thực từ ${winGains.length} trận thắng gần nhất: Trung vị +${medianWinGain} RR/ván${lossNote}${asymNote}.`,
    };
  }

  async getRiotPlayer(dto: any) {
    const server = dto.server || 'VN';
    let gameName = dto.gameName || '';
    let tagLine = dto.tagLine || '';

    if (dto.name) {
      const parts = String(dto.name).split('#');
      gameName = parts[0]?.trim() || '';
      tagLine = parts[1]?.trim() || '';
    }

    const SERVER_TO_PLATFORM: Record<string, string> = {
      VN: 'VN2', KR: 'KR', JP: 'JP1', NA: 'NA1', EUW: 'EUW1', EUNE: 'EUN1', OC: 'OC1',
      BR: 'BR1', LAS: 'LA2', LAN: 'LA1', RU: 'RU', TR: 'TR1', PH: 'PH2', SG: 'SG2',
      TH: 'TH2', TW: 'TW2',
    };

    const PLATFORM_TO_ACCOUNT_REGION: Record<string, string> = {
      VN2: 'asia', SG2: 'asia', PH2: 'asia', TH2: 'asia', TW2: 'asia', KR: 'asia', JP1: 'asia',
      NA1: 'americas', BR1: 'americas', LA1: 'americas', LA2: 'americas', OC1: 'americas',
      EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe',
    };

    const platformId = SERVER_TO_PLATFORM[server.toUpperCase()] || 'VN2';
    const accountRegion = PLATFORM_TO_ACCOUNT_REGION[platformId] || 'asia';
    if (!tagLine) tagLine = platformId === 'VN2' ? 'VN2' : 'RIOT';

    const riotKeySettings = await this.settingModel.find({
      key: { $in: ['RIOT_API_KEY', 'riot_api_key'] },
    }).lean();

    let apiKey = '';
    for (const s of riotKeySettings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) {
        apiKey = val;
        break;
      }
    }
    if (!apiKey) {
      apiKey = (process.env.RIOT_API_KEY || '').trim();
    }
    apiKey = decryptSecret(apiKey);

    let mockReason = 'Hệ thống đang bận. Vui lòng thử lại sau!';

    if (apiKey) {
      try {
        const headers = { 'X-Riot-Token': apiKey };
        const accountUrl = `https://${accountRegion}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
          gameName,
        )}/${encodeURIComponent(tagLine)}?api_key=${apiKey}`;
        const accountRes = await axios.get(accountUrl, { headers });
        const accountData = accountRes.data;

        if (accountData?.puuid) {
          const leagueUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/league/v4/entries/by-puuid/${accountData.puuid}?api_key=${apiKey}`;
          const summonerUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/summoner/v4/summoners/by-puuid/${accountData.puuid}?api_key=${apiKey}`;

          const PLATFORM_TO_MATCH_REGION: Record<string, string> = {
            VN2: 'sea', SG2: 'sea', PH2: 'sea', TH2: 'sea', TW2: 'sea', OC1: 'sea',
            KR: 'asia', JP1: 'asia',
            NA1: 'americas', BR1: 'americas', LA1: 'americas', LA2: 'americas',
            EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe',
          };
          const matchRegion = PLATFORM_TO_MATCH_REGION[platformId] || 'sea';

          const targetQueue = (dto.queueType || dto.queue_type || '').toUpperCase();
          let queueQuery = '';
          if (targetQueue === 'ALL') {
            queueQuery = '';
          } else if (['SOLO', 'SOLO_DUO', 'RANKED_SOLO_5X5', 'RANK_SOLO'].includes(targetQueue)) {
            queueQuery = '&queue=420';
          } else if (['FLEX', 'RANKED_FLEX_SR', 'RANK_FLEX'].includes(targetQueue)) {
            queueQuery = '&queue=440';
          } else {
            queueQuery = '&type=ranked';
          }
          const matchHistoryUrl = `https://${matchRegion}.api.riotgames.com/lol/match/v5/matches/by-puuid/${accountData.puuid}/ids?start=0&count=20${queueQuery}&api_key=${apiKey}`;

          // Gọi song song League-V4, Summoner-V4 (lấy summonerLevel) & Match-V5
          const [leagueRes, summonerSettled, matchHistorySettled] = await Promise.all([
            axios.get(leagueUrl, { headers }),
            axios.get(summonerUrl, { headers }).catch(() => null),
            axios.get(matchHistoryUrl, { headers }).catch((mErr: any) => {
              console.warn('[Riot Match History Error]:', mErr.message);
              return null;
            }),
          ]);

          const rawLeagues = leagueRes.data || [];
          const baseLeagues = rawLeagues.length > 0 ? rawLeagues : [
            {
              queueType: 'RANKED_SOLO_5x5',
              tier: 'UNRANKED',
              rank: '',
              leaguePoints: 0,
              wins: 0,
              losses: 0,
            },
          ];
          const leagues = baseLeagues.map((l: any) => ({
            ...l,
            gainAnalysis: this.estimateLolLeagueGain(l),
          }));

          const recentMatches: string[] = Array.isArray(matchHistorySettled?.data)
            ? matchHistorySettled.data
            : [];

          // Nếu caller yêu cầu chi tiết trận (VD: modal Cập nhật trận đấu của Booster), lấy song song 10 trận gần nhất
          let recentMatchDetails: any[] = [];
          if (dto.includeMatchDetails && recentMatches.length > 0) {
            const topIds = recentMatches.slice(0, 10);
            const detailResults = await Promise.allSettled(
              topIds.map((mId) =>
                axios.get(
                  `https://${matchRegion}.api.riotgames.com/lol/match/v5/matches/${encodeURIComponent(mId)}?api_key=${apiKey}`,
                  { headers, timeout: 6000 },
                ),
              ),
            );
            recentMatchDetails = detailResults
              .map((res, idx) => {
                if (res.status !== 'fulfilled' || !res.value?.data?.info) return null;
                const matchData = res.value.data;
                const info = matchData.info;
                const participants: any[] = Array.isArray(info.participants) ? info.participants : [];
                const p = participants.find((item: any) => item?.puuid === accountData.puuid);
                if (!p) return null;
                const matchId = matchData.metadata?.matchId || topIds[idx];
                const kills = Number(p.kills || 0);
                const deaths = Number(p.deaths || 0);
                const assists = Number(p.assists || 0);
                const cs = Number(p.totalMinionsKilled || 0) + Number(p.neutralMinionsKilled || 0);
                const qId = Number(info.queueId || 0);
                const QUEUE_LABEL_MAP: Record<number, string> = {
                  420: 'Đơn / Đôi',
                  440: 'Linh Hoạt',
                  450: 'ARAM',
                  400: 'Đấu Thường',
                  430: 'Đấu Thường',
                  490: 'Đấu Nhanh',
                  1700: 'Võ Đài',
                  900: 'ARURF',
                  1900: 'URF',
                  830: 'Đấu với Máy',
                  840: 'Đấu với Máy',
                  850: 'Đấu với Máy',
                  870: 'Đấu với Máy',
                  880: 'Đấu với Máy',
                  890: 'Đấu với Máy',
                };
                const queueName = QUEUE_LABEL_MAP[qId] || (info.gameMode === 'ARAM' ? 'ARAM' : 'Đấu Thường');
                return {
                  matchId,
                  champion: p.championName || 'Champion',
                  agent: p.championName || 'Champion',
                  result: p.win ? 'WIN' : 'LOSS',
                  kda: `${kills}/${deaths}/${assists}`,
                  kills,
                  deaths,
                  assists,
                  cs,
                  durationMinutes: Math.round(Number(info.gameDuration || 0) / 60),
                  gameStart: new Date(info.gameStartTimestamp || info.gameCreation || Date.now()).toISOString(),
                  queueId: qId,
                  map: queueName,
                  score: `${cs} CS`,
                  detail: matchData,
                };
              })
              .filter(Boolean);
          }

          const rawSummonerLevel = summonerSettled?.data?.summonerLevel;
          const accountLevel =
            typeof rawSummonerLevel === 'number' && Number.isFinite(rawSummonerLevel)
              ? rawSummonerLevel
              : null;

          const reqQueueKey = (dto.queueType || dto.queue_type || '').toUpperCase().includes('FLEX')
            ? 'RANKED_FLEX_SR'
            : 'RANKED_SOLO_5x5';
          const primaryLeague =
            leagues.find((l: any) => l.queueType === reqQueueKey) || leagues[0];

          return {
            success: true,
            isMock: false,
            leagues,
            gainAnalysis: primaryLeague?.gainAnalysis || this.estimateLolLeagueGain(null),
            accountLevel,
            minRankedLevel: 30,
            puuid: accountData.puuid,
            gameName: accountData.gameName,
            tagLine: accountData.tagLine,
            recentMatches,
            recentMatchDetails,
          };
        }
      } catch (err: any) {
        const status = err.response?.status;
        console.error(`[Riot API Player Error]: HTTP ${status}`, err.response?.data || err.message);
        if (status === 401 || status === 403) {
          mockReason = 'Hệ thống đang bận. Vui lòng thử lại sau!';
        } else if (status === 404) {
          mockReason = `Không tìm thấy người chơi "${gameName}#${tagLine}" trên Riot Server ${server}.`;
        } else {
          mockReason = 'Hệ thống đang bận. Vui lòng thử lại sau!';
        }

        return {
          success: false,
          isMock: false,
          code: status === 404 ? 'PLAYER_NOT_FOUND' : 'LOOKUP_UNAVAILABLE',
          message: mockReason,
          mockReason,
        };
      }
    }

    // Fallback thông minh: Giả lập dữ liệu rank hợp lệ để trải nghiệm người dùng không bị tắc nghẽn
    return {
      success: true,
      isMock: true,
      mockReason,
      puuid: 'mock_puuid_' + Date.now(),
      gameName: gameName || 'Mary Tái Lâm',
      tagLine: tagLine || '2003',
      recentMatches: [
        'VN2_1640656388',
        'VN2_1640608730',
        'VN2_1640571634',
        'VN2_1640492570',
        'VN2_1640449961',
      ],
      leagues: [
        {
          queueType: 'RANKED_SOLO_5x5',
          tier: 'EMERALD',
          rank: 'II',
          leaguePoints: 45,
          wins: 38,
          losses: 22,
        },
        {
          queueType: 'RANKED_FLEX_SR',
          tier: 'PLATINUM',
          rank: 'I',
          leaguePoints: 65,
          wins: 25,
          losses: 15,
        },
      ],
    };
  }

  async getRiotMatch(dto: any) {
    const matchId = typeof dto === 'string' ? dto : dto?.matchId;
    const server = dto?.server;
    const targetName = dto?.targetName;

    if (!matchId) throw new BadRequestException('Vui lòng cung cấp ID trận đấu');

    const SERVER_TO_PLATFORM: Record<string, string> = {
      VN: 'VN2', KR: 'KR', JP: 'JP1', NA: 'NA1', EUW: 'EUW1', EUNE: 'EUN1', OC: 'OC1',
      BR: 'BR1', LAS: 'LA2', LAN: 'LA1', RU: 'RU', TR: 'TR1', PH: 'PH2', SG: 'SG2',
      TH: 'TH2', TW: 'TW2',
    };

    const PLATFORM_TO_MATCH_REGION: Record<string, string> = {
      VN2: 'sea', SG2: 'sea', PH2: 'sea', TH2: 'sea', TW2: 'sea', OC1: 'sea',
      KR: 'asia', JP1: 'asia',
      NA1: 'americas', BR1: 'americas', LA1: 'americas', LA2: 'americas',
      EUW1: 'europe', EUN1: 'europe', TR1: 'europe', RU: 'europe',
    };

    const riotKeySettings = await this.settingModel.find({
      key: { $in: ['RIOT_API_KEY', 'riot_api_key'] },
    }).lean();

    let apiKey = '';
    for (const s of riotKeySettings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) {
        apiKey = val;
        break;
      }
    }
    if (!apiKey) {
      apiKey = (process.env.RIOT_API_KEY || '').trim();
    }
    apiKey = decryptSecret(apiKey);

    let platformId = 'VN2';
    if (server && SERVER_TO_PLATFORM[server.toUpperCase()]) {
      platformId = SERVER_TO_PLATFORM[server.toUpperCase()];
    } else if (matchId.includes('_')) {
      platformId = matchId.split('_')[0].toUpperCase();
    }

    const matchRegion = PLATFORM_TO_MATCH_REGION[platformId] || 'sea';
    const formattedMatchId = matchId.includes('_') ? matchId.trim() : `${platformId}_${matchId.trim()}`;

    if (!apiKey) {
      // Mock fallback nếu chưa có Riot API Key
      return {
        success: true,
        isMock: true,
        match: {
          matchId: formattedMatchId,
          gameMode: 'CLASSIC',
          gameDuration: 1845,
          win: true,
        },
        participant: {
          championName: 'Lee Sin',
          win: true,
          kills: 7,
          deaths: 2,
          assists: 8,
          riotIdGameName: targetName || 'Player',
          riotIdTagline: 'VN2',
        },
        leagueInfo: {
          queueType: 'RANKED_SOLO_5x5',
          tier: 'PLATINUM',
          rank: 'I',
          leaguePoints: 85,
        },
      };
    }

    try {
      const headers = { 'X-Riot-Token': apiKey };
      const matchUrl = `https://${matchRegion}.api.riotgames.com/lol/match/v5/matches/${formattedMatchId}?api_key=${apiKey}`;
      const matchRes = await axios.get(matchUrl, { headers });
      const data = matchRes.data;

      let leagueInfo = null;
      let participant = null;

      if (data.info?.participants) {
        if (targetName) {
          const cleanTarget = targetName.toLowerCase().replace(/\s/g, '').replace('#', '');
          participant = data.info.participants.find((p: any) => {
            const pName = (p.riotIdGameName || p.summonerName || '').toLowerCase().replace(/\s/g, '');
            const pTag = (p.riotIdTagline || '').toLowerCase();
            const fullName = pName + pTag;
            return fullName.includes(cleanTarget) || cleanTarget.includes(pName);
          });
        }

        // Nếu không truyền targetName hoặc tìm không ra, nhưng có danh sách -> lấy người chơi đầu tiên hoặc giữ null
        if (participant && participant.puuid) {
          try {
            const leagueUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/league/v4/entries/by-puuid/${participant.puuid}?api_key=${apiKey}`;
            const leagueRes = await axios.get(leagueUrl, { headers });
            const leagues = leagueRes.data || [];

            const isFlex = data.info.queueId === 440;
            const primaryQueue = isFlex ? 'RANKED_FLEX_SR' : 'RANKED_SOLO_5x5';
            const fallbackQueue = isFlex ? 'RANKED_SOLO_5x5' : 'RANKED_FLEX_SR';

            leagueInfo =
              leagues.find((l: any) => l.queueType === primaryQueue) ||
              leagues.find((l: any) => l.queueType === fallbackQueue);
          } catch (leagueErr: any) {
            console.warn('[Riot League V4 Error]:', leagueErr.message);
          }
        }
      }

      return {
        success: true,
        match: data,
        leagueInfo,
        participant: participant
          ? {
              championName: participant.championName,
              win: participant.win,
              kills: participant.kills,
              deaths: participant.deaths,
              assists: participant.assists,
              riotIdGameName: participant.riotIdGameName,
              riotIdTagline: participant.riotIdTagline,
            }
          : null,
      };
    } catch (err: any) {
      const status = err.response?.status;
      console.error(`[Riot Match Error]: HTTP ${status}`, err.response?.data || err.message);
      if (status === 404) {
        throw new NotFoundException(`Không tìm thấy trận đấu "${formattedMatchId}" trên máy chủ Riot ${matchRegion.toUpperCase()}.`);
      } else {
        throw new BadRequestException('Hệ thống đang bận. Vui lòng thử lại sau!');
      }
    }
  }

  // Helper lấy Valorant API Key từ DB hoặc .env
  private async getValorantApiKey(): Promise<string> {
    const valKeySettings = await this.settingModel.find({
      key: { $in: ['VALORANT_API_KEY', 'HENRIKDEV_API_KEY', 'valorant_api_key', 'henrikdev_api_key'] },
    }).lean();

    for (const s of valKeySettings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) return decryptSecret(val);
    }
    const envKey = (process.env.HENRIKDEV_API_KEY || process.env.VALORANT_API_KEY || '').trim();
    return decryptSecret(envKey);
  }

  private resolveValorantRegion(server?: string): string {
    const s = (server || 'ap').toLowerCase().trim();
    if (['ap', 'na', 'eu', 'kr', 'latam', 'br'].includes(s)) return s;
    if (['vn', 'sea', 'jp', 'tw', 'sg', 'th', 'ph', 'oc'].includes(s)) return 'ap';
    return 'ap';
  }

  /**
   * Lấy mức RR của Top 1 Leaderboard Valorant theo khu vực (cache 30 phút).
   * Dùng làm giới hạn maxRR động cho gói Cày Điểm RR (Immortal 3 -> Radiant).
   * Fallback an toàn về 2000 RR nếu API không phản hồi.
   */
  async getValorantLeaderboardTopRR(server?: string): Promise<{
    region: string;
    top1RR: number;
    maxRR: number;
    top1Player?: string;
    source: 'live' | 'fallback';
  }> {
    const region = this.resolveValorantRegion(server);
    const cached = this.valorantLeaderboardCache.get(region);
    if (cached && Date.now() < cached.expiresAt) {
      return {
        region,
        top1RR: cached.top1RR,
        maxRR: Math.max(550, cached.top1RR),
        top1Player: cached.top1Player,
        source: cached.source,
      };
    }

    const FALLBACK_RR = 2000;
    const apiKey = await this.getValorantApiKey();
    if (!apiKey) {
      return { region, top1RR: FALLBACK_RR, maxRR: FALLBACK_RR, source: 'fallback' };
    }

    const headers: Record<string, string> = {
      Authorization: apiKey,
      Accept: 'application/json',
    };

    let top1RR = 0;
    let top1Player: string | undefined;

    // Ưu tiên HenrikDev v3 leaderboard (có param size=1 nhẹ và nhanh)
    try {
      const v3Url = `https://api.henrikdev.xyz/valorant/v3/leaderboard/${region}/pc?size=1`;
      const res = await axios.get(v3Url, { headers, timeout: 6000 });
      const players = res.data?.data?.players || res.data?.players || [];
      const top1 = Array.isArray(players) ? players[0] : null;
      const rr = Number(top1?.rr ?? top1?.rankedRating ?? top1?.ranked_rating ?? 0);
      if (Number.isFinite(rr) && rr > 0) {
        top1RR = Math.round(rr);
        if (top1?.name) {
          top1Player = top1?.tag ? `${top1.name}#${top1.tag}` : top1.name;
        }
      }
    } catch {
      // Fallback sang v2 bên dưới
    }

    // Fallback sang HenrikDev v2 leaderboard nếu v3 không trả về
    if (!top1RR) {
      try {
        const v2Url = `https://api.henrikdev.xyz/valorant/v2/leaderboard/${region}`;
        const res = await axios.get(v2Url, { headers, timeout: 8000 });
        const players = Array.isArray(res.data)
          ? res.data
          : res.data?.players || res.data?.data?.players || [];
        const top1 = Array.isArray(players) ? players[0] : null;
        const rr = Number(top1?.rankedRating ?? top1?.rr ?? top1?.ranked_rating ?? 0);
        if (Number.isFinite(rr) && rr > 0) {
          top1RR = Math.round(rr);
          if (top1?.gameName) {
            top1Player = top1?.tagLine ? `${top1.gameName}#${top1.tagLine}` : top1.gameName;
          }
        }
      } catch {
        // Dùng fallback 2000 RR
      }
    }

    const finalTop1 = top1RR > 0 ? top1RR : FALLBACK_RR;
    const source: 'live' | 'fallback' = top1RR > 0 ? 'live' : 'fallback';

    this.valorantLeaderboardCache.set(region, {
      top1RR: finalTop1,
      top1Player,
      source,
      expiresAt: Date.now() + this.VALORANT_LEADERBOARD_TTL_MS,
    });

    return {
      region,
      top1RR: finalTop1,
      maxRR: Math.max(550, finalTop1),
      top1Player,
      source,
    };
  }

  /**
   * Bóc tách số trận Thắng/Thua của Act/Season gần nhất từ mmrData.by_season (khớp Tracker.gg).
   * Tránh cộng dồn toàn bộ lịch sử nhiều mùa và không hardcode losses = 0.
   */
  private extractLatestValorantSeasonStats(
    bySeason: Record<string, any> | undefined,
    recentMatchDetails: Array<{ result?: string }>,
  ): { wins: number; losses: number; totalGames: number; seasonKey: string | null; lastSeasonRank: string | null } {
    if (bySeason && typeof bySeason === 'object') {
      const entries = Object.entries(bySeason)
        .map(([key, val], idx) => ({ key, val, idx }))
        .filter(({ val }) => {
          if (!val || typeof val !== 'object' || val.error) return false;
          const games = Number(val.number_of_games ?? 0);
          const wins = Number(val.wins ?? 0);
          return games > 0 || wins > 0;
        });

      if (entries.length > 0) {
        const parseScore = (key: string, idx: number): number => {
          // Hỗ trợ cả format cũ e1a1..e10a6 và format mới v25a1..v26a6
          const match = key.match(/^([ev])(\d+)a(\d+)$/i);
          if (match) {
            const prefixBoost = match[1].toLowerCase() === 'v' ? 100_000 : 0;
            const ep = parseInt(match[2], 10);
            const act = parseInt(match[3], 10);
            return prefixBoost + ep * 100 + act;
          }
          return idx;
        };

        entries.sort((a, b) => parseScore(b.key, b.idx) - parseScore(a.key, a.idx));
        const latest = entries[0];
        const wins = Math.max(0, Number(latest.val.wins ?? 0));
        const totalGames = Math.max(wins, Number(latest.val.number_of_games ?? wins));
        const losses = Math.max(0, totalGames - wins);
        const lastSeasonRank =
          typeof latest.val.final_rank_patched === 'string' && latest.val.final_rank_patched.trim()
            ? latest.val.final_rank_patched.trim()
            : null;

        return { wins, losses, totalGames, seasonKey: latest.key, lastSeasonRank };
      }
    }

    // Fallback: đếm từ danh sách trận gần nhất nếu by_season chưa có dữ liệu
    if (Array.isArray(recentMatchDetails) && recentMatchDetails.length > 0) {
      const wins = recentMatchDetails.filter((m) => m.result === 'WIN').length;
      const losses = recentMatchDetails.filter((m) => m.result === 'LOSS').length;
      return { wins, losses, totalGames: wins + losses, seasonKey: null, lastSeasonRank: null };
    }

    return { wins: 0, losses: 0, totalGames: 0, seasonKey: null, lastSeasonRank: null };
  }

  // Tra cứu thông tin Rank và Match History Valorant (qua HenrikDev)
  async lookupValorantPlayer(input: ValorantPlayerLookupDto) {
    let gameName = (input.gameName || '').trim();
    let tagLine = (input.tagLine || '').trim();

    if (input.name && input.name.includes('#')) {
      const parts = input.name.split('#');
      gameName = parts[0].trim();
      tagLine = parts.slice(1).join('#').trim();
    } else if (!gameName && input.name) {
      gameName = input.name.trim();
    }

    if (!gameName) {
      return {
        success: false,
        code: 'INVALID_INPUT',
        message: 'Vui lòng nhập đầy đủ Tên ingame và #Tag (Ví dụ: TenZ#NA1).',
      };
    }

    if (!tagLine) tagLine = 'RIOT';

    let region = this.resolveValorantRegion(input.server);

    const apiKey = await this.getValorantApiKey();
    if (!apiKey) {
      this.logger.warn('[Valorant Lookup] Missing Valorant API key configuration');
      return {
        success: false,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Hệ thống tra cứu tài khoản Valorant đang tạm bảo trì. Vui lòng thử lại sau ít phút!',
      };
    }

    try {
      const headers: Record<string, string> = {
        'Authorization': apiKey,
        'Accept': 'application/json',
      };

      // 1. Tự động nhận diện đúng khu vực tài khoản (region: ap/na/eu/kr/br/latam) & Level từ Riot ID (không cần khách chọn server tay)
      const accountUrl = `https://api.henrikdev.xyz/valorant/v1/account/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
      const accountRes = await axios.get(accountUrl, { headers, timeout: 6000 }).catch((err) => {
        if (err.response?.status === 404) return null;
        return null;
      });
      const accountData = accountRes?.data?.data || null;
      const detectedRegionRaw = String(accountData?.region || '').toLowerCase().trim();
      if (['ap', 'na', 'eu', 'kr', 'latam', 'br'].includes(detectedRegionRaw)) {
        region = detectedRegionRaw;
      }

      const canonicalName = accountData?.name || gameName;
      const canonicalTag = accountData?.tag || tagLine;
      const rawAccountLevel = accountData?.account_level;
      const accountLevel =
        typeof rawAccountLevel === 'number' && Number.isFinite(rawAccountLevel)
          ? rawAccountLevel
          : null;

      // 2. Gọi song song MMR (v2/mmr), Trận gần nhất (v3/matches), Lịch sử RR (v1/mmr-history) & Top 1 BXH theo đúng region vừa nhận diện
      const mmrUrl = `https://api.henrikdev.xyz/valorant/v2/mmr/${region}/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalTag)}`;
      const matchesUrl = `https://api.henrikdev.xyz/valorant/v3/matches/${region}/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalTag)}?mode=competitive&size=20`;
      const mmrHistoryUrl = `https://api.henrikdev.xyz/valorant/v1/mmr-history/${region}/${encodeURIComponent(canonicalName)}/${encodeURIComponent(canonicalTag)}`;

      const [mmrSettled, matchesSettled, mmrHistorySettled, leaderboardSettled] = await Promise.allSettled([
        axios.get(mmrUrl, { headers, timeout: 10000 }),
        axios.get(matchesUrl, { headers, timeout: 10000 }),
        axios.get(mmrHistoryUrl, { headers, timeout: 8000 }),
        this.getValorantLeaderboardTopRR(region),
      ]);

      if (mmrSettled.status === 'rejected') {
        const err: any = mmrSettled.reason;
        if (err?.response?.status !== 404) {
          throw err;
        }
        // Nếu cả account lẫn mmr đều 404 -> trả về response sạch, không throw 400/lộ provider
        if (!accountData) {
          return {
            success: false,
            code: 'PLAYER_NOT_FOUND',
            message: `Không tìm thấy tài khoản Valorant "${gameName}#${tagLine}". Vui lòng kiểm tra lại đúng Tên ingame và #Tag!`,
          };
        }
      }

      const mmrData = mmrSettled.status === 'fulfilled' ? mmrSettled.value?.data?.data : null;
      const currentTierPatched = mmrData?.current_data?.currenttierpatched || 'Unrated';
      const currentLp = mmrData?.current_data?.ranking_in_tier ?? 0;
      const elo = mmrData?.current_data?.elo ?? 0;

      // Tách "Platinum 1" -> tier: "PLATINUM", rank: "1" (Radiant / Unrated -> rank: "")
      const tierParts = currentTierPatched.trim().split(/\s+/);
      const parsedTier = (tierParts[0] || 'UNRATED').toUpperCase();
      const parsedRank = tierParts.length > 1 ? tierParts[1] : '';

      let recentMatches: string[] = [];
      const recentMatchDetails: any[] = [];

      if (matchesSettled.status === 'fulfilled' && Array.isArray(matchesSettled.value.data?.data)) {
        const targetPuuid = mmrData?.puuid || accountData?.puuid || '';
        const cleanGameName = (canonicalName || '').toLowerCase().replace(/\s/g, '');
        const cleanTag = (canonicalTag || '').toLowerCase().replace(/\s/g, '');

        for (const m of matchesSettled.value.data.data) {
          const matchId = m.metadata?.matchid;
          if (!matchId) continue;
          recentMatches.push(matchId);

          const allPlayers = m.players?.all_players || [];
          let p = null;
          if (targetPuuid) {
            p = allPlayers.find((x: any) => x.puuid === targetPuuid);
          }
          if (!p) {
            p = allPlayers.find((x: any) => {
              const xName = (x.name || '').toLowerCase().replace(/\s/g, '');
              const xTag = (x.tag || '').toLowerCase().replace(/\s/g, '');
              return xName === cleanGameName && (!cleanTag || xTag === cleanTag);
            });
          }

          const teamKey = (p?.team || '').toLowerCase(); // 'blue' | 'red'
          const teamData = m.teams?.[teamKey];
          const isWin = teamData ? Boolean(teamData.has_won) : false;
          const roundsWon = teamData?.rounds_won ?? 0;
          const roundsLost = teamData?.rounds_lost ?? 0;

          const kills = p?.stats?.kills ?? 0;
          const deaths = p?.stats?.deaths ?? 0;
          const assists = p?.stats?.assists ?? 0;

          recentMatchDetails.push({
            matchId,
            map: m.metadata?.map || 'Valorant',
            agent: p?.character || 'Unknown',
            agentIcon: p?.assets?.agent?.small || null,
            result: isWin ? 'WIN' : 'LOSS',
            score: `${roundsWon} - ${roundsLost}`,
            kda: `${kills}/${deaths}/${assists}`,
            kills,
            deaths,
            assists,
            scoreNum: p?.stats?.score ?? 0,
            tier: p?.currenttier_patched || 'Unrated',
            gameStart: m.metadata?.game_start ? m.metadata.game_start * 1000 : null,
            durationMinutes: Math.round((m.metadata?.game_length || 0) / 60),
          });
        }
      }

      const mmrHistoryList =
        mmrHistorySettled.status === 'fulfilled' && Array.isArray(mmrHistorySettled.value.data?.data)
          ? mmrHistorySettled.value.data.data
          : [];
      const gainAnalysis = this.analyzeValorantMmrHistory(mmrHistoryList);

      // Tính W/L chuẩn theo Act gần nhất (khớp Tracker.gg) & mốc Top 1 Leaderboard RR (cached 30p)
      const seasonStats = this.extractLatestValorantSeasonStats(mmrData?.by_season, recentMatchDetails);
      const leaderboardTop =
        leaderboardSettled.status === 'fulfilled'
          ? leaderboardSettled.value
          : { region, top1RR: 2000, maxRR: 2000, source: 'fallback' as const };

      return {
        success: true,
        game: 'VALORANT',
        region: region.toUpperCase(),
        gameName: mmrData?.name || canonicalName,
        tagLine: mmrData?.tag || canonicalTag,
        puuid: mmrData?.puuid || accountData?.puuid || '',
        accountLevel,
        minRankedLevel: 20,
        currentTier: currentTierPatched,
        currentLp,
        elo,
        tierImage: mmrData?.current_data?.images?.large || null,
        seasonKey: seasonStats.seasonKey,
        lastSeasonRank: seasonStats.lastSeasonRank,
        leaderboardTop1RR: leaderboardTop.maxRR,
        leaderboardSource: leaderboardTop.source,
        gainAnalysis,
        leagues: [
          {
            queueType: 'COMPETITIVE',
            tier: parsedTier,
            rank: parsedRank,
            leaguePoints: currentLp,
            wins: seasonStats.wins,
            losses: seasonStats.losses,
            gainAnalysis,
          },
        ],
        recentMatches,
        recentMatchDetails,
      };
    } catch (err: any) {
      const status = err?.response?.status;
      this.logger.warn(
        `[Valorant Lookup] Failed for "${gameName}#${tagLine}" (region=${region}, status=${status || 'unknown'}): ${err?.response?.data?.message || err?.message || 'Unknown error'}`,
      );
      if (status === 404) {
        return {
          success: false,
          code: 'PLAYER_NOT_FOUND',
          message: `Không tìm thấy tài khoản Valorant "${gameName}#${tagLine}". Vui lòng kiểm tra lại đúng Tên ingame và #Tag!`,
        };
      }
      if (status === 429) {
        return {
          success: false,
          code: 'RATE_LIMITED',
          message: 'Hệ thống tra cứu đang có nhiều yêu cầu. Vui lòng thử lại sau vài giây!',
        };
      }
      return {
        success: false,
        code: 'LOOKUP_UNAVAILABLE',
        message: 'Hệ thống tra cứu tài khoản đang tạm bận. Vui lòng thử lại sau ít phút!',
      };
    }
  }

  // Tra cứu chi tiết 1 trận đấu Valorant
  async lookupValorantMatch(input: ValorantMatchLookupDto) {
    const rawMatchId = (input.matchId || '').trim();
    if (!rawMatchId) {
      return {
        success: false,
        code: 'INVALID_INPUT',
        message: 'Vui lòng cung cấp mã trận đấu (Match ID).',
      };
    }

    const apiKey = await this.getValorantApiKey();
    if (!apiKey) {
      this.logger.warn('[Valorant Match Lookup] Missing Valorant API key configuration');
      return {
        success: false,
        code: 'SERVICE_UNAVAILABLE',
        message: 'Hệ thống tra cứu trận đấu Valorant đang tạm bảo trì. Vui lòng thử lại sau ít phút!',
      };
    }

    try {
      const headers: Record<string, string> = {
        'Authorization': apiKey,
        'Accept': 'application/json',
      };

      const matchUrl = `https://api.henrikdev.xyz/valorant/v2/match/${rawMatchId}`;
      const res = await axios.get(matchUrl, { headers });
      const matchData = res.data?.data;

      if (!matchData) {
        return {
          success: false,
          code: 'MATCH_NOT_FOUND',
          message: `Không tìm thấy dữ liệu trận đấu Valorant với mã "${rawMatchId}".`,
        };
      }

      const allPlayers = matchData.players?.all_players || [];
      const cleanTarget = (input.targetName || '').toLowerCase().replace(/\s/g, '');
      const cleanTargetNameOnly = cleanTarget.includes('#') ? cleanTarget.split('#')[0] : cleanTarget;

      let participant = null;
      if (cleanTarget) {
        participant = allPlayers.find((p: any) => {
          const pFullName = `${p.name}#${p.tag}`.toLowerCase().replace(/\s/g, '');
          const pName = (p.name || '').toLowerCase().replace(/\s/g, '');
          return pFullName === cleanTarget || pName === cleanTargetNameOnly;
        });
      }

      if (!participant && allPlayers.length > 0) {
        participant = allPlayers[0];
      }

      const playerTeam = (participant?.team || '').toLowerCase(); // 'blue' or 'red'
      const isWin = playerTeam === 'blue' ? matchData.teams?.blue?.has_won : matchData.teams?.red?.has_won;

      return {
        success: true,
        game: 'VALORANT',
        match: {
          ...matchData,
          isValorant: true,
          matchId: matchData.metadata?.matchid || rawMatchId,
        },
        participant: participant ? {
          puuid: participant.puuid,
          gameName: participant.name,
          tagLine: participant.tag,
          championName: participant.character, // Agent name: e.g. Sova, Jett
          kills: participant.stats?.kills ?? 0,
          deaths: participant.stats?.deaths ?? 0,
          assists: participant.stats?.assists ?? 0,
          score: participant.stats?.score ?? 0,
          currentTier: participant.currenttier_patched || 'Unrated',
          win: !!isWin,
        } : null,
        leagueInfo: participant ? {
          queueType: 'COMPETITIVE',
          tier: (participant.currenttier_patched || 'Unrated').toUpperCase(),
          rank: '',
          leaguePoints: 0,
        } : null,
      };
    } catch (err: any) {
      const status = err?.response?.status;
      this.logger.warn(
        `[Valorant Match Lookup] Failed for matchId="${rawMatchId}" (status=${status || 'unknown'}): ${err?.response?.data?.message || err?.message || 'Unknown error'}`,
      );
      if (status === 404) {
        return {
          success: false,
          code: 'MATCH_NOT_FOUND',
          message: `Không tìm thấy trận đấu Valorant với mã "${rawMatchId}". Vui lòng kiểm tra lại Match ID!`,
        };
      }
      if (status === 429) {
        return {
          success: false,
          code: 'RATE_LIMITED',
          message: 'Hệ thống tra cứu đang có nhiều yêu cầu. Vui lòng thử lại sau vài giây!',
        };
      }
      return {
        success: false,
        code: 'LOOKUP_UNAVAILABLE',
        message: 'Hệ thống tra cứu trận đấu đang tạm bận. Vui lòng thử lại sau ít phút!',
      };
    }
  }

  // Tra cứu Đa Năng (Unified Game Lookup) cho mọi game
  async lookupUnifiedPlayer(input: GamePlayerLookupDto) {
    const game = (input.game || 'LOL').toUpperCase();
    if (game.includes('VAL')) {
      return this.lookupValorantPlayer(input);
    }
    return this.getRiotPlayer(input);
  }

  async lookupUnifiedMatch(input: GameMatchLookupDto) {
    const game = (input.game || 'LOL').toUpperCase();
    if (game.includes('VAL')) {
      return this.lookupValorantMatch(input);
    }
    return this.getRiotMatch(input);
  }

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


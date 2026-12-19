import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Model, Types } from 'mongoose';
import { v2 as cloudinary } from 'cloudinary';
import axios from 'axios';
import * as crypto from 'crypto';

import {
  ISocialPost,
  ISocialPublishResult,
  SocialMediaType,
  SocialPlatform,
  SocialPostStatus,
} from '../../database/schemas/SocialPost';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { ISocialAccount } from '../../database/schemas/SocialAccount';
import { encryptSecret, decryptSecret } from '../../common/utils/crypto.util';
import { AiService } from '../ai/ai.service';

const CHANNELS_SETTING_KEY = 'social_marketing_channels';
const TIKTOK_OAUTH_SETTING_KEY = 'tiktok_oauth_app_config';
const THREADS_OAUTH_SETTING_KEY = 'threads_oauth_app_config';
const YOUTUBE_OAUTH_SETTING_KEY = 'youtube_oauth_app_config';
const DEFAULT_TIKTOK_REDIRECT_URI = 'https://www.leorankgg.vn/admin/marketing';
const VALID_PLATFORMS: SocialPlatform[] = ['FACEBOOK', 'INSTAGRAM', 'X', 'TIKTOK', 'THREADS', 'YOUTUBE'];

interface StoredChannelSecrets {
  facebook?: {
    enabled?: boolean;
    pageId?: string;
    pageName?: string;
    pageAccessTokenEnc?: string;
  };
  instagram?: {
    enabled?: boolean;
    igUserId?: string;
    username?: string;
    accessTokenEnc?: string;
  };
  x?: {
    enabled?: boolean;
    handle?: string;
    // OAuth 2.0 User Context (chuẩn mới từ 12/2026)
    clientId?: string;
    clientSecretEnc?: string;
    oauth2AccessTokenEnc?: string;
    oauth2RefreshTokenEnc?: string;
    // OAuth 1.0a (legacy fallback)
    apiKeyEnc?: string;
    apiSecretEnc?: string;
    accessTokenEnc?: string;
    accessTokenSecretEnc?: string;
  };
  tiktok?: {
    enabled?: boolean;
    handle?: string;
    openId?: string;
    accessTokenEnc?: string;
  };
  threads?: {
    enabled?: boolean;
    threadsUserId?: string;
    username?: string;
    accessTokenEnc?: string;
  };
  youtube?: {
    enabled?: boolean;
    channelId?: string;
    channelTitle?: string;
    handle?: string;
    accessTokenEnc?: string;
    refreshTokenEnc?: string;
  };
}

@Injectable()
export class MarketingService {
  private readonly logger = new Logger(MarketingService.name);

  constructor(
    @InjectModel('SocialPost') private readonly socialPostModel: Model<ISocialPost>,
    @InjectModel('SocialAccount') private readonly socialAccountModel: Model<ISocialAccount>,
    @InjectModel('SystemSetting') private readonly settingModel: Model<ISystemSetting>,
    private readonly aiService: AiService,
  ) {
    if (process.env.CLOUDINARY_URL) {
      cloudinary.config(process.env.CLOUDINARY_URL);
    } else {
      cloudinary.config({
        cloud_name:
          process.env.CLOUDINARY_CLOUD_NAME ||
          process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
      });
    }
  }

  private async loadStoredChannels(): Promise<StoredChannelSecrets> {
    const doc = await this.settingModel
      .findOne({ key: CHANNELS_SETTING_KEY })
      .lean();
    if (!doc?.value || typeof doc.value !== 'object') {
      return {};
    }
    return doc.value as StoredChannelSecrets;
  }

  /**
   * Trả về trạng thái cấu hình an toàn cho Admin UI (KHÔNG trả raw token).
   */
  async getChannelsStatus() {
    const stored = await this.loadStoredChannels();
    return {
      facebook: {
        enabled: Boolean(stored.facebook?.enabled),
        pageId: stored.facebook?.pageId || '',
        pageName: stored.facebook?.pageName || '',
        hasToken: Boolean(stored.facebook?.pageAccessTokenEnc),
        isConfigured: Boolean(
          stored.facebook?.pageId && stored.facebook?.pageAccessTokenEnc,
        ),
      },
      instagram: {
        enabled: Boolean(stored.instagram?.enabled),
        igUserId: stored.instagram?.igUserId || '',
        username: stored.instagram?.username || '',
        hasToken: Boolean(stored.instagram?.accessTokenEnc),
        isConfigured: Boolean(
          stored.instagram?.igUserId && stored.instagram?.accessTokenEnc,
        ),
      },
      x: {
        enabled: Boolean(stored.x?.enabled),
        handle: stored.x?.handle || '',
        clientId: stored.x?.clientId || '',
        hasOAuth2: Boolean(stored.x?.oauth2AccessTokenEnc),
        hasRefreshToken: Boolean(stored.x?.oauth2RefreshTokenEnc),
        hasCredentials: Boolean(
          stored.x?.oauth2AccessTokenEnc ||
            (stored.x?.apiKeyEnc &&
              stored.x?.apiSecretEnc &&
              stored.x?.accessTokenEnc &&
              stored.x?.accessTokenSecretEnc),
        ),
        isConfigured: Boolean(
          stored.x?.oauth2AccessTokenEnc ||
            (stored.x?.apiKeyEnc &&
              stored.x?.apiSecretEnc &&
              stored.x?.accessTokenEnc &&
              stored.x?.accessTokenSecretEnc),
        ),
      },
      tiktok: {
        enabled: Boolean(stored.tiktok?.enabled),
        handle: stored.tiktok?.handle || '',
        openId: stored.tiktok?.openId || '',
        hasToken: Boolean(stored.tiktok?.accessTokenEnc),
        isConfigured: Boolean(stored.tiktok?.accessTokenEnc),
      },
      threads: {
        enabled: Boolean(stored.threads?.enabled),
        threadsUserId: stored.threads?.threadsUserId || '',
        username: stored.threads?.username || '',
        hasToken: Boolean(stored.threads?.accessTokenEnc),
        isConfigured: Boolean(
          stored.threads?.threadsUserId && stored.threads?.accessTokenEnc,
        ),
      },
    };
  }

  /**
   * Cập nhật thông tin kết nối các nền tảng xã hội (mã hóa AES-256 trước khi lưu).
   */
  async updateChannels(body: any) {
    const current = await this.loadStoredChannels();
    const next: StoredChannelSecrets = {
      facebook: { ...(current.facebook || {}) },
      instagram: { ...(current.instagram || {}) },
      x: { ...(current.x || {}) },
      tiktok: { ...(current.tiktok || {}) },
      threads: { ...(current.threads || {}) },
    };

    if (body?.facebook && typeof body.facebook === 'object') {
      if (typeof body.facebook.enabled === 'boolean') {
        next.facebook!.enabled = body.facebook.enabled;
      }
      if (typeof body.facebook.pageId === 'string') {
        next.facebook!.pageId = body.facebook.pageId.trim();
      }
      if (typeof body.facebook.pageName === 'string') {
        next.facebook!.pageName = body.facebook.pageName.trim();
      }
      if (typeof body.facebook.pageAccessToken === 'string' && body.facebook.pageAccessToken.trim()) {
        next.facebook!.pageAccessTokenEnc = encryptSecret(body.facebook.pageAccessToken.trim());
      }
      if (body.facebook.clearToken === true) {
        next.facebook!.pageAccessTokenEnc = '';
      }
    }

    if (body?.instagram && typeof body.instagram === 'object') {
      if (typeof body.instagram.enabled === 'boolean') {
        next.instagram!.enabled = body.instagram.enabled;
      }
      if (typeof body.instagram.igUserId === 'string') {
        next.instagram!.igUserId = body.instagram.igUserId.trim();
      }
      if (typeof body.instagram.username === 'string') {
        next.instagram!.username = body.instagram.username.trim();
      }
      if (typeof body.instagram.accessToken === 'string' && body.instagram.accessToken.trim()) {
        next.instagram!.accessTokenEnc = encryptSecret(body.instagram.accessToken.trim());
      }
      if (body.instagram.clearToken === true) {
        next.instagram!.accessTokenEnc = '';
      }
    }

    if (body?.x && typeof body.x === 'object') {
      if (typeof body.x.enabled === 'boolean') {
        next.x!.enabled = body.x.enabled;
      }
      if (typeof body.x.handle === 'string') {
        next.x!.handle = body.x.handle.trim();
      }
      if (typeof body.x.clientId === 'string') {
        next.x!.clientId = body.x.clientId.trim();
      }
      if (typeof body.x.clientSecret === 'string' && body.x.clientSecret.trim()) {
        next.x!.clientSecretEnc = encryptSecret(body.x.clientSecret.trim());
      }
      if (typeof body.x.oauth2AccessToken === 'string' && body.x.oauth2AccessToken.trim()) {
        next.x!.oauth2AccessTokenEnc = encryptSecret(body.x.oauth2AccessToken.trim());
      }
      if (typeof body.x.oauth2RefreshToken === 'string' && body.x.oauth2RefreshToken.trim()) {
        next.x!.oauth2RefreshTokenEnc = encryptSecret(body.x.oauth2RefreshToken.trim());
      }
      if (typeof body.x.apiKey === 'string' && body.x.apiKey.trim()) {
        next.x!.apiKeyEnc = encryptSecret(body.x.apiKey.trim());
      }
      if (typeof body.x.apiSecret === 'string' && body.x.apiSecret.trim()) {
        next.x!.apiSecretEnc = encryptSecret(body.x.apiSecret.trim());
      }
      if (typeof body.x.accessToken === 'string' && body.x.accessToken.trim()) {
        next.x!.accessTokenEnc = encryptSecret(body.x.accessToken.trim());
      }
      if (typeof body.x.accessTokenSecret === 'string' && body.x.accessTokenSecret.trim()) {
        next.x!.accessTokenSecretEnc = encryptSecret(body.x.accessTokenSecret.trim());
      }
      if (body.x.clearToken === true) {
        next.x!.clientId = '';
        next.x!.clientSecretEnc = '';
        next.x!.oauth2AccessTokenEnc = '';
        next.x!.oauth2RefreshTokenEnc = '';
        next.x!.apiKeyEnc = '';
        next.x!.apiSecretEnc = '';
        next.x!.accessTokenEnc = '';
        next.x!.accessTokenSecretEnc = '';
      }
    }

    if (body?.tiktok && typeof body.tiktok === 'object') {
      if (typeof body.tiktok.enabled === 'boolean') {
        next.tiktok!.enabled = body.tiktok.enabled;
      }
      if (typeof body.tiktok.handle === 'string') {
        next.tiktok!.handle = body.tiktok.handle.trim();
      }
      if (typeof body.tiktok.openId === 'string') {
        next.tiktok!.openId = body.tiktok.openId.trim();
      }
      if (typeof body.tiktok.accessToken === 'string' && body.tiktok.accessToken.trim()) {
        next.tiktok!.accessTokenEnc = encryptSecret(body.tiktok.accessToken.trim());
      }
      if (body.tiktok.clearToken === true) {
        next.tiktok!.accessTokenEnc = '';
      }
    }

    if (body?.threads && typeof body.threads === 'object') {
      if (typeof body.threads.enabled === 'boolean') {
        next.threads!.enabled = body.threads.enabled;
      }
      if (typeof body.threads.threadsUserId === 'string') {
        next.threads!.threadsUserId = body.threads.threadsUserId.trim();
      }
      if (typeof body.threads.username === 'string') {
        next.threads!.username = body.threads.username.trim();
      }
      if (typeof body.threads.accessToken === 'string' && body.threads.accessToken.trim()) {
        next.threads!.accessTokenEnc = encryptSecret(body.threads.accessToken.trim());
      }
      if (body.threads.clearToken === true) {
        next.threads!.accessTokenEnc = '';
      }
    }

    await this.settingModel.findOneAndUpdate(
      { key: CHANNELS_SETTING_KEY },
      {
        key: CHANNELS_SETTING_KEY,
        value: next,
        description: 'Encrypted Social Media API credentials for Admin Marketing Studio',
      },
      { upsert: true, new: true },
    );

    return {
      success: true,
      channels: await this.getChannelsStatus(),
    };
  }

  // ==================== MULTI-ACCOUNT CRUD & FACEBOOK BULK SYNC ====================

  private decodeAccountCredentials(acc: ISocialAccount): Record<string, any> {
    try {
      const raw = decryptSecret(acc.credentialsEnc);
      return JSON.parse(raw);
    } catch {
      return {};
    }
  }

  private toPublicAccount(acc: any) {
    return {
      _id: acc._id.toString(),
      platform: acc.platform,
      label: acc.label,
      handle: acc.handle || '',
      externalId: acc.externalId || '',
      groupTag: acc.groupTag || 'Chung',
      isActive: acc.isActive !== false,
      lastTestedAt: acc.lastTestedAt || null,
      lastTestOk: acc.lastTestOk ?? null,
      lastTestMessage: acc.lastTestMessage || '',
      createdAt: acc.createdAt,
    };
  }

  async listAccounts() {
    const accounts = await this.socialAccountModel
      .find()
      .sort({ platform: 1, createdAt: -1 })
      .lean();
    return {
      success: true,
      accounts: accounts.map((a) => this.toPublicAccount(a)),
    };
  }

  async createAccount(body: any) {
    const platform = String(body?.platform || '').toUpperCase() as SocialPlatform;
    if (!VALID_PLATFORMS.includes(platform)) {
      throw new BadRequestException('Nền tảng không hợp lệ.');
    }

    const label = String(body?.label || '').trim();
    if (!label) throw new BadRequestException('Vui lòng nhập tên gợi nhớ cho tài khoản / Fanpage.');

    const handle = String(body?.handle || '').trim();
    const externalId = String(body?.externalId || '').trim();
    const groupTag = String(body?.groupTag || 'Chung').trim() || 'Chung';

    const creds: Record<string, string> = {};
    if (platform === 'FACEBOOK') {
      if (!externalId || !String(body?.accessToken || '').trim()) {
        throw new BadRequestException('Facebook cần Page ID và Page Access Token.');
      }
      creds.pageId = externalId;
      creds.pageAccessToken = String(body.accessToken).trim();
    } else if (platform === 'INSTAGRAM') {
      if (!externalId || !String(body?.accessToken || '').trim()) {
        throw new BadRequestException('Instagram cần IG Business Account ID và Access Token.');
      }
      creds.igUserId = externalId;
      creds.accessToken = String(body.accessToken).trim();
    } else if (platform === 'THREADS') {
      if (!externalId || !String(body?.accessToken || '').trim()) {
        throw new BadRequestException('Threads cần Threads User ID và Access Token.');
      }
      creds.threadsUserId = externalId;
      creds.accessToken = String(body.accessToken).trim();
    } else if (platform === 'X') {
      const oauth2AccessToken = String(body?.oauth2AccessToken || body?.accessToken || '').trim();
      if (!oauth2AccessToken) {
        throw new BadRequestException('X (Twitter) cần OAuth 2.0 Access Token.');
      }
      creds.clientId = String(body?.clientId || '').trim();
      creds.clientSecret = String(body?.clientSecret || '').trim();
      creds.oauth2AccessToken = oauth2AccessToken;
      creds.oauth2RefreshToken = String(body?.oauth2RefreshToken || body?.refreshToken || '').trim();
    } else if (platform === 'TIKTOK') {
      const accessToken = String(body?.accessToken || '').trim();
      if (!accessToken) {
        throw new BadRequestException('TikTok cần OAuth Access Token.');
      }
      creds.openId = externalId;
      creds.accessToken = accessToken;
    } else if (platform === 'YOUTUBE') {
      const accessToken = String(body?.accessToken || '').trim();
      if (!accessToken) {
        throw new BadRequestException('YouTube cần OAuth Access Token.');
      }
      creds.channelId = externalId;
      creds.accessToken = accessToken;
      if (body?.refreshToken) creds.refreshToken = String(body.refreshToken).trim();
    }

    const created = await this.socialAccountModel.create({
      platform,
      label,
      handle,
      externalId: externalId || undefined,
      groupTag,
      credentialsEnc: encryptSecret(JSON.stringify(creds)),
      isActive: true,
    });

    return {
      success: true,
      account: this.toPublicAccount(created),
    };
  }

  /**
   * 1 Facebook User Access Token -> Tự động kéo toàn bộ Fanpage + Instagram Business gắn kèm!
   */
  async syncFacebookPages(userAccessToken: string, groupTag = 'Chung') {
    const token = String(userAccessToken || '').trim();
    if (!token) {
      throw new BadRequestException('Vui lòng nhập Facebook User Access Token.');
    }

    let pages: any[] = [];
    try {
      const res = await axios.get('https://graph.facebook.com/v21.0/me/accounts', {
        params: {
          fields: 'id,name,access_token,instagram_business_account{id,username}',
          limit: 100,
          access_token: token,
        },
        timeout: 20000,
      });
      pages = Array.isArray(res.data?.data) ? res.data.data : [];
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Không thể lấy danh sách Fanpage từ Facebook Token.';
      throw new BadRequestException(msg);
    }

    if (pages.length === 0) {
      throw new BadRequestException(
        'Không tìm thấy Fanpage nào trên tài khoản Facebook này (kiểm tra quyền pages_show_list).',
      );
    }

    let fbCount = 0;
    let igCount = 0;
    const cleanGroup = String(groupTag || 'Chung').trim() || 'Chung';

    for (const p of pages) {
      if (!p?.id || !p?.access_token) continue;
      const pageCredsEnc = encryptSecret(
        JSON.stringify({ pageId: String(p.id), pageAccessToken: String(p.access_token) }),
      );
      await this.socialAccountModel.findOneAndUpdate(
        { platform: 'FACEBOOK', externalId: String(p.id) },
        {
          $set: {
            platform: 'FACEBOOK',
            label: p.name || `Fanpage ${p.id}`,
            externalId: String(p.id),
            groupTag: cleanGroup,
            credentialsEnc: pageCredsEnc,
            isActive: true,
            lastTestedAt: new Date(),
            lastTestOk: true,
            lastTestMessage: `Đã đồng bộ tự động Fanpage "${p.name}".`,
          },
        },
        { upsert: true, new: true },
      );
      fbCount++;

      // Nếu Fanpage có liên kết Instagram Business Account -> tự động thêm luôn!
      const ig = p.instagram_business_account;
      if (ig?.id) {
        const igCredsEnc = encryptSecret(
          JSON.stringify({ igUserId: String(ig.id), accessToken: String(p.access_token) }),
        );
        const igUsername = ig.username ? `@${ig.username}` : '';
        await this.socialAccountModel.findOneAndUpdate(
          { platform: 'INSTAGRAM', externalId: String(ig.id) },
          {
            $set: {
              platform: 'INSTAGRAM',
              label: ig.username ? `Instagram @${ig.username}` : `Instagram (${p.name})`,
              handle: igUsername,
              externalId: String(ig.id),
              groupTag: cleanGroup,
              credentialsEnc: igCredsEnc,
              isActive: true,
              lastTestedAt: new Date(),
              lastTestOk: true,
              lastTestMessage: `Đã đồng bộ tự động qua Fanpage "${p.name}".`,
            },
          },
          { upsert: true, new: true },
        );
        igCount++;
      }
    }

    const listRes = await this.listAccounts();
    return {
      success: true,
      syncedFacebookPages: fbCount,
      syncedInstagramAccounts: igCount,
      message: `Đã đồng bộ thành công ${fbCount} Fanpage Facebook${igCount > 0 ? ` và ${igCount} tài khoản Instagram` : ''}!`,
      accounts: listRes.accounts,
    };
  }

  // ==================== TIKTOK 1-CLICK OAUTH & AUTO-REFRESH ====================

  private async loadTikTokOAuthSecrets(): Promise<{
    clientKey: string;
    clientSecret: string;
    redirectUri: string;
  }> {
    const doc = await this.settingModel.findOne({ key: TIKTOK_OAUTH_SETTING_KEY }).lean();
    const raw = (doc?.value || {}) as {
      clientKey?: string;
      clientSecretEnc?: string;
      redirectUri?: string;
    };
    const clientKey = String(raw.clientKey || process.env.TIKTOK_CLIENT_KEY || '').trim();
    const clientSecret = raw.clientSecretEnc
      ? decryptSecret(raw.clientSecretEnc)
      : String(process.env.TIKTOK_CLIENT_SECRET || '').trim();
    const redirectUri = String(raw.redirectUri || DEFAULT_TIKTOK_REDIRECT_URI).trim();
    return { clientKey, clientSecret, redirectUri };
  }

  async getTikTokOAuthConfig() {
    const { clientKey, clientSecret, redirectUri } = await this.loadTikTokOAuthSecrets();
    return {
      success: true,
      configured: Boolean(clientKey && clientSecret),
      clientKey,
      hasSecret: Boolean(clientSecret),
      redirectUri,
    };
  }

  async saveTikTokOAuthConfig(body: any) {
    const existing = await this.loadTikTokOAuthSecrets();
    const clientKey = String(body?.clientKey ?? existing.clientKey).trim();
    const newSecret = String(body?.clientSecret ?? '').trim();
    const clientSecret = newSecret || existing.clientSecret;
    const redirectUri =
      String(body?.redirectUri ?? existing.redirectUri).trim() || DEFAULT_TIKTOK_REDIRECT_URI;

    if (!clientKey) {
      throw new BadRequestException('Vui lòng nhập TikTok Client Key.');
    }
    if (!clientSecret) {
      throw new BadRequestException('Vui lòng nhập TikTok Client Secret.');
    }

    await this.settingModel.findOneAndUpdate(
      { key: TIKTOK_OAUTH_SETTING_KEY },
      {
        key: TIKTOK_OAUTH_SETTING_KEY,
        value: {
          clientKey,
          clientSecretEnc: encryptSecret(clientSecret),
          redirectUri,
        },
        description: 'Encrypted TikTok OAuth Client Key & Secret',
      },
      { upsert: true, new: true },
    );

    return {
      success: true,
      configured: true,
      clientKey,
      hasSecret: true,
      redirectUri,
      message: 'Đã lưu cấu hình TikTok OAuth (mã hóa AES-256).',
    };
  }

  async exchangeTikTokOAuthCode(body: any) {
    const code = String(body?.code || '').trim();
    if (!code) {
      throw new BadRequestException('Thiếu mã xác thực (code) từ TikTok.');
    }
    const { clientKey, clientSecret, redirectUri: defaultRedirect } =
      await this.loadTikTokOAuthSecrets();
    if (!clientKey || !clientSecret) {
      throw new BadRequestException(
        'Chưa cấu hình TikTok Client Key & Client Secret. Vui lòng lưu cấu hình trước.',
      );
    }

    const redirectUri = String(body?.redirectUri || defaultRedirect).trim() || defaultRedirect;
    const groupTag = String(body?.groupTag || 'Chung').trim() || 'Chung';

    const params = new URLSearchParams();
    params.set('client_key', clientKey);
    params.set('client_secret', clientSecret);
    params.set('code', code);
    params.set('grant_type', 'authorization_code');
    params.set('redirect_uri', redirectUri);

    let tokenData: any;
    try {
      const resp = await axios.post('https://open.tiktokapis.com/v2/oauth/token/', params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 20000,
      });
      tokenData = resp.data;
    } catch (err: any) {
      const detail =
        err?.response?.data?.error_description ||
        err?.response?.data?.error ||
        err?.message ||
        'Lỗi kết nối TikTok OAuth';
      throw new BadRequestException(`Đổi mã TikTok thất bại: ${detail}`);
    }

    if (tokenData?.error || !tokenData?.access_token) {
      throw new BadRequestException(
        `TikTok từ chối cấp token: ${tokenData?.error_description || tokenData?.error || 'Không có access_token'}`,
      );
    }

    const accessToken = String(tokenData.access_token);
    const refreshToken = String(tokenData.refresh_token || '');
    const openId = String(tokenData.open_id || '').trim();
    const expiresInSec = Number(tokenData.expires_in || 86400);
    const tokenExpiresAt = Date.now() + expiresInSec * 1000;

    // Fetch TikTok display_name & @username (also parse profile_web_link as fallback)
    let displayName = '';
    let username = '';
    try {
      const userResp = await axios.get(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username,profile_web_link',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          timeout: 15000,
        },
      );
      const u = userResp.data?.data?.user;
      if (u?.display_name) displayName = String(u.display_name).trim();
      if (u?.username) {
        username = String(u.username).trim();
      } else if (u?.profile_web_link) {
        const m = String(u.profile_web_link).match(/@([a-zA-Z0-9._-]+)/);
        if (m?.[1]) username = m[1];
      }
    } catch {
      try {
        const basicResp = await axios.get(
          'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name',
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            timeout: 15000,
          },
        );
        const u = basicResp.data?.data?.user;
        if (u?.display_name) displayName = String(u.display_name).trim();
      } catch {
        // Fallback gracefully
      }
    }

    const handle = username ? `@${username.replace(/^@/, '')}` : '';
    const label = displayName || (handle ? `TikTok ${handle}` : `TikTok ${openId.slice(0, 8)}`);

    const encCreds = encryptSecret(
      JSON.stringify({
        openId,
        accessToken,
        refreshToken,
        tokenExpiresAt,
        clientKey,
        clientSecret,
      }),
    );

    const acc = await this.socialAccountModel.findOneAndUpdate(
      { platform: 'TIKTOK', externalId: openId },
      {
        platform: 'TIKTOK',
        label,
        handle,
        externalId: openId,
        groupTag,
        credentialsEnc: encCreds,
        isActive: true,
        lastTestedAt: new Date(),
        lastTestOk: true,
        lastTestMessage: `Đã kết nối OAuth TikTok${handle ? ` (${handle})` : ''} — tự động gia hạn token.`,
      },
      { upsert: true, new: true },
    );

    const listRes = await this.listAccounts();
    return {
      success: true,
      message: `Đã kết nối thành công tài khoản TikTok "${label}"!`,
      account: this.toPublicAccount(acc),
      accounts: listRes.accounts,
    };
  }

  private async ensureFreshTikTokAccountToken(acc: ISocialAccount): Promise<void> {
    if (acc.platform !== 'TIKTOK') return;
    const c = this.decodeAccountCredentials(acc);
    if (!c.refreshToken) return;
    const expiresAt = Number(c.tokenExpiresAt || 0);
    // Refresh if expired or within 15 minutes of expiring
    if (expiresAt > 0 && Date.now() < expiresAt - 15 * 60 * 1000) return;

    const oauthCfg = await this.loadTikTokOAuthSecrets();
    const clientKey = c.clientKey || oauthCfg.clientKey;
    const clientSecret = c.clientSecret || oauthCfg.clientSecret;
    if (!clientKey || !clientSecret) return;

    try {
      const params = new URLSearchParams();
      params.set('client_key', clientKey);
      params.set('client_secret', clientSecret);
      params.set('grant_type', 'refresh_token');
      params.set('refresh_token', c.refreshToken);

      const resp = await axios.post('https://open.tiktokapis.com/v2/oauth/token/', params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000,
      });
      if (resp.data?.access_token) {
        const nextExpiresAt = Date.now() + Number(resp.data.expires_in || 86400) * 1000;
        acc.credentialsEnc = encryptSecret(
          JSON.stringify({
            ...c,
            accessToken: String(resp.data.access_token),
            refreshToken: String(resp.data.refresh_token || c.refreshToken),
            tokenExpiresAt: nextExpiresAt,
            clientKey,
            clientSecret,
          }),
        );
        await acc.save();
      }
    } catch {
      // Non-fatal: continue with existing token and let API surface exact error if expired
    }
  }

  /**
   * Tự động gia hạn Threads Long-Lived Token (+60 ngày) định kỳ mỗi 7 ngày.
   * Meta yêu cầu token đã tạo >= 24h và chưa hết hạn mới refresh được.
   */
  private async ensureFreshThreadsAccountToken(acc: ISocialAccount): Promise<void> {
    if (acc.platform !== 'THREADS') return;
    const c = this.decodeAccountCredentials(acc);
    if (!c.accessToken) return;

    const now = Date.now();
    const lastRefreshedAt = Number(c.lastRefreshedAt || 0);
    const createdMs = acc.createdAt ? new Date(acc.createdAt).getTime() : 0;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const oneDayMs = 24 * 60 * 60 * 1000;

    // Tránh gọi refresh trong 24h đầu sau khi tạo (Meta quy định >= 24h) hoặc nếu vừa refresh < 7 ngày
    if (lastRefreshedAt > 0 && now - lastRefreshedAt < sevenDaysMs) return;
    if (lastRefreshedAt === 0 && createdMs > 0 && now - createdMs < oneDayMs) return;

    try {
      const resp = await axios.get('https://graph.threads.net/refresh_access_token', {
        params: {
          grant_type: 'th_refresh_token',
          access_token: c.accessToken,
        },
        timeout: 15000,
      });
      if (resp.data?.access_token) {
        const nextExpiresAt = now + Number(resp.data.expires_in || 5184000) * 1000;
        acc.credentialsEnc = encryptSecret(
          JSON.stringify({
            ...c,
            accessToken: String(resp.data.access_token),
            tokenExpiresAt: nextExpiresAt,
            lastRefreshedAt: now,
          }),
        );
        await acc.save();
      }
    } catch {
      // Non-fatal: continue with existing token
    }
  }

  // ==================== THREADS 1-CLICK OAUTH (AUTO 60-DAY LONG-LIVED) ====================

  private async loadThreadsOAuthSecrets(): Promise<{
    appId: string;
    appSecret: string;
    redirectUri: string;
  }> {
    const doc = await this.settingModel.findOne({ key: THREADS_OAUTH_SETTING_KEY }).lean();
    const raw = (doc?.value || {}) as {
      appId?: string;
      appSecretEnc?: string;
      redirectUri?: string;
    };
    const appId = String(raw.appId || process.env.THREADS_APP_ID || '').trim();
    const appSecret = raw.appSecretEnc
      ? decryptSecret(raw.appSecretEnc)
      : String(process.env.THREADS_APP_SECRET || '').trim();
    const redirectUri = String(raw.redirectUri || DEFAULT_TIKTOK_REDIRECT_URI).trim();
    return { appId, appSecret, redirectUri };
  }

  async getThreadsOAuthConfig() {
    const { appId, appSecret, redirectUri } = await this.loadThreadsOAuthSecrets();
    return {
      success: true,
      configured: Boolean(appId && appSecret),
      appId,
      hasSecret: Boolean(appSecret),
      redirectUri,
    };
  }

  async saveThreadsOAuthConfig(body: any) {
    const existing = await this.loadThreadsOAuthSecrets();
    const appId = String(body?.appId ?? existing.appId).trim();
    const newSecret = String(body?.appSecret ?? '').trim();
    const appSecret = newSecret || existing.appSecret;
    const redirectUri =
      String(body?.redirectUri ?? existing.redirectUri).trim() || DEFAULT_TIKTOK_REDIRECT_URI;

    if (!appId) {
      throw new BadRequestException('Vui lòng nhập Threads App ID.');
    }
    if (!appSecret) {
      throw new BadRequestException('Vui lòng nhập Threads App Secret.');
    }

    await this.settingModel.findOneAndUpdate(
      { key: THREADS_OAUTH_SETTING_KEY },
      {
        key: THREADS_OAUTH_SETTING_KEY,
        value: {
          appId,
          appSecretEnc: encryptSecret(appSecret),
          redirectUri,
        },
        description: 'Encrypted Threads OAuth App ID & Secret',
      },
      { upsert: true, new: true },
    );

    return {
      success: true,
      configured: true,
      appId,
      hasSecret: true,
      redirectUri,
      message: 'Đã lưu cấu hình Threads OAuth (mã hóa AES-256).',
    };
  }

  async exchangeThreadsOAuthCode(body: any) {
    const rawCode = String(body?.code || '').trim();
    // Meta hay gắn thêm "#_" ở cuối code khi redirect
    const code = rawCode.replace(/#_$/, '');
    if (!code) {
      throw new BadRequestException('Thiếu mã xác thực (code) từ Threads.');
    }
    const { appId, appSecret, redirectUri: defaultRedirect } = await this.loadThreadsOAuthSecrets();
    if (!appId || !appSecret) {
      throw new BadRequestException(
        'Chưa cấu hình Threads App ID & App Secret. Vui lòng lưu cấu hình trước.',
      );
    }

    const redirectUri = String(body?.redirectUri || defaultRedirect).trim() || defaultRedirect;
    const groupTag = String(body?.groupTag || 'Chung').trim() || 'Chung';

    // Bước 1: Đổi code -> Short-Lived Token
    const params = new URLSearchParams();
    params.set('client_id', appId);
    params.set('client_secret', appSecret);
    params.set('grant_type', 'authorization_code');
    params.set('redirect_uri', redirectUri);
    params.set('code', code);

    let shortToken = '';
    let userId = '';
    try {
      const shortResp = await axios.post(
        'https://graph.threads.net/oauth/access_token',
        params.toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 20000,
        },
      );
      shortToken = String(shortResp.data?.access_token || '').trim();
      userId = String(shortResp.data?.user_id || '').trim();
    } catch (err: any) {
      const detail =
        err?.response?.data?.error_message ||
        err?.response?.data?.error?.message ||
        err?.message ||
        'Lỗi đổi mã Threads OAuth';
      throw new BadRequestException(`Đổi mã Threads thất bại: ${detail}`);
    }

    if (!shortToken) {
      throw new BadRequestException('Threads không trả về access_token.');
    }

    // Bước 2: Đổi ngay Short-Lived Token -> Long-Lived Token (60 ngày)
    let longToken = shortToken;
    let expiresInSec = 5184000; // 60 ngày
    try {
      const longResp = await axios.get('https://graph.threads.net/access_token', {
        params: {
          grant_type: 'th_exchange_token',
          client_secret: appSecret,
          access_token: shortToken,
        },
        timeout: 20000,
      });
      if (longResp.data?.access_token) {
        longToken = String(longResp.data.access_token).trim();
        expiresInSec = Number(longResp.data.expires_in || 5184000);
      }
    } catch {
      // Fallback giữ shortToken nếu Meta báo lỗi tạm thời
    }

    // Bước 3: Lấy Threads User ID, username và tên hiển thị
    let username = '';
    let name = '';
    try {
      const meResp = await axios.get('https://graph.threads.net/v1.0/me', {
        params: { fields: 'id,username,name', access_token: longToken },
        timeout: 15000,
      });
      if (meResp.data?.id) userId = String(meResp.data.id).trim();
      if (meResp.data?.username) username = String(meResp.data.username).trim();
      if (meResp.data?.name) name = String(meResp.data.name).trim();
    } catch {
      // Fallback gracefully
    }

    const handle = username ? `@${username.replace(/^@/, '')}` : '';
    const label = name || (handle ? `Threads ${handle}` : `Threads ${userId.slice(0, 8)}`);
    const now = Date.now();
    const encCreds = encryptSecret(
      JSON.stringify({
        threadsUserId: userId,
        accessToken: longToken,
        tokenExpiresAt: now + expiresInSec * 1000,
        lastRefreshedAt: now,
      }),
    );

    const acc = await this.socialAccountModel.findOneAndUpdate(
      { platform: 'THREADS', externalId: userId },
      {
        platform: 'THREADS',
        label,
        handle,
        externalId: userId,
        groupTag,
        credentialsEnc: encCreds,
        isActive: true,
        lastTestedAt: new Date(),
        lastTestOk: true,
        lastTestMessage: `Đã kết nối Threads 60 ngày${handle ? ` (${handle})` : ''} — tự động gia hạn mỗi 7 ngày.`,
      },
      { upsert: true, new: true },
    );

    const listRes = await this.listAccounts();
    return {
      success: true,
      message: `Đã kết nối thành công Threads "${label}" (Token 60 ngày + tự gia hạn)!`,
      account: this.toPublicAccount(acc),
      accounts: listRes.accounts,
    };
  }

  // ==================== YOUTUBE 1-CLICK OAUTH (AUTO-REFRESH TOKEN) ====================

  private async loadYouTubeOAuthSecrets(): Promise<{
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  }> {
    const doc = await this.settingModel.findOne({ key: YOUTUBE_OAUTH_SETTING_KEY }).lean();
    const raw = (doc?.value || {}) as {
      clientId?: string;
      clientSecretEnc?: string;
      redirectUri?: string;
    };
    const clientId = String(
      raw.clientId || process.env.YOUTUBE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '',
    ).trim();
    const clientSecret = raw.clientSecretEnc
      ? decryptSecret(raw.clientSecretEnc)
      : String(
          process.env.YOUTUBE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET || '',
        ).trim();
    const redirectUri = String(raw.redirectUri || DEFAULT_TIKTOK_REDIRECT_URI).trim();
    return { clientId, clientSecret, redirectUri };
  }

  async getYouTubeOAuthConfig() {
    const { clientId, clientSecret, redirectUri } = await this.loadYouTubeOAuthSecrets();
    return {
      success: true,
      configured: Boolean(clientId && clientSecret),
      clientId,
      hasSecret: Boolean(clientSecret),
      redirectUri,
    };
  }

  async saveYouTubeOAuthConfig(body: any) {
    const existing = await this.loadYouTubeOAuthSecrets();
    const clientId = String(body?.clientId ?? existing.clientId).trim();
    const newSecret = String(body?.clientSecret ?? '').trim();
    const clientSecret = newSecret || existing.clientSecret;
    const redirectUri =
      String(body?.redirectUri ?? existing.redirectUri).trim() || DEFAULT_TIKTOK_REDIRECT_URI;

    if (!clientId) {
      throw new BadRequestException('Vui lòng nhập Google OAuth Client ID cho YouTube.');
    }
    if (!clientSecret) {
      throw new BadRequestException('Vui lòng nhập Google OAuth Client Secret cho YouTube.');
    }

    await this.settingModel.findOneAndUpdate(
      { key: YOUTUBE_OAUTH_SETTING_KEY },
      {
        key: YOUTUBE_OAUTH_SETTING_KEY,
        value: {
          clientId,
          clientSecretEnc: encryptSecret(clientSecret),
          redirectUri,
        },
        description: 'Encrypted YouTube Google OAuth Client ID & Secret',
      },
      { upsert: true, new: true },
    );

    return {
      success: true,
      configured: true,
      clientId,
      hasSecret: true,
      redirectUri,
      message: 'Đã lưu cấu hình YouTube OAuth (mã hóa AES-256).',
    };
  }

  async exchangeYouTubeOAuthCode(body: any) {
    const code = String(body?.code || '').trim();
    if (!code) {
      throw new BadRequestException('Thiếu mã xác thực (code) từ Google OAuth.');
    }
    const { clientId, clientSecret, redirectUri: defaultRedirect } =
      await this.loadYouTubeOAuthSecrets();
    if (!clientId || !clientSecret) {
      throw new BadRequestException(
        'Chưa cấu hình Google Client ID & Client Secret cho YouTube. Vui lòng lưu cấu hình trước.',
      );
    }

    const redirectUri = String(body?.redirectUri || defaultRedirect).trim() || defaultRedirect;
    const groupTag = String(body?.groupTag || 'Chung').trim() || 'Chung';

    const params = new URLSearchParams();
    params.set('code', code);
    params.set('client_id', clientId);
    params.set('client_secret', clientSecret);
    params.set('redirect_uri', redirectUri);
    params.set('grant_type', 'authorization_code');

    let tokenRes: any;
    try {
      tokenRes = await axios.post('https://oauth2.googleapis.com/token', params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 20000,
      });
    } catch (err: any) {
      const apiErr =
        err?.response?.data?.error_description ||
        err?.response?.data?.error ||
        err?.message ||
        'Không thể đổi mã xác thực Google OAuth.';
      throw new BadRequestException(`Google OAuth lỗi: ${apiErr}`);
    }

    const accessToken = String(tokenRes?.data?.access_token || '').trim();
    const refreshToken = String(tokenRes?.data?.refresh_token || '').trim();
    const expiresInSec = Number(tokenRes?.data?.expires_in || 3599);

    if (!accessToken) {
      throw new BadRequestException('Google không trả về access_token hợp lệ.');
    }

    let chRes: any;
    try {
      chRes = await axios.get('https://www.googleapis.com/youtube/v3/channels', {
        params: { part: 'snippet', mine: 'true' },
        headers: { Authorization: `Bearer ${accessToken}` },
        timeout: 15000,
      });
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.message ||
        'Không thể lấy thông tin kênh YouTube.';
      throw new BadRequestException(`YouTube API lỗi: ${msg}`);
    }

    const channel = chRes?.data?.items?.[0];
    if (!channel?.id) {
      throw new BadRequestException(
        'Tài khoản Google này chưa có kênh YouTube. Vui lòng tạo kênh trên YouTube Studio trước khi kết nối.',
      );
    }

    const channelId = String(channel.id).trim();
    const label = String(channel.snippet?.title || `YouTube ${channelId.slice(0, 6)}`).trim();
    const rawCustomUrl = String(channel.snippet?.customUrl || '').trim();
    const handle = rawCustomUrl
      ? rawCustomUrl.startsWith('@')
        ? rawCustomUrl
        : `@${rawCustomUrl}`
      : channelId;

    // Preserve existing refresh_token if Google did not re-issue one on repeat consent
    const existingAcc = await this.socialAccountModel
      .findOne({ platform: 'YOUTUBE', externalId: channelId })
      .lean();
    const existingRefresh = existingAcc
      ? this.decodeAccountCredentials(existingAcc as unknown as ISocialAccount).refreshToken || ''
      : '';
    const finalRefreshToken = refreshToken || existingRefresh;

    const encCreds = encryptSecret(
      JSON.stringify({
        channelId,
        channelTitle: label,
        handle,
        accessToken,
        refreshToken: finalRefreshToken,
        tokenExpiresAt: Date.now() + expiresInSec * 1000,
        clientId,
        clientSecret,
      }),
    );

    const acc = await this.socialAccountModel.findOneAndUpdate(
      { platform: 'YOUTUBE', externalId: channelId },
      {
        platform: 'YOUTUBE',
        label,
        handle,
        externalId: channelId,
        groupTag,
        credentialsEnc: encCreds,
        isActive: true,
        lastTestedAt: new Date(),
        lastTestOk: true,
        lastTestMessage: `Đã kết nối kênh YouTube "${label}" (${handle})${finalRefreshToken ? ' — tự động gia hạn token.' : '.'}`,
      },
      { upsert: true, new: true },
    );

    const listRes = await this.listAccounts();
    return {
      success: true,
      message: `Đã kết nối thành công kênh YouTube "${label}"!`,
      account: this.toPublicAccount(acc),
      accounts: listRes.accounts,
    };
  }

  private async ensureFreshYouTubeAccountToken(acc: ISocialAccount): Promise<void> {
    if (acc.platform !== 'YOUTUBE') return;
    const c = this.decodeAccountCredentials(acc);
    if (!c.refreshToken) return;
    const expiresAt = Number(c.tokenExpiresAt || 0);
    if (expiresAt > 0 && Date.now() < expiresAt - 5 * 60 * 1000) return;

    const oauthCfg = await this.loadYouTubeOAuthSecrets();
    const clientId = c.clientId || oauthCfg.clientId;
    const clientSecret = c.clientSecret || oauthCfg.clientSecret;
    if (!clientId || !clientSecret) return;

    try {
      const params = new URLSearchParams();
      params.set('client_id', clientId);
      params.set('client_secret', clientSecret);
      params.set('grant_type', 'refresh_token');
      params.set('refresh_token', c.refreshToken);

      const resp = await axios.post('https://oauth2.googleapis.com/token', params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 15000,
      });
      if (resp.data?.access_token) {
        const nextExpiresAt = Date.now() + Number(resp.data.expires_in || 3599) * 1000;
        acc.credentialsEnc = encryptSecret(
          JSON.stringify({
            ...c,
            accessToken: String(resp.data.access_token),
            tokenExpiresAt: nextExpiresAt,
            clientId,
            clientSecret,
          }),
        );
        await acc.save();
      }
    } catch {
      // Non-fatal: let downstream YouTube API call surface exact auth error
    }
  }

  async deleteAccount(id: string) {
    const deleted = await this.socialAccountModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Không tìm thấy tài khoản mạng xã hội.');
    return { success: true };
  }

  private buildChannelsProxyForAccount(acc: ISocialAccount): StoredChannelSecrets {
    const c = this.decodeAccountCredentials(acc);
    if (acc.platform === 'FACEBOOK') {
      return {
        facebook: {
          enabled: true,
          pageId: c.pageId || acc.externalId,
          pageName: acc.label,
          pageAccessTokenEnc: c.pageAccessToken ? encryptSecret(c.pageAccessToken) : '',
        },
      };
    }
    if (acc.platform === 'INSTAGRAM') {
      return {
        instagram: {
          enabled: true,
          igUserId: c.igUserId || acc.externalId,
          username: acc.handle,
          accessTokenEnc: c.accessToken ? encryptSecret(c.accessToken) : '',
        },
      };
    }
    if (acc.platform === 'THREADS') {
      return {
        threads: {
          enabled: true,
          threadsUserId: c.threadsUserId || acc.externalId,
          username: acc.handle,
          accessTokenEnc: c.accessToken ? encryptSecret(c.accessToken) : '',
        },
      };
    }
    if (acc.platform === 'X') {
      return {
        x: {
          enabled: true,
          handle: acc.handle,
          clientId: c.clientId,
          clientSecretEnc: c.clientSecret ? encryptSecret(c.clientSecret) : '',
          oauth2AccessTokenEnc: c.oauth2AccessToken ? encryptSecret(c.oauth2AccessToken) : '',
          oauth2RefreshTokenEnc: c.oauth2RefreshToken ? encryptSecret(c.oauth2RefreshToken) : '',
        },
      };
    }
    if (acc.platform === 'YOUTUBE') {
      return {
        youtube: {
          enabled: true,
          channelId: c.channelId || acc.externalId,
          channelTitle: acc.label,
          handle: acc.handle,
          accessTokenEnc: c.accessToken ? encryptSecret(c.accessToken) : '',
          refreshTokenEnc: c.refreshToken ? encryptSecret(c.refreshToken) : '',
        },
      };
    }
    return {
      tiktok: {
        enabled: true,
        handle: acc.handle,
        openId: c.openId || acc.externalId,
        accessTokenEnc: c.accessToken ? encryptSecret(c.accessToken) : '',
      },
    };
  }

  async testAccountConnection(id: string) {
    const acc = await this.socialAccountModel.findById(id);
    if (!acc) throw new NotFoundException('Không tìm thấy tài khoản.');

    await this.ensureFreshTikTokAccountToken(acc);
    await this.ensureFreshThreadsAccountToken(acc);
    await this.ensureFreshYouTubeAccountToken(acc);
    const proxy = this.buildChannelsProxyForAccount(acc);
    const result = await this.testChannelWithSecrets(acc.platform, proxy, acc);

    acc.lastTestedAt = new Date();
    acc.lastTestOk = result.ok;
    acc.lastTestMessage = result.message;
    await acc.save();

    return {
      ...result,
      account: this.toPublicAccount(acc),
    };
  }

  /**
   * Kiểm tra kết nối trực tiếp tới API của từng nền tảng (không đăng bài thật).
   */
  async testChannelConnection(platformRaw: string) {
    const platform = String(platformRaw || '').toUpperCase() as SocialPlatform;
    if (!VALID_PLATFORMS.includes(platform)) {
      throw new BadRequestException('Nền tảng không hợp lệ.');
    }

    const channels = await this.loadStoredChannels();
    return this.testChannelWithSecrets(platform, channels);
  }

  private async testChannelWithSecrets(
    platform: SocialPlatform,
    channels: StoredChannelSecrets,
    accountDoc?: ISocialAccount,
  ) {

    try {
      if (platform === 'FACEBOOK') {
        const fb = channels.facebook;
        if (!fb?.pageId || !fb?.pageAccessTokenEnc) {
          return { ok: false, message: 'Chưa lưu Facebook Page ID hoặc Page Access Token.' };
        }
        const token = decryptSecret(fb.pageAccessTokenEnc);
        const res = await axios.get(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(fb.pageId)}`,
          { params: { fields: 'id,name', access_token: token }, timeout: 15000 },
        );
        const pageName = res.data?.name || fb.pageId;
        return {
          ok: true,
          accountName: pageName,
          message: `Kết nối thành công tới Fanpage "${pageName}" (ID: ${res.data?.id || fb.pageId}).`,
        };
      }

      if (platform === 'INSTAGRAM') {
        const ig = channels.instagram;
        if (!ig?.igUserId || !ig?.accessTokenEnc) {
          return { ok: false, message: 'Chưa lưu Instagram Business User ID hoặc Access Token.' };
        }
        const token = decryptSecret(ig.accessTokenEnc);
        const res = await axios.get(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(ig.igUserId)}`,
          { params: { fields: 'id,username', access_token: token }, timeout: 15000 },
        );
        const uname = res.data?.username ? `@${res.data.username}` : ig.igUserId;
        return {
          ok: true,
          accountName: uname,
          message: `Kết nối thành công tới tài khoản Instagram ${uname}.`,
        };
      }

      if (platform === 'X') {
        const x = channels.x;
        const meUrl = 'https://api.x.com/2/users/me';
        if (x?.oauth2AccessTokenEnc) {
          let token = decryptSecret(x.oauth2AccessTokenEnc);
          try {
            const res = await axios.get(meUrl, {
              headers: { Authorization: `Bearer ${token}` },
              timeout: 15000,
            });
            const u = res.data?.data;
            return {
              ok: true,
              accountName: u?.username ? `@${u.username}` : 'X OAuth 2.0',
              message: `Kết nối X (OAuth 2.0) thành công: @${u?.username || 'verified'} (${u?.name || 'OK'}).`,
            };
          } catch (err: any) {
            if (err?.response?.status === 401 && x.oauth2RefreshTokenEnc) {
              const refreshed = await this.refreshXOAuth2Token(channels, accountDoc);
              if (refreshed) {
                token = refreshed;
                const retryRes = await axios.get(meUrl, {
                  headers: { Authorization: `Bearer ${token}` },
                  timeout: 15000,
                });
                const u = retryRes.data?.data;
                return {
                  ok: true,
                  accountName: u?.username ? `@${u.username}` : 'X OAuth 2.0',
                  message: `Đã tự động gia hạn Refresh Token & kết nối X thành công: @${u?.username || 'verified'}.`,
                };
              }
            }
            throw err;
          }
        }

        if (x?.apiKeyEnc && x?.apiSecretEnc && x?.accessTokenEnc && x?.accessTokenSecretEnc) {
          const authHeader = this.buildOAuth1Header(
            'GET',
            meUrl,
            decryptSecret(x.apiKeyEnc),
            decryptSecret(x.apiSecretEnc),
            decryptSecret(x.accessTokenEnc),
            decryptSecret(x.accessTokenSecretEnc),
          );
          const res = await axios.get(meUrl, {
            headers: { Authorization: authHeader },
            timeout: 15000,
          });
          const u = res.data?.data;
          return {
            ok: true,
            accountName: u?.username ? `@${u.username}` : 'X OAuth 1.0a',
            message: `Kết nối X (OAuth 1.0a) thành công: @${u?.username || 'verified'}.`,
          };
        }

        return { ok: false, message: 'Chưa lưu thông tin xác thực X (OAuth 2.0).' };
      }

      if (platform === 'THREADS') {
        const th = channels.threads;
        if (!th?.accessTokenEnc) {
          return { ok: false, message: 'Chưa lưu Threads Access Token.' };
        }
        const token = decryptSecret(th.accessTokenEnc);
        const res = await axios.get('https://graph.threads.net/v1.0/me', {
          params: { fields: 'id,username,name', access_token: token },
          timeout: 15000,
        });
        const uname = res.data?.username ? `@${res.data.username}` : res.data?.id || 'Threads';
        return {
          ok: true,
          accountName: uname,
          message: `Kết nối Threads thành công: ${uname} (ID: ${res.data?.id || th.threadsUserId}).`,
        };
      }

      if (platform === 'YOUTUBE') {
        const yt = channels.youtube;
        if (!yt?.accessTokenEnc) {
          return { ok: false, message: 'Chưa lưu YouTube OAuth Access Token.' };
        }
        const token = decryptSecret(yt.accessTokenEnc);
        const res = await axios.get('https://www.googleapis.com/youtube/v3/channels', {
          params: { part: 'snippet', mine: 'true' },
          headers: { Authorization: `Bearer ${token}` },
          timeout: 15000,
        });
        const ch = res.data?.items?.[0];
        if (!ch?.id) {
          return { ok: false, message: 'Không tìm thấy kênh YouTube liên kết với tài khoản Google này.' };
        }
        const chTitle = String(ch.snippet?.title || yt.channelTitle || ch.id).trim();
        const handle = ch.snippet?.customUrl
          ? String(ch.snippet.customUrl).startsWith('@')
            ? String(ch.snippet.customUrl)
            : `@${String(ch.snippet.customUrl)}`
          : yt.handle || ch.id;
        return {
          ok: true,
          accountName: `${chTitle} (${handle})`,
          message: `Kết nối kênh YouTube thành công: "${chTitle}" (${handle}).`,
        };
      }

      // TIKTOK — try user.info.profile (for @username) then fallback to user.info.basic
      const tt = channels.tiktok;
      if (!tt?.accessTokenEnc) {
        return { ok: false, message: 'Chưa lưu TikTok OAuth Access Token.' };
      }
      const token = decryptSecret(tt.accessTokenEnc);
      let user: any = null;
      try {
        const res = await axios.get(
          'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username,profile_web_link',
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 15000,
          },
        );
        user = res.data?.data?.user;
      } catch {
        const res = await axios.get(
          'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name',
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 15000,
          },
        );
        user = res.data?.data?.user;
      }
      let rawUname = user?.username ? String(user.username).trim() : '';
      if (!rawUname && user?.profile_web_link) {
        const m = String(user.profile_web_link).match(/@([a-zA-Z0-9._-]+)/);
        if (m?.[1]) rawUname = m[1];
      }
      const uname = rawUname ? `@${rawUname.replace(/^@/, '')}` : '';
      const nick = String(user?.display_name || '').trim() || uname || tt.handle || 'TikTok Creator';
      if (accountDoc) {
        if (user?.display_name && accountDoc.label.startsWith('TikTok ')) {
          accountDoc.label = String(user.display_name).trim();
        }
        if (uname) {
          accountDoc.handle = uname;
        }
      }
      return {
        ok: true,
        accountName: uname ? `${nick} (${uname})` : nick,
        message: `Kết nối TikTok thành công (${uname ? `${nick} • ${uname}` : nick}) — sẵn sàng đẩy video lên Inbox/Drafts.`,
      };
    } catch (err: any) {
      const apiMsg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        err?.response?.data?.title ||
        err?.message ||
        'Không thể kết nối tới API nền tảng.';
      return {
        ok: false,
        message: String(apiMsg).slice(0, 320),
      };
    }
  }

  /**
   * Cấp chữ ký ngắn hạn để trình duyệt upload phân mảnh (Chunked Direct-to-Cloudinary)
   * không đi qua RAM server trung gian.
   */
  async getUploadSignature(body: { resourceType?: 'video' | 'image'; format?: string }) {
    const cfg = cloudinary.config();
    const cloudName = cfg.cloud_name || process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = cfg.api_key || process.env.CLOUDINARY_API_KEY;
    const apiSecret = cfg.api_secret || process.env.CLOUDINARY_API_SECRET;
    if (!cloudName || !apiKey || !apiSecret) {
      throw new BadRequestException('Cloudinary chưa được cấu hình đầy đủ trên máy chủ.');
    }

    const resourceType: 'video' | 'image' = body?.resourceType === 'image' ? 'image' : 'video';
    const timestamp = Math.round(Date.now() / 1000);
    const folder = 'leorank/marketing';
    const cleanFormat =
      resourceType === 'video' && body?.format && /^[a-z0-9]+$/i.test(body.format)
        ? body.format.toLowerCase()
        : undefined;

    const paramsToSign: Record<string, string | number> = {
      folder,
      timestamp,
      ...(cleanFormat ? { format: cleanFormat } : {}),
    };

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
      cloudName,
      apiKey,
      timestamp,
      signature,
      folder,
      resourceType,
      ...(cleanFormat ? { format: cleanFormat } : {}),
    };
  }

  /**
   * Upload Video (.mp4 / .mov / .webm) hoặc Ảnh lên Cloudinary cho thư viện Marketing.
   * Video không phải .mp4 (như .mov từ iPhone/macOS) sẽ được Cloudinary tự động chuyển sang .mp4 để tương thích Meta/TikTok/YouTube.
   */
  async uploadMedia(file: { buffer: Buffer; mimetype: string; size: number; originalname?: string }) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Vui lòng chọn tệp video hoặc hình ảnh hợp lệ.');
    }

    const isVideo = file.mimetype.startsWith('video/');
    const isImage = file.mimetype.startsWith('image/');
    if (!isVideo && !isImage) {
      throw new BadRequestException('Chỉ hỗ trợ định dạng Video (.mp4, .mov, .webm) hoặc Hình ảnh.');
    }

    const maxBytes = isVideo ? 500 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new BadRequestException(
        isVideo ? 'Video vượt quá giới hạn 500MB.' : 'Ảnh vượt quá giới hạn 15MB.',
      );
    }

    let result: any;
    try {
      result = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'leorank/marketing',
            resource_type: isVideo ? 'video' : 'image',
            ...(isVideo && file.mimetype !== 'video/mp4' ? { format: 'mp4' } : {}),
          },
          (error, res) => {
            if (error) reject(error);
            else resolve(res);
          },
        );
        uploadStream.end(file.buffer);
      });
    } catch (err: any) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('file size too large') || err?.http_code === 400) {
        throw new BadRequestException(
          `Cloudinary từ chối tệp quá lớn (${(file.size / (1024 * 1024)).toFixed(1)}MB). Vui lòng nén video dưới 100MB hoặc nâng cấp gói Cloudinary.`,
        );
      }
      throw err;
    }

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id,
      mediaType: (isVideo ? 'VIDEO' : 'IMAGE') as SocialMediaType,
      bytes: result.bytes,
      duration: result.duration || null,
    };
  }

  async listPosts(status?: string) {
    const query: Record<string, any> = {};
    if (status && status !== 'ALL') {
      query.status = status;
    }
    const posts = await this.socialPostModel
      .find(query)
      .sort({ scheduledAt: -1, createdAt: -1 })
      .limit(100)
      .lean();
    return { success: true, posts };
  }

  async createPost(body: any, adminUserId?: string) {
    const title = String(body?.title || '').trim();
    const caption = String(body?.caption || '').trim();
    if (!title) throw new BadRequestException('Vui lòng nhập tiêu đề bài đăng.');
    if (!caption) throw new BadRequestException('Vui lòng nhập nội dung bài đăng.');

    const targetAccountIds: string[] = Array.isArray(body?.targetAccountIds)
      ? Array.from(new Set(body.targetAccountIds.map((x: any) => String(x).trim()).filter(Boolean)))
      : [];

    let platforms: SocialPlatform[] = [];
    let resolvedAccounts: ISocialAccount[] = [];

    if (targetAccountIds.length > 0) {
      resolvedAccounts = await this.socialAccountModel
        .find({ _id: { $in: targetAccountIds }, isActive: true })
        .exec();
      if (resolvedAccounts.length === 0) {
        throw new BadRequestException('Không tìm thấy tài khoản đích hợp lệ.');
      }
      platforms = Array.from(new Set(resolvedAccounts.map((a) => a.platform)));
    } else {
      const rawPlatforms: unknown[] = Array.isArray(body?.platforms) ? body.platforms : [];
      platforms = Array.from(
        new Set(
          rawPlatforms
            .map((p) => String(p).toUpperCase())
            .filter((p): p is SocialPlatform =>
              VALID_PLATFORMS.includes(p as SocialPlatform),
            ),
        ),
      );
      if (platforms.length === 0) {
        throw new BadRequestException('Vui lòng chọn ít nhất 1 tài khoản hoặc nền tảng đăng bài.');
      }
    }

    const mediaUrl = typeof body?.mediaUrl === 'string' ? body.mediaUrl.trim() : '';
    const mediaUrls: string[] = Array.isArray(body?.mediaUrls)
      ? body.mediaUrls.map((u: any) => String(u || '').trim()).filter(Boolean).slice(0, 10)
      : mediaUrl
      ? [mediaUrl]
      : [];
    const primaryMediaUrl = mediaUrl || mediaUrls[0] || '';
    const rawFormat = String(body?.postFormat || '').toUpperCase();
    const validFormats = ['TEXT', 'IMAGE', 'CAROUSEL', 'VIDEO', 'REEL', 'STORY', 'LINK'];
    const postFormat = validFormats.includes(rawFormat)
      ? (rawFormat as any)
      : mediaUrls.length > 1
      ? 'CAROUSEL'
      : primaryMediaUrl
      ? 'VIDEO'
      : 'TEXT';
    const linkUrl = typeof body?.linkUrl === 'string' ? body.linkUrl.trim() : '';

    const mediaType: SocialMediaType =
      postFormat === 'VIDEO' || postFormat === 'REEL'
        ? 'VIDEO'
        : postFormat === 'IMAGE' || postFormat === 'CAROUSEL'
        ? 'IMAGE'
        : postFormat === 'STORY'
        ? body?.mediaType === 'VIDEO'
          ? 'VIDEO'
          : 'IMAGE'
        : postFormat === 'TEXT' || postFormat === 'LINK'
        ? 'TEXT'
        : body?.mediaType === 'VIDEO' || body?.mediaType === 'IMAGE'
        ? body.mediaType
        : primaryMediaUrl
        ? 'VIDEO'
        : 'TEXT';

    if (platforms.includes('YOUTUBE') && (mediaType !== 'VIDEO' || !primaryMediaUrl.startsWith('http'))) {
      throw new BadRequestException(
        'Kênh YouTube chỉ hỗ trợ đăng tải Video hoặc YouTube Shorts. Vui lòng đính kèm đường dẫn Video hợp lệ.',
      );
    }

    const youtubeOptions = this.normalizeYouTubeOptions(body?.youtubeOptions);

    const staggerMinutes = Math.max(0, Math.min(120, Number(body?.staggerMinutes || 0) || 0));
    const publishMode = String(body?.publishMode || 'SCHEDULE').toUpperCase();
    let status: SocialPostStatus = 'DRAFT';
    let scheduledAt: Date | null = null;

    if (publishMode === 'SCHEDULE') {
      if (!body?.scheduledAt) {
        throw new BadRequestException('Vui lòng chọn thời gian hẹn đăng.');
      }
      const parsed = new Date(body.scheduledAt);
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('Thời gian hẹn đăng không hợp lệ.');
      }
      scheduledAt = parsed;
      status = 'SCHEDULED';
    } else if (publishMode === 'NOW') {
      status = 'DRAFT';
    }

    // Chống bóp tương tác (Staggered Publishing): tách thành nhiều lịch rải cách nhau N phút cho từng tài khoản!
    if (
      publishMode === 'SCHEDULE' &&
      staggerMinutes > 0 &&
      resolvedAccounts.length > 1 &&
      scheduledAt
    ) {
      const createdPosts: ISocialPost[] = [];
      for (let i = 0; i < resolvedAccounts.length; i++) {
        const acc = resolvedAccounts[i];
        const slotTime = new Date(scheduledAt.getTime() + i * staggerMinutes * 60 * 1000);
        const doc = await this.socialPostModel.create({
          title: `${title} [${acc.label}]`,
          caption,
          mediaUrl: primaryMediaUrl || undefined,
          mediaUrls,
          mediaType,
          postFormat,
          linkUrl: linkUrl || undefined,
          platforms: [acc.platform],
          targetAccountIds: [acc._id.toString()],
          staggerMinutes,
          youtubeOptions: acc.platform === 'YOUTUBE' ? youtubeOptions : undefined,
          status: 'SCHEDULED',
          scheduledAt: slotTime,
          createdBy: adminUserId ? new Types.ObjectId(adminUserId) : undefined,
        });
        createdPosts.push(doc);
      }
      return {
        success: true,
        staggeredCount: createdPosts.length,
        post: createdPosts[0],
        posts: createdPosts,
      };
    }

    const created = await this.socialPostModel.create({
      title,
      caption,
      mediaUrl: primaryMediaUrl || undefined,
      mediaUrls,
      mediaType,
      postFormat,
      linkUrl: linkUrl || undefined,
      platforms,
      targetAccountIds: resolvedAccounts.map((a) => a._id.toString()),
      staggerMinutes,
      youtubeOptions: platforms.includes('YOUTUBE') ? youtubeOptions : undefined,
      status,
      scheduledAt,
      createdBy: adminUserId ? new Types.ObjectId(adminUserId) : undefined,
    });

    if (publishMode === 'NOW') {
      return this.publishPostNow(created._id.toString());
    }

    return { success: true, post: created };
  }

  async updatePost(id: string, body: any) {
    const post = await this.socialPostModel.findById(id);
    if (!post) throw new NotFoundException('Không tìm thấy bài đăng.');
    if (post.status === 'PUBLISHING') {
      throw new BadRequestException('Bài đăng đang được xử lý, vui lòng đợi.');
    }

    if (typeof body?.title === 'string' && body.title.trim()) {
      post.title = body.title.trim();
    }
    if (typeof body?.caption === 'string' && body.caption.trim()) {
      post.caption = body.caption.trim();
    }
    if (typeof body?.mediaUrl === 'string') {
      post.mediaUrl = body.mediaUrl.trim() || undefined;
    }
    if (body?.mediaType && ['VIDEO', 'IMAGE', 'TEXT'].includes(body.mediaType)) {
      post.mediaType = body.mediaType;
    }
    if (Array.isArray(body?.platforms) && body.platforms.length > 0) {
      const valid: SocialPlatform[] = Array.from(
        new Set<SocialPlatform>(
          body.platforms
            .map((p: unknown) => String(p).toUpperCase())
            .filter((p: string): p is SocialPlatform =>
              VALID_PLATFORMS.includes(p as SocialPlatform),
            ),
        ),
      );
      if (valid.length > 0) post.platforms = valid;
    }
    if (body?.youtubeOptions !== undefined) {
      post.youtubeOptions = this.normalizeYouTubeOptions(body.youtubeOptions);
    }
    if (
      post.platforms.includes('YOUTUBE') &&
      (post.mediaType !== 'VIDEO' || !String(post.mediaUrl || '').startsWith('http'))
    ) {
      throw new BadRequestException(
        'Kênh YouTube chỉ hỗ trợ đăng tải Video hoặc YouTube Shorts. Vui lòng đính kèm Video hợp lệ.',
      );
    }
    if (body?.scheduledAt !== undefined) {
      if (body.scheduledAt === null || body.scheduledAt === '') {
        post.scheduledAt = null;
        if (post.status === 'SCHEDULED') post.status = 'DRAFT';
      } else {
        const parsed = new Date(body.scheduledAt);
        if (Number.isNaN(parsed.getTime())) {
          throw new BadRequestException('Thời gian hẹn đăng không hợp lệ.');
        }
        post.scheduledAt = parsed;
        post.status = 'SCHEDULED';
      }
    }

    await post.save();
    return { success: true, post };
  }

  private extractMarketingCloudinaryAsset(
    url?: string,
  ): { publicId: string; resourceType: 'video' | 'image' } | null {
    const raw = String(url || '').trim();
    if (!raw || !raw.includes('res.cloudinary.com')) return null;
    const match = raw.match(
      /\/(video|image)\/upload\/(?:v\d+\/)?(leorank\/marketing\/[^?#]+?)(?:\.[a-zA-Z0-9]+)?(?:[?#]|$)/,
    );
    if (!match?.[1] || !match?.[2]) return null;
    return {
      resourceType: match[1] as 'video' | 'image',
      publicId: match[2],
    };
  }

  private async cleanupCloudinaryMediaIfUnused(
    mediaUrl?: string,
    excludePostId?: string,
  ): Promise<boolean> {
    const asset = this.extractMarketingCloudinaryAsset(mediaUrl);
    if (!asset) return false;

    const refQuery: Record<string, any> = {
      $or: [
        { mediaUrl },
        { mediaUrls: mediaUrl },
        { 'youtubeOptions.thumbnailUrl': mediaUrl },
      ],
    };
    if (excludePostId) {
      refQuery._id = { $ne: excludePostId };
    }
    const stillUsed = await this.socialPostModel.exists(refQuery);
    if (stillUsed) return false;

    try {
      await cloudinary.uploader.destroy(asset.publicId, {
        resource_type: asset.resourceType,
        invalidate: true,
      });
      this.logger.log(
        `[Marketing Cleanup] Deleted Cloudinary ${asset.resourceType}: ${asset.publicId}`,
      );
      return true;
    } catch (err: any) {
      this.logger.warn(
        `[Marketing Cleanup] Failed to delete Cloudinary ${asset.publicId}: ${err?.message || err}`,
      );
      return false;
    }
  }

  async deletePost(id: string) {
    const deleted = await this.socialPostModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Không tìm thấy bài đăng.');
    const urls = Array.from(
      new Set(
        [
          deleted.mediaUrl,
          ...(Array.isArray(deleted.mediaUrls) ? deleted.mediaUrls : []),
          deleted.youtubeOptions?.thumbnailUrl,
        ]
          .map((u) => String(u || '').trim())
          .filter(Boolean),
      ),
    );
    for (const url of urls) {
      await this.cleanupCloudinaryMediaIfUnused(url, id);
    }
    return { success: true };
  }

  async bulkDeletePosts(ids: string[]) {
    const cleanIds = Array.isArray(ids)
      ? Array.from(new Set(ids.map((x) => String(x || '').trim()).filter(Boolean)))
      : [];
    if (cleanIds.length === 0) {
      throw new BadRequestException('Không có bài đăng nào để xóa.');
    }

    const targets = await this.socialPostModel
      .find({ _id: { $in: cleanIds } })
      .select('_id mediaUrl mediaUrls youtubeOptions.thumbnailUrl')
      .lean();

    const uniqueMediaUrls = Array.from(
      new Set(
        targets
          .flatMap((t: any) => [
            t.mediaUrl,
            ...(Array.isArray(t.mediaUrls) ? t.mediaUrls : []),
            t.youtubeOptions?.thumbnailUrl,
          ])
          .map((x) => String(x || '').trim())
          .filter(Boolean),
      ),
    );

    const delRes = await this.socialPostModel.deleteMany({ _id: { $in: cleanIds } });

    for (const url of uniqueMediaUrls) {
      await this.cleanupCloudinaryMediaIfUnused(url);
    }

    return {
      success: true,
      deletedCount: delRes.deletedCount || 0,
      message: `Đã xóa ${delRes.deletedCount || 0} bài đăng khỏi danh sách.`,
    };
  }

  /**
   * Cron chạy mỗi 30 phút: tự động dọn dẹp video/ảnh trên Cloudinary
   * cho các bài viết đã PUBLISHED thành công quá 30 phút (đủ thời gian cho TikTok/IG/Threads kéo xong file).
   */
  @Cron(CronExpression.EVERY_30_MINUTES)
  async cleanupPublishedMedia() {
    const cutoff = new Date(Date.now() - 30 * 60 * 1000);
    const posts = await this.socialPostModel
      .find({
        status: 'PUBLISHED',
        publishedAt: { $lte: cutoff },
        mediaUrl: { $regex: 'res\\.cloudinary\\.com/.*/leorank/marketing/' },
      })
      .select('_id mediaUrl')
      .limit(20)
      .lean();

    for (const post of posts) {
      const cleaned = await this.cleanupCloudinaryMediaIfUnused(
        post.mediaUrl,
        post._id.toString(),
      );
      if (cleaned) {
        await this.socialPostModel.updateOne(
          { _id: post._id },
          { $set: { mediaUrl: '' } },
        );
      }
    }
  }

  /**
   * Cron chạy mỗi phút: tự động xuất bản các bài viết SCHEDULED đã đến giờ.
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async processScheduledPosts() {
    const now = new Date();
    const duePosts = await this.socialPostModel
      .find({ status: 'SCHEDULED', scheduledAt: { $lte: now } })
      .select('_id')
      .limit(5)
      .lean();

    for (const item of duePosts) {
      // Atomic lock chống double-post giữa các instance
      const locked = await this.socialPostModel.findOneAndUpdate(
        { _id: item._id, status: 'SCHEDULED' },
        { $set: { status: 'PUBLISHING' } },
        { new: true },
      );
      if (!locked) continue;

      try {
        await this.executePublish(locked);
      } catch (err: any) {
        this.logger.error(
          `Scheduled social post ${item._id} failed unexpectedly: ${err?.message}`,
        );
        await this.socialPostModel.updateOne(
          { _id: item._id },
          { $set: { status: 'FAILED' } },
        );
      }
    }
  }

  async publishPostNow(id: string) {
    const locked = await this.socialPostModel.findOneAndUpdate(
      { _id: id, status: { $ne: 'PUBLISHING' } },
      { $set: { status: 'PUBLISHING' } },
      { new: true },
    );
    if (!locked) {
      throw new BadRequestException('Không tìm thấy bài đăng hoặc bài đang được xuất bản.');
    }

    const updated = await this.executePublish(locked);
    return { success: true, post: updated };
  }

  private async executePublish(post: ISocialPost): Promise<ISocialPost> {
    const results: ISocialPublishResult[] = [];
    const targetIds = Array.isArray(post.targetAccountIds) ? post.targetAccountIds : [];

    // 1. Luồng Multi-Account mới: đăng lần lượt tới từng SocialAccount cụ thể
    if (targetIds.length > 0) {
      const prevSuccessByAcc = new Map<string, ISocialPublishResult>();
      for (const r of post.results || []) {
        if (r.status === 'SUCCESS' && r.accountId) {
          prevSuccessByAcc.set(r.accountId, r);
        }
      }

      const accounts = await this.socialAccountModel
        .find({ _id: { $in: targetIds } })
        .exec();

      for (const acc of accounts) {
        const accId = acc._id.toString();
        if (prevSuccessByAcc.has(accId)) {
          results.push(prevSuccessByAcc.get(accId)!);
          continue;
        }
        await this.ensureFreshTikTokAccountToken(acc);
        await this.ensureFreshYouTubeAccountToken(acc);
        const proxy = this.buildChannelsProxyForAccount(acc);
        try {
          let res: ISocialPublishResult;
          if (acc.platform === 'FACEBOOK') {
            res = await this.publishToFacebook(post, proxy);
          } else if (acc.platform === 'INSTAGRAM') {
            res = await this.publishToInstagram(post, proxy);
          } else if (acc.platform === 'X') {
            res = await this.publishToX(post, proxy, acc);
          } else if (acc.platform === 'THREADS') {
            res = await this.publishToThreads(post, proxy);
          } else if (acc.platform === 'YOUTUBE') {
            res = await this.publishToYouTube(post, proxy);
          } else {
            res = await this.publishToTikTok(post, proxy);
          }
          results.push({ ...res, accountId: accId, accountLabel: acc.label });
        } catch (err: any) {
          const msg =
            err?.response?.data?.error?.message ||
            err?.response?.data?.detail ||
            err?.response?.data?.error?.error_user_msg ||
            err?.message ||
            'Lỗi không xác định khi gọi API nền tảng';
          results.push({
            platform: acc.platform,
            accountId: accId,
            accountLabel: acc.label,
            status: 'FAILED',
            error: String(msg).slice(0, 400),
          });
        }
      }
    } else {
      // 2. Luồng tương thích ngược (legacy 1 kênh / nền tảng trong SystemSetting)
      const channels = await this.loadStoredChannels();
      const prevSuccessMap = new Map<SocialPlatform, ISocialPublishResult>();
      for (const r of post.results || []) {
        if (r.status === 'SUCCESS') prevSuccessMap.set(r.platform, r);
      }

      for (const platform of post.platforms) {
        if (prevSuccessMap.has(platform)) {
          results.push(prevSuccessMap.get(platform)!);
          continue;
        }

        try {
          let res: ISocialPublishResult;
          if (platform === 'FACEBOOK') {
            res = await this.publishToFacebook(post, channels);
          } else if (platform === 'INSTAGRAM') {
            res = await this.publishToInstagram(post, channels);
          } else if (platform === 'X') {
            res = await this.publishToX(post, channels);
          } else if (platform === 'THREADS') {
            res = await this.publishToThreads(post, channels);
          } else if (platform === 'YOUTUBE') {
            res = await this.publishToYouTube(post, channels);
          } else {
            res = await this.publishToTikTok(post, channels);
          }
          results.push(res);
        } catch (err: any) {
          const msg =
            err?.response?.data?.error?.message ||
            err?.response?.data?.detail ||
            err?.response?.data?.error?.error_user_msg ||
            err?.message ||
            'Lỗi không xác định khi gọi API nền tảng';
          results.push({
            platform,
            status: 'FAILED',
            error: String(msg).slice(0, 400),
          });
        }
      }
    }

    const successCount = results.filter((r) => r.status === 'SUCCESS').length;
    if (successCount === results.length && results.length > 0) {
      post.status = 'PUBLISHED';
      post.publishedAt = new Date();
    } else if (successCount > 0) {
      post.status = 'PARTIAL';
      post.publishedAt = new Date();
    } else {
      post.status = 'FAILED';
    }

    post.results = results;
    await post.save();
    return post;
  }

  // ==================== 1. FACEBOOK PAGE (Meta Graph API v21.0) ====================
  private async publishToFacebook(
    post: ISocialPost,
    channels: StoredChannelSecrets,
  ): Promise<ISocialPublishResult> {
    const fb = channels.facebook;
    if (!fb?.pageId || !fb?.pageAccessTokenEnc) {
      return {
        platform: 'FACEBOOK',
        status: 'FAILED',
        error: 'Chưa cấu hình Facebook Page ID hoặc Page Access Token trong tab Kết nối.',
      };
    }

    const token = decryptSecret(fb.pageAccessTokenEnc);
    const pageId = fb.pageId;
    const format = post.postFormat || post.mediaType;
    const allMedia =
      Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
        ? post.mediaUrls
        : post.mediaUrl
        ? [post.mediaUrl]
        : [];

    // 1a. Facebook Multi-Photo Carousel / Album (2-10 ảnh)
    if (format === 'CAROUSEL' && allMedia.length >= 2) {
      const photoIds: string[] = [];
      for (const imgUrl of allMedia.slice(0, 10)) {
        const up = await axios.post(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/photos`,
          { url: imgUrl, published: false, access_token: token },
          { timeout: 30000 },
        );
        if (up.data?.id) photoIds.push(String(up.data.id));
      }
      if (photoIds.length === 0) {
        throw new Error('Không tải được ảnh lên Facebook Album.');
      }
      const feedRes = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`,
        {
          message: post.caption,
          attached_media: photoIds.map((pid) => ({ media_fbid: pid })),
          access_token: token,
        },
        { timeout: 30000 },
      );
      const id = feedRes.data?.id;
      return {
        platform: 'FACEBOOK',
        status: 'SUCCESS',
        postId: id,
        postUrl: id ? `https://www.facebook.com/${id}` : undefined,
        publishedAt: new Date(),
      };
    }

    // 1b. Facebook Page Photo Story (Tin 24h)
    if (format === 'STORY' && post.mediaType === 'IMAGE' && allMedia[0]) {
      const up = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/photos`,
        { url: allMedia[0], published: false, access_token: token },
        { timeout: 30000 },
      );
      const photoId = up.data?.id;
      if (!photoId) throw new Error('Không thể tạo ảnh cho Facebook Story.');
      const storyRes = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/photo_stories`,
        { photo_id: photoId, access_token: token },
        { timeout: 30000 },
      );
      const id = storyRes.data?.post_id || storyRes.data?.id || photoId;
      return {
        platform: 'FACEBOOK',
        status: 'SUCCESS',
        postId: id,
        postUrl: `https://www.facebook.com/${pageId}`,
        publishedAt: new Date(),
      };
    }

    // 1c. Facebook Link Post (Chia sẻ liên kết có thẻ preview)
    if (format === 'LINK' && post.linkUrl) {
      const resp = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`,
        {
          message: post.caption,
          link: post.linkUrl,
          access_token: token,
        },
        { timeout: 20000 },
      );
      const id = resp.data?.id;
      return {
        platform: 'FACEBOOK',
        status: 'SUCCESS',
        postId: id,
        postUrl: id ? `https://www.facebook.com/${id}` : undefined,
        publishedAt: new Date(),
      };
    }

    if (post.mediaType === 'VIDEO' && post.mediaUrl) {
      const resp = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/videos`,
        {
          file_url: post.mediaUrl,
          title: post.title,
          description: post.caption,
          access_token: token,
        },
        { timeout: 60000 },
      );
      const id = resp.data?.id;
      return {
        platform: 'FACEBOOK',
        status: 'SUCCESS',
        postId: id,
        postUrl: id ? `https://www.facebook.com/${pageId}/videos/${id}` : undefined,
        publishedAt: new Date(),
      };
    }

    if (post.mediaType === 'IMAGE' && post.mediaUrl) {
      const resp = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/photos`,
        {
          url: post.mediaUrl,
          caption: post.caption,
          access_token: token,
        },
        { timeout: 30000 },
      );
      const id = resp.data?.post_id || resp.data?.id;
      return {
        platform: 'FACEBOOK',
        status: 'SUCCESS',
        postId: id,
        postUrl: id ? `https://www.facebook.com/${id}` : undefined,
        publishedAt: new Date(),
      };
    }

    const resp = await axios.post(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(pageId)}/feed`,
      {
        message: post.caption,
        access_token: token,
      },
      { timeout: 20000 },
    );
    const id = resp.data?.id;
    return {
      platform: 'FACEBOOK',
      status: 'SUCCESS',
      postId: id,
      postUrl: id ? `https://www.facebook.com/${id}` : undefined,
      publishedAt: new Date(),
    };
  }

  // ==================== 2. INSTAGRAM REELS / PHOTO (Graph API v21.0) ====================
  private async publishToInstagram(
    post: ISocialPost,
    channels: StoredChannelSecrets,
  ): Promise<ISocialPublishResult> {
    const ig = channels.instagram;
    if (!ig?.igUserId || !ig?.accessTokenEnc) {
      return {
        platform: 'INSTAGRAM',
        status: 'FAILED',
        error: 'Chưa cấu hình Instagram Business User ID hoặc Access Token.',
      };
    }
    if (!post.mediaUrl) {
      return {
        platform: 'INSTAGRAM',
        status: 'FAILED',
        error: 'Instagram bắt buộc phải có Video (.mp4) hoặc Hình ảnh.',
      };
    }

    const token = decryptSecret(ig.accessTokenEnc);
    const igUserId = ig.igUserId;
    const allMedia = (
      Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
        ? post.mediaUrls
        : post.mediaUrl
        ? [post.mediaUrl]
        : []
    ).filter((u: any) => typeof u === 'string' && u.startsWith('http'));

    let creationId: string | undefined;

    // Nhánh 1: Instagram Carousel (2–10 ảnh)
    if (post.mediaType === 'IMAGE' && allMedia.length >= 2) {
      const childIds: string[] = [];
      for (const imgUrl of allMedia.slice(0, 10)) {
        const childRes = await axios.post(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media`,
          {
            image_url: imgUrl,
            is_carousel_item: true,
            access_token: token,
          },
          { timeout: 30000 },
        );
        if (childRes.data?.id) childIds.push(childRes.data.id);
      }
      if (childIds.length < 2) {
        throw new Error('Không tạo đủ ảnh con cho Instagram Carousel.');
      }
      const carouselRes = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media`,
        {
          media_type: 'CAROUSEL',
          children: childIds.join(','),
          caption: post.caption,
          access_token: token,
        },
        { timeout: 30000 },
      );
      creationId = carouselRes.data?.id;
    } else {
      // Nhánh 2: Ảnh đơn hoặc Video/Reels
      const createPayload: Record<string, any> =
        post.mediaType === 'VIDEO'
          ? {
              media_type: 'REELS',
              video_url: post.mediaUrl,
              caption: post.caption,
              share_to_feed: true,
              access_token: token,
            }
          : {
              image_url: post.mediaUrl,
              caption: post.caption,
              access_token: token,
            };

      const createRes = await axios.post(
        `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media`,
        createPayload,
        { timeout: 30000 },
      );
      creationId = createRes.data?.id;
    }

    if (!creationId) {
      throw new Error('Instagram không trả về creation_id.');
    }

    // Bước 2: Với Video/Reels, poll trạng thái xử lý tối đa 120s (24 x 5s)
    if (post.mediaType === 'VIDEO') {
      let isFinished = false;
      let lastCode = '';
      for (let attempt = 0; attempt < 24; attempt++) {
        await new Promise((r) => setTimeout(r, 5000));
        const statusRes = await axios.get(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(creationId)}`,
          {
            params: { fields: 'status_code,status', access_token: token },
            timeout: 15000,
          },
        );
        lastCode = String(statusRes.data?.status_code || '');
        if (lastCode === 'FINISHED') {
          isFinished = true;
          break;
        }
        if (lastCode === 'ERROR' || lastCode === 'EXPIRED') {
          throw new Error(
            `Instagram từ chối xử lý video (${lastCode}). Kiểm tra định dạng MP4 H.264/AAC hoặc tỷ lệ khung hình.`,
          );
        }
      }
      if (!isFinished) {
        throw new Error(
          `Instagram vẫn đang xử lý video sau 120s (trạng thái: ${lastCode || 'IN_PROGRESS'}). Hãy bấm "Thử lại" sau ít phút.`,
        );
      }
    }

    // Bước 3: Publish Container (retry tối đa 3 lần nếu Meta vừa FINISHED nhưng chưa đồng bộ kịp)
    let pubRes: any;
    for (let pubAttempt = 0; pubAttempt < 3; pubAttempt++) {
      try {
        pubRes = await axios.post(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media_publish`,
          { creation_id: creationId, access_token: token },
          { timeout: 30000 },
        );
        break;
      } catch (err: any) {
        const metaMsg = String(err?.response?.data?.error?.message || err?.message || '');
        const isTransientNotReady =
          metaMsg.toLowerCase().includes('media id is not available') ||
          metaMsg.toLowerCase().includes('not ready');
        if (isTransientNotReady && pubAttempt < 2) {
          await new Promise((r) => setTimeout(r, 4000));
          continue;
        }
        throw err;
      }
    }
    const mediaId = pubRes.data?.id;
    return {
      platform: 'INSTAGRAM',
      status: 'SUCCESS',
      postId: mediaId,
      postUrl: ig.username ? `https://www.instagram.com/${ig.username.replace(/^@/, '')}/` : undefined,
      publishedAt: new Date(),
    };
  }

  // ==================== 3. X / TWITTER (OAuth 1.0a + X API v2) ====================
  private buildOAuth1Header(
    method: string,
    url: string,
    consumerKey: string,
    consumerSecret: string,
    token: string,
    tokenSecret: string,
  ): string {
    const pct = (str: string) =>
      encodeURIComponent(str).replace(
        /[!'()*]/g,
        (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase(),
      );

    const oauthParams: Record<string, string> = {
      oauth_consumer_key: consumerKey,
      oauth_nonce: crypto.randomBytes(16).toString('hex'),
      oauth_signature_method: 'HMAC-SHA1',
      oauth_timestamp: Math.floor(Date.now() / 1000).toString(),
      oauth_token: token,
      oauth_version: '1.0',
    };

    const paramString = Object.keys(oauthParams)
      .sort()
      .map((k) => `${pct(k)}=${pct(oauthParams[k])}`)
      .join('&');

    const baseString = [method.toUpperCase(), pct(url), pct(paramString)].join('&');
    const signingKey = `${pct(consumerSecret)}&${pct(tokenSecret)}`;
    const signature = crypto
      .createHmac('sha1', signingKey)
      .update(baseString)
      .digest('base64');

    oauthParams.oauth_signature = signature;
    const header = Object.keys(oauthParams)
      .sort()
      .map((k) => `${pct(k)}="${pct(oauthParams[k])}"`)
      .join(', ');
    return `OAuth ${header}`;
  }

  private async refreshXOAuth2Token(
    channels: StoredChannelSecrets,
    accountDoc?: ISocialAccount,
  ): Promise<string | null> {
    const x = channels.x;
    if (!x?.clientId || !x?.clientSecretEnc || !x?.oauth2RefreshTokenEnc) {
      return null;
    }

    const clientSecret = decryptSecret(x.clientSecretEnc);
    const refreshToken = decryptSecret(x.oauth2RefreshTokenEnc);
    const basicAuth = Buffer.from(`${x.clientId}:${clientSecret}`).toString('base64');

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: x.clientId,
    });

    const res = await axios.post('https://api.x.com/2/oauth2/token', body.toString(), {
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 20000,
    });

    const newAccessToken = res.data?.access_token;
    const newRefreshToken = res.data?.refresh_token;
    if (!newAccessToken) return null;

    if (accountDoc) {
      const currentCreds = this.decodeAccountCredentials(accountDoc);
      currentCreds.oauth2AccessToken = newAccessToken;
      if (newRefreshToken) currentCreds.oauth2RefreshToken = newRefreshToken;
      accountDoc.credentialsEnc = encryptSecret(JSON.stringify(currentCreds));
      await accountDoc.save();
    } else {
      const updated: StoredChannelSecrets = {
        ...channels,
        x: {
          ...channels.x,
          oauth2AccessTokenEnc: encryptSecret(newAccessToken),
          ...(newRefreshToken
            ? { oauth2RefreshTokenEnc: encryptSecret(newRefreshToken) }
            : {}),
        },
      };
      await this.settingModel.findOneAndUpdate(
        { key: CHANNELS_SETTING_KEY },
        { $set: { value: updated } },
      );
    }

    return newAccessToken;
  }

  private async publishToX(
    post: ISocialPost,
    channels: StoredChannelSecrets,
    accountDoc?: ISocialAccount,
  ): Promise<ISocialPublishResult> {
    const x = channels.x;
    const tweetUrl = 'https://api.x.com/2/tweets';
    const text = post.caption.length > 280 ? `${post.caption.slice(0, 277)}...` : post.caption;
    const handle = x?.handle ? x.handle.replace(/^@/, '') : 'i';

    // Ưu tiên chuẩn mới OAuth 2.0 User Context (có tự động refresh khi hết hạn 2h)
    if (x?.oauth2AccessTokenEnc) {
      let accessToken = decryptSecret(x.oauth2AccessTokenEnc);
      try {
        const resp = await axios.post(
          tweetUrl,
          { text },
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            timeout: 20000,
          },
        );
        const tweetId = resp.data?.data?.id;
        return {
          platform: 'X',
          status: 'SUCCESS',
          postId: tweetId,
          postUrl: tweetId ? `https://x.com/${handle}/status/${tweetId}` : undefined,
          publishedAt: new Date(),
        };
      } catch (err: any) {
        if (err?.response?.status === 401 && x.oauth2RefreshTokenEnc) {
          const refreshed = await this.refreshXOAuth2Token(channels, accountDoc);
          if (refreshed) {
            accessToken = refreshed;
            const retryResp = await axios.post(
              tweetUrl,
              { text },
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                  'Content-Type': 'application/json',
                },
                timeout: 20000,
              },
            );
            const tweetId = retryResp.data?.data?.id;
            return {
              platform: 'X',
              status: 'SUCCESS',
              postId: tweetId,
              postUrl: tweetId ? `https://x.com/${handle}/status/${tweetId}` : undefined,
              publishedAt: new Date(),
            };
          }
        }
        throw err;
      }
    }

    // Fallback OAuth 1.0a (nếu admin nhập 4 khóa OAuth 1.0a)
    if (
      !x?.apiKeyEnc ||
      !x?.apiSecretEnc ||
      !x?.accessTokenEnc ||
      !x?.accessTokenSecretEnc
    ) {
      return {
        platform: 'X',
        status: 'FAILED',
        error: 'Chưa cấu hình OAuth 2.0 (Client ID, Client Secret, Access Token, Refresh Token) cho X.',
      };
    }

    const apiKey = decryptSecret(x.apiKeyEnc);
    const apiSecret = decryptSecret(x.apiSecretEnc);
    const accessToken = decryptSecret(x.accessTokenEnc);
    const accessTokenSecret = decryptSecret(x.accessTokenSecretEnc);

    const authHeader = this.buildOAuth1Header(
      'POST',
      tweetUrl,
      apiKey,
      apiSecret,
      accessToken,
      accessTokenSecret,
    );

    const resp = await axios.post(
      tweetUrl,
      { text },
      {
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      },
    );

    const tweetId = resp.data?.data?.id;
    return {
      platform: 'X',
      status: 'SUCCESS',
      postId: tweetId,
      postUrl: tweetId ? `https://x.com/${handle}/status/${tweetId}` : undefined,
      publishedAt: new Date(),
    };
  }

  // ==================== 4. TIKTOK CONTENT POSTING API v2 (Inbox Draft FILE_UPLOAD) ====================
  private async publishToTikTok(
    post: ISocialPost,
    channels: StoredChannelSecrets,
  ): Promise<ISocialPublishResult> {
    const tt = channels.tiktok;
    if (!tt?.accessTokenEnc) {
      return {
        platform: 'TIKTOK',
        status: 'FAILED',
        error: 'Chưa cấu hình TikTok Access Token (Content Posting API).',
      };
    }
    const token = decryptSecret(tt.accessTokenEnc);

    // Hỗ trợ đăng Ảnh / Carousel (Photo Mode) lên TikTok qua Content Posting API v2
    if (post.mediaType === 'IMAGE') {
      // Đổi URL Cloudinary sang proxy domain chính chủ (https://www.leorankgg.vn/media/...)
      // để vượt qua kiểm tra URL ownership verification của TikTok PULL_FROM_URL
      const rawPhotoImages = (
        Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
          ? post.mediaUrls
          : post.mediaUrl
          ? [post.mediaUrl]
          : []
      )
        .filter((u: any) => typeof u === 'string' && u.startsWith('http'))
        .slice(0, 35);

      const photoImages = rawPhotoImages.map((u: string) =>
        u
          .replace('/image/upload/', '/image/upload/f_jpg,q_auto/')
          .replace(
            /^https?:\/\/res\.cloudinary\.com\/dgepbbgpb\//i,
            'https://www.leorankgg.vn/media/',
          ),
      );

      if (photoImages.length === 0) {
        return {
          platform: 'TIKTOK',
          status: 'FAILED',
          error: 'Bài ảnh TikTok cần ít nhất 1 đường dẫn ảnh hợp lệ.',
        };
      }

      const photoInitResp = await axios.post(
        'https://open.tiktokapis.com/v2/post/publish/content/init/',
        {
          post_info: {
            title: (post.title || '').slice(0, 90),
            description: (post.caption || '').slice(0, 4000),
          },
          source_info: {
            source: 'PULL_FROM_URL',
            photo_cover_index: 0,
            photo_images: photoImages,
          },
          post_mode: 'MEDIA_UPLOAD',
          media_type: 'PHOTO',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
          },
          timeout: 30000,
        },
      );

      const photoPublishId = photoInitResp.data?.data?.publish_id;
      if (!photoPublishId) {
        throw new Error(
          photoInitResp.data?.error?.message ||
            'TikTok từ chối khởi tạo bài đăng Ảnh/Carousel.',
        );
      }

      return {
        platform: 'TIKTOK',
        status: 'SUCCESS',
        postId: String(photoPublishId),
        publishedAt: new Date(),
      };
    }

    if (post.mediaType !== 'VIDEO' || !post.mediaUrl) {
      return {
        platform: 'TIKTOK',
        status: 'FAILED',
        error: 'TikTok yêu cầu tệp Video (.mp4) hoặc Ảnh/Carousel đã tải lên Cloudinary.',
      };
    }

    // Bước 1: Tải file .mp4 từ Cloudinary về buffer (tránh lỗi PULL_FROM_URL URL ownership của TikTok)
    const videoRes = await axios.get<ArrayBuffer>(post.mediaUrl, {
      responseType: 'arraybuffer',
      timeout: 60000,
      maxContentLength: 85 * 1024 * 1024,
    });
    const videoBuf = Buffer.from(videoRes.data);
    const videoSize = videoBuf.length;
    if (!videoSize) {
      throw new Error('Không tải được dữ liệu video từ Cloudinary.');
    }

    // TikTok FILE_UPLOAD: file <= 64MB gửi 1 chunk duy nhất; > 64MB chia chunk 10MB
    const MAX_SINGLE_CHUNK = 64 * 1024 * 1024;
    const chunkSize = videoSize <= MAX_SINGLE_CHUNK ? videoSize : 10 * 1024 * 1024;
    const totalChunkCount =
      videoSize <= MAX_SINGLE_CHUNK ? 1 : Math.floor(videoSize / chunkSize);

    // Bước 2: Khởi tạo phiên FILE_UPLOAD tới Inbox Drafts
    const initResp = await axios.post(
      'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/',
      {
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: videoSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json; charset=UTF-8',
        },
        timeout: 30000,
      },
    );

    const publishId = initResp.data?.data?.publish_id;
    const uploadUrl = initResp.data?.data?.upload_url;
    if (!uploadUrl) {
      throw new Error(
        initResp.data?.error?.message || 'TikTok không trả về upload_url cho FILE_UPLOAD.',
      );
    }

    // Bước 3: PUT từng chunk nhị phân trực tiếp lên máy chủ TikTok
    for (let i = 0; i < totalChunkCount; i += 1) {
      const start = i * chunkSize;
      const endExclusive = i === totalChunkCount - 1 ? videoSize : start + chunkSize;
      const chunk = videoBuf.subarray(start, endExclusive);
      await axios.put(uploadUrl, chunk, {
        headers: {
          'Content-Type': 'video/mp4',
          'Content-Length': chunk.length,
          'Content-Range': `bytes ${start}-${endExclusive - 1}/${videoSize}`,
        },
        maxBodyLength: Infinity,
        maxContentLength: Infinity,
        timeout: 90000,
      });
    }

    return {
      platform: 'TIKTOK',
      status: 'SUCCESS',
      postId: publishId,
      postUrl: tt.handle
        ? `https://www.tiktok.com/@${tt.handle.replace(/^@/, '')}`
        : 'https://www.tiktok.com/',
      publishedAt: new Date(),
    };
  }

  // ==================== 5. THREADS (Meta Threads Graph API v1.0) ====================
  private async publishToThreads(
    post: ISocialPost,
    channels: StoredChannelSecrets,
  ): Promise<ISocialPublishResult> {
    const th = channels.threads;
    if (!th?.threadsUserId || !th?.accessTokenEnc) {
      return {
        platform: 'THREADS',
        status: 'FAILED',
        error: 'Chưa cấu hình Threads User ID hoặc Threads Access Token.',
      };
    }

    const token = decryptSecret(th.accessTokenEnc);
    const userId = th.threadsUserId;
    const text = post.caption.length > 500 ? `${post.caption.slice(0, 497)}...` : post.caption;
    const allMedia = (
      Array.isArray(post.mediaUrls) && post.mediaUrls.length > 0
        ? post.mediaUrls
        : post.mediaUrl
        ? [post.mediaUrl]
        : []
    ).filter((u: any) => typeof u === 'string' && u.startsWith('http'));

    let creationId: string | undefined;

    // Nhánh 1: Threads Carousel (2–20 ảnh)
    if (post.mediaType === 'IMAGE' && allMedia.length >= 2) {
      const childIds: string[] = [];
      for (const imgUrl of allMedia.slice(0, 20)) {
        const childRes = await axios.post(
          `https://graph.threads.net/v1.0/${encodeURIComponent(userId)}/threads`,
          new URLSearchParams({
            media_type: 'IMAGE',
            image_url: imgUrl,
            is_carousel_item: 'true',
            access_token: token,
          }).toString(),
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 30000,
          },
        );
        if (childRes.data?.id) childIds.push(childRes.data.id);
      }
      if (childIds.length < 2) {
        throw new Error('Không tạo đủ ảnh con cho Threads Carousel.');
      }
      const carouselRes = await axios.post(
        `https://graph.threads.net/v1.0/${encodeURIComponent(userId)}/threads`,
        new URLSearchParams({
          media_type: 'CAROUSEL',
          children: childIds.join(','),
          text,
          access_token: token,
        }).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 30000,
        },
      );
      creationId = carouselRes.data?.id;
    } else {
      // Nhánh 2: Threads Ảnh đơn / Video / Text
      const createParams: Record<string, string> = {
        text,
        access_token: token,
      };
      if (post.mediaType === 'VIDEO' && post.mediaUrl) {
        createParams.media_type = 'VIDEO';
        createParams.video_url = post.mediaUrl;
      } else if (post.mediaType === 'IMAGE' && post.mediaUrl) {
        createParams.media_type = 'IMAGE';
        createParams.image_url = post.mediaUrl;
      } else {
        createParams.media_type = 'TEXT';
      }

      const createRes = await axios.post(
        `https://graph.threads.net/v1.0/${encodeURIComponent(userId)}/threads`,
        new URLSearchParams(createParams).toString(),
        {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          timeout: 30000,
        },
      );
      creationId = createRes.data?.id;
    }

    if (!creationId) {
      throw new Error('Threads API không trả về creation_id.');
    }

    // Bước 2: Với Video, poll trạng thái xử lý tối đa 120s (24 x 5s) trước khi publish
    if (post.mediaType === 'VIDEO' && post.mediaUrl) {
      let isFinished = false;
      let lastStatus = '';
      for (let attempt = 0; attempt < 24; attempt++) {
        await new Promise((r) => setTimeout(r, 5000));
        const stRes = await axios.get(
          `https://graph.threads.net/v1.0/${encodeURIComponent(creationId)}`,
          {
            params: { fields: 'status,error_message', access_token: token },
            timeout: 15000,
          },
        );
        lastStatus = String(stRes.data?.status || '');
        if (lastStatus === 'FINISHED') {
          isFinished = true;
          break;
        }
        if (lastStatus === 'ERROR' || lastStatus === 'EXPIRED') {
          throw new Error(
            stRes.data?.error_message || `Threads từ chối xử lý video (${lastStatus}).`,
          );
        }
      }
      if (!isFinished) {
        throw new Error(
          `Threads vẫn đang xử lý video sau 120s (trạng thái: ${lastStatus || 'IN_PROGRESS'}). Hãy bấm "Thử lại" sau ít phút.`,
        );
      }
    }

    // Bước 3: Publish Container (retry tối đa 3 lần nếu Threads vừa FINISHED nhưng chưa đồng bộ kịp)
    let pubRes: any;
    for (let pubAttempt = 0; pubAttempt < 3; pubAttempt++) {
      try {
        pubRes = await axios.post(
          `https://graph.threads.net/v1.0/${encodeURIComponent(userId)}/threads_publish`,
          new URLSearchParams({
            creation_id: creationId,
            access_token: token,
          }).toString(),
          {
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            timeout: 30000,
          },
        );
        break;
      } catch (err: any) {
        const thMsg = String(err?.response?.data?.error?.message || err?.message || '');
        const isTransientNotFound =
          thMsg.toLowerCase().includes('requested resource does not exist') ||
          thMsg.toLowerCase().includes('not ready');
        if (isTransientNotFound && pubAttempt < 2) {
          await new Promise((r) => setTimeout(r, 4000));
          continue;
        }
        throw err;
      }
    }

    const threadId = pubRes.data?.id;
    const uname = th.username ? th.username.replace(/^@/, '') : '';
    return {
      platform: 'THREADS',
      status: 'SUCCESS',
      postId: threadId,
      postUrl: uname ? `https://www.threads.net/@${uname}` : 'https://www.threads.net/',
      publishedAt: new Date(),
    };
  }

  private normalizeYouTubeOptions(raw: any) {
    if (!raw || typeof raw !== 'object') return undefined;
    const rawPrivacy = String(raw.privacyStatus || 'public').toLowerCase();
    const privacyStatus = (['public', 'unlisted', 'private'].includes(rawPrivacy)
      ? rawPrivacy
      : 'public') as 'public' | 'unlisted' | 'private';
    const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 100) : undefined;
    const tags = Array.isArray(raw.tags)
      ? raw.tags
          .map((t: any) => String(t || '').trim())
          .filter(Boolean)
          .slice(0, 30)
      : typeof raw.tags === 'string'
      ? raw.tags
          .split(',')
          .map((t: string) => t.trim())
          .filter(Boolean)
          .slice(0, 30)
      : [];
    const thumbnailUrl =
      typeof raw.thumbnailUrl === 'string' && raw.thumbnailUrl.trim().startsWith('http')
        ? raw.thumbnailUrl.trim()
        : undefined;
    const madeForKids = Boolean(raw.madeForKids);
    return {
      ...(title ? { title } : {}),
      privacyStatus,
      tags,
      ...(thumbnailUrl ? { thumbnailUrl } : {}),
      madeForKids,
    };
  }

  // ==================== 5B. YOUTUBE DATA API v3 (Resumable Video & Shorts Upload) ====================
  private async publishToYouTube(
    post: ISocialPost,
    channels: StoredChannelSecrets,
  ): Promise<ISocialPublishResult> {
    const yt = channels.youtube;
    if (!yt?.accessTokenEnc) {
      return {
        platform: 'YOUTUBE',
        status: 'FAILED',
        error: 'Chưa cấu hình hoặc chưa kết nối kênh YouTube OAuth.',
      };
    }

    if (post.mediaType !== 'VIDEO' || !post.mediaUrl || !post.mediaUrl.startsWith('http')) {
      return {
        platform: 'YOUTUBE',
        status: 'FAILED',
        error: 'YouTube chỉ hỗ trợ đăng tải Video hoặc YouTube Shorts (cần URL video hợp lệ).',
      };
    }

    const token = decryptSecret(yt.accessTokenEnc);
    const opts = post.youtubeOptions || {};
    const videoTitle = (opts.title || post.title || post.caption || 'LeoRank Video')
      .trim()
      .slice(0, 100);
    const videoDescription = (post.caption || '').trim().slice(0, 5000);
    const privacyStatus = opts.privacyStatus || 'public';
    const tags = Array.isArray(opts.tags) ? opts.tags.filter(Boolean).slice(0, 30) : [];
    const madeForKids = Boolean(opts.madeForKids);

    try {
      const dlRes = await axios.get(post.mediaUrl, {
        responseType: 'arraybuffer',
        timeout: 180000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      const videoBuffer = Buffer.from(dlRes.data);
      const rawContentType = String(dlRes.headers?.['content-type'] || 'video/mp4').split(';')[0].trim();
      const contentType = rawContentType.startsWith('video/') ? rawContentType : 'video/mp4';

      const initRes = await axios.post(
        'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
        {
          snippet: {
            title: videoTitle,
            description: videoDescription,
            ...(tags.length > 0 ? { tags } : {}),
            categoryId: '20', // Gaming
          },
          status: {
            privacyStatus,
            selfDeclaredMadeForKids: madeForKids,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Length': String(videoBuffer.length),
            'X-Upload-Content-Type': contentType,
          },
          timeout: 30000,
        },
      );

      const uploadUrl = String(initRes.headers?.location || '').trim();
      if (!uploadUrl) {
        return {
          platform: 'YOUTUBE',
          status: 'FAILED',
          error: 'YouTube API không trả về đường dẫn upload (Location header).',
        };
      }

      const uploadRes = await axios.put(uploadUrl, videoBuffer, {
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(videoBuffer.length),
        },
        timeout: 300000,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });

      const videoId = String(uploadRes.data?.id || '').trim();
      if (!videoId) {
        return {
          platform: 'YOUTUBE',
          status: 'FAILED',
          error: 'Upload video lên YouTube hoàn tất nhưng không nhận được Video ID.',
        };
      }

      let thumbWarning = '';
      if (opts.thumbnailUrl && opts.thumbnailUrl.startsWith('http')) {
        try {
          const thumbDl = await axios.get(opts.thumbnailUrl, {
            responseType: 'arraybuffer',
            timeout: 30000,
            maxContentLength: 5 * 1024 * 1024,
          });
          const thumbBuf = Buffer.from(thumbDl.data);
          const thumbMime = String(thumbDl.headers?.['content-type'] || 'image/jpeg')
            .split(';')[0]
            .trim();
          await axios.post(
            `https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}`,
            thumbBuf,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': thumbMime.startsWith('image/') ? thumbMime : 'image/jpeg',
                'Content-Length': String(thumbBuf.length),
              },
              timeout: 30000,
            },
          );
        } catch (thumbErr: any) {
          const reason =
            thumbErr?.response?.data?.error?.message || thumbErr?.message || 'Unknown';
          this.logger.warn(
            `[YouTube Thumbnail] Video ${videoId} uploaded OK, thumbnail skipped: ${reason}`,
          );
          thumbWarning = ` (Lưu ý: ảnh bìa chưa gắn được — ${String(reason).slice(0, 120)})`;
        }
      }

      return {
        platform: 'YOUTUBE',
        status: 'SUCCESS',
        postId: videoId,
        postUrl: `https://www.youtube.com/watch?v=${videoId}`,
        ...(thumbWarning ? { error: thumbWarning.trim() } : {}),
        publishedAt: new Date(),
      };
    } catch (err: any) {
      const apiReason = String(
        err?.response?.data?.error?.errors?.[0]?.reason ||
          err?.response?.data?.error?.status ||
          '',
      );
      const rawMsg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.error_description ||
        err?.message ||
        'Lỗi không xác định khi tải video lên YouTube.';
      let friendlyMsg = rawMsg;
      if (apiReason === 'quotaExceeded' || apiReason === 'uploadLimitExceeded') {
        friendlyMsg =
          'Kênh/Dự án YouTube đã chạm giới hạn tải lên trong ngày (100 video/ngày). Vui lòng thử lại vào ngày hôm sau.';
      } else if (err?.response?.status === 401 || apiReason === 'authError') {
        friendlyMsg =
          'Phiên kết nối YouTube đã hết hạn hoặc bị thu hồi quyền. Vui lòng kết nối lại kênh YouTube ở tab Kênh Kết Nối.';
      }
      return {
        platform: 'YOUTUBE',
        status: 'FAILED',
        error: String(friendlyMsg).slice(0, 400),
      };
    }
  }

  // ==================== 6. AI & SMART CONTENT GENERATOR (MULTI-GAME) ====================
  async generateMarketingScript(input: {
    topic?: string;
    gameId?: string;
    gameName?: string;
    gameShortName?: string;
    goal?: string;
    tone?: string;
    modelId?: string;
    useAi?: boolean;
  }) {
    const rawTopic = String(input?.topic || '').trim().slice(0, 300);
    const gameId = String(input?.gameId || 'all').trim().toLowerCase();
    const gameName = String(input?.gameName || 'Đa tựa game Esports').trim();
    const gameShort = String(input?.gameShortName || gameName || 'Đa tựa game').trim();
    const isAllGames = !gameId || gameId === 'all' || gameShort.toLowerCase() === 'chung';
    const goal = String(input?.goal || 'BRAND').trim().toUpperCase();
    const tone = String(input?.tone || 'EPIC').trim().toUpperCase();
    const ctx = { topic: rawTopic, gameId, gameName, gameShort, isAllGames, goal, tone };

    let aiAttempts: { label: string; ok: boolean; error?: string }[] = [];
    if (input?.useAi !== false) {
      try {
        const aiResult = await this.aiService.generateText({
          userPrompt: this.buildScriptUserPrompt(ctx),
          modelId: input?.modelId || null,
          focusGameId: isAllGames ? undefined : gameId,
        });
        if (aiResult) {
          aiAttempts = aiResult.attempts;
          const parsed = this.parseAiScript(aiResult.text, ctx);
          if (parsed) {
            return {
              success: true,
              mode: 'AI' as const,
              model: {
                id: aiResult.modelDocId,
                label: aiResult.label,
                provider: aiResult.provider,
                modelId: aiResult.modelId,
                latencyMs: aiResult.latencyMs,
              },
              attempts: aiAttempts,
              ...parsed,
            };
          }
          aiAttempts.push({ label: aiResult.label, ok: false, error: 'AI trả về JSON không hợp lệ' });
        }
      } catch (err: any) {
        this.logger.warn(`AI script generation fallback to Smart Generator: ${err?.message || err}`);
      }
    }

    return {
      success: true,
      mode: 'SMART_GENERATOR' as const,
      model: null,
      attempts: aiAttempts,
      ...this.generateScriptWithSmartEngine(ctx),
    };
  }

  private buildScriptUserPrompt(ctx: {
    topic: string;
    gameId: string;
    gameName: string;
    gameShort: string;
    isAllGames: boolean;
    goal: string;
    tone: string;
  }): string {
    const goalMap: Record<string, string> = {
      BRAND: 'Quảng bá thương hiệu nền tảng LEORANK GG (đa tựa game, uy tín, công nghệ)',
      RANK_BOOST: `Dịch vụ leo rank / cày điểm cho ${ctx.isAllGames ? 'nhiều tựa game Esports' : ctx.gameName}`,
      COACHING: `Dịch vụ Coaching 1-1 qua phòng Voice Discord tự động cho ${ctx.isAllGames ? 'các tựa game Esports' : ctx.gameName}`,
      VIP_PROMO: 'Ưu đãi Hội Viên VIP & chương trình khuyến mãi đặc biệt',
      RECRUIT_BOOSTER: 'Tuyển dụng Booster / Coach Top Rank, giải ngân nhanh',
      TRENDING: 'Nội dung bắt trend ngắn gọn, dễ viral trên TikTok / Reels / Shorts',
    };
    const toneMap: Record<string, string> = {
      EPIC: 'Hào hùng, chuyên nghiệp chuẩn quảng cáo Esports quốc tế',
      DIRECT: 'Trực diện, đánh thẳng nỗi đau và giải pháp rõ ràng',
      URGENT: 'Khẩn trương, tạo động lực hành động ngay',
      FRIENDLY: 'Gần gũi, đồng cảm với game thủ Việt Nam',
    };
    const targetUrl = ctx.goal === 'RECRUIT_BOOSTER'
      ? 'https://www.leorankgg.vn/boosters/apply'
      : ctx.goal === 'VIP_PROMO'
        ? 'https://www.leorankgg.vn/vip'
        : ctx.isAllGames
          ? 'https://www.leorankgg.vn'
          : `https://www.leorankgg.vn/services/${encodeURIComponent(ctx.gameId)}`;

    return [
      'Viết kịch bản video ngắn 9:16 (35 giây, đúng 5 cảnh) và bài đăng mạng xã hội.',
      `Tựa game mục tiêu: ${ctx.isAllGames ? 'Đa tựa game Esports (dựa theo DỮ LIỆU HỆ THỐNG)' : `${ctx.gameName} (${ctx.gameShort})`}`,
      `Mục tiêu chiến dịch: ${goalMap[ctx.goal] || goalMap.BRAND}`,
      `Phong cách: ${toneMap[ctx.tone] || toneMap.EPIC}`,
      ctx.topic
        ? `Chủ đề / Yêu cầu cụ thể từ Admin: "${ctx.topic}"`
        : 'Chủ đề: Tự chọn góc tiếp cận mới mẻ, cuốn hút cho game thủ Việt Nam.',
      `Link CTA: ${targetUrl}`,
      '',
      'Chỉ trả về DUY NHẤT một JSON hợp lệ (không markdown, không giải thích) theo cấu trúc:',
      '{',
      '  "title": "Tiêu đề bài đăng <= 90 ký tự",',
      '  "caption": "Caption tiếng Việt có gạch đầu dòng, kèm link CTA và hashtag ở cuối",',
      '  "hashtags": ["#leorankgg", "#..."],',
      '  "scenes": [',
      '    { "name": "Scene 1 — Hook mở đầu", "headline": "CHỮ IN HOA <= 26 KÝ TỰ", "subline": "DÒNG PHỤ <= 36 KÝ TỰ", "vo": "Lời đọc 10-18 từ" },',
      '    { "name": "Scene 2 — Bước ngoặt", "headline": "...", "subline": "...", "vo": "..." },',
      '    { "name": "Scene 3 — Điểm nổi bật", "headline": "...", "subline": "...", "vo": "..." },',
      '    { "name": "Scene 4 — Công nghệ & Escrow", "headline": "...", "subline": "...", "vo": "..." },',
      '    { "name": "Scene 5 — CTA Thương hiệu", "headline": "LEORANK GG", "subline": "NÂNG TẦM ĐẲNG CẤP XẾP HẠNG", "vo": "..." }',
      '  ]',
      '}',
    ].join('\n');
  }

  /** Đọc JSON từ phản hồi AI (chịu được markdown fence / chữ thừa trước-sau). */
  private parseAiScript(
    rawText: string,
    ctx: { gameShort: string },
  ) {
    if (!rawText) return null;
    let parsed: any = null;
    const cleaned = rawText.replace(/```(?:json)?/gi, '').trim();
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const first = cleaned.indexOf('{');
      const last = cleaned.lastIndexOf('}');
      if (first >= 0 && last > first) {
        try {
          parsed = JSON.parse(cleaned.slice(first, last + 1));
        } catch {
          parsed = null;
        }
      }
    }
    if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length < 5) return null;

    const timings = [
      { id: 1, start: 0, end: 5, fallbackName: 'Scene 1 — Hook mở đầu' },
      { id: 2, start: 5, end: 12, fallbackName: 'Scene 2 — Bước ngoặt' },
      { id: 3, start: 12, end: 21, fallbackName: 'Scene 3 — Điểm nổi bật' },
      { id: 4, start: 21, end: 29, fallbackName: 'Scene 4 — Công nghệ & Escrow' },
      { id: 5, start: 29, end: 35, fallbackName: 'Scene 5 — CTA Thương hiệu' },
    ];
    const scenes = timings.map((t, idx) => {
      const s = parsed.scenes[idx] || {};
      return {
        id: t.id,
        name: String(s.name || t.fallbackName).slice(0, 60),
        start: t.start,
        end: t.end,
        headline: String(s.headline || 'LEORANK GG').toUpperCase().slice(0, 40),
        subline: String(s.subline || 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG').toUpperCase().slice(0, 56),
        vo: String(s.vo || '').slice(0, 220),
      };
    });
    const hashtags = Array.isArray(parsed.hashtags)
      ? parsed.hashtags.map((h: any) => String(h).trim()).filter(Boolean).slice(0, 8)
      : ['#leorankgg', '#esports'];
    return {
      title: String(parsed.title || `LEORANK GG — ${ctx.gameShort}`).slice(0, 120),
      caption: String(parsed.caption || '').trim(),
      hashtags,
      scenes,
    };
  }

  private generateScriptWithSmartEngine(ctx: {
    topic: string;
    gameId: string;
    gameName: string;
    gameShort: string;
    isAllGames: boolean;
    goal: string;
    tone: string;
  }) {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const gameLabel = ctx.isAllGames ? 'ĐA TỰA GAME' : ctx.gameShort.toUpperCase();
    const gameDisplay = ctx.isAllGames ? 'nhiều tựa game Esports' : ctx.gameName;
    const gameSlugTag = ctx.isAllGames
      ? '#esports'
      : `#${ctx.gameId.replace(/[^a-z0-9]/gi, '').toLowerCase()}`;
    const targetUrl = ctx.isAllGames
      ? 'https://www.leorankgg.vn'
      : `https://www.leorankgg.vn/services/${encodeURIComponent(ctx.gameId)}`;

    const topicPrefix = ctx.topic ? `${ctx.topic} — ` : '';

    if (ctx.goal === 'COACHING') {
      const s1 = pick([
        {
          headline: `KẸT RANK ${gameLabel}?`,
          subline: 'CHƠI NHIỀU VẪN CHƯA LÊN TRÌNH?',
          vo: `Bạn cày ${gameDisplay} hàng trăm trận nhưng vẫn chưa nhìn ra lỗi sai lớn nhất của mình?`,
        },
        {
          headline: 'MUỐN TỰ LEO RANK?',
          subline: `CẦN COACH ${gameLabel} KÈM 1-1`,
          vo: `Đừng tốn thêm hàng chục giờ tự mò mẫm khi bạn có thể học trực tiếp từ cao thủ ${gameDisplay}.`,
        },
        {
          headline: 'THUA LANE LIÊN TỤC?',
          subline: 'TƯ DUY MACRO ĐANG THIẾU GÌ?',
          vo: `Chênh lệch lớn nhất giữa bậc rank thấp và Top Rank ${gameDisplay} nằm ở quyết định trong từng phút.`,
        },
      ]);
      const s2 = pick([
        {
          headline: `COACHING 1-1 ${gameLabel}`,
          subline: 'HỌC TRỰC TIẾP CÙNG TOP RANK',
          vo: `Kết nối ngay với đội ngũ Coach ${gameDisplay} đã kiểm duyệt năng lực trên LEORANK GG!`,
        },
        {
          headline: 'BỨT PHÁ KỸ NĂNG',
          subline: 'LỘ TRÌNH CÁ NHÂN HÓA 1 KÈM 1',
          vo: `Mỗi buổi Coaching 1-1 tại LEORANK GG tập trung xử lý đúng điểm yếu trong lối chơi của riêng bạn.`,
        },
      ]);
      const s3 = pick([
        {
          headline: 'LIVE & VOD REVIEW',
          subline: 'CHỈNH SỬA NGAY TRONG TRẬN ĐẤU',
          vo: `Phân tích trực tiếp tình huống xử lý, đọc bản đồ, chọn vị trí và chiến thuật chuẩn meta ${gameDisplay}.`,
        },
        {
          headline: 'THỰC CHIẾN 100%',
          subline: 'KHÔNG LÝ THUYẾT SUÔNG',
          vo: `Từ giai đoạn đầu trận đến giao tranh quyết định, Coach theo sát và sửa lỗi ngay lập tức.`,
        },
      ]);
      const s4 = pick([
        {
          headline: 'VOICE DISCORD TỰ ĐỘNG',
          subline: 'CHẤM CÔNG MINH BẠCH • ESCROW',
          vo: 'Hệ thống tự mở phòng Voice Discord riêng tư, nhắc lịch tự động và bảo vệ tiền bằng cơ chế Ký quỹ Escrow.',
        },
        {
          headline: 'ĐẶT LỊCH SIÊU NHANH',
          subline: 'BẢO VỆ GIAO DỊCH ESCROW 100%',
          vo: 'Chọn khung giờ linh hoạt, theo dõi tiến độ minh bạch và chỉ thanh toán khi buổi học hoàn tất đúng cam kết.',
        },
      ]);
      const s5 = {
        headline: 'LEORANK GG',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: `Đặt lịch Coaching ${gameDisplay} ngay hôm nay tại leorankgg.vn!`,
      };
      const hashtags = ['#leorankgg', '#coaching', gameSlugTag, '#leorank', '#esportsvietnam'];
      return {
        title: `${topicPrefix}Coaching 1-1 ${ctx.gameShort} cùng Top Rank — LEORANK GG`.slice(0, 110),
        caption: [
          ctx.topic ? `${ctx.topic}` : `Muốn tự tay bứt phá bậc xếp hạng ${gameDisplay} bền vững?`,
          `Đặt lịch Coaching 1-1 cùng Coach chuyên nghiệp tại LEORANK GG:`,
          `- Kèm trực tiếp Live Gameplay hoặc phân tích VOD chuyên sâu`,
          `- Tự động mở phòng Voice Discord riêng tư & nhắc lịch thông minh`,
          `- Bảo vệ quyền lợi bằng cơ chế Ký quỹ Escrow 100%`,
          '',
          `Đặt lịch ngay: ${targetUrl}`,
          '',
          hashtags.join(' '),
        ].join('\n'),
        hashtags,
        scenes: [
          { id: 1, name: 'Scene 1 — Hook mở đầu', start: 0, end: 5, ...s1 },
          { id: 2, name: 'Scene 2 — Giải pháp Coaching', start: 5, end: 12, ...s2 },
          { id: 3, name: 'Scene 3 — Nội dung buổi học', start: 12, end: 21, ...s3 },
          { id: 4, name: 'Scene 4 — Discord & Escrow', start: 21, end: 29, ...s4 },
          { id: 5, name: 'Scene 5 — CTA Thương hiệu', start: 29, end: 35, ...s5 },
        ],
      };
    }

    if (ctx.goal === 'RECRUIT_BOOSTER') {
      const s1 = pick([
        {
          headline: `TOP RANK ${gameLabel}?`,
          subline: 'BIẾN KỸ NĂNG THÀNH THU NHẬP',
          vo: `Bạn đang đứng Top Rank ${gameDisplay} và muốn kiếm thu nhập ổn định từ chính kỹ năng của mình?`,
        },
        {
          headline: 'TUYỂN BOOSTER & COACH',
          subline: 'HỆ SINH THÁI ĐA TỰA GAME',
          vo: `LEORANK GG mở đợt tuyển chọn Booster và Coach chuyên nghiệp cho ${gameDisplay}!`,
        },
      ]);
      const s2 = pick([
        {
          headline: 'ĐƠN HÀNG ĐỀU MỖI NGÀY',
          subline: 'CHỦ ĐỘNG CHỌN KÈO PHÙ HỢP',
          vo: 'Nhận đơn trực tiếp trên sàn công khai hoặc nhận đơn chỉ định từ khách hàng yêu thích hồ sơ của bạn.',
        },
        {
          headline: 'XÂY THƯƠNG HIỆU CÁ NHÂN',
          subline: 'HỒ SƠ BOOSTER CHUYÊN NGHIỆP',
          vo: 'Tự thiết lập bảng giá, khung giờ làm việc và xây dựng uy tín lâu dài ngay trên nền tảng.',
        },
      ]);
      const s3 = pick([
        {
          headline: 'KHÔNG LO BÙNG TIỀN',
          subline: 'KHÁCH NẠP KÝ QUỸ TRƯỚC 100%',
          vo: 'Mọi đơn hàng đều được khóa tiền Escrow sẵn trước khi bạn bắt đầu, loại bỏ hoàn toàn rủi ro quỵt công.',
        },
      ]);
      const s4 = pick([
        {
          headline: 'RÚT TIỀN MINH BẠCH',
          subline: 'APP DESKTOP & DASHBOARD RIÊNG',
          vo: 'Quản lý lịch sử đơn hàng, doanh thu và rút tiền về ngân hàng nhanh chóng ngay trên Dashboard.',
        },
      ]);
      const s5 = {
        headline: 'GIA NHẬP LEORANK GG',
        subline: 'ĐĂNG KÝ NGAY TẠI LEORANKGG.VN',
        vo: 'Ứng tuyển trở thành Booster chính thức ngay hôm nay tại leorankgg.vn/boosters/apply!',
      };
      const hashtags = ['#leorankgg', '#tuyenbooster', '#tuyencoach', gameSlugTag, '#esportsvietnam'];
      return {
        title: `${topicPrefix}Tuyển dụng Booster & Coach ${ctx.gameShort} — LEORANK GG`.slice(0, 110),
        caption: [
          ctx.topic ? `${ctx.topic}` : `Cơ hội biến kỹ năng Top Rank ${gameDisplay} thành nguồn thu nhập bền vững!`,
          `LEORANK GG tuyển dụng Booster & Coach chính thức:`,
          `- Tự chủ thời gian, tự cấu hình bảng giá và tựa game thế mạnh`,
          `- Cơ chế Ký quỹ Escrow khóa tiền trước — hoàn toàn không lo bùng đơn`,
          `- Hỗ trợ đồng thời nhiều tựa game trên cùng một tài khoản`,
          '',
          `Đăng ký ứng tuyển ngay: https://www.leorankgg.vn/boosters/apply`,
          '',
          hashtags.join(' '),
        ].join('\n'),
        hashtags,
        scenes: [
          { id: 1, name: 'Scene 1 — Hook tuyển dụng', start: 0, end: 5, ...s1 },
          { id: 2, name: 'Scene 2 — Quyền lợi sàn', start: 5, end: 12, ...s2 },
          { id: 3, name: 'Scene 3 — Bảo chứng Escrow', start: 12, end: 21, ...s3 },
          { id: 4, name: 'Scene 4 — Công cụ & Rút tiền', start: 21, end: 29, ...s4 },
          { id: 5, name: 'Scene 5 — CTA Ứng tuyển', start: 29, end: 35, ...s5 },
        ],
      };
    }

    if (ctx.goal === 'VIP_PROMO') {
      const s1 = pick([
        {
          headline: 'ĐẶC QUYỀN HỘI VIÊN VIP',
          subline: 'LEO RANK TIẾT KIỆM HƠN MỖI NGÀY',
          vo: ctx.topic
            ? `${ctx.topic}. Nâng cấp trải nghiệm dịch vụ Esports cùng đặc quyền Hội Viên VIP tại LEORANK GG!`
            : 'Bạn thường xuyên đặt dịch vụ leo rank hoặc Coaching? Đừng bỏ lỡ đặc quyền Hội Viên VIP!',
        },
        {
          headline: 'ƯU ĐÃI ĐỘC QUYỀN',
          subline: `ÁP DỤNG TOÀN SÀN ${gameLabel}`,
          vo: 'Giảm chi phí mỗi đơn hàng và được ưu tiên ghép nối với đội ngũ Booster hàng đầu.',
        },
      ]);
      const s2 = {
        headline: 'ƯU TIÊN GHÉP BOOSTER',
        subline: 'XỬ LÝ ĐƠN NHANH CHÓNG',
        vo: 'Đơn hàng của Hội Viên VIP luôn được nổi bật và ưu tiên tiếp nhận bởi các Booster uy tín nhất.',
      };
      const s3 = {
        headline: 'TÍCH HỢP ĐA TỰA GAME',
        subline: 'MỘT GÓI VIP — DÙNG MỌI DỊCH VỤ',
        vo: `Áp dụng linh hoạt cho ${gameDisplay} cùng toàn bộ hệ sinh thái tựa game trên LEORANK GG.`,
      };
      const s4 = {
        headline: 'BẢO VỆ ESCROW 100%',
        subline: 'MINH BẠCH TỪNG BƯỚC TIẾN ĐỘ',
        vo: 'Theo dõi trạng thái đơn trực tiếp, chat riêng tư và an tâm tuyệt đối với cơ chế ký quỹ bảo vệ.',
      };
      const s5 = {
        headline: 'LEORANK GG VIP',
        subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
        vo: 'Khám phá ngay các gói Hội Viên VIP tại leorankgg.vn/vip!',
      };
      const hashtags = ['#leorankgg', '#leorankvip', gameSlugTag, '#khuyenmai', '#esports'];
      return {
        title: `${topicPrefix}Đặc quyền Hội Viên VIP — LEORANK GG`.slice(0, 110),
        caption: [
          ctx.topic ? `${ctx.topic}` : `Nâng cấp Hội Viên VIP tại LEORANK GG để tối ưu mọi đơn hàng ${gameDisplay}!`,
          `- Chiết khấu ưu đãi trực tiếp trên từng đơn dịch vụ`,
          `- Ưu tiên tiếp nhận bởi đội ngũ Booster & Coach chất lượng cao`,
          `- Dùng chung trên toàn bộ hệ sinh thái đa tựa game của LEORANK GG`,
          '',
          `Xem chi tiết đặc quyền: https://www.leorankgg.vn/vip`,
          '',
          hashtags.join(' '),
        ].join('\n'),
        hashtags,
        scenes: [
          { id: 1, name: 'Scene 1 — Hook ưu đãi', start: 0, end: 5, ...s1 },
          { id: 2, name: 'Scene 2 — Ưu tiên xử lý', start: 5, end: 12, ...s2 },
          { id: 3, name: 'Scene 3 — Đa tựa game', start: 12, end: 21, ...s3 },
          { id: 4, name: 'Scene 4 — Bảo vệ Escrow', start: 21, end: 29, ...s4 },
          { id: 5, name: 'Scene 5 — CTA VIP', start: 29, end: 35, ...s5 },
        ],
      };
    }

    // Default: BRAND / RANK_BOOST / TRENDING (Dynamic for ANY of 18+ games)
    const s1 = pick([
      {
        headline: `KẸT RANK ${gameLabel}?`,
        subline: 'CHUỖI THUA KHIẾN BẠN NẢN LÒNG?',
        vo: `Mắc kẹt ở bậc rank cũ trong ${gameDisplay} dù đã cố gắng suốt cả mùa giải?`,
      },
      {
        headline: 'ĐỒNG ĐỘI KHÓ GÁNH?',
        subline: `BỨT PHÁ RANK ${gameLabel} NGAY`,
        vo: `Đừng để những trận thua đáng tiếc kéo lùi mục tiêu xếp hạng ${gameDisplay} của bạn.`,
      },
      {
        headline: 'MÙA GIẢI SẮP KHÉP LẠI',
        subline: `CHỐT MỐC RANK ${gameLabel} MƠ ƯỚC`,
        vo: `Đã đến lúc tăng tốc và chạm tới bậc rank ${gameDisplay} mà bạn xứng đáng đạt được.`,
      },
    ]);

    const s2 = pick([
      {
        headline: 'LEORANK GG',
        subline: 'THAY ĐỔI CUỘC CHƠI NGAY HÔM NAY',
        vo: ctx.topic
          ? `${ctx.topic}. Chào mừng bạn đến với nền tảng dịch vụ Esports chuyên nghiệp LEORANK GG!`
          : `Đã đến lúc thay đổi cuộc chơi. Chào mừng đến với nền tảng Esports LEORANK GG!`,
      },
      {
        headline: 'KẾT NỐI TOP RANK',
        subline: `BOOSTER & COACH ${gameLabel} CHUYÊN NGHIỆP`,
        vo: `Tự do lựa chọn Booster và Coach ${gameDisplay} phù hợp nhất theo đúng mục tiêu của bạn.`,
      },
    ]);

    const s3 = ctx.isAllGames
      ? pick([
          {
            headline: 'HỆ SINH THÁI ĐA GAME',
            subline: '18+ TỰA GAME ESPORTS HÀNG ĐẦU',
            vo: 'Từ LMHT, VALORANT, CS2, Liên Quân đến PUBG, Dota 2 và hàng loạt tựa game khác — tất cả trên một nền tảng.',
          },
          {
            headline: 'ĐA DẠNG DỊCH VỤ',
            subline: 'LEO RANK • DUO • COACHING 1-1',
            vo: 'Chọn đúng dịch vụ bạn cần: cày rank, đánh cặp Duo, phân hạng đầu mùa hay Coaching 1 kèm 1.',
          },
        ])
      : pick([
          {
            headline: `CHUYÊN BIỆT ${gameLabel}`,
            subline: 'LEO RANK • DUO • PHÂN HẠNG • COACHING',
            vo: `Đầy đủ gói dịch vụ cho ${gameDisplay}: leo rank mục tiêu, đánh Duo cùng cao thủ hoặc học Coaching 1-1.`,
          },
          {
            headline: 'CHỌN ĐÚNG BOOSTER',
            subline: `HỒ SƠ ${gameLabel} RÕ RÀNG MINH BẠCH`,
            vo: `Xem trước hồ sơ, lịch sử hoàn thành và bảng giá minh bạch của từng Booster ${gameDisplay} trước khi đặt đơn.`,
          },
        ]);

    const s4 = pick([
      {
        headline: 'KÝ QUỸ ESCROW 100%',
        subline: 'THEO DÕI TIẾN ĐỘ MINH BẠCH',
        vo: 'Đặt dịch vụ nhanh gọn, theo dõi tiến độ từng bước trên Dashboard và bảo vệ tiền bằng cơ chế Ký quỹ Escrow.',
      },
      {
        headline: 'AN TOÀN & RIÊNG TƯ',
        subline: 'CHAT TRỰC TIẾP • BẢO VỆ GIAO DỊCH',
        vo: 'Trao đổi trực tiếp cùng Booster trên hệ thống, cập nhật tiến độ liên tục và kiểm soát giao dịch an toàn.',
      },
    ]);

    const s5 = {
      headline: 'LEORANK GG',
      subline: 'NÂNG TẦM ĐẲNG CẤP XẾP HẠNG',
      vo: `LEORANK GG – Nâng tầm đẳng cấp xếp hạng. Truy cập ngay leorankgg.vn!`,
    };

    const hashtags = [
      '#leorankgg',
      gameSlugTag,
      '#leorank',
      '#esportsvietnam',
      ctx.goal === 'TRENDING' ? '#gamingvn' : '#boosting',
    ];

    return {
      title: `${topicPrefix}${ctx.isAllGames ? 'LEORANK GG — Nâng Tầm Đẳng Cấp Xếp Hạng' : `Dịch vụ ${ctx.gameShort} chuyên nghiệp — LEORANK GG`}`.slice(
        0,
        110,
      ),
      caption: [
        ctx.topic
          ? `${ctx.topic}`
          : `Đang tìm kiếm giải pháp leo rank ${gameDisplay} an toàn và minh bạch?`,
        `Trải nghiệm ngay nền tảng dịch vụ Esports LEORANK GG:`,
        `- Tự do chọn Booster & Coach phù hợp với bảng giá công khai`,
        `- Theo dõi tiến độ trực tiếp & trao đổi nhanh ngay trên Dashboard`,
        `- Bảo vệ giao dịch 100% bằng cơ chế Ký quỹ Escrow`,
        '',
        `Khám phá ngay: ${targetUrl}`,
        '',
        hashtags.join(' '),
      ].join('\n'),
      hashtags,
      scenes: [
        { id: 1, name: 'Scene 1 — Hook mở đầu', start: 0, end: 5, ...s1 },
        { id: 2, name: 'Scene 2 — Bước ngoặt', start: 5, end: 12, ...s2 },
        { id: 3, name: 'Scene 3 — Hệ sinh thái & Dịch vụ', start: 12, end: 21, ...s3 },
        { id: 4, name: 'Scene 4 — Công nghệ & Escrow', start: 21, end: 29, ...s4 },
        { id: 5, name: 'Scene 5 — CTA Thương hiệu', start: 29, end: 35, ...s5 },
      ],
    };
  }

  // ==================== 7. FREE AI VOICE-OVER (GEMINI 2.5 FLASH TTS + GOOGLE TTS FALLBACK) ====================
  private wrapPcmAsWav(pcmBuffer: Buffer, sampleRate = 24000, channels = 1, bitsPerSample = 16): Buffer {
    const byteRate = (sampleRate * channels * bitsPerSample) / 8;
    const blockAlign = (channels * bitsPerSample) / 8;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + pcmBuffer.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16); // PCM chunk size
    header.writeUInt16LE(1, 20); // PCM format
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(pcmBuffer.length, 40);
    return Buffer.concat([header, pcmBuffer]);
  }

  private splitTextForGoogleTts(text: string, maxLen = 170): string[] {
    const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
    const chunks: string[] = [];
    let current = '';
    for (const s of sentences) {
      if ((current + ' ' + s).trim().length <= maxLen) {
        current = (current ? `${current} ${s}` : s).trim();
      } else {
        if (current) chunks.push(current);
        if (s.length <= maxLen) {
          current = s;
        } else {
          // Cắt theo từ nếu 1 câu dài hơn maxLen
          let part = '';
          for (const word of s.split(/\s+/)) {
            if ((part + ' ' + word).trim().length <= maxLen) {
              part = (part ? `${part} ${word}` : word).trim();
            } else {
              if (part) chunks.push(part);
              part = word;
            }
          }
          current = part;
        }
      }
    }
    if (current) chunks.push(current);
    return chunks;
  }

  private readonly ttsCache = new Map<
    string,
    {
      provider: string;
      voice: string;
      rate: string;
      charCount: number;
      mimeType: string;
      audioBase64: string;
    }
  >();

  async generateVoiceOver(input: {
    text?: string;
    scenes?: { vo?: string }[];
    voice?: string;
    rate?: string;
  }) {
    const isFemale =
      String(input?.voice || '').toLowerCase().includes('hoaimy') ||
      String(input?.voice || '').toLowerCase() === 'kore';
    const geminiVoice = isFemale ? 'Kore' : 'Charon';
    const rate = String(input?.rate || '+0%');

    let fullText = String(input?.text || '').trim();
    if (!fullText && Array.isArray(input?.scenes)) {
      fullText = input.scenes
        .map((s) => String(s?.vo || '').trim())
        .filter(Boolean)
        .join('. ');
    }
    fullText = fullText.replace(/\s+/g, ' ').trim();
    if (!fullText) {
      throw new BadRequestException('Vui lòng nhập lời đọc (Voice-Over) trước khi tạo âm thanh.');
    }
    if (fullText.length > 2000) {
      fullText = fullText.slice(0, 2000);
    }

    // Chuẩn hóa cách phát âm thương hiệu & thuật ngữ Esports tiếng Việt (giữ nguyên phụ đề hiển thị trên video)
    const spokenText = fullText
      .replace(/(?:https?:\/\/)?(?:www\.)?leorankgg\.vn/gi, 'leo rank di di chấm vi en')
      .replace(/\bleorank\s*gg\b/gi, 'leo rank di di')
      .replace(/\bleorank\b/gi, 'leo rank')
      .replace(/\bboosters?\b/gi, 'bút tơ')
      .replace(/\bvalorant\b/gi, 'va lo ran')
      .replace(/(^|[^\p{L}\p{N}])ĐTCL(?=$|[^\p{L}\p{N}])/giu, '$1Đấu trường chân lý')
      .replace(/\bLMHT\b/gi, 'Liên minh huyền thoại')
      .replace(/\besports?\b/gi, 'y bót')
      .replace(/\bescrow\b/gi, 'ét râu')
      .replace(/\b1\s*-\s*1\b/g, 'một một')
      .replace(/\bduo\b/gi, 'đu ồ');

    const wantFastGoogle = String(input?.voice || '').trim() === 'google-fast';
    const cacheKey = crypto
      .createHash('sha256')
      .update(`${wantFastGoogle ? 'google-fast' : geminiVoice}|${rate}|${spokenText}`)
      .digest('hex');

    const cached = this.ttsCache.get(cacheKey);
    if (cached) {
      return {
        success: true,
        cached: true,
        ...cached,
      };
    }

    const putCache = (entry: {
      provider: string;
      voice: string;
      rate: string;
      charCount: number;
      mimeType: string;
      audioBase64: string;
    }) => {
      if (this.ttsCache.size >= 30) {
        const oldestKey = this.ttsCache.keys().next().value;
        if (oldestKey) this.ttsCache.delete(oldestKey);
      }
      this.ttsCache.set(cacheKey, entry);
    };

    // 1. Ưu tiên Gemini 2.5 Flash TTS (trừ khi người dùng chọn chế độ Siêu nhanh ~1s)
    let fallbackReason = '';
    const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!wantFastGoogle && !geminiKey) {
      fallbackReason = 'Server chưa cấu hình biến môi trường GEMINI_API_KEY';
    }
    if (!wantFastGoogle && geminiKey) {
      try {
        const speedHint =
          rate === '+10%' || rate === '+20%'
            ? 'Đọc với nhịp hơi nhanh, năng lượng cao chuẩn quảng cáo Esports tiếng Việt: '
            : 'Đọc truyền cảm, rõ ràng, chuyên nghiệp chuẩn quảng cáo Esports tiếng Việt: ';
        const resp = await axios.post(
          'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent',
          {
            contents: [{ parts: [{ text: `${speedHint}\n${spokenText}` }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: geminiVoice },
                },
              },
            },
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': geminiKey,
            },
            timeout: 45000,
          },
        );
        const inlineData = resp.data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (inlineData?.data) {
          const pcm = Buffer.from(inlineData.data, 'base64');
          const wav = this.wrapPcmAsWav(pcm, 24000, 1, 16);
          const payload = {
            provider: 'GEMINI_TTS',
            voice: geminiVoice,
            rate,
            charCount: fullText.length,
            mimeType: 'audio/wav',
            audioBase64: wav.toString('base64'),
          };
          putCache(payload);
          return {
            success: true,
            cached: false,
            ...payload,
          };
        }
      } catch (err: any) {
        const status = err?.response?.status || '';
        fallbackReason =
          status === 429
            ? 'Gemini TTS đang chạm giới hạn miễn phí (429)'
            : `Gemini TTS tạm quá tải (${status || 'timeout'})`;
        this.logger.warn(
          `[Marketing TTS] Gemini TTS fallback to Google TTS: ${status} ${err?.message || err}`,
        );
      }
    }

    // 2. Google Translate TTS song song (Promise.all — chỉ mất ~0.8 - 1.5 giây, miễn phí 100%)
    try {
      const chunks = this.splitTextForGoogleTts(spokenText, 170);
      const mp3Buffers = await Promise.all(
        chunks.map(async (chunk) => {
          const res = await axios.get('https://translate.google.com/translate_tts', {
            params: {
              ie: 'UTF-8',
              q: chunk,
              tl: 'vi',
              client: 'tw-ob',
            },
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
            },
            responseType: 'arraybuffer',
            timeout: 12000,
          });
          return Buffer.from(res.data);
        }),
      );
      const combined = Buffer.concat(mp3Buffers);
      if (combined.length === 0) {
        throw new Error('Không nhận được dữ liệu âm thanh.');
      }
      const payload = {
        provider: 'GOOGLE_TTS',
        voice: 'vi-Google',
        rate,
        charCount: fullText.length,
        mimeType: 'audio/mpeg',
        audioBase64: combined.toString('base64'),
      };
      // Chỉ cache khi người dùng chủ động chọn google-fast; KHÔNG cache fallback đè lên key giọng Nam/Nữ Gemini!
      if (wantFastGoogle) {
        putCache(payload);
      }
      return {
        success: true,
        cached: false,
        fallbackReason: wantFastGoogle ? '' : fallbackReason,
        ...payload,
      };
    } catch (err: any) {
      this.logger.error(`[Marketing TTS] Both Gemini TTS and Google TTS failed: ${err?.message || err}`);
      throw new BadRequestException(
        'Không thể tạo giọng đọc AI lúc này. Vui lòng thử lại sau ít giây.',
      );
    }
  }
}

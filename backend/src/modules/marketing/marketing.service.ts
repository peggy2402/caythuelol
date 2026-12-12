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
import { encryptSecret, decryptSecret } from '../../common/utils/crypto.util';

const CHANNELS_SETTING_KEY = 'social_marketing_channels';
const VALID_PLATFORMS: SocialPlatform[] = ['FACEBOOK', 'INSTAGRAM', 'X', 'TIKTOK', 'THREADS'];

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
}

@Injectable()
export class MarketingService {
  private readonly logger = new Logger(MarketingService.name);

  constructor(
    @InjectModel('SocialPost') private readonly socialPostModel: Model<ISocialPost>,
    @InjectModel('SystemSetting') private readonly settingModel: Model<ISystemSetting>,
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

  /**
   * Kiểm tra kết nối trực tiếp tới API của từng nền tảng (không đăng bài thật).
   */
  async testChannelConnection(platformRaw: string) {
    const platform = String(platformRaw || '').toUpperCase() as SocialPlatform;
    if (!VALID_PLATFORMS.includes(platform)) {
      throw new BadRequestException('Nền tảng không hợp lệ.');
    }

    const channels = await this.loadStoredChannels();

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
              const refreshed = await this.refreshXOAuth2Token(channels);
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

      // TIKTOK
      const tt = channels.tiktok;
      if (!tt?.accessTokenEnc) {
        return { ok: false, message: 'Chưa lưu TikTok OAuth Access Token.' };
      }
      const token = decryptSecret(tt.accessTokenEnc);
      const res = await axios.post(
        'https://open.tiktokapis.com/v2/post/publish/creator_info/query/',
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
          },
          timeout: 15000,
        },
      );
      const nick = res.data?.data?.creator_nickname || res.data?.data?.creator_username || 'TikTok Creator';
      return {
        ok: true,
        accountName: nick,
        message: `Kết nối TikTok Content Posting API thành công (${nick}).`,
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
   * Upload Video (.mp4 / .webm) hoặc Ảnh lên Cloudinary cho thư viện Marketing.
   */
  async uploadMedia(file: { buffer: Buffer; mimetype: string; size: number; originalname?: string }) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Vui lòng chọn tệp video hoặc hình ảnh hợp lệ.');
    }

    const isVideo = file.mimetype.startsWith('video/');
    const isImage = file.mimetype.startsWith('image/');
    if (!isVideo && !isImage) {
      throw new BadRequestException('Chỉ hỗ trợ định dạng Video (.mp4, .webm) hoặc Hình ảnh.');
    }

    const maxBytes = isVideo ? 80 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      throw new BadRequestException(
        isVideo ? 'Video vượt quá giới hạn 80MB.' : 'Ảnh vượt quá giới hạn 15MB.',
      );
    }

    const result: any = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'leorank/marketing',
          resource_type: isVideo ? 'video' : 'image',
        },
        (error, res) => {
          if (error) reject(error);
          else resolve(res);
        },
      );
      uploadStream.end(file.buffer);
    });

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

    const rawPlatforms: unknown[] = Array.isArray(body?.platforms) ? body.platforms : [];
    const platforms = Array.from(
      new Set(
        rawPlatforms
          .map((p) => String(p).toUpperCase())
          .filter((p): p is SocialPlatform =>
            VALID_PLATFORMS.includes(p as SocialPlatform),
          ),
      ),
    );
    if (platforms.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất 1 nền tảng đăng bài.');
    }

    const mediaUrl = typeof body?.mediaUrl === 'string' ? body.mediaUrl.trim() : '';
    const mediaType: SocialMediaType =
      body?.mediaType === 'VIDEO' || body?.mediaType === 'IMAGE'
        ? body.mediaType
        : mediaUrl
        ? 'VIDEO'
        : 'TEXT';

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

    const created = await this.socialPostModel.create({
      title,
      caption,
      mediaUrl: mediaUrl || undefined,
      mediaType,
      platforms,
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

  async deletePost(id: string) {
    const deleted = await this.socialPostModel.findByIdAndDelete(id);
    if (!deleted) throw new NotFoundException('Không tìm thấy bài đăng.');
    return { success: true };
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
    const channels = await this.loadStoredChannels();
    const prevSuccessMap = new Map<SocialPlatform, ISocialPublishResult>();
    for (const r of post.results || []) {
      if (r.status === 'SUCCESS') prevSuccessMap.set(r.platform, r);
    }

    const results: ISocialPublishResult[] = [];
    for (const platform of post.platforms) {
      // Nếu retry bài PARTIAL, không đăng lặp lại nền tảng đã thành công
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

    // Bước 1: Khởi tạo Container (REELS cho Video, IMAGE cho Ảnh)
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
    const creationId = createRes.data?.id;
    if (!creationId) {
      throw new Error('Instagram không trả về creation_id.');
    }

    // Bước 2: Với Video/Reels, poll trạng thái xử lý tối đa 45s
    if (post.mediaType === 'VIDEO') {
      for (let attempt = 0; attempt < 9; attempt++) {
        await new Promise((r) => setTimeout(r, 5000));
        const statusRes = await axios.get(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(creationId)}`,
          {
            params: { fields: 'status_code', access_token: token },
            timeout: 15000,
          },
        );
        const code = statusRes.data?.status_code;
        if (code === 'FINISHED') break;
        if (code === 'ERROR') {
          throw new Error('Instagram từ chối xử lý video (kiểm tra định dạng MP4 H.264/AAC).');
        }
      }
    }

    // Bước 3: Publish Container
    const pubRes = await axios.post(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}/media_publish`,
      { creation_id: creationId, access_token: token },
      { timeout: 30000 },
    );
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

    return newAccessToken;
  }

  private async publishToX(
    post: ISocialPost,
    channels: StoredChannelSecrets,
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
          const refreshed = await this.refreshXOAuth2Token(channels);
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

  // ==================== 4. TIKTOK CONTENT POSTING API v2 (Inbox Draft Pull) ====================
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
    if (post.mediaType !== 'VIDEO' || !post.mediaUrl) {
      return {
        platform: 'TIKTOK',
        status: 'FAILED',
        error: 'TikTok yêu cầu tệp Video (.mp4) đã tải lên Cloudinary.',
      };
    }

    const token = decryptSecret(tt.accessTokenEnc);
    const resp = await axios.post(
      'https://open.tiktokapis.com/v2/post/publish/inbox/video/init/',
      {
        source_info: {
          source: 'PULL_FROM_URL',
          video_url: post.mediaUrl,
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

    const publishId = resp.data?.data?.publish_id;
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

    // Bước 1: Tạo Threads Media Container (VIDEO / IMAGE / TEXT)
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
    const creationId = createRes.data?.id;
    if (!creationId) {
      throw new Error('Threads API không trả về creation_id.');
    }

    // Bước 2: Với Video, poll trạng thái xử lý trước khi publish
    if (post.mediaType === 'VIDEO' && post.mediaUrl) {
      for (let attempt = 0; attempt < 9; attempt++) {
        await new Promise((r) => setTimeout(r, 5000));
        const stRes = await axios.get(
          `https://graph.threads.net/v1.0/${encodeURIComponent(creationId)}`,
          {
            params: { fields: 'status,error_message', access_token: token },
            timeout: 15000,
          },
        );
        const st = stRes.data?.status;
        if (st === 'FINISHED') break;
        if (st === 'ERROR') {
          throw new Error(
            stRes.data?.error_message || 'Threads từ chối xử lý video (.mp4).',
          );
        }
      }
    }

    // Bước 3: Publish Container
    const pubRes = await axios.post(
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
}

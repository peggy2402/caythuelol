import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import * as crypto from 'crypto';
import mongoose, { Model } from 'mongoose';

import { IDesktopAuthSession } from '../../database/schemas/DesktopAuthSession';
import { IDesktopDevice } from '../../database/schemas/DesktopDevice';
import { IOrder, OrderStatus } from '../../database/schemas/Order';
import { IUser, UserRole } from '../../database/schemas/User';
import {
  ExchangeDesktopGoogleAuthDto,
  RegisterDesktopDeviceDto,
  StartDesktopGoogleAuthDto,
} from './dto/desktop.dto';
import { SessionService } from '../session/session.service';

export interface DesktopReleaseAsset {
  name: string;
  downloadUrl: string;
  sizeBytes: number;
}

export interface DesktopReleaseInfo {
  hasRelease: boolean;
  version: string;
  tag: string;
  publishedAt: string | null;
  releaseNotes: string;
  releaseUrl: string;
  releasesPageUrl: string;
  downloads: {
    macosArm64: DesktopReleaseAsset | null;
    macosX64: DesktopReleaseAsset | null;
    windowsX64: DesktopReleaseAsset | null;
  };
}

@Injectable()
export class DesktopService {
  private readonly logger = new Logger(DesktopService.name);
  private cachedRelease: { data: DesktopReleaseInfo; expiresAt: number } | null = null;
  private readonly RELEASE_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

  constructor(
    @InjectModel('DesktopDevice') private deviceModel: Model<IDesktopDevice>,
    @InjectModel('DesktopAuthSession') private authSessionModel: Model<IDesktopAuthSession>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('User') private userModel: Model<IUser>,
    private readonly jwtService: JwtService,
    private readonly sessionService: SessionService,
  ) {}

  private timingSafeEqualStr(a: string, b: string): boolean {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  }

  /**
   * Khởi tạo phiên đăng nhập Google OAuth cho LeoRank Desktop theo chuẩn RFC 8252 + PKCE S256.
   */
  async startGoogleAuthSession(dto: StartDesktopGoogleAuthDto) {
    const googleClientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!googleClientId) {
      throw new BadRequestException('Hệ thống chưa cấu hình đăng nhập Google.');
    }

    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 phút
    await this.authSessionModel.findOneAndUpdate(
      { state: dto.state },
      {
        $set: {
          state: dto.state,
          codeChallenge: dto.codeChallenge,
          status: 'PENDING',
          exchangeCodeHash: null,
          userId: null,
          rememberMe: dto.rememberMe !== false,
          clientType: dto.clientType === 'mobile' ? 'MOBILE' : 'DESKTOP',
          deviceUuid: (dto.deviceUuid || '').trim(),
          errorReason: null,
          expiresAt,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );

    const redirectUri = `${process.env.API_URL || 'https://api.leorankgg.vn'}/api/auth/google/callback`;
    const params = new URLSearchParams({
      client_id: googleClientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'email profile',
      access_type: 'offline',
      prompt: 'select_account',
      state: `desktop:${dto.state}`,
    });

    return {
      authUrl: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
      expiresAt: expiresAt.toISOString(),
    };
  }

  /**
   * Hoàn tất bước Google callback phía server: tạo mã đổi 1 lần (hết hạn 90s), tuyệt đối không trả JWT qua URL.
   */
  async completeGoogleAuthSession(state: string, userId: string) {
    const now = new Date();
    const exchangeCode = crypto.randomBytes(32).toString('base64url');
    const exchangeCodeHash = crypto.createHash('sha256').update(exchangeCode).digest('hex');
    const handoffExpiresAt = new Date(Date.now() + 90 * 1000); // 90 giây để Desktop đổi mã

    const updated = await this.authSessionModel.findOneAndUpdate(
      {
        state: state.trim(),
        status: 'PENDING',
        expiresAt: { $gt: now },
      },
      {
        $set: {
          status: 'COMPLETED',
          exchangeCodeHash,
          userId: new mongoose.Types.ObjectId(userId),
          expiresAt: handoffExpiresAt,
        },
      },
      { new: true },
    );

    if (!updated) {
      throw new BadRequestException('Phiên đăng nhập Desktop đã hết hạn hoặc không hợp lệ.');
    }

    return {
      exchangeCode,
      state: updated.state,
    };
  }

  async failGoogleAuthSession(state: string, reason: string) {
    await this.authSessionModel.updateOne(
      { state: state.trim(), status: 'PENDING' },
      {
        $set: {
          status: 'FAILED',
          errorReason: reason.slice(0, 200),
        },
      },
    );
  }

  /**
   * Đổi mã xác thực PKCE (hỗ trợ cả Deep Link tức thời lẫn Polling dự phòng mỗi 2 giây).
   * Tiêu thụ nguyên tử (single-use) để chống replay.
   */
  async exchangeGoogleAuthSession(dto: ExchangeDesktopGoogleAuthDto) {
    const session = await this.authSessionModel.findOne({ state: dto.state.trim() }).lean();
    if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
      throw new BadRequestException('Phiên đăng nhập Google đã hết hạn. Vui lòng thử lại.');
    }

    const computedChallenge = crypto
      .createHash('sha256')
      .update(dto.codeVerifier)
      .digest('base64url');

    if (!this.timingSafeEqualStr(computedChallenge, session.codeChallenge)) {
      throw new UnauthorizedException('Xác thực bảo mật PKCE không hợp lệ.');
    }

    if (session.status === 'PENDING') {
      return { status: 'PENDING' as const };
    }

    if (session.status === 'FAILED') {
      return {
        status: 'FAILED' as const,
        message: session.errorReason || 'Đăng nhập Google không thành công.',
      };
    }

    if (session.status === 'CONSUMED') {
      throw new BadRequestException('Phiên đăng nhập này đã được sử dụng.');
    }

    if (dto.code) {
      const providedHash = crypto.createHash('sha256').update(dto.code).digest('hex');
      if (
        !session.exchangeCodeHash ||
        !this.timingSafeEqualStr(providedHash, session.exchangeCodeHash)
      ) {
        throw new UnauthorizedException('Mã xác thực không khớp.');
      }
    }

    const consumed = await this.authSessionModel.findOneAndUpdate(
      {
        _id: session._id,
        status: 'COMPLETED',
        expiresAt: { $gt: new Date() },
      },
      { $set: { status: 'CONSUMED' } },
      { new: true },
    );

    if (!consumed || !consumed.userId) {
      throw new BadRequestException('Phiên đăng nhập đã hết hạn hoặc đã được sử dụng.');
    }

    const user = await this.userModel.findById(consumed.userId).lean();
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
    }

    const pair = await this.sessionService.issueTokenPair(user, {
      clientType: (consumed.clientType as 'DESKTOP' | 'MOBILE') || 'DESKTOP',
      rememberMe: consumed.rememberMe,
      deviceUuid: consumed.deviceUuid || undefined,
    });

    this.logger.log(`[Desktop] Google PKCE login completed for user ${user.username}`);

    return {
      status: 'COMPLETED' as const,
      token: pair.token,
      refreshToken: pair.refreshToken,
      expiresIn: pair.expiresIn,
      refreshExpiresAt: pair.refreshExpiresAt,
      user: {
        _id: String(user._id),
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: Boolean(user.isEmailVerified),
        profile: {
          avatar: user.profile?.avatar || null,
        },
      },
    };
  }

  private mapDeviceDto(doc: any) {
    return {
      deviceId: String(doc._id),
      deviceUuid: doc.deviceUuid,
      displayName: doc.displayName,
      os: doc.os,
      arch: doc.arch,
      appVersion: doc.appVersion,
      lastSeenAt: doc.lastSeenAt ? new Date(doc.lastSeenAt).toISOString() : null,
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
      revoked: Boolean(doc.revokedAt),
    };
  }

  async registerDevice(userId: string, dto: RegisterDesktopDeviceDto) {
    const now = new Date();
    const updated = await this.deviceModel
      .findOneAndUpdate(
        {
          userId: new mongoose.Types.ObjectId(userId),
          deviceUuid: dto.deviceUuid.trim(),
        },
        {
          $set: {
            displayName: dto.displayName.trim(),
            os: dto.os.trim().toLowerCase(),
            osVersion: (dto.osVersion || '').trim(),
            arch: dto.arch.trim().toLowerCase(),
            appVersion: dto.appVersion.trim(),
            lastSeenAt: now,
            revokedAt: null,
          },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true },
      )
      .lean();

    this.logger.log(
      `[Desktop] Registered device ${dto.deviceUuid} (${dto.os}/${dto.arch}) for user ${userId}`,
    );
    return this.mapDeviceDto(updated);
  }

  async listDevices(userId: string) {
    const docs = await this.deviceModel
      .find({ userId: new mongoose.Types.ObjectId(userId) })
      .sort({ revokedAt: 1, lastSeenAt: -1 })
      .lean();

    return docs.map((d) => this.mapDeviceDto(d));
  }

  async revokeDevice(userId: string, deviceIdOrUuid: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const filter: any = { userId: userObjId };

    if (mongoose.Types.ObjectId.isValid(deviceIdOrUuid)) {
      filter.$or = [{ _id: new mongoose.Types.ObjectId(deviceIdOrUuid) }, { deviceUuid: deviceIdOrUuid }];
    } else {
      filter.deviceUuid = deviceIdOrUuid;
    }

    const updated = await this.deviceModel
      .findOneAndUpdate(filter, { $set: { revokedAt: new Date() } }, { new: true })
      .lean();

    if (!updated) {
      throw new NotFoundException('Không tìm thấy thiết bị cần thu hồi.');
    }

    // Thu hồi luôn chuỗi Refresh Token của thiết bị để không thể tự gia hạn phiên
    await this.sessionService.revokeByDevice(userId, updated.deviceUuid);

    this.logger.log(`[Desktop] Revoked device ${deviceIdOrUuid} for user ${userId}`);
    return {
      success: true,
      deviceId: String(updated._id),
      revokedAt: updated.revokedAt,
    };
  }

  /**
   * Trả danh sách đơn hàng an toàn cho LeoRank Desktop.
   * Tuyệt đối KHÔNG trả về mật khẩu tài khoản game hay dữ liệu nhạy cảm.
   */
  async listDesktopOrders(userId: string, role?: string) {
    const userObjId = new mongoose.Types.ObjectId(userId);
    const query =
      role === UserRole.BOOSTER
        ? { $or: [{ customerId: userObjId }, { boosterId: userObjId }] }
        : { customerId: userObjId };

    const orders = await this.orderModel
      .find(query)
      .select(
        '_id orderCode game serviceType status pricing.total_amount snapshot.gameCode details.game details.ingame_name details.server details.current_rank details.desired_rank details.target_rank createdAt',
      )
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return orders.map((order: any) => {
      const gameCode = String(
        order.snapshot?.gameCode || order.game || order.details?.game || 'LOL',
      ).toUpperCase();
      const ingameName =
        typeof order.details?.ingame_name === 'string' && order.details.ingame_name.trim()
          ? order.details.ingame_name.trim()
          : null;
      const server =
        typeof order.details?.server === 'string' && order.details.server.trim()
          ? order.details.server.trim()
          : null;
      const currentRank =
        typeof order.details?.current_rank === 'string' && order.details.current_rank.trim()
          ? order.details.current_rank.trim()
          : null;
      const targetRankRaw = order.details?.desired_rank || order.details?.target_rank;
      const targetRank =
        typeof targetRankRaw === 'string' && targetRankRaw.trim() ? targetRankRaw.trim() : null;
      const totalPrice =
        typeof order.pricing?.total_amount === 'number' && Number.isFinite(order.pricing.total_amount)
          ? order.pricing.total_amount
          : null;

      const isLol = gameCode === 'LOL' || gameCode.includes('LEAGUE');
      const isInProgress = order.status === OrderStatus.IN_PROGRESS;

      return {
        id: String(order._id),
        orderCode: order.orderCode || String(order._id).slice(-6).toUpperCase(),
        gameCode,
        serviceType: order.serviceType || 'RANK_BOOST',
        status: order.status,
        ingameName,
        server,
        currentRank,
        targetRank,
        totalPrice,
        spectatorEligible: Boolean(isLol && isInProgress && ingameName),
        createdAt: order.createdAt
          ? new Date(order.createdAt).toISOString()
          : new Date().toISOString(),
      };
    });
  }

  /**
   * Đọc danh sách bản phát hành LeoRank Desktop (cache 10 phút)
   * và trả về dữ liệu đã làm sạch (không để lộ URL kho mã nguồn nội bộ).
   */
  async getLatestReleaseInfo(): Promise<DesktopReleaseInfo> {
    const now = Date.now();
    if (this.cachedRelease && this.cachedRelease.expiresAt > now) {
      return this.cachedRelease.data;
    }

    const repo = (process.env.DESKTOP_GITHUB_REPO || 'peggy2402/caythuelol').trim();
    const publicBaseUrl = (process.env.PUBLIC_WEB_URL || 'https://www.leorankgg.vn').replace(
      /\/+$/,
      '',
    );
    const releasesPageUrl = `${publicBaseUrl}/download#release-history`;

    const fallback: DesktopReleaseInfo = {
      hasRelease: false,
      version: '0.1.1',
      tag: 'desktop-v0.1.1',
      publishedAt: null,
      releaseNotes:
        'Bản phát hành LeoRank Desktop (macOS & Windows) đang được đồng bộ tự động.',
      releaseUrl: releasesPageUrl,
      releasesPageUrl,
      downloads: {
        macosArm64: null,
        macosX64: null,
        windowsX64: null,
      },
    };

    try {
      const headers: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'LeoRank-Backend/1.0',
      };
      if (process.env.GITHUB_TOKEN) {
        headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
      }

      const res = await axios.get(`https://api.github.com/repos/${repo}/releases?per_page=15`, {
        headers,
        timeout: 6000,
      });

      const releases: any[] = Array.isArray(res.data) ? res.data : [];
      const published = releases.filter((r) => !r.draft);
      const target =
        published.find((r) => String(r.tag_name || '').startsWith('desktop-v')) || published[0];

      if (!target) {
        this.cachedRelease = { data: fallback, expiresAt: now + 2 * 60 * 1000 };
        return fallback;
      }

      const rawTag = String(target.tag_name || 'desktop-v0.1.1');
      const cleanVersion = rawTag.replace(/^desktop-v/i, '').replace(/^v/i, '');
      const assets: any[] = Array.isArray(target.assets) ? target.assets : [];

      const toAsset = (
        a: any,
        platform: 'macos-arm64' | 'macos-x64' | 'windows-x64',
      ): DesktopReleaseAsset | null =>
        a
          ? {
              name: String(a.name || ''),
              downloadUrl: `${publicBaseUrl}/download/file?tag=${encodeURIComponent(rawTag)}&platform=${platform}`,
              sizeBytes: Number(a.size || 0),
            }
          : null;

      const macosArm64 = toAsset(
        assets.find((a) => {
          const n = String(a.name || '').toLowerCase();
          return n.endsWith('.dmg') && (n.includes('aarch64') || n.includes('arm64'));
        }),
        'macos-arm64',
      );

      const macosX64 = toAsset(
        assets.find((a) => {
          const n = String(a.name || '').toLowerCase();
          return n.endsWith('.dmg') && (n.includes('x64') || n.includes('x86_64') || n.includes('intel'));
        }),
        'macos-x64',
      );

      const windowsX64 = toAsset(
        assets.find((a) => {
          const n = String(a.name || '').toLowerCase();
          return n.endsWith('.exe') && !n.endsWith('.sig');
        }) ||
          assets.find((a) => {
            const n = String(a.name || '').toLowerCase();
            return n.endsWith('.msi') && !n.endsWith('.sig');
          }),
        'windows-x64',
      );

      const info: DesktopReleaseInfo = {
        hasRelease: Boolean(macosArm64 || macosX64 || windowsX64),
        version: cleanVersion,
        tag: rawTag,
        publishedAt: target.published_at || null,
        releaseNotes: String(target.body || '').trim(),
        releaseUrl: releasesPageUrl,
        releasesPageUrl,
        downloads: {
          macosArm64,
          macosX64,
          windowsX64,
        },
      };

      this.cachedRelease = { data: info, expiresAt: now + this.RELEASE_CACHE_TTL_MS };
      return info;
    } catch (err: any) {
      this.logger.warn(`[Desktop] Could not fetch release metadata: ${err?.message}`);
      this.cachedRelease = { data: fallback, expiresAt: now + 2 * 60 * 1000 };
      return fallback;
    }
  }
}

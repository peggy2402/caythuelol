import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import mongoose, { Model } from 'mongoose';

import { IDesktopDevice } from '../../database/schemas/DesktopDevice';
import { IOrder, OrderStatus } from '../../database/schemas/Order';
import { UserRole } from '../../database/schemas/User';
import { RegisterDesktopDeviceDto } from './dto/desktop.dto';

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
    @InjectModel('Order') private orderModel: Model<IOrder>,
  ) {}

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
        '_id orderCode game serviceType status snapshot.gameCode details.game details.ingame_name details.server createdAt',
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
    const publicBaseUrl = (process.env.PUBLIC_WEB_URL || 'https://www.leorank.site').replace(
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

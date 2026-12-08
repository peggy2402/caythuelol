import * as crypto from 'crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import axios from 'axios';
import mongoose, { Model } from 'mongoose';

import { decryptSecret, encryptSecret } from '../../common/utils/crypto.util';
import { IDesktopDevice } from '../../database/schemas/DesktopDevice';
import { IOrder, OrderStatus } from '../../database/schemas/Order';
import { ISpectatorSession } from '../../database/schemas/SpectatorSession';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { UserRole } from '../../database/schemas/User';
import {
  ConsumeSpectatorSessionDto,
  CreateSpectatorSessionDto,
  ReportSpectatorStatusDto,
} from './dto/spectator.dto';

const SERVER_TO_PLATFORM: Record<string, string> = {
  VN: 'VN2',
  VN2: 'VN2',
  SG: 'SG2',
  SG2: 'SG2',
  TW: 'TW2',
  TW2: 'TW2',
  TH: 'TH2',
  TH2: 'TH2',
  PH: 'PH2',
  PH2: 'PH2',
  OC: 'OC1',
  OC1: 'OC1',
  KR: 'KR',
  JP: 'JP1',
  JP1: 'JP1',
  NA: 'NA1',
  NA1: 'NA1',
  EUW: 'EUW1',
  EUW1: 'EUW1',
  EUNE: 'EUN1',
  EUN1: 'EUN1',
  BR: 'BR1',
  BR1: 'BR1',
  LAN: 'LA1',
  LA1: 'LA1',
  LAS: 'LA2',
  LA2: 'LA2',
  TR: 'TR1',
  TR1: 'TR1',
  RU: 'RU',
};

const PLATFORM_TO_ACCOUNT_REGION: Record<string, string> = {
  VN2: 'asia',
  SG2: 'asia',
  TW2: 'asia',
  TH2: 'asia',
  PH2: 'asia',
  OC1: 'asia',
  KR: 'asia',
  JP1: 'asia',
  NA1: 'americas',
  BR1: 'americas',
  LA1: 'americas',
  LA2: 'americas',
  EUW1: 'europe',
  EUN1: 'europe',
  TR1: 'europe',
  RU: 'europe',
};

// Official Riot Spectator host allowlist by platform
const PLATFORM_TO_SPECTATOR_HOST: Record<string, string> = {
  VN2: 'spectator.vn2.lol.pvp.net:8080',
  SG2: 'spectator.sg2.lol.pvp.net:8080',
  TW2: 'spectator.tw2.lol.pvp.net:8080',
  TH2: 'spectator.th2.lol.pvp.net:8080',
  PH2: 'spectator.ph2.lol.pvp.net:8080',
  OC1: 'spectator.oc1.lol.pvp.net:8080',
  KR: 'spectator.kr.lol.pvp.net:8080',
  JP1: 'spectator.jp1.lol.pvp.net:8080',
  NA1: 'spectator.na1.lol.pvp.net:8080',
  EUW1: 'spectator.euw1.lol.pvp.net:8080',
  EUN1: 'spectator.eun1.lol.pvp.net:8080',
  BR1: 'spectator.br1.lol.pvp.net:8080',
  LA1: 'spectator.la1.lol.pvp.net:8080',
  LA2: 'spectator.la2.lol.pvp.net:8080',
  TR1: 'spectator.tr1.lol.pvp.net:8080',
  RU: 'spectator.ru.lol.pvp.net:8080',
};

const SESSION_TTL_MS = 90 * 1000; // 90 seconds single-use window

@Injectable()
export class SpectatorService {
  private readonly logger = new Logger(SpectatorService.name);

  constructor(
    @InjectModel('SpectatorSession') private sessionModel: Model<ISpectatorSession>,
    @InjectModel('Order') private orderModel: Model<IOrder>,
    @InjectModel('DesktopDevice') private deviceModel: Model<IDesktopDevice>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
  ) {}

  private async getRiotApiKey(): Promise<string> {
    const settings = await this.settingModel
      .find({ key: { $in: ['RIOT_API_KEY', 'riot_api_key'] } })
      .lean();

    for (const s of settings) {
      const val = typeof s?.value === 'string' ? s.value.trim() : '';
      if (val) return decryptSecret(val);
    }

    const envKey = (process.env.RIOT_API_KEY || '').trim();
    return decryptSecret(envKey);
  }

  async createSession(userId: string, role: string, dto: CreateSpectatorSessionDto) {
    const orderQuery: any = mongoose.Types.ObjectId.isValid(dto.orderId)
      ? { _id: new mongoose.Types.ObjectId(dto.orderId) }
      : { orderCode: dto.orderId.trim() };

    const order: any = await this.orderModel.findOne(orderQuery).lean();
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    }

    const isOwner = String(order.customerId) === String(userId);
    const isAssignedBooster = order.boosterId && String(order.boosterId) === String(userId);
    const isAdminOrStaff = role === UserRole.ADMIN || role === UserRole.STAFF;

    if (!isOwner && !isAssignedBooster && !isAdminOrStaff) {
      throw new ForbiddenException('Bạn không có quyền xem trực tiếp đơn hàng này.');
    }

    const gameCode = String(
      order.snapshot?.gameCode || order.game || order.details?.game || 'LOL',
    ).toUpperCase();

    if (!(gameCode === 'LOL' || gameCode.includes('LEAGUE'))) {
      throw new BadRequestException(
        'Tính năng Live Spectator hiện chỉ khả dụng cho tựa game Liên Minh Huyền Thoại.',
      );
    }

    if (order.status !== OrderStatus.IN_PROGRESS) {
      throw new BadRequestException(
        'Chỉ có thể tạo phiên xem trực tiếp khi đơn hàng đang ở trạng thái Đang thực hiện.',
      );
    }

    const rawIngame = String(order.details?.ingame_name || '').trim();
    if (!rawIngame) {
      throw new BadRequestException(
        'Đơn hàng chưa có thông tin Riot ID (Tên ingame#Tag) để tra cứu trận đang đánh.',
      );
    }

    const serverRaw = String(order.details?.server || 'VN').toUpperCase();
    const platformId = SERVER_TO_PLATFORM[serverRaw] || 'VN2';
    const accountRegion = PLATFORM_TO_ACCOUNT_REGION[platformId] || 'asia';

    let gameName = rawIngame;
    let tagLine = platformId === 'VN2' ? 'VN2' : 'RIOT';
    if (rawIngame.includes('#')) {
      const parts = rawIngame.split('#');
      gameName = parts[0].trim();
      tagLine = parts.slice(1).join('#').trim() || tagLine;
    }

    const apiKey = await this.getRiotApiKey();
    if (!apiKey) {
      this.logger.warn('[Spectator] RIOT_API_KEY is not configured');
      throw new ServiceUnavailableException(
        'Hệ thống tra cứu trận trực tiếp đang tạm bảo trì. Vui lòng thử lại sau!',
      );
    }

    try {
      const headers = { 'X-Riot-Token': apiKey };

      // 1. Resolve PUUID via official Riot Account-V1 API
      const accountUrl = `https://${accountRegion}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
        gameName,
      )}/${encodeURIComponent(tagLine)}`;
      const accountRes = await axios.get(accountUrl, { headers, timeout: 8000 });
      const puuid: string | undefined = accountRes.data?.puuid;

      if (!puuid) {
        throw new NotFoundException(
          `Không tìm thấy tài khoản Riot "${gameName}#${tagLine}".`,
        );
      }

      // 2. Query official Riot Spectator-V5 API
      const spectatorUrl = `https://${platformId.toLowerCase()}.api.riotgames.com/lol/spectator/v5/active-games/by-summoner/${encodeURIComponent(
        puuid,
      )}`;
      const liveRes = await axios.get(spectatorUrl, { headers, timeout: 8000 });
      const liveData = liveRes.data;

      // 2.5 Đối chiếu hàng chờ (gameQueueConfigId / gameMode) với loại đơn hàng để tránh xem nhầm ARAM / Đấu Thường / sai chế độ
      const orderServiceType = String(order.serviceType || '').toUpperCase();
      const isRankedOrder = !['LEVELING', 'MASTERY', 'COACHING'].includes(orderServiceType);
      if (isRankedOrder) {
        const orderQueueType = String(
          order.details?.queue_type || order.details?.queueType || 'SOLO_DUO',
        ).toUpperCase();
        const isFlexOrder = orderQueueType === 'FLEX';
        const expectedQueueId = isFlexOrder ? 440 : 420;
        const expectedQueueLabel = isFlexOrder ? 'Xếp hạng Linh Hoạt' : 'Xếp hạng Đơn / Đôi';

        const actualQueueId = Number(liveData?.gameQueueConfigId || 0);
        const actualGameMode = String(liveData?.gameMode || '').toUpperCase();

        const QUEUE_LABELS: Record<number, string> = {
          420: 'Xếp hạng Đơn / Đôi',
          440: 'Xếp hạng Linh Hoạt',
          450: 'ARAM',
          400: 'Đấu Thường (Chọn Ẩn / Cấm Chọn)',
          430: 'Đấu Thường',
          490: 'Đấu Nhanh (Quickplay)',
          1700: 'Võ Đài (Arena)',
          900: 'ARURF',
          1900: 'URF',
          830: 'Đấu với Máy',
          840: 'Đấu với Máy',
          850: 'Đấu với Máy',
          870: 'Đấu với Máy',
          880: 'Đấu với Máy',
          890: 'Đấu với Máy',
          0: 'Tùy Chọn (Custom)',
        };

        const isWrongQueue =
          (actualQueueId > 0 && actualQueueId !== expectedQueueId) ||
          (actualGameMode !== '' && actualGameMode !== 'CLASSIC');

        if (isWrongQueue) {
          const actualQueueLabel =
            QUEUE_LABELS[actualQueueId] ||
            (actualGameMode === 'ARAM'
              ? 'ARAM'
              : actualGameMode === 'CHERRY'
                ? 'Võ Đài (Arena)'
                : actualGameMode || `Queue #${actualQueueId}`);

          throw new BadRequestException(
            `Tài khoản "${gameName}#${tagLine}" hiện đang chơi ${actualQueueLabel} — không thuộc chế độ ${expectedQueueLabel} của đơn hàng này. Hệ thống chỉ hỗ trợ xem trực tiếp các trận đấu thuộc đúng hàng chờ đơn hàng!`,
          );
        }
      }

      const resolvedPlatform = String(liveData?.platformId || platformId).toUpperCase();
      const spectatorHost = PLATFORM_TO_SPECTATOR_HOST[resolvedPlatform];
      const encryptionKey = String(liveData?.observers?.encryptionKey || '').trim();
      const gameId = String(liveData?.gameId || '').trim();

      if (!spectatorHost || !encryptionKey || !/^\d+$/.test(gameId)) {
        throw new ServiceUnavailableException(
          'Không thể trích xuất thông tin Spectator hợp lệ từ máy chủ Riot.',
        );
      }

      const sessionId = `sess_${crypto.randomBytes(24).toString('base64url')}`;
      const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

      const liveMatch = {
        gameMode: String(liveData?.gameMode || 'CLASSIC'),
        gameType: String(liveData?.gameType || 'MATCHED_GAME'),
        mapId: Number(liveData?.mapId || 11),
        gameLengthSeconds: Number(liveData?.gameLength || 0),
        participantCount: Array.isArray(liveData?.participants)
          ? liveData.participants.length
          : 10,
      };

      await this.sessionModel.create({
        sessionId,
        orderId: order._id,
        userId: new mongoose.Types.ObjectId(userId),
        gameCode: 'LOL',
        platformId: resolvedPlatform,
        gameId,
        spectatorHost,
        encryptionKeyEncrypted: encryptSecret(encryptionKey),
        liveMatch,
        expiresAt,
        consumedAt: null,
        launchStatus: 'PENDING',
      });

      this.logger.log(
        `[Spectator] Created single-use session for order ${order.orderCode || order._id} (${resolvedPlatform})`,
      );

      return {
        sessionId,
        deepLink: `leorank://spectate?session=${sessionId}`,
        expiresAt: expiresAt.toISOString(),
        liveMatch,
      };
    } catch (err: any) {
      if (
        err instanceof NotFoundException ||
        err instanceof BadRequestException ||
        err instanceof ForbiddenException ||
        err instanceof ServiceUnavailableException
      ) {
        throw err;
      }

      const status = err?.response?.status;
      this.logger.warn(
        `[Spectator] Riot Spectator-V5 lookup failed (status=${status || 'unknown'}): ${err?.message}`,
      );

      if (status === 404) {
        throw new NotFoundException(
          `Tài khoản "${gameName}#${tagLine}" hiện không ở trong trận đấu trực tiếp nào trên máy chủ ${platformId}.`,
        );
      }
      if (status === 401 || status === 403) {
        this.logger.error(
          `[Spectator] RIOT_API_KEY rejected by Riot API (status=${status}). Please refresh RIOT_API_KEY in Admin Settings or .env!`,
        );
        throw new ServiceUnavailableException(
          'Khóa kết nối máy chủ Riot tạm thời hết hạn. Quản trị viên cần làm mới khóa Riot API trong cài đặt hệ thống!',
        );
      }
      if (status === 429) {
        throw new ServiceUnavailableException(
          'Hệ thống tra cứu đang có nhiều yêu cầu. Vui lòng thử lại sau vài giây!',
        );
      }
      throw new ServiceUnavailableException(
        'Hệ thống tra cứu trận trực tiếp Riot đang tạm bận. Vui lòng thử lại sau ít phút!',
      );
    }
  }

  /**
   * Tiêu thụ phiên spectator 1 lần duy nhất (atomic chống replay).
   * Kiểm tra thiết bị không bị thu hồi trước khi cấp metadata.
   */
  async consumeSession(userId: string, dto: ConsumeSpectatorSessionDto) {
    const userObjId = new mongoose.Types.ObjectId(userId);

    const existingDevice = await this.deviceModel
      .findOne({ userId: userObjId, deviceUuid: dto.deviceUuid })
      .lean();
    if (existingDevice && existingDevice.revokedAt) {
      throw new ForbiddenException(
        'Thiết bị này đã bị thu hồi quyền truy cập. Vui lòng đăng nhập lại.',
      );
    }

    const now = new Date();
    const consumed: any = await this.sessionModel
      .findOneAndUpdate(
        {
          sessionId: dto.sessionId,
          userId: userObjId,
          consumedAt: null,
          expiresAt: { $gt: now },
        },
        {
          $set: {
            consumedAt: now,
            consumedByDeviceUuid: dto.deviceUuid,
          },
        },
        { new: true },
      )
      .lean();

    if (!consumed) {
      const existing = await this.sessionModel
        .findOne({ sessionId: dto.sessionId, userId: userObjId })
        .lean();
      if (!existing) {
        throw new NotFoundException('Phiên xem trận không tồn tại hoặc không thuộc quyền sở hữu của bạn.');
      }
      if (existing.consumedAt) {
        throw new BadRequestException('Phiên xem trận này đã được sử dụng trước đó.');
      }
      throw new BadRequestException('Phiên xem trận đã hết hạn. Vui lòng tạo liên kết mới.');
    }

    return {
      sessionId: consumed.sessionId,
      orderId: String(consumed.orderId),
      gameCode: consumed.gameCode,
      platformId: consumed.platformId,
      gameId: consumed.gameId,
      spectatorHost: consumed.spectatorHost,
      encryptionKey: decryptSecret(consumed.encryptionKeyEncrypted),
      expiresAt: new Date(consumed.expiresAt).toISOString(),
      liveMatch: consumed.liveMatch || null,
    };
  }

  async reportStatus(userId: string, sessionId: string, dto: ReportSpectatorStatusDto) {
    const updated = await this.sessionModel
      .findOneAndUpdate(
        {
          sessionId,
          userId: new mongoose.Types.ObjectId(userId),
        },
        {
          $set: {
            launchStatus: dto.status,
            statusDetail: dto.detail || null,
          },
        },
        { new: true },
      )
      .lean();

    if (!updated) {
      throw new NotFoundException('Không tìm thấy phiên xem trận cần cập nhật trạng thái.');
    }

    this.logger.log(
      `[Spectator] Session ${sessionId.slice(0, 10)}... status updated to ${dto.status}`,
    );

    return {
      success: true,
      sessionId: updated.sessionId,
      launchStatus: updated.launchStatus,
    };
  }
}

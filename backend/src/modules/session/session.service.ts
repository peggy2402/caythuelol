import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as crypto from 'crypto';
import mongoose, { Model } from 'mongoose';

import { IDesktopDevice } from '../../database/schemas/DesktopDevice';
import { IRefreshSession, RefreshClientType } from '../../database/schemas/RefreshSession';
import { IUser } from '../../database/schemas/User';

/** Access Token ngắn hạn cho ứng dụng native (Desktop / Mobile). */
export const NATIVE_ACCESS_TOKEN_TTL_SECONDS = 60 * 60; // 60 phút
const REFRESH_TTL_REMEMBER_MS = 60 * 24 * 60 * 60 * 1000; // 60 ngày (trượt)
const REFRESH_TTL_SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày (trượt)
const REFRESH_ABSOLUTE_MAX_MS = 180 * 24 * 60 * 60 * 1000; // tối đa 180 ngày kể từ lần đăng nhập
/** Cho phép 2 request refresh song song của cùng 1 app mà không bị coi là đánh cắp token. */
const REUSE_GRACE_MS = 10 * 1000;

export interface TokenPairContext {
  clientType: RefreshClientType;
  rememberMe?: boolean;
  deviceUuid?: string;
  userAgent?: string;
  ip?: string;
  /** Giữ nguyên gia đình khi xoay vòng. */
  familyId?: string;
  absoluteExpiresAt?: Date;
  /** Mã phiên active_session_id của thiết bị để gắn vào claim `sid` của JWT. */
  sessionId?: string;
}

export interface TokenPair {
  token: string;
  refreshToken: string;
  expiresIn: number;
  refreshExpiresAt: string;
}

@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    @InjectModel('RefreshSession') private readonly refreshModel: Model<IRefreshSession>,
    @InjectModel('User') private readonly userModel: Model<IUser>,
    @InjectModel('DesktopDevice') private readonly deviceModel: Model<IDesktopDevice>,
    private readonly jwtService: JwtService,
  ) {}

  private hashToken(raw: string): string {
    return crypto.createHash('sha256').update(raw).digest('hex');
  }

  private buildAccessPayload(user: any) {
    return {
      userId: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      isEmailVerified: Boolean(user.isEmailVerified),
      staff_permissions: user.staff_permissions || [],
      ...(user.active_session_id ? { sid: user.active_session_id } : {}),
    };
  }

  /** Cấp cặp Access Token (ngắn) + Refresh Token (dài, xoay vòng). */
  async issueTokenPair(user: any, ctx: TokenPairContext): Promise<TokenPair> {
    const rememberMe = ctx.rememberMe !== false;
    const now = Date.now();
    const familyId = ctx.familyId || crypto.randomBytes(16).toString('hex');
    const absoluteExpiresAt = ctx.absoluteExpiresAt || new Date(now + REFRESH_ABSOLUTE_MAX_MS);
    const slidingExpiry = now + (rememberMe ? REFRESH_TTL_REMEMBER_MS : REFRESH_TTL_SESSION_MS);
    const expiresAt = new Date(Math.min(slidingExpiry, absoluteExpiresAt.getTime()));

    const rawRefresh = `rt_${crypto.randomBytes(48).toString('base64url')}`;
    await this.refreshModel.create({
      userId: new mongoose.Types.ObjectId(String(user._id)),
      familyId,
      tokenHash: this.hashToken(rawRefresh),
      clientType: ctx.clientType,
      deviceUuid: ctx.deviceUuid || '',
      rememberMe,
      userAgent: (ctx.userAgent || '').slice(0, 300),
      ip: (ctx.ip || '').slice(0, 80),
      expiresAt,
      absoluteExpiresAt,
    });

    const effectiveSid = ctx.sessionId || user.active_session_id || undefined;
    const token = this.jwtService.sign(
      this.buildAccessPayload({ ...user, active_session_id: effectiveSid }),
      {
        expiresIn: NATIVE_ACCESS_TOKEN_TTL_SECONDS,
      },
    );

    return {
      token,
      refreshToken: rawRefresh,
      expiresIn: NATIVE_ACCESS_TOKEN_TTL_SECONDS,
      refreshExpiresAt: expiresAt.toISOString(),
    };
  }

  /**
   * Đổi Refresh Token lấy cặp token mới (xoay vòng, dùng 1 lần).
   * Dùng lại token cũ ngoài khoảng ân hạn => nghi bị đánh cắp => thu hồi toàn bộ gia đình.
   */
  async refresh(rawRefreshToken: string, meta: { userAgent?: string; ip?: string } = {}) {
    const raw = String(rawRefreshToken || '').trim();
    if (!raw || raw.length < 20 || raw.length > 300) {
      throw new UnauthorizedException({
        message: 'Refresh token không hợp lệ.',
        code: 'REFRESH_INVALID',
      });
    }
    const tokenHash = this.hashToken(raw);
    const now = new Date();

    // Xoay vòng nguyên tử: chỉ 1 request thắng.
    const claimed = await this.refreshModel.findOneAndUpdate(
      {
        tokenHash,
        usedAt: null,
        revokedAt: null,
        expiresAt: { $gt: now },
        absoluteExpiresAt: { $gt: now },
      },
      { $set: { usedAt: now, lastUsedAt: now } },
      { new: true },
    );

    if (!claimed) {
      const existing = await this.refreshModel.findOne({ tokenHash }).lean();
      if (!existing) {
        throw new UnauthorizedException({
          message: 'Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại.',
          code: 'REFRESH_INVALID',
        });
      }
      if (existing.revokedAt) {
        throw new UnauthorizedException({
          message: 'Phiên đăng nhập đã bị thu hồi. Vui lòng đăng nhập lại.',
          code: 'REFRESH_REVOKED',
        });
      }
      if (existing.usedAt) {
        const sinceUse = Date.now() - new Date(existing.usedAt).getTime();
        if (sinceUse <= REUSE_GRACE_MS) {
          // Race hợp lệ (2 request song song) — không thu hồi, client sẽ dùng token mới đã nhận.
          throw new UnauthorizedException({
            message: 'Refresh đang được xử lý, vui lòng thử lại.',
            code: 'REFRESH_RACE',
          });
        }
        await this.revokeFamily(existing.familyId, 'REUSE_DETECTED');
        this.logger.warn(
          `[Session] Refresh token reuse detected (family ${existing.familyId}, user ${existing.userId}) — family revoked.`,
        );
        throw new UnauthorizedException({
          message: 'Phát hiện phiên bị sử dụng bất thường. Vui lòng đăng nhập lại.',
          code: 'REFRESH_REUSED',
        });
      }
      throw new UnauthorizedException({
        message: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        code: 'REFRESH_EXPIRED',
      });
    }

    const user = await this.userModel.findById(claimed.userId).lean();
    if (!user || (user as any).isBanned) {
      await this.revokeFamily(claimed.familyId, 'USER_INVALID');
      throw new UnauthorizedException({
        message: 'Tài khoản không còn khả dụng.',
        code: 'REFRESH_REVOKED',
      });
    }

    if (claimed.deviceUuid) {
      const device = await this.deviceModel
        .findOne({ userId: claimed.userId, deviceUuid: claimed.deviceUuid })
        .lean();
      if (device?.revokedAt) {
        await this.revokeFamily(claimed.familyId, 'DEVICE_REVOKED');
        throw new UnauthorizedException({
          message: 'Thiết bị này đã bị thu hồi quyền truy cập.',
          code: 'REFRESH_REVOKED',
        });
      }
    }

    if (claimed.deviceUuid && (user as any).active_device_id && claimed.deviceUuid !== (user as any).active_device_id) {
      await this.revokeFamily(claimed.familyId, 'SESSION_REVOKED');
      throw new UnauthorizedException({
        message: 'Tài khoản đã được đăng nhập trên một thiết bị khác.',
        code: 'SESSION_REVOKED',
      });
    }

    const pair = await this.issueTokenPair(user, {
      clientType: claimed.clientType,
      rememberMe: claimed.rememberMe,
      deviceUuid: claimed.deviceUuid || undefined,
      userAgent: meta.userAgent,
      ip: meta.ip,
      familyId: claimed.familyId,
      absoluteExpiresAt: claimed.absoluteExpiresAt,
      sessionId: (user as any).active_session_id || undefined,
    });

    return { success: true, ...pair };
  }

  async revokeFamily(familyId: string, reason: string) {
    await this.refreshModel.updateMany(
      { familyId, revokedAt: null },
      { $set: { revokedAt: new Date(), revokeReason: reason.slice(0, 60) } },
    );
  }

  /** Đăng xuất: thu hồi cả chuỗi refresh của thiết bị đó. */
  async logout(rawRefreshToken: string) {
    const raw = String(rawRefreshToken || '').trim();
    if (!raw) return { success: true };
    const doc = await this.refreshModel.findOne({ tokenHash: this.hashToken(raw) }).lean();
    if (doc) await this.revokeFamily(doc.familyId, 'LOGOUT');
    return { success: true };
  }

  /** Thu hồi mọi phiên refresh của 1 thiết bị Desktop (khi người dùng bấm thu hồi thiết bị). */
  async revokeByDevice(userId: string, deviceUuid: string) {
    if (!deviceUuid) return;
    await this.refreshModel.updateMany(
      {
        userId: new mongoose.Types.ObjectId(userId),
        deviceUuid,
        revokedAt: null,
      },
      { $set: { revokedAt: new Date(), revokeReason: 'DEVICE_REVOKED' } },
    );
  }

  /** Thu hồi mọi phiên native của user (đổi mật khẩu, bị khóa tài khoản...). */
  async revokeAllForUser(userId: string, reason = 'ALL_SESSIONS_REVOKED') {
    await this.refreshModel.updateMany(
      { userId: new mongoose.Types.ObjectId(userId), revokedAt: null },
      { $set: { revokedAt: new Date(), revokeReason: reason.slice(0, 60) } },
    );
  }
}

import {
  Injectable,
  Logger,
  Optional,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import axios from 'axios';

import { IUser, UserRole } from '../../database/schemas/User';
import { IVerificationCode } from '../../database/schemas/VerificationCode';
import { IRefreshSession } from '../../database/schemas/RefreshSession';
import { MailService } from '../../common/mail.service';
import { ExpoPushService } from '../../common/expo-push.service';
import { MarketingBotService } from '../marketing/marketing-bot.service';
import { ChatGateway } from '../chat/chat.gateway';
import {
  decryptShortLivedOtp,
  encryptShortLivedOtp,
  invalidateActiveSessionCache,
  maskEmailAddress,
  maskIpAddress,
  parseDeviceLabel,
  setCachedActiveSessionId,
} from '../../common/utils/session-cache.util';
import { RegisterDto } from './dto/register.dto';
import {
  LoginDto,
  VerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  ChangePasswordDto,
  VerifyDeviceOtpDto,
  ResendDeviceOtpDto,
  DenyDeviceOtpDto,
} from './dto/auth.dto';

export interface LoginClientMeta {
  userAgent?: string;
  ip?: string;
}

const DEVICE_OTP_TTL_MS = 5 * 60 * 1000;
const DEVICE_OTP_MAX_ATTEMPTS = 5;

export function generateSecureOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function shouldRequireDeviceOtp(params: {
  activeSessionId?: string | null;
  activeDeviceId?: string | null;
  incomingDeviceId?: string | null;
}): boolean {
  const activeSid = String(params.activeSessionId || '').trim();
  const activeDid = String(params.activeDeviceId || '').trim();
  const incomingDid = String(params.incomingDeviceId || '').trim();
  if (!activeSid || !activeDid) return false;
  if (!incomingDid) return true;
  return activeDid !== incomingDid;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('VerificationCode')
    private verificationCodeModel: Model<IVerificationCode>,
    @InjectModel('RefreshSession')
    private refreshSessionModel: Model<IRefreshSession>,
    private jwtService: JwtService,
    private mailService: MailService,
    private marketingBotService: MarketingBotService,
    private chatGateway: ChatGateway,
    @Optional() private expoPushService?: ExpoPushService,
  ) {}

  private notifyOldMobileDevicePush(
    userId: string,
    payload: {
      challengeToken: string;
      otp: string;
      deviceLabel: string;
      ip: string;
      requestedAt: string;
      expiresAt: string;
    },
  ) {
    if (!this.expoPushService) return;
    this.expoPushService
      .sendToUsers([userId], {
        title: 'Mã OTP đăng nhập thiết bị mới',
        body: `Mã OTP: ${payload.otp} — Yêu cầu từ ${payload.deviceLabel} (${payload.ip}). Chỉ nhập nếu chính bạn thao tác.`,
        priority: 'high',
        channelId: 'coaching-alarm',
        data: {
          type: 'DEVICE_LOGIN_OTP',
          challengeToken: payload.challengeToken,
          otp: payload.otp,
          deviceLabel: payload.deviceLabel,
          ip: payload.ip,
          requestedAt: payload.requestedAt,
          expiresAt: payload.expiresAt,
        },
      })
      .catch((err) => {
        this.logger.warn(`[ExpoPush] Lỗi gửi Push OTP thiết bị mới tới user ${userId}: ${err?.message}`);
      });
  }

  private signUserJwt(user: any, sessionId: string): string {
    return this.jwtService.sign({
      userId: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      isEmailVerified: Boolean(user.isEmailVerified),
      staff_permissions: user.staff_permissions || [],
      sid: sessionId,
    });
  }

  private async activateSingleSession(
    user: any,
    options: {
      deviceId?: string | null;
      deviceLabel?: string | null;
      forceKickPrevious?: boolean;
    } = {},
  ): Promise<{ sessionId: string; token: string }> {
    const userId = String(user._id);
    const prevSessionId = user.active_session_id || null;
    const prevDeviceId = user.active_device_id || null;
    const nextSessionId = crypto.randomBytes(16).toString('hex');
    const cleanDeviceId = String(options.deviceId || '').trim() || nextSessionId;
    const cleanLabel = String(options.deviceLabel || '').trim() || 'Thiết bị không xác định';

    user.active_session_id = nextSessionId;
    user.active_device_id = cleanDeviceId;
    user.active_device_label = cleanLabel;
    user.active_session_updated_at = new Date();
    await user.save();

    setCachedActiveSessionId(userId, nextSessionId);

    const isDifferentDevice =
      Boolean(prevSessionId && prevDeviceId && prevDeviceId !== cleanDeviceId);

    if (options.forceKickPrevious || isDifferentDevice) {
      // Thu hồi toàn bộ RefreshSession của các thiết bị khác (nếu dùng Desktop/Mobile native)
      await this.refreshSessionModel
        .updateMany(
          {
            userId: user._id,
            revokedAt: null,
            deviceUuid: { $ne: cleanDeviceId },
          },
          {
            $set: {
              revokedAt: new Date(),
              revokeReason: 'NEW_DEVICE_LOGIN',
            },
          },
        )
        .catch(() => undefined);

      // Bắn sự kiện đăng xuất tức thì tới các socket của thiết bị cũ
      this.chatGateway.emitForceLogout(userId, nextSessionId, {
        reason: 'NEW_DEVICE_LOGIN',
        newDeviceLabel: cleanLabel,
        message: `Tài khoản của bạn vừa được đăng nhập trên ${cleanLabel}. Phiên hiện tại đã kết thúc.`,
      });
    }

    const token = this.signUserJwt(user, nextSessionId);
    return { sessionId: nextSessionId, token };
  }

  async register(dto: RegisterDto) {
    const t0 = Date.now();
    const { username, email, password, phoneNumber } = dto;
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    const usernameRegex = /^[a-zA-Z0-9]+$/;
    if (!usernameRegex.test(cleanUsername)) {
      throw new BadRequestException('Tên đăng nhập chỉ được chứa chữ cái và số (không dấu, không khoảng trắng, không ký tự đặc biệt)');
    }

    const t1 = Date.now();
    const existingUser = await this.userModel.findOne({
      $or: [{ email: cleanEmail }, { username: cleanUsername }],
    });
    const t2 = Date.now();

    if (existingUser) {
      // YÊU CẦU 3: Nếu tài khoản cũ CHƯA VERIFY OTP -> Cho phép cập nhật thông tin và cấp lại OTP mới
      if (!existingUser.isEmailVerified) {
        this.logger.log(`[Register] User [${existingUser.username} | ${existingUser.email}] chưa kích hoạt OTP. Cập nhật thông tin và cấp mã OTP mới.`);
        const salt = await bcrypt.genSalt(10);
        existingUser.password_hash = await bcrypt.hash(password, salt);
        if (phoneNumber) existingUser.phoneNumber = phoneNumber;
        await existingUser.save();
      } else {
        // ĐÃ VERIFY -> Báo trùng
        if (existingUser.email?.toLowerCase() === cleanEmail) {
          throw new BadRequestException('Email này đã được sử dụng');
        }
        if (existingUser.username === cleanUsername) {
          throw new BadRequestException('Tên đăng nhập này đã tồn tại');
        }
        throw new BadRequestException('Email hoặc Tên đăng nhập đã tồn tại');
      }
    } else {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const newUser = new this.userModel({
        username: cleanUsername,
        email: cleanEmail,
        password_hash: passwordHash,
        role: UserRole.CUSTOMER,
        phoneNumber: phoneNumber || '',
        isEmailVerified: false,
        platform: 'EMAIL',
        wallet_balance: 0,
        pending_balance: 0,
        profile: { avatar: '/default-avatar.png' },
      });
      await newUser.save();
      void this.marketingBotService.notifyNewUserRealtime(newUser.username);
    }
    const t3 = Date.now();

    // Sinh mã OTP 6 số ngẫu nhiên
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 phút

    // YÊU CẦU 4: Hash OTP trước khi lưu vào Database
    const otpHash = await bcrypt.hash(otp, 8);

    await this.verificationCodeModel.deleteMany({ email: cleanEmail, type: 'EMAIL_VERIFICATION' });
    await this.verificationCodeModel.create({
      email: cleanEmail,
      code: otpHash,
      type: 'EMAIL_VERIFICATION',
      expiresAt,
      attempts: 0,
    });
    const t4 = Date.now();

    this.logger.log(
      `[Register Timing] CheckUser: ${t2 - t1}ms | SaveUser: ${t3 - t2}ms | SaveOTP: ${t4 - t3}ms | Total Response Time: ${t4 - t0}ms`,
    );

    // Gửi email OTP trong background (Fire-and-forget, tuyệt đối KHÔNG await để response < 1s)
    this.mailService.sendOtpEmail(cleanEmail, otp, 'VERIFICATION').catch((err) => {
      this.logger.error(`[MailService] Lỗi gửi OTP đăng ký tới ${cleanEmail}:`, err);
    });

    return {
      success: true,
      email: cleanEmail,
      message: 'Đăng ký thành công. Vui lòng kiểm tra email để lấy mã OTP.',
    };
  }

  async login(dto: LoginDto, meta?: LoginClientMeta) {
    const { identifier, password } = dto;
    const cleanId = identifier.trim();
    const escapedId = cleanId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const user = await this.userModel
      .findOne({
        $or: [
          { email: new RegExp(`^${escapedId}$`, 'i') },
          { username: new RegExp(`^${escapedId}$`, 'i') },
        ],
      })
      .select('+password_hash');

    if (!user || !user.password_hash) {
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu không chính xác');
    }

    if (user.isBanned) {
      // Cơ chế Auto-unban: Nếu đã hết hạn khóa thì tự động mở
      if (user.banned_until && new Date() > new Date(user.banned_until)) {
        user.isBanned = false;
        user.banned_until = null;
        user.ban_reason = null;
        user.banned_at = null;
        await user.save();
      } else {
        const timeStr = user.banned_until
          ? `đến ${new Date(user.banned_until).toLocaleString('vi-VN')}`
          : 'vĩnh viễn';
        const reasonStr = user.ban_reason ? ` Lý do: "${user.ban_reason}".` : '';
        throw new ForbiddenException({
          message: `Tài khoản của bạn đã bị khóa ${timeStr}.${reasonStr} Vui lòng liên hệ Admin để được hỗ trợ.`,
          isBanned: true,
          bannedUntil: user.banned_until,
          banReason: user.ban_reason,
        });
      }
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      throw new UnauthorizedException('Tài khoản hoặc mật khẩu không chính xác');
    }

    // YÊU CẦU 3: Nếu tài khoản chưa xác thực OTP -> Không cấp token, sinh OTP mới và trả requireVerification
    if (!user.isEmailVerified) {
      const lowerEmail = user.email.toLowerCase();

      // Kiểm tra rate limit: tối thiểu 60s giữa 2 lần gửi OTP
      const existingRecord = await this.verificationCodeModel.findOne({
        email: lowerEmail,
        type: 'EMAIL_VERIFICATION',
      });

      const lastSentTime = existingRecord ? new Date((existingRecord as any).updatedAt || (existingRecord as any).createdAt).getTime() : 0;
      const canSendNew = Date.now() - lastSentTime > 60 * 1000;

      if (canSendNew || !existingRecord) {
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
        const otpHash = await bcrypt.hash(otp, 8);

        await this.verificationCodeModel.deleteMany({ email: lowerEmail, type: 'EMAIL_VERIFICATION' });
        await this.verificationCodeModel.create({
          email: lowerEmail,
          code: otpHash,
          type: 'EMAIL_VERIFICATION',
          expiresAt,
          attempts: 0,
        });

        this.mailService.sendOtpEmail(user.email, otp, 'VERIFICATION').catch((err) => {
          this.logger.error(`[MailService] Lỗi gửi OTP kích hoạt lại tới ${user.email}:`, err);
        });
      }

      return {
        success: false,
        requireVerification: true,
        email: user.email,
        message: 'Tài khoản chưa được kích hoạt. Mã OTP đã được gửi tới email của bạn.',
      };
    }

    const incomingDeviceId = String(dto.deviceUuid || '').trim();
    const deviceLabel = parseDeviceLabel(meta?.userAgent, dto.clientType);
    const maskedIp = maskIpAddress(meta?.ip);

    // Cơ chế Login 1 thiết bị: Nếu tài khoản đang có phiên hoạt động trên thiết bị KHÁC -> yêu cầu OTP
    // Ngoại lệ: Role ADMIN bỏ qua bước OTP thiết bị mới (nhưng vẫn đá phiên cũ) để tránh kẹt khi email admin nội bộ không nhận thư.
    const isAdminAccount = user.role === UserRole.ADMIN;
    if (
      !isAdminAccount &&
      shouldRequireDeviceOtp({
        activeSessionId: user.active_session_id,
        activeDeviceId: user.active_device_id,
        incomingDeviceId,
      })
    ) {
      const userId = String(user._id);
      const otp = generateSecureOtpCode();
      const challengeToken = crypto.randomBytes(24).toString('hex');
      const challengeDeviceId = incomingDeviceId || `pending_${crypto.randomBytes(8).toString('hex')}`;
      const requestedAtIso = new Date().toISOString();
      const expiresAt = new Date(Date.now() + DEVICE_OTP_TTL_MS);
      const otpHash = await bcrypt.hash(otp, 8);
      const otpEncrypted = encryptShortLivedOtp(otp);

      // Đóng các popup OTP cũ (nếu có) và dọn bản ghi cũ
      const oldChallenges = await this.verificationCodeModel
        .find({ userId: user._id, type: 'NEW_DEVICE_LOGIN' })
        .select('challengeToken')
        .lean();
      for (const old of oldChallenges) {
        if (old.challengeToken) {
          this.chatGateway.emitDeviceOtpDismissed(userId, old.challengeToken);
        }
      }
      await this.verificationCodeModel.deleteMany({
        userId: user._id,
        type: 'NEW_DEVICE_LOGIN',
      });

      const otpPayload = {
        challengeToken,
        otp,
        deviceLabel,
        ip: maskedIp,
        requestedAt: requestedAtIso,
        expiresAt: expiresAt.toISOString(),
      };

      // Ưu tiên bắn OTP realtime tới thiết bị cũ đang online (chỉ socket đã xác thực JWT)
      const deliveredSockets = this.chatGateway.emitDeviceLoginOtp(
        userId,
        user.active_session_id,
        otpPayload,
      );

      // Luôn gửi kèm Push Notification ưu tiên cao tới thiết bị Mobile cũ (kể cả khi app nền / khóa màn hình)
      this.notifyOldMobileDevicePush(userId, otpPayload);

      const deliveryChannel: 'DEVICE' | 'EMAIL' = deliveredSockets > 0 ? 'DEVICE' : 'EMAIL';

      await this.verificationCodeModel.create({
        email: user.email.toLowerCase(),
        code: otpHash,
        otpEncrypted,
        type: 'NEW_DEVICE_LOGIN',
        userId: user._id,
        challengeToken,
        deviceId: challengeDeviceId,
        deviceLabel,
        ip: maskedIp,
        deliveryChannel,
        expiresAt,
        attempts: 0,
      });

      if (deliveryChannel === 'EMAIL') {
        this.mailService
          .sendOtpEmail(user.email, otp, 'NEW_DEVICE_LOGIN')
          .catch((err) => {
            this.logger.error(`[MailService] Lỗi gửi OTP thiết bị mới tới ${user.email}:`, err);
          });
      }

      const maskedEmail = maskEmailAddress(user.email);
      const oldDeviceLabel = user.active_device_label || 'Thiết bị đang đăng nhập';

      return {
        success: false,
        requireDeviceOtp: true,
        challengeToken,
        deviceUuid: challengeDeviceId,
        deliveryChannel,
        oldDeviceLabel,
        newDeviceLabel: deviceLabel,
        maskedEmail,
        expiresAt: expiresAt.toISOString(),
        message:
          deliveryChannel === 'DEVICE'
            ? `Tài khoản đang đăng nhập trên ${oldDeviceLabel}. Vui lòng nhập mã OTP 6 số vừa hiển thị trên thiết bị đó.`
            : `Tài khoản đang đăng nhập trên ${oldDeviceLabel} (hiện ngoại tuyến). Mã OTP 6 số đã được gửi tới email ${maskedEmail}.`,
      };
    }

    const { token, sessionId } = await this.activateSingleSession(user, {
      deviceId: incomingDeviceId,
      deviceLabel,
      forceKickPrevious: isAdminAccount,
    });

    return {
      success: true,
      message: 'Đăng nhập thành công',
      token,
      sessionId,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        platform: (user as any).platform || 'EMAIL',
        wallet_balance: user.wallet_balance,
        profile: user.profile,
        staff_permissions: user.staff_permissions || [],
        listEventJoined: (user as any).listEventJoined || [],
      },
    };
  }

  async verifyDeviceLoginOtp(dto: VerifyDeviceOtpDto, meta?: LoginClientMeta) {
    const challengeToken = String(dto.challengeToken || '').trim();
    const otp = String(dto.otp || '').trim();
    const incomingDeviceId = String(dto.deviceUuid || '').trim();

    if (!/^\d{6}$/.test(otp)) {
      throw new BadRequestException('Mã OTP phải gồm đúng 6 chữ số.');
    }

    const record = await this.verificationCodeModel.findOne({
      challengeToken,
      type: 'NEW_DEVICE_LOGIN',
    });

    if (!record || new Date() > new Date(record.expiresAt)) {
      if (record) {
        await this.verificationCodeModel.deleteOne({ _id: record._id }).catch(() => undefined);
      }
      throw new BadRequestException(
        'Yêu cầu xác thực không tồn tại, đã hết hạn hoặc đã bị từ chối từ thiết bị cũ.',
      );
    }

    if (record.deviceId && incomingDeviceId && record.deviceId !== incomingDeviceId) {
      throw new BadRequestException(
        'Yêu cầu xác thực không khớp với thiết bị đang đăng nhập. Vui lòng thử lại.',
      );
    }

    if ((record.attempts || 0) >= DEVICE_OTP_MAX_ATTEMPTS) {
      await this.verificationCodeModel.deleteOne({ _id: record._id });
      if (record.userId) {
        this.chatGateway.emitDeviceOtpDismissed(String(record.userId), challengeToken);
      }
      throw new BadRequestException(
        'Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng đăng nhập lại để tạo mã mới.',
      );
    }

    const isMatch = await bcrypt.compare(otp, record.code);
    if (!isMatch) {
      record.attempts = (record.attempts || 0) + 1;
      await record.save();
      const remaining = DEVICE_OTP_MAX_ATTEMPTS - record.attempts;
      if (remaining <= 0) {
        await this.verificationCodeModel.deleteOne({ _id: record._id });
        if (record.userId) {
          this.chatGateway.emitDeviceOtpDismissed(String(record.userId), challengeToken);
        }
        throw new BadRequestException(
          'Bạn đã nhập sai mã OTP quá 5 lần. Vui lòng đăng nhập lại để tạo mã mới.',
        );
      }
      throw new BadRequestException(
        `Mã OTP không chính xác. Bạn còn lại ${remaining} lần thử.`,
      );
    }

    const user = record.userId
      ? await this.userModel.findById(record.userId)
      : await this.userModel.findOne({ email: record.email.toLowerCase() });

    if (!user) {
      await this.verificationCodeModel.deleteOne({ _id: record._id });
      throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
    }

    if (user.isBanned && (!user.banned_until || new Date() <= new Date(user.banned_until))) {
      await this.verificationCodeModel.deleteOne({ _id: record._id });
      throw new ForbiddenException('Tài khoản của bạn hiện đang bị khóa.');
    }

    const userId = String(user._id);
    await this.verificationCodeModel.deleteOne({ _id: record._id });
    this.chatGateway.emitDeviceOtpDismissed(userId, challengeToken);

    const finalDeviceId = incomingDeviceId || record.deviceId || undefined;
    const finalDeviceLabel = record.deviceLabel || parseDeviceLabel(meta?.userAgent, dto.clientType);

    const { token, sessionId } = await this.activateSingleSession(user, {
      deviceId: finalDeviceId,
      deviceLabel: finalDeviceLabel,
      forceKickPrevious: true,
    });

    return {
      success: true,
      message: 'Xác thực thiết bị mới thành công. Thiết bị cũ đã được đăng xuất.',
      token,
      sessionId,
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        platform: (user as any).platform || 'EMAIL',
        wallet_balance: user.wallet_balance,
        profile: user.profile,
        staff_permissions: user.staff_permissions || [],
        listEventJoined: (user as any).listEventJoined || [],
      },
    };
  }

  async resendDeviceLoginOtp(dto: ResendDeviceOtpDto, meta?: LoginClientMeta) {
    const challengeToken = String(dto.challengeToken || '').trim();
    const incomingDeviceId = String(dto.deviceUuid || '').trim();

    const record = await this.verificationCodeModel.findOne({
      challengeToken,
      type: 'NEW_DEVICE_LOGIN',
    });

    if (!record) {
      throw new BadRequestException(
        'Phiên xác thực đã hết hạn hoặc bị từ chối. Vui lòng đăng nhập lại.',
      );
    }

    if (record.deviceId && incomingDeviceId && record.deviceId !== incomingDeviceId) {
      throw new BadRequestException('Phiên xác thực không khớp với thiết bị hiện tại.');
    }

    const user = record.userId
      ? await this.userModel.findById(record.userId)
      : await this.userModel.findOne({ email: record.email.toLowerCase() });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng.');
    }

    const switchingToEmail = Boolean(dto.preferEmail && record.deliveryChannel !== 'EMAIL');
    const lastUpdated = new Date((record as any).updatedAt || (record as any).createdAt).getTime();
    const cooldownMs = dto.preferEmail ? 60 * 1000 : 30 * 1000;
    const elapsedMs = Date.now() - lastUpdated;

    if (!switchingToEmail && elapsedMs < cooldownMs) {
      const waitSec = Math.ceil((cooldownMs - elapsedMs) / 1000);
      throw new BadRequestException(`Vui lòng đợi ${waitSec} giây trước khi gửi lại mã OTP.`);
    }

    const otp = generateSecureOtpCode();
    const requestedAtIso = new Date().toISOString();
    const expiresAt = new Date(Date.now() + DEVICE_OTP_TTL_MS);
    const otpHash = await bcrypt.hash(otp, 8);
    const otpEncrypted = encryptShortLivedOtp(otp);
    const userId = String(user._id);
    const deviceLabel = record.deviceLabel || parseDeviceLabel(meta?.userAgent);
    const maskedIp = record.ip || maskIpAddress(meta?.ip);

    const otpPayload = {
      challengeToken,
      otp,
      deviceLabel,
      ip: maskedIp,
      requestedAt: requestedAtIso,
      expiresAt: expiresAt.toISOString(),
    };

    let deliveryChannel: 'DEVICE' | 'EMAIL' = 'EMAIL';
    if (!dto.preferEmail) {
      const delivered = this.chatGateway.emitDeviceLoginOtp(userId, user.active_session_id, otpPayload);
      this.notifyOldMobileDevicePush(userId, otpPayload);
      deliveryChannel = delivered > 0 ? 'DEVICE' : 'EMAIL';
    }

    record.code = otpHash;
    record.otpEncrypted = otpEncrypted;
    record.attempts = 0;
    record.expiresAt = expiresAt;
    record.deliveryChannel = deliveryChannel;
    await record.save();

    if (deliveryChannel === 'EMAIL') {
      this.mailService.sendOtpEmail(user.email, otp, 'NEW_DEVICE_LOGIN').catch((err) => {
        this.logger.error(`[MailService] Lỗi gửi lại OTP thiết bị mới tới ${user.email}:`, err);
      });
    }

    const maskedEmail = maskEmailAddress(user.email);
    return {
      success: true,
      deliveryChannel,
      maskedEmail,
      expiresAt: expiresAt.toISOString(),
      message:
        deliveryChannel === 'DEVICE'
          ? 'Đã gửi lại mã OTP 6 số mới lên thiết bị đang đăng nhập.'
          : `Đã gửi mã OTP 6 số mới tới email ${maskedEmail}.`,
    };
  }

  async denyDeviceLoginOtp(userId: string, dto: DenyDeviceOtpDto) {
    const challengeToken = String(dto.challengeToken || '').trim();
    if (!challengeToken) {
      throw new BadRequestException('Thiếu mã phiên xác thực cần từ chối.');
    }

    await this.verificationCodeModel.deleteOne({
      userId,
      challengeToken,
      type: 'NEW_DEVICE_LOGIN',
    });

    this.chatGateway.emitDeviceOtpDismissed(String(userId), challengeToken);
    return {
      success: true,
      message: 'Đã từ chối yêu cầu đăng nhập từ thiết bị lạ.',
    };
  }

  /**
   * Trả về yêu cầu OTP đăng nhập thiết bị mới đang chờ (nếu có) CHỈ cho đúng phiên thiết bị cũ đang hoạt động.
   * Giúp thiết bị cũ (Mobile vừa mở từ nền / vừa kết nối lại mạng hoặc Web vừa focus tab) không bao giờ bị lỡ mã OTP.
   */
  async getPendingDeviceLoginOtp(userId: string, callerSessionId?: string | null) {
    if (!userId) {
      return { success: true, pending: null };
    }

    const user = await this.userModel
      .findById(userId)
      .select('active_session_id')
      .lean();

    const activeSid = String((user as any)?.active_session_id || '').trim();
    const reqSid = String(callerSessionId || '').trim();

    if (!user || (activeSid && reqSid !== activeSid)) {
      return { success: true, pending: null };
    }

    const record = await this.verificationCodeModel.findOne({
      userId,
      type: 'NEW_DEVICE_LOGIN',
      expiresAt: { $gt: new Date() },
    });

    if (!record || !record.challengeToken || !record.otpEncrypted) {
      return { success: true, pending: null };
    }

    const otp = decryptShortLivedOtp(record.otpEncrypted);
    if (!otp) {
      return { success: true, pending: null };
    }

    return {
      success: true,
      pending: {
        challengeToken: record.challengeToken,
        otp,
        deviceLabel: record.deviceLabel || 'Thiết bị mới',
        ip: record.ip || 'Không rõ',
        requestedAt: new Date((record as any).updatedAt || (record as any).createdAt || Date.now()).toISOString(),
        expiresAt: new Date(record.expiresAt).toISOString(),
      },
    };
  }

  async logoutSession(userId: string, sessionId?: string | null) {
    if (!userId) return;
    const filter: Record<string, any> = { _id: userId };
    if (sessionId) {
      filter.active_session_id = sessionId;
    }
    await this.userModel
      .updateOne(filter, {
        $set: {
          active_session_id: null,
          active_device_id: null,
          active_device_label: null,
          active_session_updated_at: new Date(),
        },
      })
      .catch(() => undefined);
    invalidateActiveSessionCache(String(userId));
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const { email, otp } = dto;
    const lowerEmail = email.trim().toLowerCase();

    const record = await this.verificationCodeModel.findOne({
      email: lowerEmail,
      type: 'EMAIL_VERIFICATION',
    });

    if (!record) {
      throw new BadRequestException('Mã xác thực không tồn tại hoặc đã hết hạn');
    }

    // YÊU CẦU 4: Giới hạn tối đa 5 lần thử
    if (record.attempts >= 5) {
      await this.verificationCodeModel.deleteOne({ _id: record._id });
      throw new BadRequestException('Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu gửi lại mã mới.');
    }

    // So khớp mã OTP (hỗ trợ cả hash bcrypt lẫn plain text cũ)
    let isMatch = false;
    if (record.code.startsWith('$2')) {
      isMatch = await bcrypt.compare(otp, record.code);
    } else {
      isMatch = record.code === otp;
    }

    if (!isMatch) {
      record.attempts = (record.attempts || 0) + 1;
      await record.save();
      const remaining = 5 - record.attempts;
      throw new BadRequestException(`Mã xác thực không chính xác. Bạn còn lại ${remaining} lần thử.`);
    }

    const user = await this.userModel.findOne({ email: lowerEmail });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản người dùng');
    }

    user.isEmailVerified = true;
    await this.verificationCodeModel.deleteOne({ _id: record._id });

    const { token } = await this.activateSingleSession(user, {
      forceKickPrevious: false,
    });

    const userObj = user.toObject();
    delete (userObj as any).password_hash;

    return {
      success: true,
      message: 'Xác thực tài khoản thành công',
      token,
      user: userObj,
    };
  }

  async resendOtp(email: string) {
    const lowerEmail = email.trim().toLowerCase();
    const user = await this.userModel.findOne({ email: lowerEmail });
    if (!user) {
      throw new NotFoundException('Email chưa được đăng ký trong hệ thống');
    }

    const existingRecord = await this.verificationCodeModel.findOne({
      email: lowerEmail,
      type: 'EMAIL_VERIFICATION',
    });

    // Rate limit: Tối thiểu 60s giữa 2 lần gửi lại
    if (existingRecord) {
      const lastSentTime = new Date((existingRecord as any).updatedAt || (existingRecord as any).createdAt).getTime();
      const timeSinceLast = Date.now() - lastSentTime;
      if (timeSinceLast < 60 * 1000) {
        const waitSec = Math.ceil((60 * 1000 - timeSinceLast) / 1000);
        throw new BadRequestException(`Vui lòng đợi ${waitSec} giây trước khi yêu cầu mã mới.`);
      }
    }

    await this.verificationCodeModel.deleteMany({ email: lowerEmail, type: 'EMAIL_VERIFICATION' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const otpHash = await bcrypt.hash(otp, 8);

    await this.verificationCodeModel.create({
      email: lowerEmail,
      code: otpHash,
      type: 'EMAIL_VERIFICATION',
      expiresAt,
      attempts: 0,
    });

    this.mailService.sendOtpEmail(lowerEmail, otp, 'VERIFICATION').catch((err) => {
      this.logger.error(`[MailService] Lỗi gửi lại OTP tới ${lowerEmail}:`, err);
    });

    return { success: true, message: 'Mã xác thực mới đã được gửi về email của bạn' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const { email } = dto;
    const lowerEmail = email.toLowerCase();
    const user = await this.userModel.findOne({ email: lowerEmail });
    if (!user) {
      throw new NotFoundException('Email không tồn tại trong hệ thống');
    }

    await this.verificationCodeModel.deleteMany({ email: lowerEmail, type: 'PASSWORD_RESET' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.verificationCodeModel.create({
      email: lowerEmail,
      code: otp,
      type: 'PASSWORD_RESET',
      expiresAt,
    });

    await this.mailService.sendOtpEmail(lowerEmail, otp, 'PASSWORD_RESET');
    return { success: true, message: 'Mã đặt lại mật khẩu đã được gửi đến email của bạn' };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const { email, otp, newPassword } = dto;
    const lowerEmail = email.toLowerCase();

    const record = await this.verificationCodeModel.findOne({
      email: lowerEmail,
      type: 'PASSWORD_RESET',
    });

    if (!record || record.code !== otp) {
      throw new BadRequestException('Mã xác thực không chính xác hoặc đã hết hạn');
    }

    const user = await this.userModel.findOne({ email: lowerEmail });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản');
    }

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    await user.save();

    await this.verificationCodeModel.deleteOne({ _id: record._id });
    return { success: true, message: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const oldPassword = dto.oldPassword || dto.currentPassword;
    if (!oldPassword) {
      throw new BadRequestException('Vui lòng nhập mật khẩu hiện tại');
    }

    const { newPassword } = dto;
    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      throw new BadRequestException('Mật khẩu mới phải có ít nhất 6 ký tự');
    }

    const user = await this.userModel.findById(userId).select('+password_hash');
    if (!user) {
      throw new NotFoundException('Người dùng không tồn tại');
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password_hash);
    if (!isMatch) {
      throw new BadRequestException('Mật khẩu hiện tại không chính xác');
    }

    const salt = await bcrypt.genSalt(10);
    user.password_hash = await bcrypt.hash(newPassword, salt);
    await user.save();

    return { success: true, message: 'Đổi mật khẩu thành công' };
  }

  async googleAuthCallback(code: string, redirectUri: string) {
    const tokenRes = await axios.post('https://oauth2.googleapis.com/token', {
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: redirectUri,
    });

    const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenRes.data.access_token}` },
    });
    const googleUser = userRes.data;

    let user = await this.userModel.findOne({ email: googleUser.email.toLowerCase() });
    if (!user) {
      const randomPassword = Math.random().toString(36).slice(-10);
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(randomPassword, salt);

      let baseUsername = googleUser.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '');
      const existingUser = await this.userModel.findOne({ username: baseUsername });
      if (existingUser) {
        baseUsername += Math.floor(Math.random() * 1000);
      }

      user = new this.userModel({
        username: baseUsername,
        email: googleUser.email.toLowerCase(),
        password_hash: passwordHash,
        role: UserRole.CUSTOMER,
        isEmailVerified: true,
        platform: 'GOOGLE',
        wallet_balance: 0,
        pending_balance: 0,
        profile: { avatar: googleUser.picture || '' },
      });
      await user.save();
    }

    const { token } = await this.activateSingleSession(user, {
      deviceLabel: 'Google OAuth',
      forceKickPrevious: true,
    });

    return { token, user };
  }
}


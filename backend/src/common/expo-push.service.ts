import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import axios from 'axios';
import { IUser } from '../database/schemas/User';

export interface ExpoPushPayload {
  title: string;
  body: string;
  priority?: 'high' | 'default';
  channelId?: 'coaching-alarm' | 'default';
  data?: {
    link?: string;
    discordVoiceUrl?: string;
    orderId?: string;
    type?: string;
    challengeToken?: string;
    otp?: string;
    deviceLabel?: string;
    ip?: string;
    requestedAt?: string;
    expiresAt?: string;
  };
}

@Injectable()
export class ExpoPushService {
  private readonly logger = new Logger(ExpoPushService.name);

  constructor(@Optional() @InjectModel('User') private readonly userModel?: Model<IUser>) {}

  private isValidExpoPushToken(token: string): boolean {
    const t = String(token || '').trim();
    return /^Expo(nent)?PushToken\[[^\]]+\]$/.test(t);
  }

  /**
   * Đăng ký / cập nhật Expo Push Token (FCM Android + APNs iOS) cho user (tối đa 5 thiết bị gần nhất)
   */
  async registerToken(
    userId: string,
    params: { token: string; platform?: 'ios' | 'android' | 'web'; deviceName?: string },
  ) {
    if (!this.userModel) return { success: false };
    const cleanToken = String(params.token || '').trim();
    if (!this.isValidExpoPushToken(cleanToken)) {
      return { success: false, message: 'Expo Push Token không hợp lệ' };
    }

    const user = await this.userModel.findById(userId);
    if (!user) return { success: false };

    if (!user.profile) user.profile = {};
    const existing = Array.isArray(user.profile.push_tokens) ? user.profile.push_tokens : [];
    const filtered = existing.filter((item) => item?.token && item.token !== cleanToken);
    filtered.unshift({
      token: cleanToken,
      platform: params.platform || 'android',
      deviceName: params.deviceName ? String(params.deviceName).slice(0, 80) : undefined,
      updatedAt: new Date(),
    });

    user.profile.push_tokens = filtered.slice(0, 5);
    user.markModified('profile');
    await user.save();

    return { success: true, count: user.profile.push_tokens.length };
  }

  /**
   * Xóa Expo Push Token khi người dùng đăng xuất khỏi app mobile
   */
  async unregisterToken(userId: string, token: string) {
    if (!this.userModel || !token) return { success: false };
    const cleanToken = String(token).trim();
    await this.userModel.updateOne(
      { _id: new Types.ObjectId(userId) },
      { $pull: { 'profile.push_tokens': { token: cleanToken } } },
    );
    return { success: true };
  }

  /**
   * Bắn Push Notification ưu tiên cao tới tất cả thiết bị đã đăng ký của danh sách userIds.
   * - Android: channelId 'coaching-alarm' (âm thanh + rung mạnh + priority high)
   * - iOS: interruptionLevel 'time-sensitive' + sound 'default' (xuyên Focus mode, duyệt App Store 100%)
   */
  async sendToUsers(
    userIds: Array<string | Types.ObjectId>,
    payload: ExpoPushPayload,
  ): Promise<void> {
    if (!this.userModel || userIds.length === 0) return;

    const validIds = Array.from(
      new Set(
        userIds
          .map((id) => id?.toString())
          .filter((id): id is string => Boolean(id && Types.ObjectId.isValid(id))),
      ),
    ).map((id) => new Types.ObjectId(id));

    if (validIds.length === 0) return;

    try {
      const users = await this.userModel
        .find({ _id: { $in: validIds }, 'profile.push_tokens.0': { $exists: true } })
        .select('_id profile.push_tokens')
        .lean();

      const messages: Array<Record<string, any>> = [];
      const tokenOwnerMap = new Map<string, string>();

      for (const u of users) {
        const tokens = Array.isArray((u as any)?.profile?.push_tokens)
          ? (u as any).profile.push_tokens
          : [];
        for (const entry of tokens) {
          const t = String(entry?.token || '').trim();
          if (!this.isValidExpoPushToken(t) || tokenOwnerMap.has(t)) continue;
          tokenOwnerMap.set(t, String(u._id));

          const isAlarm = payload.channelId === 'coaching-alarm' || payload.priority === 'high';
          messages.push({
            to: t,
            title: payload.title,
            body: payload.body,
            sound: 'default',
            priority: isAlarm ? 'high' : 'default',
            channelId: payload.channelId || 'default',
            interruptionLevel: isAlarm ? 'time-sensitive' : 'active',
            badge: 1,
            data: payload.data || {},
          });
        }
      }

      if (messages.length === 0) return;

      // Gửi theo lô tối đa 100 thông báo theo giới hạn của Expo Push API
      const invalidTokens: string[] = [];
      for (let i = 0; i < messages.length; i += 100) {
        const chunk = messages.slice(i, i + 100);
        const res = await axios.post('https://exp.host/--/api/v2/push/send', chunk, {
          headers: {
            Accept: 'application/json',
            'Accept-Encoding': 'gzip, deflate',
            'Content-Type': 'application/json',
          },
          timeout: 8000,
        });

        const tickets = Array.isArray(res.data?.data) ? res.data.data : [];
        tickets.forEach((ticket: any, idx: number) => {
          if (
            ticket?.status === 'error' &&
            ticket?.details?.error === 'DeviceNotRegistered' &&
            chunk[idx]?.to
          ) {
            invalidTokens.push(String(chunk[idx].to));
          }
        });
      }

      // Tự động dọn token thiết bị đã gỡ app
      if (invalidTokens.length > 0) {
        await this.userModel
          .updateMany(
            { 'profile.push_tokens.token': { $in: invalidTokens } },
            { $pull: { 'profile.push_tokens': { token: { $in: invalidTokens } } } },
          )
          .catch(() => {});
      }
    } catch (err: any) {
      this.logger.warn(`Expo Push send failed: ${err?.message}`);
    }
  }
}

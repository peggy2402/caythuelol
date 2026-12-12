import { Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import axios from 'axios';
import { ISystemSetting } from '../database/schemas/SystemSetting';
import { decryptSecret, encryptSecret } from './utils/crypto.util';

@Injectable()
export class DiscordService {
  private readonly logger = new Logger(DiscordService.name);
  private configCache: { data: Record<string, string>; expiresAt: number } | null = null;

  constructor(
    @Optional() @InjectModel('SystemSetting') private settingModel?: Model<ISystemSetting>,
  ) {}

  private async loadDiscordSettings(): Promise<Record<string, string>> {
    const now = Date.now();
    if (this.configCache && this.configCache.expiresAt > now) {
      return this.configCache.data;
    }

    const result: Record<string, string> = {
      DISCORD_BOT_TOKEN: (process.env.DISCORD_BOT_TOKEN || '').trim(),
      DISCORD_GUILD_ID: (process.env.DISCORD_GUILD_ID || '').trim(),
      DISCORD_COACHING_CATEGORY_ID: (process.env.DISCORD_COACHING_CATEGORY_ID || '').trim(),
      DISCORD_CLIENT_ID: (process.env.DISCORD_CLIENT_ID || '').trim(),
      DISCORD_CLIENT_SECRET: (process.env.DISCORD_CLIENT_SECRET || '').trim(),
      DISCORD_CUSTOMER_ROLE_ID: (process.env.DISCORD_CUSTOMER_ROLE_ID || '').trim(),
      DISCORD_BOOSTER_ROLE_ID: (process.env.DISCORD_BOOSTER_ROLE_ID || '').trim(),
      DISCORD_WAITING_VOICE_CHANNEL_ID: (process.env.DISCORD_WAITING_VOICE_CHANNEL_ID || '').trim(),
      DISCORD_WEBHOOK_URL: (process.env.DISCORD_WEBHOOK_URL || '').trim(),
      DISCORD_WEBHOOK_ORDERS: (process.env.DISCORD_WEBHOOK_ORDERS || '').trim(),
      DISCORD_WEBHOOK_DISPUTES: (process.env.DISCORD_WEBHOOK_DISPUTES || '').trim(),
      DISCORD_WEBHOOK_BOOSTERS: (process.env.DISCORD_WEBHOOK_BOOSTERS || '').trim(),
    };

    if (this.settingModel) {
      try {
        const rows = await this.settingModel
          .find({ key: { $in: Object.keys(result) } })
          .lean();
        for (const row of rows) {
          const raw = typeof row?.value === 'string' ? row.value.trim() : '';
          if (!raw) continue;
          const isEncrypted =
            row.key === 'DISCORD_BOT_TOKEN' ||
            row.key === 'DISCORD_CLIENT_SECRET' ||
            row.key.startsWith('DISCORD_WEBHOOK_');
          result[row.key] = isEncrypted ? decryptSecret(raw) : raw;
        }
      } catch {
        // Fallback to process.env
      }
    }

    this.configCache = { data: result, expiresAt: now + 30_000 };
    return result;
  }

  public clearConfigCache() {
    this.configCache = null;
  }

  private serverInviteCache: { url: string; expiresAt: number } | null = null;

  /**
   * Lấy hoặc tự tạo link mời vào Server LEORANK (discord.gg/...) để mở thẳng App Discord native trên iOS/Android/Mac/PC
   */
  async getOrCreateServerInviteUrl(): Promise<string | null> {
    const now = Date.now();
    if (this.serverInviteCache && this.serverInviteCache.expiresAt > now) {
      return this.serverInviteCache.url;
    }

    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    if (!botToken || !guildId) return null;

    const headers = {
      Authorization: `Bot ${botToken}`,
      'Content-Type': 'application/json',
    };

    try {
      // 1. Thử lấy invite còn hạn sẵn có trên Server (bọc try/catch riêng vì cần quyền Manage Server)
      try {
        const invRes = await axios.get(`https://discord.com/api/v10/guilds/${guildId}/invites`, {
          headers,
          timeout: 5000,
        });
        const invites = Array.isArray(invRes.data) ? invRes.data : [];
        const permanent = invites.find((i: any) => i?.code && (i.max_age === 0 || !i.expires_at));
        const picked = permanent || invites.find((i: any) => i?.code);
        if (picked?.code) {
          const url = `https://discord.gg/${picked.code}`;
          this.serverInviteCache = { url, expiresAt: now + 10 * 60_000 };
          return url;
        }
      } catch {
        // Bot không có quyền Manage Server -> chuyển thẳng sang tạo invite từ kênh (chỉ cần Create Instant Invite)
      }

      // 2. Tạo invite trên kênh text (hoặc voice) đầu tiên có quyền tạo lời mời trong Server
      const chRes = await axios.get(`https://discord.com/api/v10/guilds/${guildId}/channels`, {
        headers,
        timeout: 5000,
      });
      const channels = Array.isArray(chRes.data) ? chRes.data : [];
      const candidateChannels = [
        ...channels.filter((c: any) => c?.type === 0), // GUILD_TEXT
        ...channels.filter((c: any) => c?.type === 5), // GUILD_ANNOUNCEMENT
        ...channels.filter((c: any) => c?.type === 2), // GUILD_VOICE
      ];

      for (const ch of candidateChannels.slice(0, 5)) {
        if (!ch?.id) continue;
        try {
          const createInv = await axios.post(
            `https://discord.com/api/v10/channels/${ch.id}/invites`,
            { max_age: 0, max_uses: 0, unique: false },
            { headers, timeout: 5000 },
          );
          if (createInv.data?.code) {
            const url = `https://discord.gg/${createInv.data.code}`;
            this.serverInviteCache = { url, expiresAt: now + 10 * 60_000 };
            return url;
          }
        } catch {
          // Thử kênh tiếp theo nếu kênh này bị khóa quyền
        }
      }
      return null;
    } catch (err: any) {
      this.logger.warn(`getOrCreateServerInviteUrl failed: ${err?.message}`);
      return null;
    }
  }

  async getOAuthConfig(): Promise<{
    clientId: string;
    clientSecret: string;
    botToken: string;
    guildId: string;
    customerRoleId: string;
    boosterRoleId: string;
    waitingVoiceChannelId: string;
  }> {
    const cfg = await this.loadDiscordSettings();
    return {
      clientId: cfg.DISCORD_CLIENT_ID || '',
      clientSecret: cfg.DISCORD_CLIENT_SECRET || '',
      botToken: cfg.DISCORD_BOT_TOKEN || '',
      guildId: cfg.DISCORD_GUILD_ID || '',
      customerRoleId: cfg.DISCORD_CUSTOMER_ROLE_ID || '',
      boosterRoleId: cfg.DISCORD_BOOSTER_ROLE_ID || '',
      waitingVoiceChannelId: cfg.DISCORD_WAITING_VOICE_CHANNEL_ID || '',
    };
  }

  /**
   * Làm mới Discord OAuth2 access_token nếu đã hết hạn và trả về token hợp lệ
   */
  async getValidUserAccessToken(userDoc: any): Promise<string | null> {
    const oauth = userDoc?.profile?.discord_oauth;
    if (!oauth?.access_token_enc) return null;

    const now = Date.now();
    const expiresAt = oauth.expires_at ? new Date(oauth.expires_at).getTime() : 0;
    if (expiresAt > now + 60_000) {
      return decryptSecret(oauth.access_token_enc);
    }

    if (!oauth.refresh_token_enc) {
      return decryptSecret(oauth.access_token_enc);
    }

    const cfg = await this.getOAuthConfig();
    if (!cfg.clientId || !cfg.clientSecret) return null;

    try {
      const refreshToken = decryptSecret(oauth.refresh_token_enc);
      const body = new URLSearchParams({
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      });

      const res = await axios.post('https://discord.com/api/v10/oauth2/token', body.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        timeout: 8000,
      });

      const newAccess = res.data?.access_token;
      const newRefresh = res.data?.refresh_token || refreshToken;
      const expiresIn = Number(res.data?.expires_in || 604800);

      if (newAccess && typeof userDoc.save === 'function') {
        userDoc.profile.discord_oauth.access_token_enc = encryptSecret(newAccess);
        userDoc.profile.discord_oauth.refresh_token_enc = encryptSecret(newRefresh);
        userDoc.profile.discord_oauth.expires_at = new Date(Date.now() + expiresIn * 1000);
        userDoc.markModified('profile');
        await userDoc.save();
      }
      return newAccess || null;
    } catch (err: any) {
      this.logger.warn(`Discord OAuth token refresh failed: ${err?.message}`);
      return null;
    }
  }

  /**
   * Tự động đưa User vào Server LEORANK (guilds.join) và gán Role Customer / Booster
   */
  async ensureUserInGuild(params: {
    discordUserId: string;
    accessToken?: string | null;
    roleType?: 'CUSTOMER' | 'BOOSTER';
  }): Promise<{ joined: boolean; alreadyInGuild: boolean }> {
    const cfg = await this.getOAuthConfig();
    if (!cfg.botToken || !cfg.guildId || !params.discordUserId) {
      return { joined: false, alreadyInGuild: false };
    }

    const roleId =
      params.roleType === 'BOOSTER' ? cfg.boosterRoleId : cfg.customerRoleId;
    const headers = {
      Authorization: `Bot ${cfg.botToken}`,
      'Content-Type': 'application/json',
    };

    try {
      if (params.accessToken) {
        const res = await axios.put(
          `https://discord.com/api/v10/guilds/${cfg.guildId}/members/${params.discordUserId}`,
          {
            access_token: params.accessToken,
            ...(roleId ? { roles: [roleId] } : {}),
          },
          { headers, timeout: 6000, validateStatus: (s) => s >= 200 && s < 300 },
        );
        // 201 = mới thêm vào server, 204 = đã có sẵn trong server
        const alreadyInGuild = res.status === 204;
        if (alreadyInGuild && roleId) {
          await axios
            .put(
              `https://discord.com/api/v10/guilds/${cfg.guildId}/members/${params.discordUserId}/roles/${roleId}`,
              {},
              { headers, timeout: 5000 },
            )
            .catch(() => {});
        }
        return { joined: true, alreadyInGuild };
      }
      return { joined: false, alreadyInGuild: false };
    } catch (err: any) {
      this.logger.warn(
        `Failed to auto-join user ${params.discordUserId} into guild: ${err?.response?.data?.message || err?.message}`,
      );
      return { joined: false, alreadyInGuild: false };
    }
  }

  /**
   * Tạo Discord Scheduled Event gắn thẳng vào phòng Voice Coaching để Discord tự nhắc lịch
   */
  async createCoachingScheduledEvent(params: {
    voiceChannelId: string;
    orderCode: string;
    gameName: string;
    coachingLabel: string;
    startAt: Date;
    hours: number;
  }): Promise<string | null> {
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    if (!botToken || !guildId || !params.voiceChannelId) return null;

    // Discord yêu cầu scheduled_start_time phải ở tương lai (tối thiểu +2 phút)
    const minStart = new Date(Date.now() + 2 * 60 * 1000);
    const startTime = params.startAt.getTime() > minStart.getTime() ? params.startAt : minStart;
    const endTime = new Date(startTime.getTime() + Math.max(1, params.hours) * 60 * 60 * 1000);

    try {
      const res = await axios.post(
        `https://discord.com/api/v10/guilds/${guildId}/scheduled-events`,
        {
          channel_id: params.voiceChannelId,
          name: `Coaching 1-1 ${params.gameName} #${params.orderCode}`.slice(0, 95),
          privacy_level: 2, // GUILD_ONLY
          scheduled_start_time: startTime.toISOString(),
          scheduled_end_time: endTime.toISOString(),
          description: `Buổi huấn luyện ${params.coachingLabel} (${params.hours} Giờ) qua nền tảng LEORANK. Bấm "Quan tâm" để Discord tự nhắc khi đến giờ!`,
          entity_type: 2, // VOICE
        },
        {
          headers: {
            Authorization: `Bot ${botToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 6000,
        },
      );
      return res.data?.id || null;
    } catch (err: any) {
      this.logger.warn(
        `Failed to create Discord Scheduled Event #${params.orderCode}: ${err?.response?.data?.message || err?.message}`,
      );
      return null;
    }
  }

  /**
   * Cập nhật thời gian của Discord Scheduled Event khi 2 bên đổi lịch Coaching
   */
  async updateCoachingScheduledEvent(params: {
    eventId?: string;
    startAt: Date;
    hours: number;
  }): Promise<boolean> {
    if (!params.eventId) return false;
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    if (!botToken || !guildId) return false;

    const minStart = new Date(Date.now() + 2 * 60 * 1000);
    const startTime = params.startAt.getTime() > minStart.getTime() ? params.startAt : minStart;
    const endTime = new Date(startTime.getTime() + Math.max(1, params.hours) * 60 * 60 * 1000);

    try {
      await axios.patch(
        `https://discord.com/api/v10/guilds/${guildId}/scheduled-events/${params.eventId}`,
        {
          scheduled_start_time: startTime.toISOString(),
          scheduled_end_time: endTime.toISOString(),
        },
        {
          headers: {
            Authorization: `Bot ${botToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 6000,
        },
      );
      return true;
    } catch (err: any) {
      this.logger.warn(
        `Failed to update Discord Scheduled Event ${params.eventId}: ${err?.response?.data?.message || err?.message}`,
      );
      return false;
    }
  }

  /**
   * Xóa Discord Scheduled Event khi đơn Coaching hoàn thành hoặc bị hủy
   */
  async deleteCoachingScheduledEvent(eventId?: string): Promise<boolean> {
    if (!eventId) return false;
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    if (!botToken || !guildId) return false;

    try {
      await axios.delete(
        `https://discord.com/api/v10/guilds/${guildId}/scheduled-events/${eventId}`,
        {
          headers: { Authorization: `Bot ${botToken}` },
          timeout: 6000,
        },
      );
      this.logger.log(`Auto-deleted Discord Scheduled Event ${eventId}`);
      return true;
    } catch (err: any) {
      this.logger.warn(
        `Failed to delete Discord Scheduled Event ${eventId}: ${err?.response?.data?.message || err?.message}`,
      );
      return false;
    }
  }

  /**
   * Gửi tin nhắn riêng (DM) trực tiếp từ Bot tới người dùng qua Discord Snowflake ID.
   * Trả về false nếu người dùng tắt DM từ thành viên server (error 50007).
   */
  async sendDirectMessage(
    discordUserId: string,
    payload: {
      content?: string;
      embeds?: Record<string, any>[];
      components?: Record<string, any>[];
    },
  ): Promise<boolean> {
    if (!discordUserId) return false;
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    if (!botToken) return false;

    const headers = {
      Authorization: `Bot ${botToken}`,
      'Content-Type': 'application/json',
    };

    try {
      const dmRes = await axios.post(
        'https://discord.com/api/v10/users/@me/channels',
        { recipient_id: discordUserId },
        { headers, timeout: 5000 },
      );
      const dmChannelId = dmRes.data?.id;
      if (!dmChannelId) return false;

      await axios.post(
        `https://discord.com/api/v10/channels/${dmChannelId}/messages`,
        payload,
        { headers, timeout: 5000 },
      );
      return true;
    } catch (err: any) {
      this.logger.warn(
        `Could not send DM to Discord user ${discordUserId}: ${err?.response?.data?.message || err?.message}`,
      );
      return false;
    }
  }

  /**
   * Gửi tin nhắn riêng (DM) dạng Rich Embed gọn gàng (bullet + highlight + nút bấm 1 chạm)
   * cho các sự kiện lịch Coaching (Chốt lịch, Đổi lịch, Nhắc lịch, Bắt đầu buổi học).
   * Dùng Embed + Link Button để không bị bung OG Preview khổng lồ trên điện thoại.
   */
  async sendCoachingScheduleDm(
    discordUserId: string,
    params: {
      event:
        | 'SCHEDULED'
        | 'RESCHEDULED'
        | 'REMINDER_10M'
        | 'REMINDER_0M'
        | 'STARTED'
        | 'MAKEUP_STARTED';
      orderCode: string;
      gameName?: string;
      startAt?: Date | string | null;
      hours?: number;
      voiceUrl?: string | null;
      orderUrl?: string | null;
    },
  ): Promise<boolean> {
    if (!discordUserId) return false;

    const metaMap: Record<
      typeof params.event,
      { title: string; color: number; footerNote: string }
    > = {
      SCHEDULED: {
        title: `Đã chốt lịch Coaching #${params.orderCode}`,
        color: 0x10b981, // Emerald
        footerNote: 'Phòng Voice riêng tư đã sẵn sàng — bấm nút bên dưới để vào 1 chạm.',
      },
      RESCHEDULED: {
        title: `Lịch Coaching #${params.orderCode} đã được đổi`,
        color: 0x06b6d4, // Cyan
        footerNote: 'Lịch hẹn mới đã được cập nhật cho cả Học viên & Coach.',
      },
      REMINDER_10M: {
        title: `Nhắc lịch Coaching #${params.orderCode} — Còn 10 phút`,
        color: 0xf59e0b, // Amber
        footerNote: 'Hãy chuẩn bị mic và vào phòng Voice Discord sớm để bắt đầu đúng giờ.',
      },
      REMINDER_0M: {
        title: `Đến giờ buổi Coaching #${params.orderCode}!`,
        color: 0xef4444, // Red
        footerNote: 'Bấm nút bên dưới để tham gia phòng Voice Discord ngay lập tức.',
      },
      STARTED: {
        title: `Buổi Coaching #${params.orderCode} đã bắt đầu`,
        color: 0x22c55e, // Green
        footerNote: 'Coach đã vào phòng — hãy tham gia phòng Voice để hệ thống ghi nhận thời lượng.',
      },
      MAKEUP_STARTED: {
        title: `Coach vừa mở phòng học bù #${params.orderCode}`,
        color: 0xf59e0b, // Amber
        footerNote: 'Bấm nút bên dưới để vào phòng Voice ngay hoặc nhắn Chat nếu cần đổi giờ khác.',
      },
    };

    const meta = metaMap[params.event];
    const startDate = params.startAt ? new Date(params.startAt) : null;
    const isValidDate = Boolean(startDate && !Number.isNaN(startDate.getTime()));

    const timeOnly = isValidDate
      ? new Intl.DateTimeFormat('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'Asia/Ho_Chi_Minh',
        }).format(startDate as Date)
      : null;

    const dateOnly = isValidDate
      ? new Intl.DateTimeFormat('vi-VN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          timeZone: 'Asia/Ho_Chi_Minh',
        }).format(startDate as Date)
      : null;

    const bullets: string[] = [];
    if (params.gameName) {
      bullets.push(`• **Tựa game:** \`${params.gameName.toUpperCase()}\``);
    }
    if (timeOnly) {
      bullets.push(`• **Thời gian:** **\`${timeOnly}\`** *(GMT+7)*`);
    }
    if (dateOnly) {
      bullets.push(`• **Ngày:** **\`${dateOnly}\`**`);
    }
    if (params.hours && Number(params.hours) > 0) {
      bullets.push(`• **Thời lượng:** \`${params.hours} giờ học\``);
    }

    const description = [
      ...bullets,
      '',
      `> ${meta.footerNote}`,
    ].join('\n');

    const isHttpUrl = (url?: string | null): url is string =>
      Boolean(url && /^https?:\/\//i.test(url.trim()));

    const buttons: Record<string, any>[] = [];
    const safeVoiceUrl = isHttpUrl(params.voiceUrl) ? params.voiceUrl.trim() : null;
    const defaultOrderUrl = `https://www.leorankgg.vn/orders/${params.orderCode}`;
    const safeOrderUrl = isHttpUrl(params.orderUrl) ? params.orderUrl.trim() : defaultOrderUrl;

    if (safeVoiceUrl && safeVoiceUrl !== safeOrderUrl) {
      buttons.push({
        type: 2,
        style: 5,
        label: 'Vào phòng Voice Discord',
        url: safeVoiceUrl,
      });
    }
    buttons.push({
      type: 2,
      style: 5,
      label: `Xem đơn #${params.orderCode}`,
      url: safeOrderUrl,
    });

    return this.sendDirectMessage(discordUserId, {
      embeds: [
        {
          title: meta.title,
          description,
          color: meta.color,
          footer: { text: 'LEORANK Coaching • Tự động hóa 100%' },
          timestamp: new Date().toISOString(),
        },
      ],
      components: [
        {
          type: 1,
          components: buttons,
        },
      ],
    });
  }

  /**
   * Tự động di chuyển thành viên đang ở kênh chờ Voice sang phòng Voice Coaching (yêu cầu quyền Move Members)
   */
  async moveMemberToVoiceChannel(
    discordUserId: string,
    targetVoiceChannelId: string,
  ): Promise<boolean> {
    if (!discordUserId || !targetVoiceChannelId) return false;
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    if (!botToken || !guildId) return false;

    try {
      await axios.patch(
        `https://discord.com/api/v10/guilds/${guildId}/members/${discordUserId}`,
        { channel_id: targetVoiceChannelId },
        {
          headers: {
            Authorization: `Bot ${botToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 5000,
        },
      );
      return true;
    } catch {
      // Thường xảy ra khi user chưa kết nối vào bất kỳ kênh voice nào (giới hạn của Discord) -> bỏ qua êm ái
      return false;
    }
  }

  private async getWebhookUrl(
    channel?: 'DEFAULT' | 'BOOSTERS' | 'ORDERS' | 'DISPUTES',
  ): Promise<string | undefined> {
    const cfg = await this.loadDiscordSettings();
    if (channel === 'BOOSTERS') {
      return (cfg.DISCORD_WEBHOOK_BOOSTERS || cfg.DISCORD_WEBHOOK_URL || undefined);
    }
    if (channel === 'ORDERS') {
      return (cfg.DISCORD_WEBHOOK_ORDERS || cfg.DISCORD_WEBHOOK_URL || undefined);
    }
    if (channel === 'DISPUTES') {
      return (cfg.DISCORD_WEBHOOK_DISPUTES || cfg.DISCORD_WEBHOOK_URL || undefined);
    }
    return cfg.DISCORD_WEBHOOK_URL || undefined;
  }

  /**
   * Tự động tạo phòng Voice Coaching riêng trên Server Discord LEORANK + tạo link mời & deep link trực tiếp.
   * Nếu có customerDiscordId & boosterDiscordId (OAuth2), tự cấu hình Private Channel chỉ 2 người + Admin nhìn thấy.
   */
  async createCoachingRoom(params: {
    orderCode: string;
    gameName: string;
    customerName?: string;
    boosterName?: string;
    customerDiscordId?: string;
    boosterDiscordId?: string;
  }): Promise<{ voiceChannelId: string; inviteUrl: string; deepLink: string; isPrivate: boolean } | null> {
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    const categoryId = cfg.DISCORD_COACHING_CATEGORY_ID;

    if (!botToken || !guildId) return null;

    const headers = {
      Authorization: `Bot ${botToken}`,
      'Content-Type': 'application/json',
    };

    // Permission bitflags: VIEW_CHANNEL(1024) | SEND_MESSAGES(2048) | CONNECT(1048576) | SPEAK(2097152) | STREAM(512) | READ_MESSAGE_HISTORY(65536)
    const ALLOW_MEMBER_BITS = String(1024 | 2048 | 1048576 | 2097152 | 512 | 65536);
    const DENY_EVERYONE_BITS = String(1024 | 1048576);
    const canBePrivate = Boolean(params.customerDiscordId && params.boosterDiscordId);
    const permissionOverwrites = canBePrivate
      ? [
          {
            id: guildId, // @everyone role ID === guildId
            type: 0,
            deny: DENY_EVERYONE_BITS,
            allow: '0',
          },
          {
            id: params.customerDiscordId,
            type: 1, // Member
            allow: ALLOW_MEMBER_BITS,
            deny: '0',
          },
          {
            id: params.boosterDiscordId,
            type: 1, // Member
            allow: ALLOW_MEMBER_BITS,
            deny: '0',
          },
        ]
      : undefined;

    try {
      const channelName = `Coaching #${params.orderCode} (${params.gameName})`.slice(0, 90);
      const createRes = await axios.post(
        `https://discord.com/api/v10/guilds/${guildId}/channels`,
        {
          name: channelName,
          type: 2, // GUILD_VOICE
          user_limit: 4,
          ...(categoryId ? { parent_id: categoryId } : {}),
          ...(permissionOverwrites ? { permission_overwrites: permissionOverwrites } : {}),
        },
        { headers, timeout: 6000 },
      );

      const voiceChannelId = createRes.data?.id;
      if (!voiceChannelId) return null;

      const inviteRes = await axios.post(
        `https://discord.com/api/v10/channels/${voiceChannelId}/invites`,
        {
          max_age: 7 * 24 * 3600, // 7 ngày
          max_uses: 10,
          unique: true,
        },
        { headers, timeout: 6000 },
      );

      const inviteCode = inviteRes.data?.code;
      const inviteUrl = inviteCode ? `https://discord.gg/${inviteCode}` : '';
      const deepLink = `https://discord.com/channels/${guildId}/${voiceChannelId}`;
      return { voiceChannelId, inviteUrl, deepLink, isPrivate: canBePrivate };
    } catch (err: any) {
      this.logger.warn(`Failed to auto-create Discord Coaching room #${params.orderCode}: ${err?.message}`);
      return null;
    }
  }

  /**
   * Tự động xóa phòng Voice Coaching trên Server Discord khi đơn đã hoàn thành hoặc bị hủy
   */
  async deleteCoachingRoom(voiceChannelId?: string): Promise<boolean> {
    if (!voiceChannelId) return false;
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    if (!botToken) return false;

    try {
      await axios.delete(`https://discord.com/api/v10/channels/${voiceChannelId}`, {
        headers: { Authorization: `Bot ${botToken}` },
        timeout: 6000,
      });
      this.logger.log(`Auto-deleted Discord Coaching voice channel ${voiceChannelId}`);
      return true;
    } catch (err: any) {
      this.logger.warn(`Failed to delete Discord Coaching channel ${voiceChannelId}: ${err?.message}`);
      return false;
    }
  }

  /**
   * Tìm Discord User Snowflake ID trong Server theo username/global_name để có thể @tag trực tiếp
   */
  private async findGuildMemberIdByUsername(
    guildId: string,
    botToken: string,
    rawUsername?: string,
  ): Promise<string | null> {
    const cleaned = String(rawUsername || '')
      .trim()
      .replace(/^@+/, '')
      .split('#')[0]
      .trim();
    if (!cleaned || cleaned.length < 2) return null;

    // Nếu người dùng nhập sẵn Snowflake ID (17-20 chữ số)
    if (/^\d{17,20}$/.test(cleaned)) return cleaned;

    try {
      const res = await axios.get(
        `https://discord.com/api/v10/guilds/${guildId}/members/search?query=${encodeURIComponent(cleaned)}&limit=5`,
        {
          headers: { Authorization: `Bot ${botToken}` },
          timeout: 5000,
        },
      );
      const members = Array.isArray(res.data) ? res.data : [];
      const lower = cleaned.toLowerCase();
      const exact = members.find(
        (m: any) =>
          String(m?.user?.username || '').toLowerCase() === lower ||
          String(m?.user?.global_name || '').toLowerCase() === lower ||
          String(m?.nick || '').toLowerCase() === lower,
      );
      return exact?.user?.id || members[0]?.user?.id || null;
    } catch {
      return null;
    }
  }

  /**
   * Gửi tin nhắn chào mừng / nhắc lịch + tự động @tag Học viên & Coach ngay trong Text-in-Voice của phòng Coaching
   */
  async sendCoachingVoicePing(params: {
    voiceChannelId?: string;
    orderCode: string;
    orderId?: string;
    gameName: string;
    coachingLabel: string;
    startAt: Date;
    hours?: number;
    customerDiscord?: string;
    boosterDiscord?: string;
    minutesLeft?: number;
    isWelcome?: boolean;
  }): Promise<boolean> {
    if (!params.voiceChannelId) return false;
    const cfg = await this.loadDiscordSettings();
    const botToken = cfg.DISCORD_BOT_TOKEN;
    const guildId = cfg.DISCORD_GUILD_ID;
    if (!botToken || !guildId) return false;

    try {
      const [customerMentionId, boosterMentionId] = await Promise.all([
        this.findGuildMemberIdByUsername(guildId, botToken, params.customerDiscord),
        this.findGuildMemberIdByUsername(guildId, botToken, params.boosterDiscord),
      ]);

      const mentionIds = [customerMentionId, boosterMentionId].filter(
        (id): id is string => Boolean(id),
      );
      const customerTag = customerMentionId
        ? `<@${customerMentionId}>`
        : params.customerDiscord
        ? `\`${params.customerDiscord}\``
        : 'Học viên';
      const boosterTag = boosterMentionId
        ? `<@${boosterMentionId}>`
        : params.boosterDiscord
        ? `\`${params.boosterDiscord}\``
        : 'Coach';

      const timeDisplay = params.startAt.toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'Asia/Ho_Chi_Minh',
      });
      const orderUrl = params.orderCode
        ? `https://www.leorankgg.vn/orders/${params.orderCode}`
        : params.orderId
        ? `https://www.leorankgg.vn/orders/${params.orderId}`
        : 'https://www.leorankgg.vn/orders';

      const content = params.isWelcome
        ? `Chào mừng ${customerTag} & ${boosterTag} đến với phòng Coaching **#${params.orderCode}**!`
        : `⏰ **NHẮC LỊCH COACHING (Còn ${params.minutesLeft ?? 15} phút):** ${customerTag} ${boosterTag} — Buổi học **#${params.orderCode}** sắp bắt đầu! Hãy bấm tham gia ngay vào phòng Voice này để Bot tự động ghi nhận giờ học.`;

      await axios.post(
        `https://discord.com/api/v10/channels/${params.voiceChannelId}/messages`,
        {
          content,
          allowed_mentions: { users: mentionIds },
          embeds: [
            {
              title: params.isWelcome
                ? `Phòng Voice Coaching #${params.orderCode} đã sẵn sàng`
                : `Sắp đến giờ học Coaching #${params.orderCode}`,
              color: params.isWelcome ? 0x06b6d4 : 0xf59e0b,
              fields: [
                { name: 'Tựa game', value: params.gameName, inline: true },
                { name: 'Hình thức', value: params.coachingLabel, inline: true },
                { name: 'Thời lượng', value: `${params.hours || 1} Giờ`, inline: true },
                { name: 'Giờ bắt đầu (GMT+7)', value: `**${timeDisplay}**`, inline: false },
                { name: 'Trang chi tiết đơn', value: orderUrl, inline: false },
              ],
              footer: {
                text: 'LeoRank Voice Attendance • Bot tự động ghi nhận thời gian tham gia phòng Voice',
              },
              timestamp: new Date().toISOString(),
            },
          ],
        },
        {
          headers: {
            Authorization: `Bot ${botToken}`,
            'Content-Type': 'application/json',
          },
          timeout: 6000,
        },
      );
      return true;
    } catch (err: any) {
      this.logger.warn(
        `Failed to send Discord Voice ping for #${params.orderCode}: ${err?.message}`,
      );
      return false;
    }
  }

  /**
   * Gửi Embed tùy biến tới Discord Webhook (An toàn 100%, không bao giờ throw lỗi làm gãy luồng chính)
   * Hỗ trợ định tuyến theo từng Kênh riêng biệt (BOOSTERS, ORDERS, DISPUTES, DEFAULT)
   */
  async sendEmbed(
    embed: Record<string, any>,
    channel: 'DEFAULT' | 'BOOSTERS' | 'ORDERS' | 'DISPUTES' = 'DEFAULT',
  ): Promise<boolean> {
    const webhookUrl = await this.getWebhookUrl(channel);
    if (!webhookUrl) return false;

    const payload = {
      username: 'LeoRank Bot',
      avatar_url: 'https://www.leorankgg.vn/og-image.png',
      embeds: [
        {
          ...embed,
          footer: { text: 'LeoRank Alert System • Escrow Automation', ...(embed.footer || {}) },
          timestamp: embed.timestamp || new Date().toISOString(),
        },
      ],
    };

    try {
      await axios.post(webhookUrl, payload, { timeout: 5000 });
      return true;
    } catch (err: any) {
      this.logger.warn(`Failed to send Discord alert to channel [${channel}]: ${err.message}`);
      return false;
    }
  }

  /**
   * 1. Thông báo nạp tiền SePay thành công
   */
  async notifyDepositSuccess(data: {
    username: string;
    amount: number;
    transactionCode: string;
    newBalance?: number;
    bankName?: string;
  }) {
    return this.sendEmbed({
      title: '💰 KHÁCH NẠP TIỀN THÀNH CÔNG (SEPAY)',
      color: 0x10b981, // Emerald Green
      fields: [
        { name: '👤 Khách hàng', value: `**${data.username}**`, inline: true },
        { name: '💵 Số tiền nạp', value: `\`+${data.amount.toLocaleString('vi-VN')} đ\``, inline: true },
        { name: '💳 Ngân hàng', value: data.bankName || 'MB Bank', inline: true },
        { name: '🔖 Mã giao dịch', value: `\`${data.transactionCode}\``, inline: true },
        {
          name: '💼 Số dư ví mới',
          value: data.newBalance !== undefined ? `\`${data.newBalance.toLocaleString('vi-VN')} đ\`` : 'Đã cộng ví',
          inline: true,
        },
      ],
    });
  }

  /**
   * 2. Thông báo đơn hàng mới được tạo (Đã thanh toán / đặt cọc Escrow)
   */
  async notifyNewOrder(data: {
    orderCode: string;
    customerName: string;
    boosterName?: string;
    game: string;
    serviceName: string;
    totalAmount: number;
    depositAmount: number;
  }) {
    const depositPct =
      data.totalAmount > 0
        ? Math.min(100, Math.round((data.depositAmount / data.totalAmount) * 100))
        : 0;
    const isFullPayment = depositPct >= 100;
    const isCoaching = String(data.serviceName || '').toUpperCase().includes('COACH');

    return this.sendEmbed({
      title: isFullPayment
        ? '🎮 ĐƠN HÀNG MỚI ĐÃ THANH TOÁN 100% (ESCROW HOLD)'
        : `🎮 ĐƠN HÀNG MỚI ĐÃ ĐẶT CỌC ${depositPct}% (ESCROW HOLD)`,
      color: 0x06b6d4, // Cyan
      fields: [
        { name: '📦 Mã đơn', value: `**#${data.orderCode}**`, inline: true },
        { name: '👤 Khách hàng', value: data.customerName, inline: true },
        {
          name: isCoaching ? '🎓 Coach phụ trách' : '⚡ Booster nhận cày',
          value: data.boosterName ? `**${data.boosterName}**` : '🔍 Chờ nhận đơn',
          inline: true,
        },
        { name: '🎯 Tựa game', value: data.game, inline: true },
        { name: '⚔️ Gói dịch vụ', value: data.serviceName, inline: true },
        { name: '💰 Tổng giá trị', value: `\`${data.totalAmount.toLocaleString('vi-VN')} đ\``, inline: true },
        {
          name: isFullPayment ? '🛡️ Đã thanh toán (100%)' : `🛡️ Cọc Escrow (${depositPct}%)`,
          value: `\`${data.depositAmount.toLocaleString('vi-VN')} đ\``,
          inline: true,
        },
      ],
    });
  }

  /**
   * 3. Thông báo Booster báo lệch Rank
   */
  async notifyRankMismatch(data: {
    orderCode: string;
    boosterName: string;
    customerName: string;
    declaredRank: string;
    verifiedRank: string;
    depositTopUpNeeded: number;
    proofImagesCount?: number;
  }) {
    return this.sendEmbed({
      title: '⚠️ BÁO CÁO LỆCH RANK (CẦN KHÁCH / ADMIN XỬ LÝ)',
      color: 0xf59e0b, // Amber
      fields: [
        { name: '📦 Mã đơn', value: `**#${data.orderCode}**`, inline: true },
        { name: '👤 Khách hàng', value: data.customerName, inline: true },
        { name: '🛡️ Booster phát hiện', value: data.boosterName, inline: true },
        { name: '📋 Rank khách khai ban đầu', value: data.declaredRank, inline: true },
        { name: '🔍 Rank thực tế Booster check', value: `**${data.verifiedRank}**`, inline: true },
        {
          name: '💵 Khoản bù cọc yêu cầu',
          value: data.depositTopUpNeeded > 0 ? `\`+${data.depositTopUpNeeded.toLocaleString('vi-VN')} đ\`` : '0 đ (Chưa vượt cọc)',
          inline: true,
        },
      ],
    });
  }

  /**
   * 4. Thông báo khiếu nại phát sinh
   */
  async notifyDispute(data: {
    orderCode: string;
    openedBy: string;
    reason: string;
    orderAmount?: number;
  }) {
    return this.sendEmbed({
      title: '🚨 KHIẾU NẠI ĐƠN HÀNG (DISPUTE ALERT)',
      color: 0xef4444, // Red
      fields: [
        { name: '📦 Mã đơn', value: `**#${data.orderCode}**`, inline: true },
        { name: '👤 Người mở khiếu nại', value: data.openedBy, inline: true },
        { name: '📝 Lý do', value: data.reason },
      ],
    });
  }

  /**
   * 5. Thông báo yêu cầu rút tiền mới
   */
  async notifyWithdrawalRequest(data: {
    username: string;
    amount: number;
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  }) {
    return this.sendEmbed({
      title: '💸 YÊU CẦU RÚT TIỀN MỚI CỦA BOOSTER / KHÁCH',
      color: 0x8b5cf6, // Purple
      fields: [
        { name: '👤 Tài khoản', value: data.username, inline: true },
        { name: '💵 Số tiền rút', value: `\`${data.amount.toLocaleString('vi-VN')} đ\``, inline: true },
        {
          name: '🏦 Thông tin nhận',
          value: `${data.bankName} - \`${data.accountNumber}\` (${data.accountHolder})`,
        },
      ],
    });
  }

  /**
   * 6. Thông báo Hồ sơ Booster nộp phí 50.000 đ thành công (Chờ Admin duyệt khẩn cấp)
   */
  async notifyBoosterApplicationPaid(data: {
    username: string;
    fullName?: string;
    amount: number;
    transactionCode: string;
    game?: string;
    highestRank?: string;
    currentRank?: string;
    opggLink?: string;
    adminUrl?: string;
  }) {
    const adminUrl = data.adminUrl || 'https://www.leorankgg.vn/admin/boosters';
    return this.sendEmbed(
      {
        title: '🛡️ [HỒ SƠ BOOSTER MỚI] ĐÃ NỘP PHÍ KÍCH HOẠT - CẦN DUYỆT!',
        color: 0xf59e0b, // Amber Gold
        description: `Một ứng viên vừa hoàn tất nộp phí kích hoạt qua SePay. Vui lòng kiểm tra hồ sơ và phê duyệt để cấp quyền nhận đơn cho Booster.\n\n👉 **[BẤM VÀO ĐÂY ĐỂ DUYỆT NGAY TRÊN DASHBOARD](${adminUrl})**`,
        fields: [
          { name: '👤 Ứng viên', value: `**${data.fullName || data.username}** (\`@${data.username}\`)`, inline: true },
          { name: '💵 Phí kích hoạt', value: `\`${data.amount.toLocaleString('vi-VN')} đ\``, inline: true },
          { name: '🔖 Mã GD SePay', value: `\`#${data.transactionCode}\``, inline: true },
          { name: '🎯 Tựa game', value: data.game || 'Liên Minh Huyền Thoại', inline: true },
          { name: '🏆 Mức Rank', value: `${data.currentRank || 'Cao Thủ'} (Peak: ${data.highestRank || 'Thách Đấu'})`, inline: true },
          { name: '⚡ Trạng thái', value: '⏳ **CHỜ ADMIN PHÊ DUYỆT**', inline: true },
          ...(data.opggLink && data.opggLink !== 'Pending' ? [{ name: '🔍 Check OP.GG', value: data.opggLink, inline: false }] : []),
        ],
      },
      'BOOSTERS',
    );
  }
}

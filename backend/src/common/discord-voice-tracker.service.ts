import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  Client,
  GatewayIntentBits,
  Interaction,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  VoiceState,
} from 'discord.js';
import axios from 'axios';
import { IOrder, OrderStatus } from '../database/schemas/Order';
import { IUser } from '../database/schemas/User';
import { ISystemSetting } from '../database/schemas/SystemSetting';
import { DiscordService } from './discord.service';
import { decryptSecret } from './utils/crypto.util';

export interface VoiceParticipantRecord {
  discordUserId: string;
  username: string;
  displayName: string;
  roleHint: 'CUSTOMER' | 'BOOSTER' | 'OTHER';
  inVoice: boolean;
  joinedAt: string | null;
  totalSeconds: number;
  joinCount: number;
  lastEventAt: string;
  // Telemetry chống AFK / xác thực chất lượng Coaching
  isMuted?: boolean;
  mutedAt?: string | null;
  mutedSeconds?: number;
  isDeafened?: boolean;
  deafenedAt?: string | null;
  deafenedSeconds?: number;
  isStreaming?: boolean;
  streamingStartedAt?: string | null;
  streamingSeconds?: number;
}

interface VoiceTelemetryFlags {
  isMuted: boolean;
  isDeafened: boolean;
  isStreaming: boolean;
}

@Injectable()
export class DiscordVoiceTrackerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DiscordVoiceTrackerService.name);
  private client: Client | null = null;
  private activeToken = '';
  private isConnecting = false;
  private rateOrderHandler:
    | ((
        orderId: string,
        customerId: string,
        rating: { stars: number; comment?: string },
      ) => Promise<any>)
    | null = null;

  constructor(
    @Optional() @InjectModel('Order') private readonly orderModel?: Model<IOrder>,
    @Optional() @InjectModel('User') private readonly userModel?: Model<IUser>,
    @Optional() @InjectModel('SystemSetting') private readonly settingModel?: Model<ISystemSetting>,
    @Optional() private readonly discordService?: DiscordService,
  ) {}

  registerRateOrderHandler(
    handler: (
      orderId: string,
      customerId: string,
      rating: { stars: number; comment?: string },
    ) => Promise<any>,
  ) {
    this.rateOrderHandler = handler;
  }

  async onModuleInit() {
    // Khởi chạy nền, tuyệt đối không chặn NestJS bootstrap nếu mạng hoặc token lỗi
    this.startOrReload().catch((err) => {
      this.logger.warn(`Discord Voice Tracker init skipped: ${err?.message}`);
    });
  }

  async onModuleDestroy() {
    await this.destroyClient();
  }

  async reloadBot() {
    await this.startOrReload(true);
  }

  private async destroyClient() {
    if (this.client) {
      try {
        this.client.removeAllListeners();
        await this.client.destroy();
      } catch {}
      this.client = null;
      this.activeToken = '';
    }
  }

  private async resolveBotToken(): Promise<string> {
    if (this.settingModel) {
      try {
        const row = await this.settingModel.findOne({ key: 'DISCORD_BOT_TOKEN' }).lean();
        const raw = typeof row?.value === 'string' ? row.value.trim() : '';
        if (raw) {
          return decryptSecret(raw).trim();
        }
      } catch {}
    }
    return (process.env.DISCORD_BOT_TOKEN || '').trim();
  }

  private async startOrReload(force = false) {
    if (this.isConnecting) return;
    const token = await this.resolveBotToken();
    if (!token) {
      await this.destroyClient();
      return;
    }
    if (!force && this.client && this.activeToken === token) {
      return;
    }

    this.isConnecting = true;
    try {
      await this.destroyClient();

      const client = new Client({
        intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
      });

      client.on('ready', () => {
        this.logger.log(
          `Discord Voice Tracker connected as ${client.user?.tag || 'LEORANK Bot'}`,
        );
        this.registerSlashCommands(client, token).catch((err) => {
          this.logger.warn(`Failed to register /link slash command: ${err?.message}`);
        });
      });

      client.on('error', (err) => {
        this.logger.warn(`Discord Gateway error: ${err?.message}`);
      });

      client.on('interactionCreate', (interaction: Interaction) => {
        this.handleInteraction(interaction).catch((err) => {
          this.logger.warn(`interactionCreate handler error: ${err?.message}`);
        });
      });

      client.on('voiceStateUpdate', (oldState: VoiceState, newState: VoiceState) => {
        this.handleVoiceStateUpdate(oldState, newState).catch((err) => {
          this.logger.warn(`voiceStateUpdate handler error: ${err?.message}`);
        });
      });

      await client.login(token);
      this.client = client;
      this.activeToken = token;
    } catch (err: any) {
      this.logger.warn(`Discord Voice Tracker login failed: ${err?.message}`);
      await this.destroyClient();
    } finally {
      this.isConnecting = false;
    }
  }

  private normalizeDiscordHandle(raw?: string | null): string {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/^@/, '')
      .split('#')[0];
  }

  private async handleVoiceStateUpdate(oldState: VoiceState, newState: VoiceState) {
    if (!this.orderModel) return;
    const member = newState.member || oldState.member;
    if (!member || member.user?.bot) return;

    const oldChannelId = oldState.channelId || null;
    const newChannelId = newState.channelId || null;

    const oldFlags: VoiceTelemetryFlags = {
      isMuted: Boolean(oldState.selfMute || oldState.serverMute),
      isDeafened: Boolean(oldState.selfDeaf || oldState.serverDeaf),
      isStreaming: Boolean(oldState.streaming),
    };
    const newFlags: VoiceTelemetryFlags = {
      isMuted: Boolean(newState.selfMute || newState.serverMute),
      isDeafened: Boolean(newState.selfDeaf || newState.serverDeaf),
      isStreaming: Boolean(newState.streaming),
    };

    const discordUserId = member.id;
    const username = member.user?.username || discordUserId;
    const displayName = member.displayName || member.user?.globalName || username;

    if (oldChannelId === newChannelId) {
      if (!newChannelId) return;
      const flagsChanged =
        oldFlags.isMuted !== newFlags.isMuted ||
        oldFlags.isDeafened !== newFlags.isDeafened ||
        oldFlags.isStreaming !== newFlags.isStreaming;
      if (!flagsChanged) return;
      await this.recordChannelEvent(
        newChannelId,
        'STATE_UPDATE',
        discordUserId,
        username,
        displayName,
        newFlags,
      );
      return;
    }

    if (oldChannelId) {
      await this.recordChannelEvent(
        oldChannelId,
        'LEAVE',
        discordUserId,
        username,
        displayName,
        oldFlags,
      );
    }
    if (newChannelId) {
      await this.recordChannelEvent(
        newChannelId,
        'JOIN',
        discordUserId,
        username,
        displayName,
        newFlags,
      );
    }
  }

  private async recordChannelEvent(
    voiceChannelId: string,
    action: 'JOIN' | 'LEAVE' | 'STATE_UPDATE',
    discordUserId: string,
    username: string,
    displayName: string,
    flags: VoiceTelemetryFlags = { isMuted: false, isDeafened: false, isStreaming: false },
  ) {
    if (!this.orderModel) return;

    const order = await this.orderModel.findOne({
      serviceType: 'COACHING',
      status: {
        $in: [
          OrderStatus.PAID,
          OrderStatus.APPROVED,
          OrderStatus.IN_PROGRESS,
          OrderStatus.DISPUTED,
        ],
      },
      'details.discord_voice_channel_id': voiceChannelId,
    });

    if (!order) return;

    const now = Date.now();
    const nowIso = new Date(now).toISOString();
    const details: any = { ...(order.details || {}) };
    const attendance = details.voice_attendance || {
      participants: {},
      logs: [],
      updatedAt: nowIso,
    };

    const participants: Record<string, VoiceParticipantRecord> = {
      ...(attendance.participants || {}),
    };
    const logs: any[] = Array.isArray(attendance.logs) ? [...attendance.logs] : [];

    const customerDiscordNorm = this.normalizeDiscordHandle(details.discord_id);
    const userNorm = this.normalizeDiscordHandle(username);
    const displayNorm = this.normalizeDiscordHandle(displayName);
    const verifiedCustomerId = String(details.customer_discord_user_id || '').trim();
    const verifiedBoosterId = String(details.booster_discord_user_id || '').trim();

    let resolvedRole: 'CUSTOMER' | 'BOOSTER' = 'BOOSTER';
    if (verifiedCustomerId && discordUserId === verifiedCustomerId) {
      resolvedRole = 'CUSTOMER';
    } else if (verifiedBoosterId && discordUserId === verifiedBoosterId) {
      resolvedRole = 'BOOSTER';
    } else if (
      Boolean(customerDiscordNorm) &&
      (customerDiscordNorm === userNorm ||
        customerDiscordNorm === displayNorm ||
        customerDiscordNorm === discordUserId)
    ) {
      resolvedRole = 'CUSTOMER';
    }

    const existing: VoiceParticipantRecord = participants[discordUserId] || {
      discordUserId,
      username,
      displayName,
      roleHint: resolvedRole,
      inVoice: false,
      joinedAt: null,
      totalSeconds: 0,
      joinCount: 0,
      lastEventAt: nowIso,
    };

    const flushElapsed = (startedAt?: string | null): number => {
      if (!startedAt) return 0;
      const ms = new Date(startedAt).getTime();
      if (!Number.isFinite(ms) || ms <= 0) return 0;
      return Math.max(0, Math.round((now - ms) / 1000));
    };

    let sessionSeconds: number | undefined;
    let stateLogAction: string | null = null;

    if (action === 'JOIN') {
      existing.inVoice = true;
      existing.joinedAt = nowIso;
      existing.joinCount = (existing.joinCount || 0) + 1;
      existing.username = username;
      existing.displayName = displayName;
      existing.lastEventAt = nowIso;
      existing.roleHint = resolvedRole;

      existing.isMuted = flags.isMuted;
      existing.mutedAt = flags.isMuted ? nowIso : null;
      existing.mutedSeconds = Number(existing.mutedSeconds || 0);

      existing.isDeafened = flags.isDeafened;
      existing.deafenedAt = flags.isDeafened ? nowIso : null;
      existing.deafenedSeconds = Number(existing.deafenedSeconds || 0);

      existing.isStreaming = flags.isStreaming;
      existing.streamingStartedAt = flags.isStreaming ? nowIso : null;
      existing.streamingSeconds = Number(existing.streamingSeconds || 0);

      // Tự động điểm danh (Auto Check-in) ngay khi vào phòng Voice Discord — không cần quay lại web bấm nút Check-in tay!
      if (resolvedRole === 'CUSTOMER' && !details.customer_checkin_at) {
        details.customer_checkin_at = nowIso;
      } else if (resolvedRole === 'BOOSTER' && !details.booster_checkin_at) {
        details.booster_checkin_at = nowIso;
      }
    } else if (action === 'LEAVE') {
      if (existing.joinedAt) {
        sessionSeconds = flushElapsed(existing.joinedAt);
        existing.totalSeconds = (existing.totalSeconds || 0) + sessionSeconds;
      }
      if (existing.isMuted && existing.mutedAt) {
        existing.mutedSeconds = Number(existing.mutedSeconds || 0) + flushElapsed(existing.mutedAt);
      }
      if (existing.isDeafened && existing.deafenedAt) {
        existing.deafenedSeconds =
          Number(existing.deafenedSeconds || 0) + flushElapsed(existing.deafenedAt);
      }
      if (existing.isStreaming && existing.streamingStartedAt) {
        existing.streamingSeconds =
          Number(existing.streamingSeconds || 0) + flushElapsed(existing.streamingStartedAt);
      }
      existing.inVoice = false;
      existing.joinedAt = null;
      existing.isMuted = false;
      existing.mutedAt = null;
      existing.isDeafened = false;
      existing.deafenedAt = null;
      existing.isStreaming = false;
      existing.streamingStartedAt = null;
      existing.username = username;
      existing.displayName = displayName;
      existing.lastEventAt = nowIso;
      existing.roleHint = resolvedRole;
    } else {
      // STATE_UPDATE: Cập nhật trạng thái Mute / Deaf / Share Screen khi vẫn ở trong phòng Voice
      const prevMuted = Boolean(existing.isMuted);
      const prevDeaf = Boolean(existing.isDeafened);
      const prevStream = Boolean(existing.isStreaming);

      if (prevMuted && !flags.isMuted) {
        existing.mutedSeconds = Number(existing.mutedSeconds || 0) + flushElapsed(existing.mutedAt);
        existing.mutedAt = null;
      } else if (!prevMuted && flags.isMuted) {
        existing.mutedAt = nowIso;
      }
      existing.isMuted = flags.isMuted;

      if (prevDeaf && !flags.isDeafened) {
        existing.deafenedSeconds =
          Number(existing.deafenedSeconds || 0) + flushElapsed(existing.deafenedAt);
        existing.deafenedAt = null;
        stateLogAction = 'DEAF_OFF';
      } else if (!prevDeaf && flags.isDeafened) {
        existing.deafenedAt = nowIso;
        stateLogAction = 'DEAF_ON';
      }
      existing.isDeafened = flags.isDeafened;

      if (prevStream && !flags.isStreaming) {
        existing.streamingSeconds =
          Number(existing.streamingSeconds || 0) + flushElapsed(existing.streamingStartedAt);
        existing.streamingStartedAt = null;
        stateLogAction = 'STREAM_OFF';
      } else if (!prevStream && flags.isStreaming) {
        existing.streamingStartedAt = nowIso;
        stateLogAction = 'STREAM_ON';
      }
      existing.isStreaming = flags.isStreaming;

      existing.username = username;
      existing.displayName = displayName;
      existing.lastEventAt = nowIso;
      existing.roleHint = resolvedRole;
    }

    participants[discordUserId] = existing;
    if (action !== 'STATE_UPDATE' || stateLogAction) {
      logs.push({
        action: stateLogAction || action,
        discordUserId,
        username,
        displayName,
        roleHint: existing.roleHint,
        at: nowIso,
        ...(sessionSeconds !== undefined ? { sessionSeconds } : {}),
      });
    }

    // Tính thời gian cả 2 bên cùng có mặt song song (overlapSeconds) & Auto State Machine
    const allParticipants = Object.values(participants);
    const hasCustomerInVoice = allParticipants.some((p) => p.roleHint === 'CUSTOMER' && p.inVoice);
    const hasBoosterInVoice = allParticipants.some((p) => p.roleHint === 'BOOSTER' && p.inVoice);
    const prevOverlapStart = attendance.overlapStartedAt
      ? new Date(attendance.overlapStartedAt).getTime()
      : null;
    let overlapSeconds = Number(attendance.overlapSeconds || 0);
    let overlapStartedAt: string | null = attendance.overlapStartedAt || null;

    if (hasCustomerInVoice && hasBoosterInVoice) {
      if (!overlapStartedAt) {
        overlapStartedAt = nowIso;
      }
      // Auto State Machine: Cả 2 cùng vào phòng Voice -> Tự động chuyển sang IN_PROGRESS (Đang Coaching)
      if (order.status === OrderStatus.APPROVED) {
        order.status = OrderStatus.IN_PROGRESS;
        details.coaching_state = 'IN_PROGRESS';
        details.coaching_started_at = details.coaching_started_at || nowIso;
        this.logger.log(
          `Auto-transitioned Coaching order ${order.orderCode || order._id} to IN_PROGRESS (both parties in Voice)`,
        );
      }
    } else if (prevOverlapStart && Number.isFinite(prevOverlapStart)) {
      overlapSeconds += Math.max(0, Math.round((now - prevOverlapStart) / 1000));
      overlapStartedAt = null;
    }

    const bookedSeconds = Math.max(1, Number(details.hours || 1)) * 3600;
    if (overlapSeconds >= bookedSeconds * 0.8) {
      details.eligible_auto_complete = true;
    }

    details.voice_attendance = {
      participants,
      logs: logs.slice(-50),
      overlapSeconds,
      overlapStartedAt,
      updatedAt: nowIso,
    };
    order.details = details;
    order.markModified('details');
    await order.save();
  }

  /**
   * Đăng ký Slash Command /link ngay trên Server LEORANK (hiệu lực tức thì)
   */
  private async registerSlashCommands(client: Client, botToken: string) {
    const appId = client.application?.id || client.user?.id;
    const cfg = await this.discordService?.getOAuthConfig().catch(() => null);
    const guildId = cfg?.guildId || (process.env.DISCORD_GUILD_ID || '').trim();
    if (!appId || !guildId) return;

    await axios.put(
      `https://discord.com/api/v10/applications/${appId}/guilds/${guildId}/commands`,
      [
        {
          name: 'link',
          description: 'Liên kết tài khoản Discord này với tài khoản LEORANK bằng mã 6 số',
          options: [
            {
              name: 'code',
              description: 'Mã 6 số hiển thị trên website LEORANK (VD: 482910)',
              type: 3, // STRING
              required: true,
            },
          ],
        },
      ],
      {
        headers: {
          Authorization: `Bot ${botToken}`,
          'Content-Type': 'application/json',
        },
        timeout: 6000,
      },
    );
    this.logger.log(`Registered /link slash command on guild ${guildId}`);
  }

  /**
   * Xử lý Slash Command (/link), Button chọn sao (rate_order:...) và Modal gửi nhận xét (rate_order_modal:...)
   */
  private async handleInteraction(interaction: Interaction) {
    if (interaction.isButton() && interaction.customId.startsWith('rate_order:')) {
      await this.handleRateOrderButton(interaction);
      return;
    }

    if (interaction.isModalSubmit() && interaction.customId.startsWith('rate_order_modal:')) {
      await this.handleRateOrderModalSubmit(interaction);
      return;
    }

    if (!interaction.isChatInputCommand() || interaction.commandName !== 'link') return;

    await interaction.deferReply({ ephemeral: true });

    if (!this.userModel) {
      await interaction.editReply('Hệ thống tạm thời chưa sẵn sàng. Vui lòng thử lại sau.');
      return;
    }

    const rawCode = String(interaction.options.getString('code') || '')
      .replace(/[^0-9]/g, '')
      .trim();
    if (rawCode.length !== 6) {
      await interaction.editReply(
        'Mã không hợp lệ. Vui lòng nhập đúng 6 chữ số hiển thị trên website LEORANK (VD: `/link 482910`).',
      );
      return;
    }

    const user = await this.userModel.findOne({
      'profile.discord_link_code': rawCode,
      'profile.discord_link_expires_at': { $gt: new Date() },
    });

    if (!user) {
      await interaction.editReply(
        'Mã xác thực không đúng hoặc đã hết hạn (10 phút). Vui lòng quay lại website LEORANK bấm tạo mã mới nhé!',
      );
      return;
    }

    const discordUser = interaction.user;
    if (!user.profile) user.profile = {};
    user.profile.discord_id = discordUser.username;
    user.profile.discord_link_code = undefined;
    user.profile.discord_link_expires_at = undefined;
    user.profile.discord_oauth = {
      ...(user.profile.discord_oauth || {}),
      discord_user_id: discordUser.id,
      username: discordUser.username,
      global_name: discordUser.globalName || discordUser.username,
      avatar: discordUser.displayAvatarURL({ extension: 'png', size: 128 }),
      connected_at: new Date(),
      scopes: ['bot_slash_link'],
    };
    user.markModified('profile');
    await user.save();

    // Tự gán Role Customer / Booster trên Server LEORANK nếu đã cấu hình trong /admin/settings
    if (this.discordService) {
      const cfg = await this.discordService.getOAuthConfig().catch(() => null);
      const roleId = user.role === 'BOOSTER' ? cfg?.boosterRoleId : cfg?.customerRoleId;
      if (roleId && cfg?.guildId && cfg?.botToken) {
        await axios
          .put(
            `https://discord.com/api/v10/guilds/${cfg.guildId}/members/${discordUser.id}/roles/${roleId}`,
            {},
            {
              headers: { Authorization: `Bot ${cfg.botToken}` },
              timeout: 5000,
            },
          )
          .catch(() => {});
      }
    }

    await interaction.editReply(
      `✅ **Liên kết thành công!** Tài khoản LEORANK **@${user.username}** đã được kết nối với Discord của bạn. Bạn có thể quay lại trình duyệt ngay bây giờ!`,
    );
  }

  private buildDisabledStarRow(orderId: string, selectedStars?: number) {
    const row = new ActionRowBuilder<ButtonBuilder>();
    for (let s = 1; s <= 5; s++) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`rate_order:${orderId}:${s}`)
          .setLabel(`${s} ★`)
          .setStyle(
            selectedStars === s
              ? ButtonStyle.Success
              : s === 5
                ? ButtonStyle.Success
                : s === 4
                  ? ButtonStyle.Primary
                  : ButtonStyle.Secondary,
          )
          .setDisabled(true),
      );
    }
    return row;
  }

  private async verifyDiscordOrderCustomer(orderId: string, discordUserId: string) {
    if (!this.orderModel) return { error: 'Hệ thống tạm thời chưa sẵn sàng.' };
    const order = await this.orderModel.findById(orderId);
    if (!order) return { error: 'Không tìm thấy đơn hàng này trên hệ thống.' };
    if (order.status !== OrderStatus.COMPLETED) {
      return { error: 'Đơn hàng chưa ở trạng thái hoàn thành để đánh giá.' };
    }
    const existingStars = Number((order as any).rating?.stars || 0);
    if (existingStars > 0) {
      return {
        alreadyRated: true,
        existingStars,
        order,
        error: `Bạn đã đánh giá **${existingStars}/5 sao** cho đơn #${order.orderCode || orderId.slice(-6).toUpperCase()} trước đó rồi!`,
      };
    }

    const customerIdStr =
      (order.customerId as any)?._id?.toString() || order.customerId?.toString();
    let expectedDiscordId = String((order.details as any)?.customer_discord_user_id || '').trim();
    if (!expectedDiscordId && customerIdStr && this.userModel) {
      const custUser = await this.userModel
        .findById(customerIdStr)
        .select('profile.discord_oauth.discord_user_id')
        .lean()
        .catch(() => null);
      expectedDiscordId = String(
        (custUser as any)?.profile?.discord_oauth?.discord_user_id || '',
      ).trim();
    }

    if (!expectedDiscordId || expectedDiscordId !== discordUserId) {
      return { error: 'Bạn không phải là chủ đơn hàng này nên không thể gửi đánh giá.' };
    }

    return { order, customerIdStr };
  }

  private async handleRateOrderButton(interaction: any) {
    const parts = String(interaction.customId || '').split(':');
    const orderId = parts[1];
    const stars = Math.min(5, Math.max(1, Number(parts[2]) || 5));
    if (!orderId) return;

    const check = await this.verifyDiscordOrderCustomer(orderId, interaction.user.id);
    if (check.error) {
      if (check.alreadyRated && interaction.message?.edit) {
        interaction.message
          .edit({ components: [this.buildDisabledStarRow(orderId, check.existingStars)] })
          .catch(() => {});
      }
      await interaction.reply({ content: check.error, ephemeral: true }).catch(() => {});
      return;
    }

    const orderCode =
      check.order?.orderCode || orderId.slice(-6).toUpperCase();
    const modal = new ModalBuilder()
      .setCustomId(`rate_order_modal:${orderId}:${stars}`)
      .setTitle(`Đánh giá ${stars} sao — #${orderCode}`.slice(0, 45));

    const commentInput = new TextInputBuilder()
      .setCustomId('review_comment')
      .setLabel('Nhận xét về Coach (không bắt buộc)')
      .setPlaceholder('VD: Coach hướng dẫn dễ hiểu, nhiệt tình, chỉ ra đúng lỗi...')
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(false)
      .setMaxLength(500);

    modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(commentInput));
    await interaction.showModal(modal);
  }

  private async handleRateOrderModalSubmit(interaction: any) {
    await interaction.deferReply({ ephemeral: true });

    const parts = String(interaction.customId || '').split(':');
    const orderId = parts[1];
    const stars = Math.min(5, Math.max(1, Number(parts[2]) || 5));
    const comment = String(interaction.fields.getTextInputValue('review_comment') || '').trim();

    if (!orderId || !this.rateOrderHandler) {
      await interaction.editReply('Hệ thống đánh giá tạm thời chưa sẵn sàng. Vui lòng thử lại trên website!');
      return;
    }

    const check = await this.verifyDiscordOrderCustomer(orderId, interaction.user.id);
    if (check.error || !check.customerIdStr) {
      await interaction.editReply(check.error || 'Không thể xác thực đơn hàng.');
      return;
    }

    try {
      await this.rateOrderHandler(orderId, check.customerIdStr, { stars, comment });
      const orderCode = check.order?.orderCode || orderId.slice(-6).toUpperCase();

      // Khóa 5 nút bấm trên tin nhắn DM gốc và hiển thị kết quả đánh giá
      if (interaction.message?.edit) {
        const baseContent = String(interaction.message.content || '').split('\n\n⭐')[0];
        await interaction.message
          .edit({
            content: `${baseContent}\n\n⭐ Bạn đã đánh giá **${stars}/5 sao**${comment ? ` — "${comment}"` : ''}!`,
            components: [this.buildDisabledStarRow(orderId, stars)],
          })
          .catch(() => {});
      }

      await interaction.editReply(
        `✅ **Cảm ơn bạn đã đánh giá ${'★'.repeat(stars)} (${stars}/5 sao) cho đơn #${orderCode}!** Đánh giá đã được đồng bộ lên hệ thống LEORANK.`,
      );
    } catch (err: any) {
      await interaction.editReply(
        err?.message || 'Không thể lưu đánh giá lúc này. Vui lòng thử lại trên website LEORANK.',
      );
    }
  }
}

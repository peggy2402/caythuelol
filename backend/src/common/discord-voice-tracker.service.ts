import { Injectable, Logger, OnModuleInit, OnModuleDestroy, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Client, GatewayIntentBits, VoiceState } from 'discord.js';
import { IOrder, OrderStatus } from '../database/schemas/Order';
import { ISystemSetting } from '../database/schemas/SystemSetting';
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
}

@Injectable()
export class DiscordVoiceTrackerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DiscordVoiceTrackerService.name);
  private client: Client | null = null;
  private activeToken = '';
  private isConnecting = false;

  constructor(
    @Optional() @InjectModel('Order') private readonly orderModel?: Model<IOrder>,
    @Optional() @InjectModel('SystemSetting') private readonly settingModel?: Model<ISystemSetting>,
  ) {}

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
      });

      client.on('error', (err) => {
        this.logger.warn(`Discord Gateway error: ${err?.message}`);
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
    if (oldChannelId === newChannelId) return;

    const discordUserId = member.id;
    const username = member.user?.username || discordUserId;
    const displayName = member.displayName || member.user?.globalName || username;

    if (oldChannelId) {
      await this.recordChannelEvent(oldChannelId, 'LEAVE', discordUserId, username, displayName);
    }
    if (newChannelId) {
      await this.recordChannelEvent(newChannelId, 'JOIN', discordUserId, username, displayName);
    }
  }

  private async recordChannelEvent(
    voiceChannelId: string,
    action: 'JOIN' | 'LEAVE',
    discordUserId: string,
    username: string,
    displayName: string,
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

    let sessionSeconds: number | undefined;
    if (action === 'JOIN') {
      existing.inVoice = true;
      existing.joinedAt = nowIso;
      existing.joinCount = (existing.joinCount || 0) + 1;
      existing.username = username;
      existing.displayName = displayName;
      existing.lastEventAt = nowIso;
      existing.roleHint = resolvedRole;
    } else {
      if (existing.joinedAt) {
        const joinedMs = new Date(existing.joinedAt).getTime();
        if (Number.isFinite(joinedMs) && joinedMs > 0) {
          sessionSeconds = Math.max(0, Math.round((now - joinedMs) / 1000));
          existing.totalSeconds = (existing.totalSeconds || 0) + sessionSeconds;
        }
      }
      existing.inVoice = false;
      existing.joinedAt = null;
      existing.username = username;
      existing.displayName = displayName;
      existing.lastEventAt = nowIso;
      existing.roleHint = resolvedRole;
    }

    participants[discordUserId] = existing;
    logs.push({
      action,
      discordUserId,
      username,
      displayName,
      roleHint: existing.roleHint,
      at: nowIso,
      ...(sessionSeconds !== undefined ? { sessionSeconds } : {}),
    });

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
}

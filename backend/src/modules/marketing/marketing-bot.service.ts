import {
  Injectable,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Model } from 'mongoose';
import axios from 'axios';

import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IOrder, OrderStatus } from '../../database/schemas/Order';
import { IGameServiceTemplate } from '../../database/schemas/GameServiceTemplate';
import { IGame } from '../../database/schemas/Game';
import {
  PLATFORM_EVENTS_SETTING_KEY,
  PlatformEventConfig,
} from '../../common/event-budget.service';
import { encryptSecret, decryptSecret } from '../../common/utils/crypto.util';
import { getAppEnv, isSandboxedAppEnv } from '../../config/environment-guard';

export const MARKETING_BOT_CONFIG_KEY = 'marketing_auto_bot_config';
export const MARKETING_BOT_LOGS_KEY = 'marketing_auto_bot_logs';

export type BotChannel = 'TELEGRAM' | 'DISCORD' | 'ZALO';
export type BotTemplateKey = 'ORDER_ALERT' | 'HOT_PRICING' | 'EVENT_PROMO';
export type BotRotationMode = 'ROUND_ROBIN' | 'RANDOM';
export type BotMessageStyle = 'QUOTE_CARD' | 'CLEAN_TEXT';
export type DiscordDeliveryMode = 'WEBHOOK' | 'BOT_TOKEN';
export type ZaloDeliveryMode = 'OA_API' | 'WEBHOOK';

export interface HotPricingRow {
  serviceName: string;
  priceText: string;
  gameTag?: string;
}

export interface BotTemplatesConfig {
  orderAlert: {
    enabled: boolean;
    useLiveOrders: boolean;
    title: string;
    bodyTemplate: string;
    fallbackUsername: string;
    fallbackServiceName: string;
  };
  hotPricing: {
    enabled: boolean;
    title: string;
    items: HotPricingRow[];
    footerNote: string;
  };
  eventPromo: {
    enabled: boolean;
    useLiveEvents: boolean;
    title: string;
    headline: string;
    timeWindow: string;
    footerNote: string;
  };
}

export interface StoredBotConfig {
  enabled: boolean;
  intervalMinutes: number;
  rotationMode: BotRotationMode;
  messageStyle: BotMessageStyle;
  brandTitle: string;
  websiteUrl: string;
  supportContact: string;
  activeHoursEnabled: boolean;
  activeStartHour: number;
  activeEndHour: number;
  allowInSandbox: boolean;
  lastSentAt: string | null;
  lastTemplateKey: BotTemplateKey | null;
  rotationCursor: number;
  liveOrderCursor: number;
  totalSentCount: number;
  channels: {
    telegram: {
      enabled: boolean;
      botTokenEnc?: string;
      chatIds: string[];
      messageThreadId?: string;
      disableWebPagePreview: boolean;
    };
    discord: {
      enabled: boolean;
      mode: DiscordDeliveryMode;
      webhookUrlsEnc?: string[];
      botTokenEnc?: string;
      channelIds: string[];
      botUsername: string;
      avatarUrl?: string;
    };
    zalo: {
      enabled: boolean;
      mode: ZaloDeliveryMode;
      oaName?: string;
      accessTokenEnc?: string;
      recipientIds: string[];
      targetType: 'USER' | 'GROUP';
      webhookUrlEnc?: string;
      webhookSecretEnc?: string;
    };
  };
  templates: BotTemplatesConfig;
}

export interface BotDispatchLogItem {
  id: string;
  timestamp: string;
  trigger: 'CRON' | 'MANUAL' | 'TEST';
  templateKey: BotTemplateKey | 'TEST';
  channel: BotChannel;
  target: string;
  status: 'SUCCESS' | 'FAILED';
  error?: string;
  preview: string;
}

export interface FormattedBotMessage {
  templateKey: BotTemplateKey;
  title: string;
  plainText: string;
  telegramHtml: string;
  photoUrl?: string;
  discordEmbed: {
    title: string;
    description: string;
    color: number;
    url?: string;
    thumbnail?: { url: string };
    image?: { url: string };
    fields?: Array<{ name: string; value: string; inline?: boolean }>;
    footer?: { text: string };
    timestamp: string;
  };
  zaloText: string;
}

const VALID_TEMPLATE_KEYS: BotTemplateKey[] = [
  'ORDER_ALERT',
  'HOT_PRICING',
  'EVENT_PROMO',
];

const DISCORD_WEBHOOK_HOSTS = new Set([
  'discord.com',
  'discordapp.com',
  'canary.discord.com',
  'ptb.discord.com',
]);

const DEFAULT_GAME_LABELS: Record<string, string> = {
  LOL: 'LMHT',
  VALORANT: 'Valorant',
  AOV: 'Liên Quân',
  TFT: 'ĐTCL (TFT)',
  WILDRIFT: 'Tốc Chiến',
  CS2: 'CS2',
  DOTA2: 'Dota 2',
  OVERWATCH2: 'Overwatch 2',
  APEX: 'Apex Legends',
};

const DEFAULT_SERVICE_LABELS: Record<string, string> = {
  RANK_BOOST: 'Cày Rank Cấp Bậc',
  'rank-boost': 'Cày Rank Cấp Bậc',
  NET_WINS: 'Cày Trận Thắng',
  'net-wins': 'Cày Trận Thắng',
  PLACEMENTS: 'Đánh Phân Hạng',
  placements: 'Đánh Phân Hạng',
  LP_BOOST: 'Cày Điểm RR/LP',
  'lp-boost': 'Cày Điểm RR/LP',
  RR_BOOST: 'Cày Điểm RR/LP',
  COACHING: 'Coaching 1-1',
  coaching: 'Coaching 1-1',
  DUO_BOOST: 'Duo Cùng Cao Thủ',
  'duo-boost': 'Duo Cùng Cao Thủ',
  MASTERY: 'Cày Thông Thạo',
  mastery: 'Cày Thông Thạo',
};

// ==================== PURE HELPER FUNCTIONS ====================

export function createDefaultBotConfig(): StoredBotConfig {
  return {
    enabled: false,
    intervalMinutes: 5,
    rotationMode: 'ROUND_ROBIN',
    messageStyle: 'QUOTE_CARD',
    brandTitle: 'LEORANK GG',
    websiteUrl: 'leorankgg.vn',
    supportContact: '',
    activeHoursEnabled: false,
    activeStartHour: 8,
    activeEndHour: 23,
    allowInSandbox: false,
    lastSentAt: null,
    lastTemplateKey: null,
    rotationCursor: 0,
    liveOrderCursor: 0,
    totalSentCount: 0,
    channels: {
      telegram: {
        enabled: false,
        chatIds: [],
        messageThreadId: '',
        disableWebPagePreview: false,
      },
      discord: {
        enabled: false,
        mode: 'WEBHOOK',
        webhookUrlsEnc: [],
        channelIds: [],
        botUsername: 'LeoRank Auto Bot',
        avatarUrl: '',
      },
      zalo: {
        enabled: false,
        mode: 'OA_API',
        oaName: 'LeoRank Official',
        recipientIds: [],
        targetType: 'GROUP',
      },
    },
    templates: {
      orderAlert: {
        enabled: true,
        useLiveOrders: true,
        title: 'Đơn hàng mới trên hệ thống',
        bodyTemplate:
          'Khách {{customerMasked}} vừa đặt dịch vụ {{serviceName}}. Truy cập ngay: {{websiteUrl}}',
        fallbackUsername: 'tranvanchien',
        fallbackServiceName: 'Cày Rank Cấp Bậc',
      },
      hotPricing: {
        enabled: true,
        title: 'Bảng giá Dịch Vụ HOT nhất tuần',
        items: [
          { serviceName: 'Cày Rank Cấp Bậc', priceText: '40.000đ' },
          { serviceName: 'Cày Điểm RR/LP', priceText: '30.000đ' },
        ],
        footerNote: 'Truy cập: {{websiteUrl}}',
      },
      eventPromo: {
        enabled: true,
        useLiveEvents: false,
        title: 'Sự Kiện Ưu Đãi HOT',
        headline: 'Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00',
        timeWindow: '19:00 - 22:00',
        footerNote: 'Truy cập: {{websiteUrl}}',
      },
    },
  };
}

/**
 * Ẩn tên tài khoản khách hàng kiểu tranva**** (giữ bảo mật thông tin khách).
 */
export function maskCustomerUsername(raw?: string | null): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/\s+/g, '');
  if (!cleaned) return 'khach****';
  if (cleaned.includes('*')) return cleaned;
  if (cleaned.length <= 2) {
    return `${cleaned.slice(0, 1)}****`;
  }
  if (cleaned.length <= 6) {
    return `${cleaned.slice(0, Math.max(2, cleaned.length - 2))}****`;
  }
  return `${cleaned.slice(0, 6)}****`;
}

/**
 * Chống HTML Injection / lỗi thẻ khi gửi Telegram parse_mode: 'HTML'.
 */
export function escapeTelegramHtml(input: string): string {
  return String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function normalizeWebsiteUrl(raw?: string): { display: string; href: string } {
  const trimmed = String(raw || '').trim() || 'leorankgg.vn';
  if (/^https?:\/\//i.test(trimmed)) {
    const display = trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
    return { display: display || 'leorankgg.vn', href: trimmed };
  }
  const cleanDisplay = trimmed.replace(/\/+$/, '');
  return {
    display: cleanDisplay,
    href: `https://${cleanDisplay}`,
  };
}

export function maskSecretPreview(raw?: string | null): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed.length <= 10) return '••••••••';
  return `${trimmed.slice(0, 6)}••••••${trimmed.slice(-4)}`;
}

/**
 * Kiểm tra IP nội bộ / metadata để chặn SSRF cho Webhook URL.
 */
function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    return true;
  }
  // IPv4 private / loopback / link-local / CGNAT
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  // IPv6 ULA / link-local
  if (/^(fc|fd|fe80):/i.test(host)) return true;
  return false;
}

export function validateSafeHttpsUrl(rawUrl: string, label = 'Webhook URL'): string {
  const trimmed = String(rawUrl || '').trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new BadRequestException(`${label} không đúng định dạng URL.`);
  }
  if (parsed.protocol !== 'https:') {
    throw new BadRequestException(`${label} bắt buộc phải sử dụng giao thức https://.`);
  }
  if (parsed.username || parsed.password) {
    throw new BadRequestException(`${label} không được chứa thông tin đăng nhập trực tiếp trong URL.`);
  }
  if (isPrivateOrBlockedHost(parsed.hostname)) {
    throw new BadRequestException(`${label} không được trỏ về địa chỉ nội bộ hoặc localhost.`);
  }
  return parsed.toString();
}

export function validateDiscordWebhookUrl(rawUrl: string): string {
  const safe = validateSafeHttpsUrl(rawUrl, 'Discord Webhook URL');
  const parsed = new URL(safe);
  if (!DISCORD_WEBHOOK_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new BadRequestException(
      'Discord Webhook URL phải thuộc tên miền discord.com hoặc discordapp.com.',
    );
  }
  if (!/^\/api\/(v\d+\/)?webhooks\/[^/]+\/[^/]+/i.test(parsed.pathname)) {
    throw new BadRequestException(
      'Discord Webhook URL phải đúng định dạng https://discord.com/api/webhooks/<id>/<token>.',
    );
  }
  return safe;
}

/**
 * Kiểm tra xem thời điểm hiện tại (theo giờ Việt Nam GMT+7) có nằm trong khung giờ hoạt động không.
 */
export function isWithinActiveHours(
  now: Date,
  enabled: boolean,
  startHour: number,
  endHour: number,
): boolean {
  if (!enabled) return true;
  // Chuyển sang GMT+7 (UTC+7) một cách tất định không phụ thuộc timezone server
  const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const hour = vnTime.getUTCHours();
  const s = Math.max(0, Math.min(23, Math.floor(startHour)));
  const e = Math.max(0, Math.min(23, Math.floor(endHour)));
  if (s === e) return true;
  if (s < e) {
    return hour >= s && hour <= e;
  }
  // Hỗ trợ khung giờ xuyên đêm (VD: 20h -> 02h sáng)
  return hour >= s || hour <= e;
}

/**
 * Chọn mẫu nội dung kế tiếp theo chế độ ROUND_ROBIN hoặc RANDOM.
 */
export function pickNextTemplateKey(
  templates: BotTemplatesConfig,
  rotationMode: BotRotationMode,
  cursor: number,
  randomFn: () => number = Math.random,
): { templateKey: BotTemplateKey; nextCursor: number } | null {
  const enabledKeys: BotTemplateKey[] = [];
  if (templates.orderAlert.enabled) enabledKeys.push('ORDER_ALERT');
  if (templates.hotPricing.enabled) enabledKeys.push('HOT_PRICING');
  if (templates.eventPromo.enabled) enabledKeys.push('EVENT_PROMO');

  if (enabledKeys.length === 0) return null;

  if (rotationMode === 'RANDOM') {
    const idx = Math.floor(randomFn() * enabledKeys.length) % enabledKeys.length;
    return {
      templateKey: enabledKeys[idx],
      nextCursor: (cursor + 1) % enabledKeys.length,
    };
  }

  const safeIdx = ((cursor % enabledKeys.length) + enabledKeys.length) % enabledKeys.length;
  return {
    templateKey: enabledKeys[safeIdx],
    nextCursor: (safeIdx + 1) % enabledKeys.length,
  };
}

export function formatVndCompact(amount: number): string {
  const rounded = Math.max(0, Math.round(Number(amount) || 0));
  return `${rounded.toLocaleString('vi-VN')}đ`;
}

export function parseStringList(input: unknown, maxItems = 20): string[] {
  let rawList: string[] = [];
  if (Array.isArray(input)) {
    rawList = input.map((v) => String(v || '').trim());
  } else if (typeof input === 'string') {
    rawList = input.split(/[\n,;]+/).map((v) => v.trim());
  }
  const unique = Array.from(new Set(rawList.filter(Boolean)));
  return unique.slice(0, maxItems);
}

/**
 * Dựng gói tin đã format chuẩn cho Telegram (HTML Quote Card / Clean Text),
 * Discord (Rich Embed) và Zalo (Plain structured text).
 */
export function buildBotMessageBundle(params: {
  templateKey: BotTemplateKey;
  config: Pick<
    StoredBotConfig,
    'messageStyle' | 'brandTitle' | 'websiteUrl' | 'supportContact' | 'templates'
  >;
  liveData?: {
    customerMasked?: string;
    serviceName?: string;
    eventTitle?: string;
    eventHeadline?: string;
  };
}): FormattedBotMessage {
  const { templateKey, config, liveData } = params;
  const brand = (config.brandTitle || 'LEORANK GG').trim();
  const site = normalizeWebsiteUrl(config.websiteUrl);
  const support = (config.supportContact || '').trim();
  const useQuoteCard = config.messageStyle !== 'CLEAN_TEXT';
  const nowIso = new Date().toISOString();

  if (templateKey === 'ORDER_ALERT') {
    const tpl = config.templates.orderAlert;
    const customerMasked = liveData?.customerMasked
      ? maskCustomerUsername(liveData.customerMasked)
      : maskCustomerUsername(tpl.fallbackUsername);
    const serviceName = (liveData?.serviceName || tpl.fallbackServiceName || 'Cày Rank Cấp Bậc').trim();

    const renderedBody = (tpl.bodyTemplate || 'Khách {{customerMasked}} vừa đặt dịch vụ {{serviceName}}. Truy cập ngay: {{websiteUrl}}')
      .replace(/\{\{\s*customerMasked\s*\}\}/gi, customerMasked)
      .replace(/\{\{\s*serviceName\s*\}\}/gi, serviceName)
      .replace(/\{\{\s*websiteUrl\s*\}\}/gi, site.display);

    const safeBrand = escapeTelegramHtml(brand);
    const safeTitle = escapeTelegramHtml(tpl.title || 'Đơn hàng mới trên hệ thống');
    const safeCustomer = escapeTelegramHtml(customerMasked);
    const safeService = escapeTelegramHtml(serviceName);
    const safeSiteHref = escapeTelegramHtml(site.href);
    const safeSiteDisplay = escapeTelegramHtml(site.display);
    const safeBodyHtml = escapeTelegramHtml(renderedBody).replace(
      escapeTelegramHtml(site.display),
      `<a href="${safeSiteHref}"><b>${safeSiteDisplay}</b></a>`,
    );

    const telegramHtml = useQuoteCard
      ? [
          `🎉 <b>Đơn hàng mới!</b>`,
          ``,
          `📦 Games: <b>${escapeTelegramHtml((liveData as any)?.gameCode || 'LOL')}</b>`,
          `👤 Customer: <b>${safeCustomer}</b>`,
          `🛍️ Services: <b>${safeService}</b>`,
          `🌐 Truy cập ngay: <a href="${safeSiteHref}"><b>${safeSiteDisplay}</b></a>`,
          support ? `🔥 Hỗ trợ: ${escapeTelegramHtml(support)}` : `🔥 Hỗ trợ: @leorankgg_bot`,
        ]
          .filter((line) => line !== undefined)
          .join('\n')
      : [
          `<b>${safeBrand}</b>`,
          safeBodyHtml,
          support ? `🔥 Hỗ trợ: ${escapeTelegramHtml(support)}` : `🔥 Hỗ trợ: @leorankgg_bot`,
        ]
          .filter(Boolean)
          .join('\n');

    const plainText = [
      renderedBody,
      support ? `Nhân viên Hỗ trợ: ${support}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return {
      templateKey,
      title: tpl.title || 'Đơn hàng mới',
      plainText,
      telegramHtml,
      discordEmbed: {
        title: `${brand} • ${tpl.title || 'Đơn hàng mới trên hệ thống'}`,
        description: `Khách **${customerMasked}** vừa đặt dịch vụ **${serviceName}**.\nTruy cập ngay: [${site.display}](${site.href})`,
        color: 0x06b6d4, // Cyan neon
        url: site.href,
        footer: {
          text: support ? `${brand} • Nhân viên Hỗ trợ: ${support}` : `${brand} • Hệ thống đa tựa game`,
        },
        timestamp: nowIso,
      },
      zaloText: plainText,
    };
  }

  if (templateKey === 'HOT_PRICING') {
    const tpl = config.templates.hotPricing;
    const title = (tpl.title || 'Bảng giá Dịch Vụ HOT nhất tuần').trim();
    const items =
      tpl.items && tpl.items.length > 0
        ? tpl.items
        : [
            { serviceName: 'Cày Rank Cấp Bậc', priceText: '40.000đ' },
            { serviceName: 'Cày Điểm RR/LP', priceText: '30.000đ' },
          ];
    const footerLine = (tpl.footerNote || 'Truy cập: {{websiteUrl}}').replace(
      /\{\{\s*websiteUrl\s*\}\}/gi,
      site.display,
    );

    const plainLines = [
      title,
      ...items.map((item) => {
        const gamePrefix = item.gameTag ? `[${item.gameTag}] ` : '';
        return `- ${gamePrefix}${item.serviceName} - Giá: ${item.priceText}`;
      }),
      footerLine,
      ...(support ? [`Nhân viên Hỗ trợ: ${support}`] : []),
    ];
    const plainText = plainLines.join('\n');

    const safeBrand = escapeTelegramHtml(brand);
    const safeTitle = escapeTelegramHtml(title);
    const safeSiteHref = escapeTelegramHtml(site.href);
    const safeSiteDisplay = escapeTelegramHtml(site.display);

    const gameIconFor = (g: string) => {
      const up = g.toUpperCase();
      if (up.includes('VAL')) return '🎯';
      if (up.includes('LIÊN QUÂN') || up.includes('AOV')) return '🛡️';
      if (up.includes('TFT') || up.includes('ĐTCL')) return '♟️';
      return '⚔️';
    };

    // Gom nhóm dịch vụ theo từng tựa game (LMHT, VALORANT, LIÊN QUÂN...) đúng chuẩn mẫu Loại 3
    const groupedMap = new Map<string, typeof items>();
    for (const item of items) {
      const key = (item.gameTag || '').trim() || 'DỊCH VỤ';
      const arr = groupedMap.get(key) || [];
      arr.push(item);
      groupedMap.set(key, arr);
    }

    const groupedBlocksHtml: string[] = [];
    for (const [gameName, groupItems] of groupedMap.entries()) {
      const header = `${gameIconFor(gameName)} <b>${escapeTelegramHtml(gameName)}</b>`;
      const rows = groupItems.map(
        (it) =>
          `• ${escapeTelegramHtml(it.serviceName)} — <b>${escapeTelegramHtml(it.priceText)}</b>`,
      );
      groupedBlocksHtml.push([header, ...rows].join('\n'));
    }

    const groupedBodyHtml = groupedBlocksHtml.join('\n');

    const safeFooterHtml = escapeTelegramHtml(footerLine).replace(
      escapeTelegramHtml(site.display),
      `<a href="${safeSiteHref}"><b>${safeSiteDisplay}</b></a>`,
    );

    const telegramHtml = useQuoteCard
      ? [
          `🛍 <b>${safeTitle}</b>`,
          `<blockquote>${groupedBodyHtml}</blockquote>`,
          safeFooterHtml,
          support ? `🔥 Hỗ trợ: ${escapeTelegramHtml(support)}` : `🔥 Hỗ trợ: @leorankgg_bot`,
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `🛍 <b>${safeTitle}</b>`,
          groupedBodyHtml,
          safeFooterHtml,
          support ? `🔥 Hỗ trợ: ${escapeTelegramHtml(support)}` : `🔥 Hỗ trợ: @leorankgg_bot`,
        ]
          .filter(Boolean)
          .join('\n');

    const baseSiteUrl = site.href.replace(/\/+$/, '');
    const pricingImageUrl = `${baseSiteUrl}/api/og/pricing?title=${encodeURIComponent(title)}`;
    const discordSupportLink =
      support && support.startsWith('@')
        ? `[Hỗ trợ 24/7 (Telegram)](https://t.me/${support.slice(1)})`
        : `[Liên hệ Hỗ trợ](${baseSiteUrl})`;

    const discordGameFields: Array<{ name: string; value: string; inline?: boolean }> = [];
    for (const [gameName, groupItems] of groupedMap.entries()) {
      discordGameFields.push({
        name: `${gameIconFor(gameName)} ${gameName}`,
        value: groupItems
          .map((it) => `• ${it.serviceName} — **${it.priceText}**`)
          .join('\n'),
        inline: false,
      });
    }
    discordGameFields.push({
      name: 'Đặt đơn & Hỗ trợ',
      value: `[Mở ${site.display}](${site.href}) • [Đặt Ngay](${baseSiteUrl}/services) • ${discordSupportLink}`,
      inline: false,
    });

    return {
      templateKey,
      title,
      plainText,
      telegramHtml,
      photoUrl: pricingImageUrl,
      discordEmbed: {
        title: `${brand} • ${title}`,
        description: 'Bảng giá dịch vụ chính thức — Uy tín, bảo mật 100%, hoàn tiền nếu không đạt.',
        color: 0xf59e0b, // Amber gold
        url: site.href,
        thumbnail: { url: `${baseSiteUrl}/logo.png` },
        image: { url: pricingImageUrl },
        fields: discordGameFields,
        footer: {
          text: `${brand} • Bảng giá cập nhật hàng tuần`,
        },
        timestamp: nowIso,
      },
      zaloText: plainText,
    };
  }

  // EVENT_PROMO
  const tpl = config.templates.eventPromo;
  const title = (liveData?.eventTitle || tpl.title || 'Sự Kiện Ưu Đãi HOT').trim();
  const headline = (
    liveData?.eventHeadline ||
    tpl.headline ||
    `Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: ${tpl.timeWindow || '19:00 - 22:00'}`
  ).trim();
  const footerLine = (tpl.footerNote || 'Truy cập: {{websiteUrl}}').replace(
    /\{\{\s*websiteUrl\s*\}\}/gi,
    site.display,
  );

  const plainText = [
    title,
    headline,
    footerLine,
    ...(support ? [`Nhân viên Hỗ trợ: ${support}`] : []),
  ].join('\n');

  const safeBrand = escapeTelegramHtml(brand);
  const safeTitle = escapeTelegramHtml(title);
  const safeHeadline = escapeTelegramHtml(headline);
  const safeSiteHref = escapeTelegramHtml(site.href);
  const safeSiteDisplay = escapeTelegramHtml(site.display);
  const safeFooterHtml = escapeTelegramHtml(footerLine).replace(
    escapeTelegramHtml(site.display),
    `<a href="${safeSiteHref}"><b>${safeSiteDisplay}</b></a>`,
  );

  const telegramHtml = useQuoteCard
    ? [
        `<b>${safeBrand}</b> — <b>${safeTitle}</b>`,
        `<blockquote>▸ ${safeHeadline}</blockquote>`,
        safeFooterHtml,
        support ? `Nhân viên Hỗ trợ: ${escapeTelegramHtml(support)}` : '',
      ]
        .filter(Boolean)
        .join('\n')
    : [
        `<b>${safeTitle}</b>`,
        '',
        safeHeadline,
        '',
        safeFooterHtml,
        support ? `Nhân viên Hỗ trợ: ${escapeTelegramHtml(support)}` : '',
      ]
        .filter(Boolean)
        .join('\n');

  return {
    templateKey,
    title,
    plainText,
    telegramHtml,
    discordEmbed: {
      title: `${brand} • ${title}`,
      description: `${headline}\n\nTruy cập ngay: [${site.display}](${site.href})`,
      color: 0x10b981, // Emerald green
      url: site.href,
      footer: {
        text: support ? `${brand} • Nhân viên Hỗ trợ: ${support}` : `${brand} • Ưu đãi giới hạn`,
      },
      timestamp: nowIso,
    },
    zaloText: plainText,
  };
}

// ==================== NESTJS SERVICE ====================

@Injectable()
export class MarketingBotService {
  private readonly logger = new Logger(MarketingBotService.name);
  private isTicking = false;

  constructor(
    @InjectModel('SystemSetting') private readonly settingModel: Model<ISystemSetting>,
    @InjectModel('Order') private readonly orderModel: Model<IOrder>,
    @InjectModel('GameServiceTemplate')
    private readonly serviceTemplateModel: Model<IGameServiceTemplate>,
    @InjectModel('Game') private readonly gameModel: Model<IGame>,
  ) {}

  private mergeWithDefault(raw: any): StoredBotConfig {
    const def = createDefaultBotConfig();
    if (!raw || typeof raw !== 'object') return def;

    return {
      ...def,
      ...raw,
      intervalMinutes: Math.max(
        1,
        Math.min(1440, Number(raw.intervalMinutes) || def.intervalMinutes),
      ),
      rotationMode: raw.rotationMode === 'RANDOM' ? 'RANDOM' : 'ROUND_ROBIN',
      messageStyle: raw.messageStyle === 'CLEAN_TEXT' ? 'CLEAN_TEXT' : 'QUOTE_CARD',
      activeStartHour: Math.max(0, Math.min(23, Number(raw.activeStartHour ?? def.activeStartHour))),
      activeEndHour: Math.max(0, Math.min(23, Number(raw.activeEndHour ?? def.activeEndHour))),
      channels: {
        telegram: {
          ...def.channels.telegram,
          ...(raw.channels?.telegram || {}),
          chatIds: parseStringList(raw.channels?.telegram?.chatIds),
        },
        discord: {
          ...def.channels.discord,
          ...(raw.channels?.discord || {}),
          mode: raw.channels?.discord?.mode === 'BOT_TOKEN' ? 'BOT_TOKEN' : 'WEBHOOK',
          webhookUrlsEnc: Array.isArray(raw.channels?.discord?.webhookUrlsEnc)
            ? raw.channels.discord.webhookUrlsEnc.filter(Boolean)
            : [],
          channelIds: parseStringList(raw.channels?.discord?.channelIds),
        },
        zalo: {
          ...def.channels.zalo,
          ...(raw.channels?.zalo || {}),
          mode: raw.channels?.zalo?.mode === 'WEBHOOK' ? 'WEBHOOK' : 'OA_API',
          targetType: raw.channels?.zalo?.targetType === 'USER' ? 'USER' : 'GROUP',
          recipientIds: parseStringList(raw.channels?.zalo?.recipientIds),
        },
      },
      templates: {
        orderAlert: {
          ...def.templates.orderAlert,
          ...(raw.templates?.orderAlert || {}),
        },
        hotPricing: {
          ...def.templates.hotPricing,
          ...(raw.templates?.hotPricing || {}),
          items:
            Array.isArray(raw.templates?.hotPricing?.items) &&
            raw.templates.hotPricing.items.length > 0
              ? raw.templates.hotPricing.items
              : def.templates.hotPricing.items,
        },
        eventPromo: {
          ...def.templates.eventPromo,
          ...(raw.templates?.eventPromo || {}),
        },
      },
    };
  }

  private async loadConfig(): Promise<StoredBotConfig> {
    const doc = await this.settingModel
      .findOne({ key: MARKETING_BOT_CONFIG_KEY })
      .lean();
    return this.mergeWithDefault(doc?.value);
  }

  private async persistConfig(config: StoredBotConfig): Promise<void> {
    await this.settingModel.findOneAndUpdate(
      { key: MARKETING_BOT_CONFIG_KEY },
      {
        $set: {
          key: MARKETING_BOT_CONFIG_KEY,
          value: config,
          description: 'Cấu hình Bot Auto Marketing đa kênh (Telegram / Discord / Zalo)',
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );
  }

  private async loadLogs(): Promise<BotDispatchLogItem[]> {
    const doc = await this.settingModel
      .findOne({ key: MARKETING_BOT_LOGS_KEY })
      .lean();
    return Array.isArray(doc?.value) ? (doc.value as BotDispatchLogItem[]) : [];
  }

  private async appendLogs(newEntries: BotDispatchLogItem[]): Promise<void> {
    if (newEntries.length === 0) return;
    const existing = await this.loadLogs();
    const combined = [...newEntries, ...existing].slice(0, 30);
    await this.settingModel.findOneAndUpdate(
      { key: MARKETING_BOT_LOGS_KEY },
      {
        $set: {
          key: MARKETING_BOT_LOGS_KEY,
          value: combined,
          description: 'Nhật ký bắn tin Bot Auto Marketing gần nhất',
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true },
    );
  }

  private safeDecrypt(enc?: string): string {
    if (!enc) return '';
    try {
      return decryptSecret(enc);
    } catch {
      return '';
    }
  }

  private sanitizeConfigForAdmin(config: StoredBotConfig) {
    const tgTokenRaw = this.safeDecrypt(config.channels.telegram.botTokenEnc);
    const dcBotTokenRaw = this.safeDecrypt(config.channels.discord.botTokenEnc);
    const dcWebhooksRaw = (config.channels.discord.webhookUrlsEnc || [])
      .map((u) => this.safeDecrypt(u))
      .filter(Boolean);
    const zaloTokenRaw = this.safeDecrypt(config.channels.zalo.accessTokenEnc);
    const zaloWebhookRaw = this.safeDecrypt(config.channels.zalo.webhookUrlEnc);
    const zaloSecretRaw = this.safeDecrypt(config.channels.zalo.webhookSecretEnc);

    const telegramConfigured = Boolean(
      tgTokenRaw && config.channels.telegram.chatIds.length > 0,
    );
    const discordConfigured =
      config.channels.discord.mode === 'WEBHOOK'
        ? dcWebhooksRaw.length > 0
        : Boolean(dcBotTokenRaw && config.channels.discord.channelIds.length > 0);
    const zaloConfigured =
      config.channels.zalo.mode === 'OA_API'
        ? Boolean(zaloTokenRaw && config.channels.zalo.recipientIds.length > 0)
        : Boolean(zaloWebhookRaw);

    return {
      enabled: config.enabled,
      intervalMinutes: config.intervalMinutes,
      rotationMode: config.rotationMode,
      messageStyle: config.messageStyle,
      brandTitle: config.brandTitle,
      websiteUrl: config.websiteUrl,
      supportContact: config.supportContact,
      activeHoursEnabled: config.activeHoursEnabled,
      activeStartHour: config.activeStartHour,
      activeEndHour: config.activeEndHour,
      allowInSandbox: config.allowInSandbox,
      lastSentAt: config.lastSentAt,
      lastTemplateKey: config.lastTemplateKey,
      rotationCursor: config.rotationCursor,
      totalSentCount: config.totalSentCount,
      runtime: {
        appEnv: getAppEnv(),
        isSandboxed: isSandboxedAppEnv(),
        cronEnabled: process.env.ENABLE_CRON !== 'false',
      },
      channels: {
        telegram: {
          enabled: config.channels.telegram.enabled,
          chatIds: config.channels.telegram.chatIds,
          messageThreadId: config.channels.telegram.messageThreadId || '',
          disableWebPagePreview: config.channels.telegram.disableWebPagePreview,
          hasBotToken: Boolean(tgTokenRaw),
          botTokenMasked: maskSecretPreview(tgTokenRaw),
          isConfigured: telegramConfigured,
        },
        discord: {
          enabled: config.channels.discord.enabled,
          mode: config.channels.discord.mode,
          webhookCount: dcWebhooksRaw.length,
          webhookPreviews: dcWebhooksRaw.map((u) => {
            try {
              const parsed = new URL(u);
              const parts = parsed.pathname.split('/').filter(Boolean);
              const idPart = parts[parts.length - 2] || '';
              return `https://${parsed.hostname}/api/webhooks/${idPart}/••••••`;
            } catch {
              return 'https://discord.com/api/webhooks/••••••';
            }
          }),
          hasBotToken: Boolean(dcBotTokenRaw),
          botTokenMasked: maskSecretPreview(dcBotTokenRaw),
          channelIds: config.channels.discord.channelIds,
          botUsername: config.channels.discord.botUsername,
          avatarUrl: config.channels.discord.avatarUrl || '',
          isConfigured: discordConfigured,
        },
        zalo: {
          enabled: config.channels.zalo.enabled,
          mode: config.channels.zalo.mode,
          oaName: config.channels.zalo.oaName || '',
          hasAccessToken: Boolean(zaloTokenRaw),
          accessTokenMasked: maskSecretPreview(zaloTokenRaw),
          recipientIds: config.channels.zalo.recipientIds,
          targetType: config.channels.zalo.targetType,
          hasWebhookUrl: Boolean(zaloWebhookRaw),
          webhookUrlMasked: zaloWebhookRaw
            ? (() => {
                try {
                  const p = new URL(zaloWebhookRaw);
                  return `${p.origin}${p.pathname.slice(0, 18)}••••`;
                } catch {
                  return 'https://••••••';
                }
              })()
            : '',
          hasWebhookSecret: Boolean(zaloSecretRaw),
          isConfigured: zaloConfigured,
        },
      },
      templates: config.templates,
    };
  }

  /**
   * Lấy cấu hình Bot Auto (đã che toàn bộ secret) + dữ liệu xem trước + lịch sử bắn tin.
   */
  async getBotConfig() {
    const [config, logs, livePreviews] = await Promise.all([
      this.loadConfig(),
      this.loadLogs(),
      this.buildAllPreviews(),
    ]);

    return {
      success: true,
      config: this.sanitizeConfigForAdmin(config),
      previews: livePreviews,
      logs,
    };
  }

  /**
   * Lấy danh sách dịch vụ HOT thực tế từ hệ thống để Admin 1-click đồng bộ vào Nội dung 2.
   */
  async getSuggestedHotServices(): Promise<{ success: boolean; items: HotPricingRow[] }> {
    const [games, templates] = await Promise.all([
      this.gameModel.find({ active: true }).lean(),
      this.serviceTemplateModel
        .find({ isActive: true, defaultPrice: { $gt: 0 } })
        .sort({ defaultPrice: 1 })
        .limit(12)
        .lean(),
    ]);

    const gameNameByCode = new Map<string, string>();
    for (const g of games) {
      if (g.code) gameNameByCode.set(g.code.toUpperCase(), g.name || g.code);
    }

    const items: HotPricingRow[] = [];
    for (const tpl of templates) {
      const code = String(tpl.gameCode || '').toUpperCase();
      const gameTag = gameNameByCode.get(code) || DEFAULT_GAME_LABELS[code] || code;
      items.push({
        serviceName: tpl.name,
        priceText: formatVndCompact(tpl.defaultPrice),
        gameTag: gameTag || undefined,
      });
    }

    return {
      success: true,
      items:
        items.length > 0
          ? items.slice(0, 8)
          : [
              { serviceName: 'Cày Rank Cấp Bậc', priceText: '40.000đ' },
              { serviceName: 'Cày Điểm RR/LP', priceText: '30.000đ' },
            ],
    };
  }

  /**
   * Lưu cấu hình Bot Auto (mã hóa AES-256-GCM tất cả token & webhook URL).
   */
  async saveBotConfig(body: any) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Dữ liệu cấu hình không hợp lệ.');
    }

    const current = await this.loadConfig();

    const intervalMinutes = Number(body.intervalMinutes ?? current.intervalMinutes);
    if (!Number.isFinite(intervalMinutes) || intervalMinutes < 1 || intervalMinutes > 1440) {
      throw new BadRequestException('Chu kỳ gửi phải nằm trong khoảng 1 đến 1440 phút.');
    }

    const activeStartHour = Number(body.activeStartHour ?? current.activeStartHour);
    const activeEndHour = Number(body.activeEndHour ?? current.activeEndHour);
    if (
      !Number.isFinite(activeStartHour) ||
      activeStartHour < 0 ||
      activeStartHour > 23 ||
      !Number.isFinite(activeEndHour) ||
      activeEndHour < 0 ||
      activeEndHour > 23
    ) {
      throw new BadRequestException('Khung giờ hoạt động phải từ 0 đến 23.');
    }

    const next: StoredBotConfig = {
      ...current,
      enabled: typeof body.enabled === 'boolean' ? body.enabled : current.enabled,
      intervalMinutes: Math.floor(intervalMinutes),
      rotationMode:
        body.rotationMode === 'RANDOM'
          ? 'RANDOM'
          : body.rotationMode === 'ROUND_ROBIN'
            ? 'ROUND_ROBIN'
            : current.rotationMode,
      messageStyle:
        body.messageStyle === 'CLEAN_TEXT'
          ? 'CLEAN_TEXT'
          : body.messageStyle === 'QUOTE_CARD'
            ? 'QUOTE_CARD'
            : current.messageStyle,
      brandTitle: String(body.brandTitle ?? current.brandTitle).trim().slice(0, 60) || 'LEORANK GG',
      websiteUrl: String(body.websiteUrl ?? current.websiteUrl).trim().slice(0, 120) || 'leorankgg.vn',
      supportContact: String(body.supportContact ?? current.supportContact).trim().slice(0, 120),
      activeHoursEnabled:
        typeof body.activeHoursEnabled === 'boolean'
          ? body.activeHoursEnabled
          : current.activeHoursEnabled,
      activeStartHour: Math.floor(activeStartHour),
      activeEndHour: Math.floor(activeEndHour),
      allowInSandbox:
        typeof body.allowInSandbox === 'boolean'
          ? body.allowInSandbox
          : current.allowInSandbox,
    };

    // --- Telegram ---
    if (body.channels?.telegram) {
      const tg = body.channels.telegram;
      let botTokenEnc = current.channels.telegram.botTokenEnc;
      if (tg.clearBotToken === true) {
        botTokenEnc = undefined;
      } else if (typeof tg.botToken === 'string' && tg.botToken.trim()) {
        const token = tg.botToken.trim();
        if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) {
          throw new BadRequestException(
            'Telegram Bot Token không hợp lệ (định dạng chuẩn từ @BotFather: 123456789:AAH...).',
          );
        }
        botTokenEnc = encryptSecret(token);
      }

      const threadId =
        typeof tg.messageThreadId === 'string'
          ? tg.messageThreadId.trim()
          : current.channels.telegram.messageThreadId || '';
      if (threadId && !/^\d+$/.test(threadId)) {
        throw new BadRequestException('Telegram Topic Thread ID phải là chữ số.');
      }

      next.channels.telegram = {
        enabled: typeof tg.enabled === 'boolean' ? tg.enabled : current.channels.telegram.enabled,
        botTokenEnc,
        chatIds:
          tg.chatIds !== undefined
            ? parseStringList(tg.chatIds, 20)
            : current.channels.telegram.chatIds,
        messageThreadId: threadId,
        disableWebPagePreview:
          typeof tg.disableWebPagePreview === 'boolean'
            ? tg.disableWebPagePreview
            : current.channels.telegram.disableWebPagePreview,
      };
    }

    // --- Discord ---
    if (body.channels?.discord) {
      const dc = body.channels.discord;
      let webhookUrlsEnc = current.channels.discord.webhookUrlsEnc || [];
      if (dc.clearWebhooks === true) {
        webhookUrlsEnc = [];
      } else if (dc.webhookUrls !== undefined) {
        const urls = parseStringList(dc.webhookUrls, 15);
        if (urls.length > 0) {
          webhookUrlsEnc = urls.map((u) => encryptSecret(validateDiscordWebhookUrl(u)));
        }
      }

      let botTokenEnc = current.channels.discord.botTokenEnc;
      if (dc.clearBotToken === true) {
        botTokenEnc = undefined;
      } else if (typeof dc.botToken === 'string' && dc.botToken.trim()) {
        botTokenEnc = encryptSecret(dc.botToken.trim());
      }

      const avatarUrl =
        typeof dc.avatarUrl === 'string'
          ? dc.avatarUrl.trim()
          : current.channels.discord.avatarUrl || '';
      if (avatarUrl) {
        validateSafeHttpsUrl(avatarUrl, 'Discord Avatar URL');
      }

      next.channels.discord = {
        enabled: typeof dc.enabled === 'boolean' ? dc.enabled : current.channels.discord.enabled,
        mode: dc.mode === 'BOT_TOKEN' ? 'BOT_TOKEN' : dc.mode === 'WEBHOOK' ? 'WEBHOOK' : current.channels.discord.mode,
        webhookUrlsEnc,
        botTokenEnc,
        channelIds:
          dc.channelIds !== undefined
            ? parseStringList(dc.channelIds, 20)
            : current.channels.discord.channelIds,
        botUsername:
          String(dc.botUsername ?? current.channels.discord.botUsername)
            .trim()
            .slice(0, 60) || 'LeoRank Auto Bot',
        avatarUrl,
      };
    }

    // --- Zalo ---
    if (body.channels?.zalo) {
      const zl = body.channels.zalo;
      let accessTokenEnc = current.channels.zalo.accessTokenEnc;
      if (zl.clearAccessToken === true) {
        accessTokenEnc = undefined;
      } else if (typeof zl.accessToken === 'string' && zl.accessToken.trim()) {
        accessTokenEnc = encryptSecret(zl.accessToken.trim());
      }

      let webhookUrlEnc = current.channels.zalo.webhookUrlEnc;
      if (zl.clearWebhookUrl === true) {
        webhookUrlEnc = undefined;
      } else if (typeof zl.webhookUrl === 'string' && zl.webhookUrl.trim()) {
        webhookUrlEnc = encryptSecret(validateSafeHttpsUrl(zl.webhookUrl.trim(), 'Zalo Webhook URL'));
      }

      let webhookSecretEnc = current.channels.zalo.webhookSecretEnc;
      if (zl.clearWebhookSecret === true) {
        webhookSecretEnc = undefined;
      } else if (typeof zl.webhookSecret === 'string' && zl.webhookSecret.trim()) {
        webhookSecretEnc = encryptSecret(zl.webhookSecret.trim());
      }

      next.channels.zalo = {
        enabled: typeof zl.enabled === 'boolean' ? zl.enabled : current.channels.zalo.enabled,
        mode: zl.mode === 'WEBHOOK' ? 'WEBHOOK' : zl.mode === 'OA_API' ? 'OA_API' : current.channels.zalo.mode,
        oaName: String(zl.oaName ?? current.channels.zalo.oaName ?? '').trim().slice(0, 80),
        accessTokenEnc,
        recipientIds:
          zl.recipientIds !== undefined
            ? parseStringList(zl.recipientIds, 20)
            : current.channels.zalo.recipientIds,
        targetType:
          zl.targetType === 'USER'
            ? 'USER'
            : zl.targetType === 'GROUP'
              ? 'GROUP'
              : current.channels.zalo.targetType,
        webhookUrlEnc,
        webhookSecretEnc,
      };
    }

    // --- Templates ---
    if (body.templates) {
      const t = body.templates;
      if (t.orderAlert) {
        next.templates.orderAlert = {
          enabled:
            typeof t.orderAlert.enabled === 'boolean'
              ? t.orderAlert.enabled
              : current.templates.orderAlert.enabled,
          useLiveOrders:
            typeof t.orderAlert.useLiveOrders === 'boolean'
              ? t.orderAlert.useLiveOrders
              : current.templates.orderAlert.useLiveOrders,
          title:
            String(t.orderAlert.title ?? current.templates.orderAlert.title)
              .trim()
              .slice(0, 120) || 'Đơn hàng mới trên hệ thống',
          bodyTemplate:
            String(t.orderAlert.bodyTemplate ?? current.templates.orderAlert.bodyTemplate)
              .trim()
              .slice(0, 500) || current.templates.orderAlert.bodyTemplate,
          fallbackUsername:
            String(t.orderAlert.fallbackUsername ?? current.templates.orderAlert.fallbackUsername)
              .trim()
              .slice(0, 40) || 'tranvanchien',
          fallbackServiceName:
            String(
              t.orderAlert.fallbackServiceName ?? current.templates.orderAlert.fallbackServiceName,
            )
              .trim()
              .slice(0, 120) || 'Cày Rank Cấp Bậc',
        };
      }

      if (t.hotPricing) {
        let items = current.templates.hotPricing.items;
        if (Array.isArray(t.hotPricing.items)) {
          const cleaned = t.hotPricing.items
            .map((row: any) => ({
              serviceName: String(row?.serviceName || '').trim().slice(0, 100),
              priceText: String(row?.priceText || '').trim().slice(0, 40),
              gameTag: String(row?.gameTag || '').trim().slice(0, 30) || undefined,
            }))
            .filter((row: HotPricingRow) => row.serviceName && row.priceText)
            .slice(0, 15);
          if (cleaned.length > 0) {
            items = cleaned;
          }
        }

        next.templates.hotPricing = {
          enabled:
            typeof t.hotPricing.enabled === 'boolean'
              ? t.hotPricing.enabled
              : current.templates.hotPricing.enabled,
          title:
            String(t.hotPricing.title ?? current.templates.hotPricing.title)
              .trim()
              .slice(0, 120) || 'Bảng giá Dịch Vụ HOT nhất tuần',
          items,
          footerNote:
            String(t.hotPricing.footerNote ?? current.templates.hotPricing.footerNote)
              .trim()
              .slice(0, 180) || 'Truy cập: {{websiteUrl}}',
        };
      }

      if (t.eventPromo) {
        next.templates.eventPromo = {
          enabled:
            typeof t.eventPromo.enabled === 'boolean'
              ? t.eventPromo.enabled
              : current.templates.eventPromo.enabled,
          useLiveEvents:
            typeof t.eventPromo.useLiveEvents === 'boolean'
              ? t.eventPromo.useLiveEvents
              : current.templates.eventPromo.useLiveEvents,
          title:
            String(t.eventPromo.title ?? current.templates.eventPromo.title)
              .trim()
              .slice(0, 120) || 'Sự Kiện Ưu Đãi HOT',
          headline:
            String(t.eventPromo.headline ?? current.templates.eventPromo.headline)
              .trim()
              .slice(0, 320) || current.templates.eventPromo.headline,
          timeWindow: String(t.eventPromo.timeWindow ?? current.templates.eventPromo.timeWindow)
            .trim()
            .slice(0, 60),
          footerNote:
            String(t.eventPromo.footerNote ?? current.templates.eventPromo.footerNote)
              .trim()
              .slice(0, 180) || 'Truy cập: {{websiteUrl}}',
        };
      }
    }

    await this.persistConfig(next);
    const previews = await this.buildAllPreviews(next);

    return {
      success: true,
      message: 'Đã lưu cấu hình Bot Auto thành công.',
      config: this.sanitizeConfigForAdmin(next),
      previews,
    };
  }

  /**
   * Lấy dữ liệu live thực tế từ DB cho Nội dung 1 (Đơn hàng gần nhất, ẩn tên khách)
   * và Nội dung 3 (Sự kiện đang chạy).
   */
  private async resolveLiveDataForTemplate(
    templateKey: BotTemplateKey,
    config: StoredBotConfig,
  ): Promise<{
    customerMasked?: string;
    serviceName?: string;
    eventTitle?: string;
    eventHeadline?: string;
    nextLiveOrderCursor?: number;
  }> {
    if (templateKey === 'ORDER_ALERT' && config.templates.orderAlert.useLiveOrders) {
      try {
        const recentOrders = await this.orderModel
          .find({
            status: {
              $in: [
                OrderStatus.PAID,
                OrderStatus.APPROVED,
                OrderStatus.IN_PROGRESS,
                OrderStatus.COMPLETED,
              ],
            },
          })
          .sort({ createdAt: -1 })
          .limit(10)
          .populate('customerId', 'username')
          .select('game serviceType orderSnapshot customerId')
          .lean();

        if (recentOrders.length > 0) {
          const idx = config.liveOrderCursor % recentOrders.length;
          const chosen: any = recentOrders[idx];
          const rawUsername = chosen?.customerId?.username || '';
          const gameCode = String(
            chosen?.orderSnapshot?.gameCode || chosen?.game || '',
          ).toUpperCase();
          const serviceSlug = String(
            chosen?.orderSnapshot?.serviceSlug || chosen?.serviceType || '',
          );

          const gameLabel = DEFAULT_GAME_LABELS[gameCode] || gameCode;
          const serviceLabel =
            DEFAULT_SERVICE_LABELS[serviceSlug] ||
            DEFAULT_SERVICE_LABELS[serviceSlug.toUpperCase()] ||
            serviceSlug ||
            config.templates.orderAlert.fallbackServiceName;

          const combinedService = gameLabel ? `${serviceLabel} ${gameLabel}` : serviceLabel;

          return {
            customerMasked: maskCustomerUsername(
              rawUsername || config.templates.orderAlert.fallbackUsername,
            ),
            serviceName: combinedService,
            nextLiveOrderCursor: (idx + 1) % recentOrders.length,
          };
        }
      } catch (err: any) {
        this.logger.warn(`[BotAuto] Live order lookup fallback: ${err?.message || err}`);
      }
    }

    if (templateKey === 'EVENT_PROMO' && config.templates.eventPromo.useLiveEvents) {
      try {
        const eventDoc = await this.settingModel
          .findOne({ key: PLATFORM_EVENTS_SETTING_KEY })
          .lean();
        const events = Array.isArray(eventDoc?.value)
          ? (eventDoc.value as PlatformEventConfig[])
          : [];
        const activeEvent =
          events.find((e) => e.status === 'ACTIVE' && e.isFeatured) ||
          events.find((e) => e.status === 'ACTIVE');

        if (activeEvent) {
          const highlight = activeEvent.discountHighlight
            ? `${activeEvent.discountHighlight} — `
            : '';
          const windowSuffix =
            typeof activeEvent.startHour === 'number' && typeof activeEvent.endHour === 'number'
              ? ` (Khung giờ ${String(activeEvent.startHour).padStart(2, '0')}:00 - ${String(activeEvent.endHour).padStart(2, '0')}:00)`
              : '';
          return {
            eventTitle: activeEvent.title || config.templates.eventPromo.title,
            eventHeadline: `${highlight}${activeEvent.description || ''}${windowSuffix}`.trim(),
          };
        }
      } catch (err: any) {
        this.logger.warn(`[BotAuto] Live event lookup fallback: ${err?.message || err}`);
      }
    }

    return {};
  }

  private async buildAllPreviews(existingConfig?: StoredBotConfig) {
    const config = existingConfig || (await this.loadConfig());
    const result: Record<BotTemplateKey, FormattedBotMessage> = {} as any;
    for (const key of VALID_TEMPLATE_KEYS) {
      const liveData = await this.resolveLiveDataForTemplate(key, config);
      result[key] = buildBotMessageBundle({
        templateKey: key,
        config,
        liveData,
      });
    }
    return result;
  }

  // ==================== CHANNEL SENDERS ====================

  private async sendTelegramMessage(
    config: StoredBotConfig,
    message: FormattedBotMessage,
  ): Promise<BotDispatchLogItem[]> {
    const tg = config.channels.telegram;
    const token = this.safeDecrypt(tg.botTokenEnc);
    if (!token || tg.chatIds.length === 0) {
      return [
        {
          id: `tg-${Date.now()}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'TELEGRAM',
          target: 'Chưa cấu hình',
          status: 'FAILED',
          error: 'Thiếu Telegram Bot Token hoặc Chat ID.',
          preview: message.plainText.slice(0, 140),
        },
      ];
    }

    const endpointMessage = `https://api.telegram.org/bot${token}/sendMessage`;
    const endpointPhoto = `https://api.telegram.org/bot${token}/sendPhoto`;
    const logs: BotDispatchLogItem[] = [];

    for (const chatId of tg.chatIds) {
      try {
        const siteHref = normalizeWebsiteUrl(config.websiteUrl).href;
        const isOrderOrUser = ['NEW_ORDER', 'ORDER_NEW', 'NEW_USER'].includes(
          String(message.templateKey),
        );
        const replyMarkup = {
          inline_keyboard: [
            [
              { text: 'Mở LEORANK GG', url: siteHref },
              isOrderOrUser
                ? { text: 'Liên Hệ Hỗ Trợ', url: 'https://t.me/leorankgg_bot' }
                : { text: 'Đặt Ngay', url: `${siteHref.replace(/\/+$/, '')}/services` },
            ],
          ],
        };

        let sentOk = false;
        if (message.photoUrl) {
          try {
            const photoPayload: Record<string, any> = {
              chat_id: chatId,
              photo: message.photoUrl,
              caption: message.telegramHtml,
              parse_mode: 'HTML',
              reply_markup: replyMarkup,
            };
            if (tg.messageThreadId) {
              photoPayload.message_thread_id = Number(tg.messageThreadId);
            }
            const photoResp = await axios.post(endpointPhoto, photoPayload, { timeout: 12000 });
            if (photoResp.data?.ok) {
              sentOk = true;
            }
          } catch {
            // Fallback sang sendMessage nếu Telegram không tải được ảnh
          }
        }

        if (!sentOk) {
          const payload: Record<string, any> = {
            chat_id: chatId,
            text: message.telegramHtml,
            parse_mode: 'HTML',
            disable_web_page_preview: Boolean(tg.disableWebPagePreview),
            reply_markup: replyMarkup,
          };
          if (tg.messageThreadId) {
            payload.message_thread_id = Number(tg.messageThreadId);
          }

          const resp = await axios.post(endpointMessage, payload, { timeout: 10000 });
          if (!resp.data?.ok) {
            throw new Error(resp.data?.description || 'Telegram API từ chối gửi tin.');
          }
        }

        logs.push({
          id: `tg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'TELEGRAM',
          target: chatId,
          status: 'SUCCESS',
          preview: message.plainText.slice(0, 140),
        });
      } catch (err: any) {
        const reason =
          err?.response?.data?.description || err?.message || 'Lỗi gửi tin Telegram.';
        logs.push({
          id: `tg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'TELEGRAM',
          target: chatId,
          status: 'FAILED',
          error: String(reason).slice(0, 220),
          preview: message.plainText.slice(0, 140),
        });
      }
    }

    return logs;
  }

  private async sendDiscordMessage(
    config: StoredBotConfig,
    message: FormattedBotMessage,
  ): Promise<BotDispatchLogItem[]> {
    const dc = config.channels.discord;
    const logs: BotDispatchLogItem[] = [];

    if (dc.mode === 'WEBHOOK') {
      const urls = (dc.webhookUrlsEnc || []).map((u) => this.safeDecrypt(u)).filter(Boolean);
      if (urls.length === 0) {
        return [
          {
            id: `dc-${Date.now()}`,
            timestamp: new Date().toISOString(),
            trigger: 'MANUAL',
            templateKey: message.templateKey,
            channel: 'DISCORD',
            target: 'Chưa cấu hình',
            status: 'FAILED',
            error: 'Chưa cấu hình Discord Webhook URL.',
            preview: message.plainText.slice(0, 140),
          },
        ];
      }

      for (let i = 0; i < urls.length; i += 1) {
        const url = urls[i];
        const label = `Webhook #${i + 1}`;
        try {
          validateDiscordWebhookUrl(url);
          const payload: Record<string, any> = {
            username: dc.botUsername || 'LeoRank Auto Bot',
            embeds: [message.discordEmbed],
          };
          if (dc.avatarUrl) {
            payload.avatar_url = dc.avatarUrl;
          }
          await axios.post(url, payload, { timeout: 10000 });
          logs.push({
            id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            trigger: 'MANUAL',
            templateKey: message.templateKey,
            channel: 'DISCORD',
            target: label,
            status: 'SUCCESS',
            preview: message.plainText.slice(0, 140),
          });
        } catch (err: any) {
          const reason =
            err?.response?.data?.message || err?.message || 'Lỗi gửi Discord Webhook.';
          logs.push({
            id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            trigger: 'MANUAL',
            templateKey: message.templateKey,
            channel: 'DISCORD',
            target: label,
            status: 'FAILED',
            error: String(reason).slice(0, 220),
            preview: message.plainText.slice(0, 140),
          });
        }
      }

      return logs;
    }

    // BOT_TOKEN mode
    const botToken = this.safeDecrypt(dc.botTokenEnc);
    if (!botToken || dc.channelIds.length === 0) {
      return [
        {
          id: `dc-${Date.now()}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'DISCORD',
          target: 'Chưa cấu hình',
          status: 'FAILED',
          error: 'Thiếu Discord Bot Token hoặc Channel ID.',
          preview: message.plainText.slice(0, 140),
        },
      ];
    }

    for (const channelId of dc.channelIds) {
      try {
        await axios.post(
          `https://discord.com/api/v10/channels/${encodeURIComponent(channelId)}/messages`,
          { embeds: [message.discordEmbed] },
          {
            headers: {
              Authorization: `Bot ${botToken}`,
              'Content-Type': 'application/json',
            },
            timeout: 10000,
          },
        );
        logs.push({
          id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'DISCORD',
          target: `Channel ${channelId}`,
          status: 'SUCCESS',
          preview: message.plainText.slice(0, 140),
        });
      } catch (err: any) {
        const reason =
          err?.response?.data?.message || err?.message || 'Lỗi gửi Discord Bot API.';
        logs.push({
          id: `dc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'DISCORD',
          target: `Channel ${channelId}`,
          status: 'FAILED',
          error: String(reason).slice(0, 220),
          preview: message.plainText.slice(0, 140),
        });
      }
    }

    return logs;
  }

  private async sendZaloMessage(
    config: StoredBotConfig,
    message: FormattedBotMessage,
  ): Promise<BotDispatchLogItem[]> {
    const zl = config.channels.zalo;
    const logs: BotDispatchLogItem[] = [];

    if (zl.mode === 'WEBHOOK') {
      const webhookUrl = this.safeDecrypt(zl.webhookUrlEnc);
      const webhookSecret = this.safeDecrypt(zl.webhookSecretEnc);
      if (!webhookUrl) {
        return [
          {
            id: `zl-${Date.now()}`,
            timestamp: new Date().toISOString(),
            trigger: 'MANUAL',
            templateKey: message.templateKey,
            channel: 'ZALO',
            target: 'Chưa cấu hình',
            status: 'FAILED',
            error: 'Chưa cấu hình Zalo Webhook / Relay URL.',
            preview: message.plainText.slice(0, 140),
          },
        ];
      }

      const targets = zl.recipientIds.length > 0 ? zl.recipientIds : ['default-group'];
      for (const targetId of targets) {
        try {
          validateSafeHttpsUrl(webhookUrl, 'Zalo Webhook URL');
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
          };
          if (webhookSecret) {
            headers['X-LeoRank-Secret'] = webhookSecret;
            headers.Authorization = `Bearer ${webhookSecret}`;
          }

          await axios.post(
            webhookUrl,
            {
              source: 'LEORANK_MARKETING_BOT',
              channel: 'ZALO',
              targetType: zl.targetType,
              targetId,
              templateKey: message.templateKey,
              title: message.title,
              text: message.zaloText,
              websiteUrl: normalizeWebsiteUrl(config.websiteUrl).href,
              timestamp: new Date().toISOString(),
            },
            { headers, timeout: 10000 },
          );

          logs.push({
            id: `zl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            trigger: 'MANUAL',
            templateKey: message.templateKey,
            channel: 'ZALO',
            target: `Webhook (${targetId})`,
            status: 'SUCCESS',
            preview: message.plainText.slice(0, 140),
          });
        } catch (err: any) {
          const reason =
            err?.response?.data?.message || err?.message || 'Lỗi gửi Zalo Webhook.';
          logs.push({
            id: `zl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timestamp: new Date().toISOString(),
            trigger: 'MANUAL',
            templateKey: message.templateKey,
            channel: 'ZALO',
            target: `Webhook (${targetId})`,
            status: 'FAILED',
            error: String(reason).slice(0, 220),
            preview: message.plainText.slice(0, 140),
          });
        }
      }

      return logs;
    }

    // ZALO OA Official API
    const accessToken = this.safeDecrypt(zl.accessTokenEnc);
    if (!accessToken || zl.recipientIds.length === 0) {
      return [
        {
          id: `zl-${Date.now()}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'ZALO',
          target: 'Chưa cấu hình',
          status: 'FAILED',
          error: 'Thiếu Zalo OA Access Token hoặc danh sách Group/User ID.',
          preview: message.plainText.slice(0, 140),
        },
      ];
    }

    const endpoint =
      zl.targetType === 'GROUP'
        ? 'https://openapi.zalo.me/v3.0/oa/group/message'
        : 'https://openapi.zalo.me/v3.0/oa/message/cs';

    for (const recipientId of zl.recipientIds) {
      try {
        const body =
          zl.targetType === 'GROUP'
            ? {
                recipient: { group_id: recipientId },
                message: { text: message.zaloText },
              }
            : {
                recipient: { user_id: recipientId },
                message: { text: message.zaloText },
              };

        const resp = await axios.post(endpoint, body, {
          headers: {
            access_token: accessToken,
            'Content-Type': 'application/json',
          },
          timeout: 10000,
        });

        if (typeof resp.data?.error === 'number' && resp.data.error !== 0) {
          throw new Error(
            resp.data?.message || `Zalo OA trả về mã lỗi ${resp.data.error}.`,
          );
        }

        logs.push({
          id: `zl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'ZALO',
          target: `${zl.targetType === 'GROUP' ? 'Group' : 'User'} ${recipientId}`,
          status: 'SUCCESS',
          preview: message.plainText.slice(0, 140),
        });
      } catch (err: any) {
        const reason =
          err?.response?.data?.message || err?.message || 'Lỗi gửi Zalo OA API.';
        logs.push({
          id: `zl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: new Date().toISOString(),
          trigger: 'MANUAL',
          templateKey: message.templateKey,
          channel: 'ZALO',
          target: `${zl.targetType === 'GROUP' ? 'Group' : 'User'} ${recipientId}`,
          status: 'FAILED',
          error: String(reason).slice(0, 220),
          preview: message.plainText.slice(0, 140),
        });
      }
    }

    return logs;
  }

  // ==================== PUBLIC ACTIONS ====================

  async testChannel(body: { channel?: BotChannel; templateKey?: BotTemplateKey }) {
    const channel = String(body?.channel || '').toUpperCase() as BotChannel;
    if (!['TELEGRAM', 'DISCORD', 'ZALO'].includes(channel)) {
      throw new BadRequestException('Kênh kiểm tra phải là TELEGRAM, DISCORD hoặc ZALO.');
    }

    const config = await this.loadConfig();
    const templateKey: BotTemplateKey = VALID_TEMPLATE_KEYS.includes(
      body?.templateKey as BotTemplateKey,
    )
      ? (body.templateKey as BotTemplateKey)
      : 'ORDER_ALERT';

    const liveData = await this.resolveLiveDataForTemplate(templateKey, config);
    const message = buildBotMessageBundle({ templateKey, config, liveData });

    let logs: BotDispatchLogItem[] = [];
    if (channel === 'TELEGRAM') {
      logs = await this.sendTelegramMessage(config, message);
    } else if (channel === 'DISCORD') {
      logs = await this.sendDiscordMessage(config, message);
    } else {
      logs = await this.sendZaloMessage(config, message);
    }

    const taggedLogs = logs.map((l) => ({ ...l, trigger: 'TEST' as const }));
    await this.appendLogs(taggedLogs);

    const okCount = taggedLogs.filter((l) => l.status === 'SUCCESS').length;
    const failCount = taggedLogs.length - okCount;

    return {
      success: okCount > 0 && failCount === 0,
      partial: okCount > 0 && failCount > 0,
      okCount,
      failCount,
      message:
        okCount > 0 && failCount === 0
          ? `Đã gửi tin thử nghiệm tới ${channel} thành công (${okCount} đích).`
          : taggedLogs.find((l) => l.error)?.error ||
            `Gửi tin thử nghiệm ${channel} thất bại.`,
      logs: taggedLogs,
    };
  }

  async sendNow(body?: {
    templateKey?: BotTemplateKey;
    channels?: BotChannel[];
    trigger?: 'CRON' | 'MANUAL';
  }) {
    const config = await this.loadConfig();
    const trigger = body?.trigger || 'MANUAL';

    let templateKey: BotTemplateKey;
    let nextCursor = config.rotationCursor;

    if (body?.templateKey && VALID_TEMPLATE_KEYS.includes(body.templateKey)) {
      templateKey = body.templateKey;
    } else {
      const picked = pickNextTemplateKey(
        config.templates,
        config.rotationMode,
        config.rotationCursor,
      );
      if (!picked) {
        throw new BadRequestException(
          'Chưa có nội dung nào được bật. Hãy bật ít nhất 1 trong 3 mẫu nội dung.',
        );
      }
      templateKey = picked.templateKey;
      nextCursor = picked.nextCursor;
    }

    const requestedChannels: BotChannel[] =
      Array.isArray(body?.channels) && body.channels.length > 0
        ? (body.channels.filter((c) => ['TELEGRAM', 'DISCORD', 'ZALO'].includes(c)) as BotChannel[])
        : ([
            config.channels.telegram.enabled ? 'TELEGRAM' : null,
            config.channels.discord.enabled ? 'DISCORD' : null,
            config.channels.zalo.enabled ? 'ZALO' : null,
          ].filter(Boolean) as BotChannel[]);

    if (requestedChannels.length === 0) {
      throw new BadRequestException(
        'Chưa bật kênh gửi nào (Telegram, Discord hoặc Zalo). Hãy bật ít nhất 1 kênh trước khi gửi.',
      );
    }

    const liveData = await this.resolveLiveDataForTemplate(templateKey, config);
    const message = buildBotMessageBundle({ templateKey, config, liveData });

    const batches = await Promise.all(
      requestedChannels.map((ch) => {
        if (ch === 'TELEGRAM') return this.sendTelegramMessage(config, message);
        if (ch === 'DISCORD') return this.sendDiscordMessage(config, message);
        return this.sendZaloMessage(config, message);
      }),
    );

    const flatLogs = batches.flat().map((entry) => ({
      ...entry,
      trigger,
    }));

    const okCount = flatLogs.filter((l) => l.status === 'SUCCESS').length;
    const failCount = flatLogs.length - okCount;

    config.lastSentAt = new Date().toISOString();
    config.lastTemplateKey = templateKey;
    config.rotationCursor = nextCursor;
    if (typeof liveData.nextLiveOrderCursor === 'number') {
      config.liveOrderCursor = liveData.nextLiveOrderCursor;
    }
    config.totalSentCount = (config.totalSentCount || 0) + okCount;

    await Promise.all([this.persistConfig(config), this.appendLogs(flatLogs)]);

    return {
      success: okCount > 0,
      templateKey,
      okCount,
      failCount,
      message:
        okCount > 0
          ? `Đã bắn tin thành công tới ${okCount}/${flatLogs.length} kênh.`
          : flatLogs.find((l) => l.error)?.error || 'Không gửi được tin tới bất kỳ kênh nào.',
      logs: flatLogs,
      config: this.sanitizeConfigForAdmin(config),
    };
  }

  async clearLogs() {
    await this.settingModel.findOneAndUpdate(
      { key: MARKETING_BOT_LOGS_KEY },
      { $set: { key: MARKETING_BOT_LOGS_KEY, value: [], updatedAt: new Date() } },
      { upsert: true },
    );
    return { success: true, message: 'Đã xóa toàn bộ nhật ký Bot Auto.' };
  }

  /**
   * Cron chạy mỗi phút: tự động bắn tin khi đủ chu kỳ (mặc định 5 phút)
   * và xoay vòng lần lượt 3 nội dung (Đơn hàng mới -> Bảng giá HOT -> Sự kiện ưu đãi).
   */
  @Cron(CronExpression.EVERY_MINUTE)
  async handleAutoBotTick() {
    if (process.env.ENABLE_CRON === 'false') return;
    if (this.isTicking) return;

    this.isTicking = true;
    try {
      const config = await this.loadConfig();
      if (!config.enabled) return;

      // Bảo vệ môi trường Dev/Staging khỏi spam nhóm thật trừ khi Admin bật cho phép rõ ràng
      if (isSandboxedAppEnv() && !config.allowInSandbox) {
        return;
      }

      const now = new Date();
      if (
        !isWithinActiveHours(
          now,
          config.activeHoursEnabled,
          config.activeStartHour,
          config.activeEndHour,
        )
      ) {
        return;
      }

      const hasEnabledChannel =
        config.channels.telegram.enabled ||
        config.channels.discord.enabled ||
        config.channels.zalo.enabled;
      if (!hasEnabledChannel) return;

      const intervalMs = Math.max(1, config.intervalMinutes) * 60 * 1000;
      if (config.lastSentAt) {
        const elapsedMs = now.getTime() - new Date(config.lastSentAt).getTime();
        // Trừ nhẹ 5s chống drift cron giữa các phút
        if (elapsedMs < intervalMs - 5000) {
          return;
        }
      }

      // Cron định kỳ chỉ xoay vòng Bảng giá HOT & Sự kiện ưu đãi (KHÔNG tự bắn giả Đơn hàng mới theo phút)
      const periodicTemplates = {
        ...config.templates,
        orderAlert: { ...config.templates.orderAlert, enabled: false },
      };
      const picked = pickNextTemplateKey(
        periodicTemplates,
        config.rotationMode,
        config.rotationCursor,
      );
      if (!picked) return;

      const res = await this.sendNow({
        templateKey: picked.templateKey,
        trigger: 'CRON',
      });
      this.logger.log(
        `[MarketingBot Cron] Dispatched ${res.templateKey}: ${res.okCount} ok / ${res.failCount} failed.`,
      );
    } catch (err: any) {
      this.logger.error(`[MarketingBot Cron] Tick error: ${err?.message || err}`);
    } finally {
      this.isTicking = false;
    }
  }

  /**
   * Loại 1 (Realtime): Bắn ngay lập tức khi có khách hàng đặt đơn hàng mới thật
   */
  async notifyNewOrderRealtime(params: {
    gameCode?: string;
    customerUsername: string;
    serviceName: string;
  }): Promise<void> {
    try {
      const config = await this.loadConfig();
      if (!config.enabled || !config.templates.orderAlert?.enabled) return;
      if (!config.channels.telegram.enabled) return;

      const token = this.safeDecrypt(config.channels.telegram.botTokenEnc);
      if (!token || config.channels.telegram.chatIds.length === 0) return;

      const site = normalizeWebsiteUrl(config.websiteUrl);
      const masked = maskCustomerUsername(params.customerUsername);
      const support = (config.supportContact || '@leorankgg_bot').trim();
      const text = [
        `🎉 <b>Đơn hàng mới!</b>`,
        ``,
        `📦 Games: <b>${escapeTelegramHtml(params.gameCode || 'LOL')}</b>`,
        `👤 Customer: <b>${escapeTelegramHtml(masked)}</b>`,
        `🛍️ Services: <b>${escapeTelegramHtml(params.serviceName || 'Cày Rank Cấp Bậc')}</b>`,
        `🌐 Truy cập ngay: <a href="${escapeTelegramHtml(site.href)}"><b>${escapeTelegramHtml(site.display)}</b></a>`,
        `🔥 Hỗ trợ: ${escapeTelegramHtml(support)}`,
      ].join('\n');

      for (const chatId of config.channels.telegram.chatIds) {
        await axios
          .post(
            `https://api.telegram.org/bot${token}/sendMessage`,
            {
              chat_id: chatId,
              text,
              parse_mode: 'HTML',
              disable_web_page_preview: Boolean(config.channels.telegram.disableWebPagePreview),
              reply_markup: {
                inline_keyboard: [
                  [
                    { text: 'Mở LEORANK GG', url: site.href },
                    { text: 'Liên Hệ Hỗ Trợ', url: 'https://t.me/leorankgg_bot' },
                  ],
                ],
              },
            },
            { timeout: 8000 },
          )
          .catch(() => null);
      }
    } catch (err: any) {
      this.logger.warn(`[MarketingBot Realtime Order] ${err?.message || err}`);
    }
  }

  /**
   * Loại 2 (Realtime): Bắn ngay lập tức khi có khách hàng mới đăng ký tài khoản
   */
  async notifyNewUserRealtime(username: string): Promise<void> {
    try {
      const config = await this.loadConfig();
      if (!config.enabled || !config.channels.telegram.enabled) return;

      const token = this.safeDecrypt(config.channels.telegram.botTokenEnc);
      if (!token || config.channels.telegram.chatIds.length === 0) return;

      const site = normalizeWebsiteUrl(config.websiteUrl);
      const safeUser = escapeTelegramHtml(username || 'Thành viên mới');
      const text = [
        `🎉 <b>Thành viên mới!</b>`,
        `🔥 Chào mừng <b>${safeUser}</b> đã đến với LEORANK GG VietNam. Truy cập ngay: <a href="${escapeTelegramHtml(site.href)}"><b>${escapeTelegramHtml(site.display)}</b></a>`,
      ].join('\n');

      for (const chatId of config.channels.telegram.chatIds) {
        await axios
          .post(
            `https://api.telegram.org/bot${token}/sendMessage`,
            {
              chat_id: chatId,
              text,
              parse_mode: 'HTML',
              disable_web_page_preview: Boolean(config.channels.telegram.disableWebPagePreview),
              reply_markup: {
                inline_keyboard: [
                  [
                    { text: 'Mở LEORANK GG', url: site.href },
                    { text: 'Liên Hệ Hỗ Trợ', url: 'https://t.me/leorankgg_bot' },
                  ],
                ],
              },
            },
            { timeout: 8000 },
          )
          .catch(() => null);
      }
    } catch (err: any) {
      this.logger.warn(`[MarketingBot Realtime User] ${err?.message || err}`);
    }
  }
}

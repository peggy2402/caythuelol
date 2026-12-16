'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Radio,
  Save,
  Send,
  Loader2,
  Clock,
  RefreshCw,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sliders,
  Sparkles,
  ShoppingBag,
  Tag,
  Flame,
  History,
  Database,
  Play,
  Pause,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import ConfirmModal from '@/components/ui/confirm-modal';
import BotChannelCards, { type BotChannelDraftState } from './BotChannelCards';
import BotMessagePreviewCard from './BotMessagePreviewCard';
import type {
  AdminBotConfigView,
  BotChannel,
  BotDispatchLogItem,
  BotMessageStyle,
  BotRotationMode,
  BotTemplateKey,
  BotTemplatesConfig,
} from '../types';

const INTERVAL_PRESETS = [5, 10, 15, 30, 60];

const DEFAULT_TEMPLATES: BotTemplatesConfig = {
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
};

function createEmptyChannelDraft(server?: AdminBotConfigView['channels']): BotChannelDraftState {
  return {
    telegram: {
      enabled: server?.telegram.enabled ?? false,
      botTokenInput: '',
      clearBotToken: false,
      chatIdsText: (server?.telegram.chatIds || []).join('\n'),
      messageThreadId: server?.telegram.messageThreadId || '',
      disableWebPagePreview: server?.telegram.disableWebPagePreview ?? false,
    },
    discord: {
      enabled: server?.discord.enabled ?? false,
      mode: server?.discord.mode || 'WEBHOOK',
      webhookUrlsText: '',
      clearWebhooks: false,
      botTokenInput: '',
      clearBotToken: false,
      channelIdsText: (server?.discord.channelIds || []).join('\n'),
      botUsername: server?.discord.botUsername || 'LeoRank Auto Bot',
      avatarUrl: server?.discord.avatarUrl || '',
    },
    zalo: {
      enabled: server?.zalo.enabled ?? false,
      mode: server?.zalo.mode || 'OA_API',
      oaName: server?.zalo.oaName || 'LeoRank Official',
      accessTokenInput: '',
      clearAccessToken: false,
      recipientIdsText: (server?.zalo.recipientIds || []).join('\n'),
      targetType: server?.zalo.targetType || 'GROUP',
      webhookUrlInput: '',
      clearWebhookUrl: false,
      webhookSecretInput: '',
      clearWebhookSecret: false,
    },
  };
}

function formatLogTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getTemplateLabel(key: BotTemplateKey | 'TEST'): string {
  if (key === 'ORDER_ALERT') return 'ND 1: Đơn hàng mới';
  if (key === 'HOT_PRICING') return 'ND 2: Bảng giá HOT';
  if (key === 'EVENT_PROMO') return 'ND 3: Sự kiện ưu đãi';
  return 'Tin Test';
}

export default function BotAutoConfigTab() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingNow, setSendingNow] = useState(false);
  const [sendingTemplate, setSendingTemplate] = useState<BotTemplateKey | null>(null);
  const [testingChannel, setTestingChannel] = useState<BotChannel | null>(null);
  const [syncingPricing, setSyncingPricing] = useState(false);
  const [clearingLogs, setClearingLogs] = useState(false);
  const [confirmClearLogs, setConfirmClearLogs] = useState(false);

  const [serverConfig, setServerConfig] = useState<AdminBotConfigView | null>(null);
  const [logs, setLogs] = useState<BotDispatchLogItem[]>([]);

  // General draft state
  const [enabled, setEnabled] = useState(false);
  const [intervalMinutes, setIntervalMinutes] = useState(5);
  const [rotationMode, setRotationMode] = useState<BotRotationMode>('ROUND_ROBIN');
  const [messageStyle, setMessageStyle] = useState<BotMessageStyle>('QUOTE_CARD');
  const [brandTitle, setBrandTitle] = useState('LEORANK GG');
  const [websiteUrl, setWebsiteUrl] = useState('leorankgg.vn');
  const [supportContact, setSupportContact] = useState('');
  const [activeHoursEnabled, setActiveHoursEnabled] = useState(false);
  const [activeStartHour, setActiveStartHour] = useState(8);
  const [activeEndHour, setActiveEndHour] = useState(23);
  const [allowInSandbox, setAllowInSandbox] = useState(false);

  const [channelDraft, setChannelDraft] = useState<BotChannelDraftState>(createEmptyChannelDraft());
  const [templates, setTemplates] = useState<BotTemplatesConfig>(DEFAULT_TEMPLATES);
  const [selectedPreviewTemplate, setSelectedPreviewTemplate] =
    useState<BotTemplateKey>('HOT_PRICING');

  const hydrateFromServer = useCallback((cfg: AdminBotConfigView) => {
    setServerConfig(cfg);
    setEnabled(Boolean(cfg.enabled));
    setIntervalMinutes(cfg.intervalMinutes || 5);
    setRotationMode(cfg.rotationMode || 'ROUND_ROBIN');
    setMessageStyle(cfg.messageStyle || 'QUOTE_CARD');
    setBrandTitle(cfg.brandTitle || 'LEORANK GG');
    setWebsiteUrl(cfg.websiteUrl || 'leorankgg.vn');
    setSupportContact(cfg.supportContact || '');
    setActiveHoursEnabled(Boolean(cfg.activeHoursEnabled));
    setActiveStartHour(cfg.activeStartHour ?? 8);
    setActiveEndHour(cfg.activeEndHour ?? 23);
    setAllowInSandbox(Boolean(cfg.allowInSandbox));
    setChannelDraft(createEmptyChannelDraft(cfg.channels));
    setTemplates(cfg.templates || DEFAULT_TEMPLATES);
  }, []);

  const loadBotConfig = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/marketing/bot/config');
      if (res?.config) {
        hydrateFromServer(res.config as AdminBotConfigView);
      }
      if (Array.isArray(res?.logs)) {
        setLogs(res.logs as BotDispatchLogItem[]);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải cấu hình Bot Auto.');
    } finally {
      setLoading(false);
    }
  }, [hydrateFromServer]);

  useEffect(() => {
    void loadBotConfig();
  }, [loadBotConfig]);

  const buildSavePayload = () => ({
    enabled,
    intervalMinutes: Math.max(1, Math.min(1440, Number(intervalMinutes) || 5)),
    rotationMode,
    messageStyle,
    brandTitle,
    websiteUrl,
    supportContact,
    activeHoursEnabled,
    activeStartHour,
    activeEndHour,
    allowInSandbox,
    channels: {
      telegram: {
        enabled: channelDraft.telegram.enabled,
        botToken: channelDraft.telegram.botTokenInput.trim() || undefined,
        clearBotToken: channelDraft.telegram.clearBotToken,
        chatIds: channelDraft.telegram.chatIdsText,
        messageThreadId: channelDraft.telegram.messageThreadId.trim(),
        disableWebPagePreview: channelDraft.telegram.disableWebPagePreview,
      },
      discord: {
        enabled: channelDraft.discord.enabled,
        mode: channelDraft.discord.mode,
        webhookUrls: channelDraft.discord.webhookUrlsText.trim() || undefined,
        clearWebhooks: channelDraft.discord.clearWebhooks,
        botToken: channelDraft.discord.botTokenInput.trim() || undefined,
        clearBotToken: channelDraft.discord.clearBotToken,
        channelIds: channelDraft.discord.channelIdsText,
        botUsername: channelDraft.discord.botUsername.trim() || 'LeoRank Auto Bot',
        avatarUrl: channelDraft.discord.avatarUrl.trim(),
      },
      zalo: {
        enabled: channelDraft.zalo.enabled,
        mode: channelDraft.zalo.mode,
        oaName: channelDraft.zalo.oaName.trim(),
        accessToken: channelDraft.zalo.accessTokenInput.trim() || undefined,
        clearAccessToken: channelDraft.zalo.clearAccessToken,
        recipientIds: channelDraft.zalo.recipientIdsText,
        targetType: channelDraft.zalo.targetType,
        webhookUrl: channelDraft.zalo.webhookUrlInput.trim() || undefined,
        clearWebhookUrl: channelDraft.zalo.clearWebhookUrl,
        webhookSecret: channelDraft.zalo.webhookSecretInput.trim() || undefined,
        clearWebhookSecret: channelDraft.zalo.clearWebhookSecret,
      },
    },
    templates,
  });

  const handleSaveConfig = async (silent = false): Promise<boolean> => {
    setSaving(true);
    try {
      const res = await apiFetch('/admin/marketing/bot/config', {
        method: 'PUT',
        body: JSON.stringify(buildSavePayload()),
      });
      if (res?.config) {
        hydrateFromServer(res.config as AdminBotConfigView);
      }
      if (!silent) {
        toast.success(res?.message || 'Đã lưu cấu hình Bot Auto thành công.');
      }
      return true;
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình Bot Auto.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleTestChannel = async (channel: BotChannel) => {
    // Lưu trước để bảo đảm token/chatId mới nhập được mã hóa và sử dụng khi test
    const saved = await handleSaveConfig(true);
    if (!saved) return;

    setTestingChannel(channel);
    try {
      const res = await apiFetch('/admin/marketing/bot/test', {
        method: 'POST',
        body: JSON.stringify({
          channel,
          templateKey: selectedPreviewTemplate,
        }),
      });
      if (res?.success) {
        toast.success(res.message || `Gửi test ${channel} thành công!`);
      } else {
        toast.error(res?.message || `Gửi test ${channel} thất bại.`);
      }
      await loadBotConfig();
    } catch (err: any) {
      toast.error(err?.message || `Lỗi khi gửi test ${channel}.`);
    } finally {
      setTestingChannel(null);
    }
  };

  const handleSendNow = async (specificTemplate?: BotTemplateKey) => {
    const saved = await handleSaveConfig(true);
    if (!saved) return;

    if (specificTemplate) {
      setSendingTemplate(specificTemplate);
    } else {
      setSendingNow(true);
    }

    try {
      const res = await apiFetch('/admin/marketing/bot/send-now', {
        method: 'POST',
        body: JSON.stringify({
          templateKey: specificTemplate,
        }),
      });
      if (res?.success) {
        toast.success(res.message || 'Đã bắn tin Bot Auto thành công!');
      } else {
        toast.error(res?.message || 'Không thể bắn tin Bot Auto.');
      }
      await loadBotConfig();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi bắn tin Bot Auto.');
    } finally {
      setSendingNow(false);
      setSendingTemplate(null);
    }
  };

  const handleSyncHotPricing = async () => {
    setSyncingPricing(true);
    try {
      const res = await apiFetch('/admin/marketing/bot/hot-services');
      if (Array.isArray(res?.items) && res.items.length > 0) {
        setTemplates((prev) => ({
          ...prev,
          hotPricing: {
            ...prev.hotPricing,
            items: res.items,
          },
        }));
        toast.success(`Đã đồng bộ ${res.items.length} dịch vụ từ bảng giá hệ thống.`);
      } else {
        toast.info('Chưa tìm thấy dịch vụ đang bật trong hệ thống.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể đồng bộ bảng giá dịch vụ.');
    } finally {
      setSyncingPricing(false);
    }
  };

  const handleClearLogs = async () => {
    setClearingLogs(true);
    try {
      await apiFetch('/admin/marketing/bot/logs', { method: 'DELETE' });
      setLogs([]);
      setConfirmClearLogs(false);
      toast.success('Đã xóa toàn bộ nhật ký bắn Bot.');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa nhật ký.');
    } finally {
      setClearingLogs(false);
    }
  };

  const addPricingRow = () => {
    if (templates.hotPricing.items.length >= 15) {
      toast.warning('Tối đa 15 dòng dịch vụ trong một bản tin.');
      return;
    }
    setTemplates((prev) => ({
      ...prev,
      hotPricing: {
        ...prev.hotPricing,
        items: [
          ...prev.hotPricing.items,
          { serviceName: '', priceText: '', gameTag: '' },
        ],
      },
    }));
  };

  const updatePricingRow = (
    idx: number,
    field: 'serviceName' | 'priceText' | 'gameTag',
    value: string,
  ) => {
    setTemplates((prev) => ({
      ...prev,
      hotPricing: {
        ...prev.hotPricing,
        items: prev.hotPricing.items.map((item, i) =>
          i === idx ? { ...item, [field]: value } : item,
        ),
      },
    }));
  };

  const removePricingRow = (idx: number) => {
    setTemplates((prev) => {
      if (prev.hotPricing.items.length <= 1) return prev;
      return {
        ...prev,
        hotPricing: {
          ...prev.hotPricing,
          items: prev.hotPricing.items.filter((_, i) => i !== idx),
        },
      };
    });
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
        <p className="text-xs text-zinc-400">Đang tải cấu hình Bot Auto...</p>
      </div>
    );
  }

  const activeChannelCount = [
    channelDraft.telegram.enabled && serverConfig?.channels.telegram.isConfigured,
    channelDraft.discord.enabled && serverConfig?.channels.discord.isConfigured,
    channelDraft.zalo.enabled && serverConfig?.channels.zalo.isConfigured,
  ].filter(Boolean).length;

  return (
    <div className="space-y-5 min-w-0">
      {/* ==================== MASTER CONTROL HEADER ==================== */}
      <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900/95 via-zinc-900/85 to-cyan-950/25 p-4 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                enabled
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-zinc-800/80 border-zinc-700 text-zinc-400'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white">
                  Cấu hình Bot Auto Cộng Đồng
                </h2>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${
                    enabled
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-zinc-800 border-zinc-700 text-zinc-400'
                  }`}
                >
                  {enabled ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                  <span>{enabled ? `Đang chạy mỗi ${intervalMinutes} phút` : 'Đang tạm dừng'}</span>
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-1">
                Tự động bắn tin xoay vòng 3 nội dung (Đơn hàng mới, Bảng giá HOT, Sự kiện ưu đãi)
                vào các nhóm Telegram, Discord và Zalo.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setEnabled((v) => !v)}
              className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold border transition cursor-pointer whitespace-nowrap ${
                enabled
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/30'
                  : 'bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700'
              }`}
            >
              {enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{enabled ? 'Tắt Bot Auto' : 'Bật Bot Auto'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleSendNow()}
              disabled={sendingNow || saving}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-extrabold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {sendingNow ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Bắn Tin Ngay</span>
            </button>

            <button
              type="button"
              onClick={() => handleSaveConfig(false)}
              disabled={saving}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-extrabold shadow-lg shadow-cyan-500/20 transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              <span>Lưu Cấu Hình</span>
            </button>
          </div>
        </div>

        {/* Sandbox warning banner if applicable */}
        {serverConfig?.runtime.isSandboxed && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                Đang chạy môi trường <strong className="uppercase">{serverConfig.runtime.appEnv}</strong>.
                Cron tự động mặc định tạm chặn để tránh spam nhóm thật (nút Bắn Tin Ngay &amp; Test vẫn hoạt động).
              </div>
            </div>
            <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer">
              <input
                type="checkbox"
                checked={allowInSandbox}
                onChange={(e) => setAllowInSandbox(e.target.checked)}
                className="rounded border-amber-500/40 bg-zinc-900 text-amber-500"
              />
              <span className="font-bold whitespace-nowrap">Cho chạy Cron ở {serverConfig.runtime.appEnv}</span>
            </label>
          </div>
        )}

        {/* Schedule & Brand Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Interval */}
          <div className="rounded-xl bg-zinc-950/75 border border-zinc-800 p-3.5 space-y-2.5">
            <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-cyan-400" />
              <span>Chu kỳ gửi tự động (phút)</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={1440}
                value={intervalMinutes}
                onChange={(e) => setIntervalMinutes(Math.max(1, Number(e.target.value) || 5))}
                className="w-20 rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-base sm:text-xs font-bold text-white text-center focus:outline-none focus:border-cyan-500"
              />
              <div className="flex flex-wrap gap-1">
                {INTERVAL_PRESETS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setIntervalMinutes(m)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      intervalMinutes === m
                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {m}p
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Rotation & Style */}
          <div className="rounded-xl bg-zinc-950/75 border border-zinc-800 p-3.5 space-y-2.5">
            <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-cyan-400" />
              <span>Xoay vòng &amp; Kiểu hiển thị</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setRotationMode('ROUND_ROBIN')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  rotationMode === 'ROUND_ROBIN'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                Tuần tự 1-2-3
              </button>
              <button
                type="button"
                onClick={() => setRotationMode('RANDOM')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  rotationMode === 'RANDOM'
                    ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                Ngẫu nhiên
              </button>
              <button
                type="button"
                onClick={() => setMessageStyle('QUOTE_CARD')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  messageStyle === 'QUOTE_CARD'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                Khung Quote
              </button>
              <button
                type="button"
                onClick={() => setMessageStyle('CLEAN_TEXT')}
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  messageStyle === 'CLEAN_TEXT'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                Văn bản gọn
              </button>
            </div>
          </div>

          {/* Brand + Website */}
          <div className="rounded-xl bg-zinc-950/75 border border-zinc-800 p-3.5 space-y-2">
            <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Thương hiệu &amp; Đường dẫn CTA</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={brandTitle}
                onChange={(e) => setBrandTitle(e.target.value)}
                placeholder="LEORANK GG"
                className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-base sm:text-xs text-white focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="leorankgg.vn"
                className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-base sm:text-xs text-cyan-300 font-semibold focus:outline-none focus:border-cyan-500"
              />
            </div>
            <input
              type="text"
              value={supportContact}
              onChange={(e) => setSupportContact(e.target.value)}
              placeholder="Liên hệ hỗ trợ (tùy chọn, VD: @LeoRank_Support)"
              className="w-full rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-base sm:text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          {/* Active Hours & Telemetry */}
          <div className="rounded-xl bg-zinc-950/75 border border-zinc-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-zinc-300">Khung giờ bắn (GMT+7)</label>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeHoursEnabled}
                  onChange={(e) => setActiveHoursEnabled(e.target.checked)}
                  className="rounded border-zinc-600 bg-zinc-900 text-cyan-500"
                />
                <span>Giới hạn giờ</span>
              </label>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={23}
                disabled={!activeHoursEnabled}
                value={activeStartHour}
                onChange={(e) => setActiveStartHour(Math.max(0, Math.min(23, Number(e.target.value) || 0)))}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-base sm:text-xs text-white text-center disabled:opacity-40"
              />
              <span className="text-xs text-zinc-500 font-bold">đến</span>
              <input
                type="number"
                min={0}
                max={23}
                disabled={!activeHoursEnabled}
                value={activeEndHour}
                onChange={(e) => setActiveEndHour(Math.max(0, Math.min(23, Number(e.target.value) || 23)))}
                className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-2.5 py-1.5 text-base sm:text-xs text-white text-center disabled:opacity-40"
              />
            </div>
            <div className="text-[11px] text-zinc-400 flex items-center justify-between pt-0.5">
              <span>Kênh sẵn sàng: <strong className="text-cyan-300">{activeChannelCount}/3</strong></span>
              <span>Đã gửi: <strong className="text-emerald-300">{serverConfig?.totalSentCount || 0}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== 3 CHANNEL CONFIG CARDS ==================== */}
      {serverConfig && (
        <BotChannelCards
          serverChannels={serverConfig.channels}
          draft={channelDraft}
          onChange={setChannelDraft}
          testingChannel={testingChannel}
          onTestChannel={handleTestChannel}
        />
      )}

      {/* ==================== 3 TEMPLATES + LIVE PREVIEW ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 space-y-4 min-w-0">
          {/* TEMPLATE 1: ORDER ALERT */}
          <div
            onClick={() => setSelectedPreviewTemplate('ORDER_ALERT')}
            className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
              selectedPreviewTemplate === 'ORDER_ALERT'
                ? 'border-cyan-500/50 bg-zinc-900/90'
                : 'border-zinc-800 bg-zinc-900/65 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4 text-cyan-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white">
                    Nội dung 1: Thông báo đơn hàng vừa đặt
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Tạo hiệu ứng Social Proof tự động ẩn tên khách dạng <code className="text-cyan-300">tranva****</code>
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={templates.orderAlert.enabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setTemplates((prev) => ({
                    ...prev,
                    orderAlert: { ...prev.orderAlert, enabled: !prev.orderAlert.enabled },
                  }));
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                  templates.orderAlert.enabled
                    ? 'bg-cyan-500 border-cyan-400'
                    : 'bg-zinc-800 border-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                    templates.orderAlert.enabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <label className="flex items-center gap-2 rounded-xl bg-cyan-500/10 border border-cyan-500/25 px-3 py-2 cursor-pointer text-xs text-cyan-200">
              <input
                type="checkbox"
                checked={templates.orderAlert.useLiveOrders}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    orderAlert: { ...prev.orderAlert, useLiveOrders: e.target.checked },
                  }))
                }
                className="rounded border-cyan-500/40 bg-zinc-900 text-cyan-500"
              />
              <Database className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>Tự động lấy từ 10 đơn hàng thực tế gần nhất (luân phiên, tự ẩn tên khách)</span>
            </label>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-zinc-300">Mẫu nội dung thông báo</label>
              <textarea
                rows={2}
                value={templates.orderAlert.bodyTemplate}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    orderAlert: { ...prev.orderAlert, bodyTemplate: e.target.value },
                  }))
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-cyan-500 resize-none"
              />
              <p className="text-[11px] text-zinc-500">
                Biến hỗ trợ: <code className="text-cyan-300">{'{{customerMasked}}'}</code>,{' '}
                <code className="text-cyan-300">{'{{serviceName}}'}</code>,{' '}
                <code className="text-cyan-300">{'{{websiteUrl}}'}</code>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  Tên khách mẫu (khi chưa có đơn mới)
                </label>
                <input
                  type="text"
                  value={templates.orderAlert.fallbackUsername}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      orderAlert: { ...prev.orderAlert, fallbackUsername: e.target.value },
                    }))
                  }
                  placeholder="tranvanchien"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1.5 text-base sm:text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  Dịch vụ mẫu (khi chưa có đơn mới)
                </label>
                <input
                  type="text"
                  value={templates.orderAlert.fallbackServiceName}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      orderAlert: { ...prev.orderAlert, fallbackServiceName: e.target.value },
                    }))
                  }
                  placeholder="Cày Rank Cấp Bậc"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1.5 text-base sm:text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          {/* TEMPLATE 2: HOT PRICING */}
          <div
            onClick={() => setSelectedPreviewTemplate('HOT_PRICING')}
            className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
              selectedPreviewTemplate === 'HOT_PRICING'
                ? 'border-amber-500/50 bg-zinc-900/90'
                : 'border-zinc-800 bg-zinc-900/65 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <Tag className="w-4 h-4 text-amber-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white">
                    Nội dung 2: Bảng giá Dịch Vụ HOT nhất tuần
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Hiển thị danh sách dịch vụ nổi bật và giá khởi điểm theo khung trích dẫn rõ ràng
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={templates.hotPricing.enabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setTemplates((prev) => ({
                    ...prev,
                    hotPricing: { ...prev.hotPricing, enabled: !prev.hotPricing.enabled },
                  }));
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                  templates.hotPricing.enabled
                    ? 'bg-amber-500 border-amber-400'
                    : 'bg-zinc-800 border-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                    templates.hotPricing.enabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
              <div className="flex-1 space-y-1">
                <label className="text-xs font-bold text-zinc-300">Tiêu đề bảng giá</label>
                <input
                  type="text"
                  value={templates.hotPricing.title}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      hotPricing: { ...prev.hotPricing, title: e.target.value },
                    }))
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="button"
                onClick={handleSyncHotPricing}
                disabled={syncingPricing}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {syncingPricing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Lấy từ hệ thống</span>
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300">
                  Danh sách dịch vụ ({templates.hotPricing.items.length})
                </span>
                <button
                  type="button"
                  onClick={addPricingRow}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm dịch vụ</span>
                </button>
              </div>

              <div className="space-y-2">
                {templates.hotPricing.items.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-12 gap-2 items-center bg-zinc-950/70 border border-zinc-800/80 rounded-xl p-2"
                  >
                    <input
                      type="text"
                      value={row.gameTag || ''}
                      onChange={(e) => updatePricingRow(idx, 'gameTag', e.target.value)}
                      placeholder="Game (tùy chọn)"
                      className="col-span-12 sm:col-span-3 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-base sm:text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={row.serviceName}
                      onChange={(e) => updatePricingRow(idx, 'serviceName', e.target.value)}
                      placeholder="VD: Cày Rank Cấp Bậc"
                      className="col-span-7 sm:col-span-5 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                    />
                    <input
                      type="text"
                      value={row.priceText}
                      onChange={(e) => updatePricingRow(idx, 'priceText', e.target.value)}
                      placeholder="40.000đ"
                      className="col-span-4 sm:col-span-3 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1.5 text-base sm:text-xs font-bold text-amber-300 placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => removePricingRow(idx)}
                      disabled={templates.hotPricing.items.length <= 1}
                      className="col-span-1 flex items-center justify-center p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400">Dòng kêu gọi truy cập</label>
              <input
                type="text"
                value={templates.hotPricing.footerNote}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    hotPricing: { ...prev.hotPricing, footerNote: e.target.value },
                  }))
                }
                placeholder="Truy cập: {{websiteUrl}}"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1.5 text-base sm:text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* TEMPLATE 3: EVENT PROMO */}
          <div
            onClick={() => setSelectedPreviewTemplate('EVENT_PROMO')}
            className={`rounded-2xl border p-4 sm:p-5 space-y-3.5 transition ${
              selectedPreviewTemplate === 'EVENT_PROMO'
                ? 'border-emerald-500/50 bg-zinc-900/90'
                : 'border-zinc-800 bg-zinc-900/65 hover:border-zinc-700'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white">
                    Nội dung 3: Sự Kiện Ưu Đãi HOT
                  </h3>
                  <p className="text-[11px] text-zinc-400">
                    Quảng bá ưu đãi khung giờ vàng hoặc tự động đồng bộ sự kiện đang chạy trên sàn
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={templates.eventPromo.enabled}
                onClick={(e) => {
                  e.stopPropagation();
                  setTemplates((prev) => ({
                    ...prev,
                    eventPromo: { ...prev.eventPromo, enabled: !prev.eventPromo.enabled },
                  }));
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                  templates.eventPromo.enabled
                    ? 'bg-emerald-500 border-emerald-400'
                    : 'bg-zinc-800 border-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                    templates.eventPromo.enabled ? 'translate-x-5' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <label className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 cursor-pointer text-xs text-emerald-200">
              <input
                type="checkbox"
                checked={templates.eventPromo.useLiveEvents}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    eventPromo: { ...prev.eventPromo, useLiveEvents: e.target.checked },
                  }))
                }
                className="rounded border-emerald-500/40 bg-zinc-900 text-emerald-500"
              />
              <Database className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Tự động lấy nội dung từ Sự kiện đang chạy (tắt để dùng nội dung tùy chỉnh bên dưới)</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Tiêu đề sự kiện</label>
                <input
                  type="text"
                  value={templates.eventPromo.title}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      eventPromo: { ...prev.eventPromo, title: e.target.value },
                    }))
                  }
                  placeholder="Sự Kiện Ưu Đãi HOT"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Dòng kêu gọi truy cập</label>
                <input
                  type="text"
                  value={templates.eventPromo.footerNote}
                  onChange={(e) =>
                    setTemplates((prev) => ({
                      ...prev,
                      eventPromo: { ...prev.eventPromo, footerNote: e.target.value },
                    }))
                  }
                  placeholder="Truy cập: {{websiteUrl}}"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-300">Nội dung ưu đãi chi tiết</label>
              <textarea
                rows={2}
                value={templates.eventPromo.headline}
                onChange={(e) =>
                  setTemplates((prev) => ({
                    ...prev,
                    eventPromo: { ...prev.eventPromo, headline: e.target.value },
                  }))
                }
                placeholder="Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>
          </div>
        </div>

        {/* LIVE PREVIEW RIGHT PANEL */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 self-start min-w-0">
          <BotMessagePreviewCard
            brandTitle={brandTitle}
            websiteUrl={websiteUrl}
            supportContact={supportContact}
            messageStyle={messageStyle}
            templates={templates}
            selectedTemplate={selectedPreviewTemplate}
            onSelectTemplate={setSelectedPreviewTemplate}
            sendingTemplate={sendingTemplate}
            onSendTemplateNow={(key) => handleSendNow(key)}
          />
        </div>
      </div>

      {/* ==================== DISPATCH LOGS ==================== */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <History className="w-4 h-4 text-cyan-400 shrink-0" />
            <h3 className="text-sm font-extrabold text-white">
              Nhật ký bắn tin gần đây ({logs.length})
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadBotConfig}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-zinc-200 transition cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Làm mới</span>
            </button>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearLogs(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Xóa log</span>
              </button>
            )}
          </div>
        </div>

        {logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/50 py-8 text-center text-xs text-zinc-500">
            Chưa có lượt bắn tin nào được ghi nhận. Hãy cấu hình ít nhất 1 kênh và bấm &ldquo;Gửi tin test&rdquo; hoặc &ldquo;Bắn Tin Ngay&rdquo;.
          </div>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-950/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {log.status === 'SUCCESS' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap">
                        <CheckCircle2 className="w-3 h-3" />
                        Thành công
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-300 border border-rose-500/30 whitespace-nowrap">
                        <XCircle className="w-3 h-3" />
                        Thất bại
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-800 text-zinc-200 border border-zinc-700 whitespace-nowrap">
                      {log.channel}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 whitespace-nowrap">
                      {getTemplateLabel(log.templateKey)}
                    </span>
                    <span className="text-[10px] text-zinc-500 font-mono truncate">
                      {log.target}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-300 line-clamp-1">{log.preview}</p>
                  {log.error && (
                    <p className="text-[11px] text-rose-400 break-words">Lỗi: {log.error}</p>
                  )}
                </div>
                <div className="text-[10px] text-zinc-500 whitespace-nowrap shrink-0 sm:text-right">
                  <div>{formatLogTime(log.timestamp)}</div>
                  <div className="uppercase font-bold text-zinc-400">{log.trigger}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Custom Confirm Modal (Strict No Native Browser Dialogs) */}
      <ConfirmModal
        isOpen={confirmClearLogs}
        onClose={() => setConfirmClearLogs(false)}
        onConfirm={handleClearLogs}
        title="Xóa toàn bộ nhật ký Bot Auto?"
        description="Hành động này sẽ xóa lịch sử các lượt gửi tin gần đây của Bot Telegram, Discord và Zalo. Cấu hình kết nối của bạn vẫn được giữ nguyên."
        confirmText="Xóa nhật ký"
        cancelText="Hủy bỏ"
        variant="danger"
        isLoading={clearingLogs}
      />
    </div>
  );
}

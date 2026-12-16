'use client';

import { useState } from 'react';
import {
  Send,
  Loader2,
  CheckCircle2,
  XCircle,
  Eye,
  EyeOff,
  ChevronDown,
  ShieldCheck,
  MessageCircle,
  Hash,
  Webhook,
  KeyRound,
  Trash2,
} from 'lucide-react';
import type {
  AdminBotConfigView,
  BotChannel,
  DiscordDeliveryMode,
  ZaloDeliveryMode,
} from '../types';

export interface BotChannelDraftState {
  telegram: {
    enabled: boolean;
    botTokenInput: string;
    clearBotToken: boolean;
    chatIdsText: string;
    messageThreadId: string;
    disableWebPagePreview: boolean;
  };
  discord: {
    enabled: boolean;
    mode: DiscordDeliveryMode;
    webhookUrlsText: string;
    clearWebhooks: boolean;
    botTokenInput: string;
    clearBotToken: boolean;
    channelIdsText: string;
    botUsername: string;
    avatarUrl: string;
  };
  zalo: {
    enabled: boolean;
    mode: ZaloDeliveryMode;
    oaName: string;
    accessTokenInput: string;
    clearAccessToken: boolean;
    recipientIdsText: string;
    targetType: 'USER' | 'GROUP';
    webhookUrlInput: string;
    clearWebhookUrl: boolean;
    webhookSecretInput: string;
    clearWebhookSecret: boolean;
  };
}

interface Props {
  serverChannels: AdminBotConfigView['channels'];
  draft: BotChannelDraftState;
  onChange: (updater: (prev: BotChannelDraftState) => BotChannelDraftState) => void;
  testingChannel: BotChannel | null;
  onTestChannel: (channel: BotChannel) => Promise<void>;
}

export default function BotChannelCards({
  serverChannels,
  draft,
  onChange,
  testingChannel,
  onTestChannel,
}: Props) {
  const [showTgToken, setShowTgToken] = useState(false);
  const [showDcToken, setShowDcToken] = useState(false);
  const [showZaloToken, setShowZaloToken] = useState(false);
  const [openGuide, setOpenGuide] = useState<BotChannel | null>(null);
  const [activeChannel, setActiveChannel] = useState<BotChannel>('TELEGRAM');

  const toggleGuide = (ch: BotChannel) => {
    setOpenGuide((prev) => (prev === ch ? null : ch));
  };

  return (
    <div className="space-y-3">
      {/* 3-Channel Switcher Bar (Gọn gàng, không bị lệch 2+1 cột) */}
      <div className="grid grid-cols-3 gap-2 p-1.5 rounded-2xl bg-zinc-900/90 border border-zinc-800">
        {(
          [
            {
              id: 'TELEGRAM' as const,
              label: 'Bot Telegram',
              shortLabel: 'Telegram',
              enabled: draft.telegram.enabled,
              activeCls: 'bg-sky-500/20 border-sky-500/45 text-sky-200 shadow-sm',
            },
            {
              id: 'DISCORD' as const,
              label: 'Bot Discord',
              shortLabel: 'Discord',
              enabled: draft.discord.enabled,
              activeCls: 'bg-indigo-500/20 border-indigo-500/45 text-indigo-200 shadow-sm',
            },
            {
              id: 'ZALO' as const,
              label: 'Bot Zalo',
              shortLabel: 'Zalo',
              enabled: draft.zalo.enabled,
              activeCls: 'bg-blue-500/20 border-blue-500/45 text-blue-200 shadow-sm',
            },
          ] as const
        ).map((tab) => {
          const isSelected = activeChannel === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveChannel(tab.id)}
              className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap ${
                isSelected
                  ? tab.activeCls
                  : 'bg-transparent border-transparent text-zinc-400 hover:text-white hover:bg-zinc-800/60'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  tab.enabled ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-zinc-600'
                }`}
              />
              <span className="sm:hidden">{tab.shortLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================== TELEGRAM CARD ==================== */}
      <div className={`${activeChannel === 'TELEGRAM' ? 'flex' : 'hidden'} rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 flex-col justify-between gap-4 min-w-0`}>
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
                <Send className="w-5 h-5 text-sky-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white truncate">Bot Telegram</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {serverChannels.telegram.isConfigured ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <CheckCircle2 className="w-3 h-3" />
                      Đã cấu hình
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <XCircle className="w-3 h-3" />
                      Chưa cấu hình
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draft.telegram.enabled}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  telegram: { ...prev.telegram, enabled: !prev.telegram.enabled },
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                draft.telegram.enabled
                  ? 'bg-sky-500 border-sky-400'
                  : 'bg-zinc-800 border-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  draft.telegram.enabled ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Bot Token */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-sky-400" />
                <span>Telegram Bot Token</span>
              </label>
              {serverChannels.telegram.hasBotToken && !draft.telegram.clearBotToken && (
                <button
                  type="button"
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      telegram: { ...prev.telegram, clearBotToken: true, botTokenInput: '' },
                    }))
                  }
                  className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Xóa token</span>
                </button>
              )}
            </div>

            {serverChannels.telegram.hasBotToken && !draft.telegram.clearBotToken && (
              <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Đang lưu mã hóa: {serverChannels.telegram.botTokenMasked}
                </span>
              </div>
            )}

            <div className="relative">
              <input
                type={showTgToken ? 'text' : 'password'}
                value={draft.telegram.botTokenInput}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    telegram: {
                      ...prev.telegram,
                      botTokenInput: e.target.value,
                      clearBotToken: false,
                    },
                  }))
                }
                placeholder={
                  serverChannels.telegram.hasBotToken && !draft.telegram.clearBotToken
                    ? 'Để trống để giữ nguyên token hiện tại...'
                    : 'VD: 7123456789:AAHxxxxxxxxxxxxxxxxxxxx'
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 pr-10 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => setShowTgToken((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
              >
                {showTgToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Chat IDs */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-zinc-300">
              Chat ID / Group ID / Channel (mỗi dòng 1 ID)
            </label>
            <textarea
              rows={2}
              value={draft.telegram.chatIdsText}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  telegram: { ...prev.telegram, chatIdsText: e.target.value },
                }))
              }
              placeholder={'-1001234567890\n@ten_kenh_cong_dong'}
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500 resize-none font-mono"
            />
          </div>

          {/* Thread ID + Preview Toggle */}
          <div className="space-y-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-zinc-400">
                Topic Thread ID (tùy chọn — chỉ dùng cho Group có chia Topics)
              </label>
              <input
                type="text"
                value={draft.telegram.messageThreadId}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    telegram: { ...prev.telegram, messageThreadId: e.target.value },
                  }))
                }
                placeholder="Để trống nếu dùng Channel/Group thường"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500 font-mono"
              />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={!draft.telegram.disableWebPagePreview}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  telegram: {
                    ...prev.telegram,
                    disableWebPagePreview: !prev.telegram.disableWebPagePreview,
                  },
                }))
              }
              className={`w-full flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition ${
                !draft.telegram.disableWebPagePreview
                  ? 'bg-sky-500/15 border-sky-500/40 text-sky-200'
                  : 'bg-zinc-950/70 border-zinc-800 text-zinc-400'
              }`}
              title="Bật để Telegram tự hiện khung ảnh banner xem trước của website leorankgg.vn; Tắt để tin nhắn gọn nhẹ hơn"
            >
              <span className="text-xs font-bold leading-snug text-left">
                Khung ảnh preview link web: {!draft.telegram.disableWebPagePreview ? 'BẬT' : 'TẮT'}
              </span>
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                  !draft.telegram.disableWebPagePreview ? 'bg-sky-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    !draft.telegram.disableWebPagePreview ? 'translate-x-4.5' : 'translate-x-1'
                  }`}
                />
              </span>
            </button>
          </div>

          {/* Setup Guide */}
          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGuide('TELEGRAM')}
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              <span>Hướng dẫn lấy Token &amp; Chat ID Telegram</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openGuide === 'TELEGRAM' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openGuide === 'TELEGRAM' && (
              <div className="px-3 pb-3 text-[11px] text-zinc-400 space-y-1 border-t border-zinc-800/80 pt-2">
                <p>1. Mở Telegram, tìm <strong className="text-zinc-200">@BotFather</strong> &rarr; gõ <code className="text-sky-300">/newbot</code> để lấy Bot Token.</p>
                <p>2. Thêm Bot vừa tạo vào Group/Channel và cấp quyền <strong className="text-zinc-200">Post Messages</strong>.</p>
                <p>3. Lấy ID nhóm (dạng <code className="text-sky-300">-100...</code>) bằng <strong className="text-zinc-200">@userinfobot</strong> hoặc nhập <code className="text-sky-300">@username</code> của Channel công khai.</p>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTestChannel('TELEGRAM')}
          disabled={testingChannel !== null}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
        >
          {testingChannel === 'TELEGRAM' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Gửi tin test Telegram</span>
        </button>
      </div>

      {/* ==================== DISCORD CARD ==================== */}
      <div className={`${activeChannel === 'DISCORD' ? 'flex' : 'hidden'} rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 flex-col justify-between gap-4 min-w-0`}>
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
                <Hash className="w-5 h-5 text-indigo-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white truncate">Bot Discord</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {serverChannels.discord.isConfigured ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <CheckCircle2 className="w-3 h-3" />
                      Đã cấu hình
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <XCircle className="w-3 h-3" />
                      Chưa cấu hình
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draft.discord.enabled}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  discord: { ...prev.discord, enabled: !prev.discord.enabled },
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                draft.discord.enabled
                  ? 'bg-indigo-500 border-indigo-400'
                  : 'bg-zinc-800 border-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  draft.discord.enabled ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Delivery mode */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
            {(
              [
                { id: 'WEBHOOK' as const, label: 'Webhook URL' },
                { id: 'BOT_TOKEN' as const, label: 'Bot Token + Channel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    discord: { ...prev.discord, mode: opt.id },
                  }))
                }
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer truncate ${
                  draft.discord.mode === opt.id
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                    : 'text-zinc-400 hover:text-white border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {draft.discord.mode === 'WEBHOOK' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                  <Webhook className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Discord Webhook URL (mỗi dòng 1 link)</span>
                </label>
                {serverChannels.discord.webhookCount > 0 && !draft.discord.clearWebhooks && (
                  <button
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        discord: { ...prev.discord, clearWebhooks: true, webhookUrlsText: '' },
                      }))
                    }
                    className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Xóa ({serverChannels.discord.webhookCount})</span>
                  </button>
                )}
              </div>

              {serverChannels.discord.webhookCount > 0 && !draft.discord.clearWebhooks && (
                <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5 space-y-0.5">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>Đã lưu {serverChannels.discord.webhookCount} Webhook mã hóa</span>
                  </div>
                  {serverChannels.discord.webhookPreviews.slice(0, 2).map((p, idx) => (
                    <div key={idx} className="text-[10px] font-mono text-emerald-200/80 truncate">
                      {p}
                    </div>
                  ))}
                </div>
              )}

              <textarea
                rows={2}
                value={draft.discord.webhookUrlsText}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    discord: {
                      ...prev.discord,
                      webhookUrlsText: e.target.value,
                      clearWebhooks: false,
                    },
                  }))
                }
                placeholder={
                  serverChannels.discord.webhookCount > 0 && !draft.discord.clearWebhooks
                    ? 'Để trống để giữ Webhook đã lưu, hoặc dán danh sách mới...'
                    : 'https://discord.com/api/webhooks/...'
                }
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 resize-none font-mono"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-zinc-300">Discord Bot Token</label>
                  {serverChannels.discord.hasBotToken && !draft.discord.clearBotToken && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          discord: { ...prev.discord, clearBotToken: true, botTokenInput: '' },
                        }))
                      }
                      className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa token</span>
                    </button>
                  )}
                </div>
                {serverChannels.discord.hasBotToken && !draft.discord.clearBotToken && (
                  <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5 truncate">
                    Đang lưu: {serverChannels.discord.botTokenMasked}
                  </div>
                )}
                <div className="relative">
                  <input
                    type={showDcToken ? 'text' : 'password'}
                    value={draft.discord.botTokenInput}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        discord: {
                          ...prev.discord,
                          botTokenInput: e.target.value,
                          clearBotToken: false,
                        },
                      }))
                    }
                    placeholder="Nhập Discord Bot Token..."
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 pr-10 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDcToken((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showDcToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">
                  Channel ID (mỗi dòng 1 ID)
                </label>
                <textarea
                  rows={2}
                  value={draft.discord.channelIdsText}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      discord: { ...prev.discord, channelIdsText: e.target.value },
                    }))
                  }
                  placeholder="123456789012345678"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500 resize-none font-mono"
                />
              </div>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-zinc-400">Tên hiển thị Bot Discord</label>
            <input
              type="text"
              value={draft.discord.botUsername}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  discord: { ...prev.discord, botUsername: e.target.value },
                }))
              }
              placeholder="LeoRank Auto Bot"
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1.5 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGuide('DISCORD')}
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              <span>Hướng dẫn tạo Webhook Discord (30 giây)</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openGuide === 'DISCORD' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openGuide === 'DISCORD' && (
              <div className="px-3 pb-3 text-[11px] text-zinc-400 space-y-1 border-t border-zinc-800/80 pt-2">
                <p>1. Mở kênh chat Discord &rarr; bấm biểu tượng bánh răng <strong className="text-zinc-200">Edit Channel</strong>.</p>
                <p>2. Chọn <strong className="text-zinc-200">Integrations &rarr; Webhooks &rarr; New Webhook</strong>.</p>
                <p>3. Bấm <strong className="text-zinc-200">Copy Webhook URL</strong> và dán vào ô trên. Có thể dán nhiều kênh cùng lúc.</p>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTestChannel('DISCORD')}
          disabled={testingChannel !== null}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
        >
          {testingChannel === 'DISCORD' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Gửi tin test Discord</span>
        </button>
      </div>

      {/* ==================== ZALO CARD ==================== */}
      <div className={`${activeChannel === 'ZALO' ? 'flex' : 'hidden'} rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4 sm:p-5 flex-col justify-between gap-4 min-w-0`}>
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white truncate">Bot Zalo</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {serverChannels.zalo.isConfigured ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <CheckCircle2 className="w-3 h-3" />
                      Đã cấu hình
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 px-2 py-0.5 rounded-full whitespace-nowrap">
                      <XCircle className="w-3 h-3" />
                      Chưa cấu hình
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draft.zalo.enabled}
              onClick={() =>
                onChange((prev) => ({
                  ...prev,
                  zalo: { ...prev.zalo, enabled: !prev.zalo.enabled },
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition cursor-pointer ${
                draft.zalo.enabled
                  ? 'bg-blue-500 border-blue-400'
                  : 'bg-zinc-800 border-zinc-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  draft.zalo.enabled ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Zalo Mode Switch */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
            {(
              [
                { id: 'OA_API' as const, label: 'Zalo OA API' },
                { id: 'WEBHOOK' as const, label: 'Webhook / Bot Nhóm' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    zalo: { ...prev.zalo, mode: opt.id },
                  }))
                }
                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition cursor-pointer truncate ${
                  draft.zalo.mode === opt.id
                    ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                    : 'text-zinc-400 hover:text-white border border-transparent'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {draft.zalo.mode === 'OA_API' ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-zinc-300">Zalo OA Access Token</label>
                  {serverChannels.zalo.hasAccessToken && !draft.zalo.clearAccessToken && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          zalo: { ...prev.zalo, clearAccessToken: true, accessTokenInput: '' },
                        }))
                      }
                      className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa token</span>
                    </button>
                  )}
                </div>

                {serverChannels.zalo.hasAccessToken && !draft.zalo.clearAccessToken && (
                  <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Đang lưu: {serverChannels.zalo.accessTokenMasked}</span>
                  </div>
                )}

                <div className="relative">
                  <input
                    type={showZaloToken ? 'text' : 'password'}
                    value={draft.zalo.accessTokenInput}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        zalo: {
                          ...prev.zalo,
                          accessTokenInput: e.target.value,
                          clearAccessToken: false,
                        },
                      }))
                    }
                    placeholder={
                      serverChannels.zalo.hasAccessToken && !draft.zalo.clearAccessToken
                        ? 'Để trống để giữ nguyên token hiện tại...'
                        : 'Dán Zalo OA Access Token v3...'
                    }
                    className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 pr-10 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowZaloToken((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showZaloToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {(['GROUP', 'USER'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        zalo: { ...prev.zalo, targetType: t },
                      }))
                    }
                    className={`py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                      draft.zalo.targetType === t
                        ? 'bg-blue-500/15 border-blue-500/40 text-blue-300'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {t === 'GROUP' ? 'Nhóm GMF (Group ID)' : 'Khách OA (User ID)'}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-zinc-300">
                    Zalo Bot Webhook / Relay URL (HTTPS)
                  </label>
                  {serverChannels.zalo.hasWebhookUrl && !draft.zalo.clearWebhookUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange((prev) => ({
                          ...prev,
                          zalo: { ...prev.zalo, clearWebhookUrl: true, webhookUrlInput: '' },
                        }))
                      }
                      className="text-[11px] text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Xóa URL</span>
                    </button>
                  )}
                </div>
                {serverChannels.zalo.hasWebhookUrl && !draft.zalo.clearWebhookUrl && (
                  <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-2.5 py-1.5 truncate">
                    Đang lưu: {serverChannels.zalo.webhookUrlMasked}
                  </div>
                )}
                <input
                  type="url"
                  value={draft.zalo.webhookUrlInput}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      zalo: {
                        ...prev.zalo,
                        webhookUrlInput: e.target.value,
                        clearWebhookUrl: false,
                      },
                    }))
                  }
                  placeholder="https://bot-zalo.yourdomain.vn/webhook"
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-zinc-400">
                  Secret Key / Bearer Header (tùy chọn)
                </label>
                <input
                  type="password"
                  value={draft.zalo.webhookSecretInput}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      zalo: {
                        ...prev.zalo,
                        webhookSecretInput: e.target.value,
                        clearWebhookSecret: false,
                      },
                    }))
                  }
                  placeholder={
                    serverChannels.zalo.hasWebhookSecret
                      ? 'Đã lưu Secret (để trống nếu giữ nguyên)'
                      : 'Nhập secret xác thực webhook...'
                  }
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-1.5 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* Recipient IDs */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-300">
              {draft.zalo.mode === 'OA_API'
                ? draft.zalo.targetType === 'GROUP'
                  ? 'Danh sách Zalo Group ID (mỗi dòng 1 ID)'
                  : 'Danh sách Zalo User ID (mỗi dòng 1 ID)'
                : 'Danh sách ID Nhóm Zalo đích (tùy chọn)'}
            </label>
            <textarea
              rows={2}
              value={draft.zalo.recipientIdsText}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  zalo: { ...prev.zalo, recipientIdsText: e.target.value },
                }))
              }
              placeholder="1234567890123456789"
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500 resize-none font-mono"
            />
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleGuide('ZALO')}
              className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-bold text-zinc-300 hover:text-white cursor-pointer"
            >
              <span>Hướng dẫn kết nối Bot Zalo</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  openGuide === 'ZALO' ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openGuide === 'ZALO' && (
              <div className="px-3 pb-3 text-[11px] text-zinc-400 space-y-1 border-t border-zinc-800/80 pt-2">
                <p>
                  <strong className="text-zinc-200">Cách 1 (Zalo OA API):</strong> Lấy OA Access Token v3 tại{' '}
                  <code className="text-blue-300">developers.zalo.me</code> và nhập Group ID (GMF) hoặc User ID nhận tin.
                </p>
                <p>
                  <strong className="text-zinc-200">Cách 2 (Webhook / Bot Nhóm):</strong> Dùng cho cầu nối Bot Zalo nhóm cộng đồng (n8n / zca-js / Relay). Hệ thống POST JSON gồm <code className="text-blue-300">targetId</code>, <code className="text-blue-300">text</code>, <code className="text-blue-300">websiteUrl</code>.
                </p>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onTestChannel('ZALO')}
          disabled={testingChannel !== null}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/40 text-blue-300 text-xs font-bold transition cursor-pointer disabled:opacity-50"
        >
          {testingChannel === 'ZALO' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Gửi tin test Zalo</span>
        </button>
      </div>
    </div>
  );
}

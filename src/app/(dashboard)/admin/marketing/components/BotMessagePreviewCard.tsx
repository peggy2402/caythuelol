'use client';

import { useState } from 'react';
import {
  Send,
  Loader2,
  Eye,
  MessageSquare,
  Globe,
  Clock,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type {
  BotChannel,
  BotMessageStyle,
  BotTemplateKey,
  BotTemplatesConfig,
} from '../types';

interface Props {
  brandTitle: string;
  websiteUrl: string;
  supportContact: string;
  messageStyle: BotMessageStyle;
  templates: BotTemplatesConfig;
  selectedTemplate: BotTemplateKey;
  onSelectTemplate: (key: BotTemplateKey) => void;
  sendingTemplate: BotTemplateKey | null;
  onSendTemplateNow: (key: BotTemplateKey) => Promise<void>;
}

const TEMPLATE_TABS: { key: BotTemplateKey; label: string; shortLabel: string }[] = [
  { key: 'ORDER_ALERT', label: 'Nội dung 1: Đơn hàng', shortLabel: 'ND 1' },
  { key: 'HOT_PRICING', label: 'Nội dung 2: Bảng giá', shortLabel: 'ND 2' },
  { key: 'EVENT_PROMO', label: 'Nội dung 3: Sự kiện', shortLabel: 'ND 3' },
];

const CHANNEL_TABS: { key: BotChannel; label: string; accent: string }[] = [
  { key: 'TELEGRAM', label: 'Telegram', accent: 'text-sky-300 border-sky-500/40 bg-sky-500/15' },
  { key: 'DISCORD', label: 'Discord', accent: 'text-indigo-300 border-indigo-500/40 bg-indigo-500/15' },
  { key: 'ZALO', label: 'Zalo', accent: 'text-blue-300 border-blue-500/40 bg-blue-500/15' },
];

function maskPreviewUsername(raw: string): string {
  const cleaned = String(raw || '').trim().replace(/\s+/g, '');
  if (!cleaned) return 'tranva****';
  if (cleaned.includes('*')) return cleaned;
  if (cleaned.length <= 2) return `${cleaned.slice(0, 1)}****`;
  if (cleaned.length <= 6) return `${cleaned.slice(0, Math.max(2, cleaned.length - 2))}****`;
  return `${cleaned.slice(0, 6)}****`;
}

function cleanSiteDisplay(raw: string): string {
  const trimmed = String(raw || '').trim() || 'leorankgg.vn';
  return trimmed.replace(/^https?:\/\//i, '').replace(/\/+$/, '');
}

export default function BotMessagePreviewCard({
  brandTitle,
  websiteUrl,
  supportContact,
  messageStyle,
  templates,
  selectedTemplate,
  onSelectTemplate,
  sendingTemplate,
  onSendTemplateNow,
}: Props) {
  const [previewChannel, setPreviewChannel] = useState<BotChannel>('TELEGRAM');

  const brand = brandTitle.trim() || 'LEORANK GG';
  const siteDisplay = cleanSiteDisplay(websiteUrl);
  const support = supportContact.trim();
  const isQuote = messageStyle !== 'CLEAN_TEXT';

  const orderCustomer = maskPreviewUsername(templates.orderAlert.fallbackUsername);
  const orderService = templates.orderAlert.fallbackServiceName.trim() || 'Cày Rank Cấp Bậc';
  const orderRendered = (
    templates.orderAlert.bodyTemplate ||
    'Khách {{customerMasked}} vừa đặt dịch vụ {{serviceName}}. Truy cập ngay: {{websiteUrl}}'
  )
    .replace(/\{\{\s*customerMasked\s*\}\}/gi, orderCustomer)
    .replace(/\{\{\s*serviceName\s*\}\}/gi, orderService)
    .replace(/\{\{\s*websiteUrl\s*\}\}/gi, siteDisplay);

  const pricingItems =
    templates.hotPricing.items.length > 0
      ? templates.hotPricing.items
      : [
          { serviceName: 'Cày Rank Cấp Bậc', priceText: '40.000đ' },
          { serviceName: 'Cày Điểm RR/LP', priceText: '30.000đ' },
        ];
  const pricingFooter = (templates.hotPricing.footerNote || 'Truy cập: {{websiteUrl}}').replace(
    /\{\{\s*websiteUrl\s*\}\}/gi,
    siteDisplay,
  );

  const eventFooter = (templates.eventPromo.footerNote || 'Truy cập: {{websiteUrl}}').replace(
    /\{\{\s*websiteUrl\s*\}\}/gi,
    siteDisplay,
  );

  const discordBorderColor =
    selectedTemplate === 'ORDER_ALERT'
      ? 'border-l-cyan-400'
      : selectedTemplate === 'HOT_PRICING'
        ? 'border-l-amber-400'
        : 'border-l-emerald-400';

  const nowTime = new Date().toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 sm:p-5 space-y-4 lg:sticky lg:top-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
            <Eye className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-white truncate">Xem trước tin nhắn Bot</h3>
            <p className="text-[11px] text-zinc-400 truncate">
              Hiển thị trực tiếp theo phong cách từng nền tảng
            </p>
          </div>
        </div>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap shrink-0">
          Live Preview
        </span>
      </div>

      {/* Platform switcher */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-zinc-950/90 border border-zinc-800">
        {CHANNEL_TABS.map((ch) => {
          const active = previewChannel === ch.key;
          return (
            <button
              key={ch.key}
              type="button"
              onClick={() => setPreviewChannel(ch.key)}
              className={`py-1.5 px-2 rounded-lg text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                active
                  ? ch.accent
                  : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {ch.label}
            </button>
          );
        })}
      </div>

      {/* Template switcher */}
      <div className="grid grid-cols-3 gap-1.5">
        {TEMPLATE_TABS.map((t) => {
          const active = selectedTemplate === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onSelectTemplate(t.key)}
              className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition cursor-pointer truncate ${
                active
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                  : 'bg-zinc-950/70 border-zinc-800 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span className="sm:hidden">{t.shortLabel}</span>
              <span className="hidden sm:inline">{t.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Chat Stage */}
      {previewChannel === 'TELEGRAM' && (
        <div className="rounded-xl bg-[#0e1621] border border-slate-800 p-3.5 sm:p-4 space-y-2.5 shadow-inner">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-[11px] font-black text-white shrink-0">
              LR
            </div>
            <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-[#182533] border border-sky-500/15 px-3.5 py-2.5 text-[13px] leading-relaxed text-slate-100 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-sky-400 truncate">
                  {brand} BOT
                </span>
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider shrink-0">
                  ADMIN
                </span>
              </div>

              {selectedTemplate === 'ORDER_ALERT' && (
                <>
                  {isQuote ? (
                    <>
                      <div className="font-bold text-white text-xs sm:text-[13px]">
                        {brand} — {templates.orderAlert.title || 'Đơn hàng mới trên hệ thống'}
                      </div>
                      <div className="border-l-[3px] border-cyan-400 bg-cyan-500/10 rounded-r-lg px-3 py-2 text-xs sm:text-[13px] text-slate-100">
                        Khách <span className="font-bold text-white">{orderCustomer}</span> vừa đặt
                        dịch vụ <span className="font-bold text-cyan-300">{orderService}</span>
                      </div>
                      <div className="text-xs text-slate-200">
                        Truy cập ngay:{' '}
                        <span className="text-sky-400 font-bold underline decoration-sky-400/40">
                          {siteDisplay}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs sm:text-[13px] whitespace-pre-line text-slate-100">
                      <div className="font-bold text-white mb-1">{brand}</div>
                      {orderRendered}
                    </div>
                  )}
                </>
              )}

              {selectedTemplate === 'HOT_PRICING' && (
                <>
                  <div className="font-bold text-white text-xs sm:text-[13px]">
                    {isQuote ? `${brand} — ` : ''}
                    {templates.hotPricing.title || 'Bảng giá Dịch Vụ HOT nhất tuần'}
                  </div>
                  {isQuote ? (
                    <div className="border-l-[3px] border-sky-400 bg-sky-500/10 rounded-r-lg px-3 py-2 space-y-1.5 text-xs sm:text-[13px]">
                      {pricingItems.map((item, idx) => (
                        <div
                          key={`${item.serviceName}-${idx}`}
                          className="flex flex-wrap items-center gap-1.5 text-slate-100"
                        >
                          <span className="text-cyan-400 font-bold">&rsaquo;</span>
                          {item.gameTag && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200">
                              {item.gameTag}
                            </span>
                          )}
                          <span className="font-semibold text-white">{item.serviceName}</span>
                          <span className="text-amber-300 font-bold">&rarr; {item.priceText}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-1 text-xs sm:text-[13px] text-slate-100">
                      {pricingItems.map((item, idx) => (
                        <div key={`${item.serviceName}-${idx}`}>
                          - {item.gameTag ? `[${item.gameTag}] ` : ''}
                          {item.serviceName} - Giá:{' '}
                          <span className="font-bold text-amber-300">{item.priceText}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="text-xs text-slate-200">
                    {pricingFooter.replace(siteDisplay, '')}
                    <span className="text-sky-400 font-bold underline decoration-sky-400/40">
                      {siteDisplay}
                    </span>
                  </div>
                </>
              )}

              {selectedTemplate === 'EVENT_PROMO' && (
                <>
                  <div className="font-bold text-white text-xs sm:text-[13px]">
                    {isQuote ? `${brand} — ` : ''}
                    {templates.eventPromo.title || 'Sự Kiện Ưu Đãi HOT'}
                  </div>
                  {isQuote ? (
                    <div className="border-l-[3px] border-emerald-400 bg-emerald-500/10 rounded-r-lg px-3 py-2 text-xs sm:text-[13px] text-slate-100">
                      {templates.eventPromo.headline ||
                        'Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00'}
                    </div>
                  ) : (
                    <div className="text-xs sm:text-[13px] text-slate-100 whitespace-pre-line">
                      {templates.eventPromo.headline ||
                        'Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00'}
                    </div>
                  )}
                  <div className="text-xs text-slate-200">
                    {eventFooter.replace(siteDisplay, '')}
                    <span className="text-sky-400 font-bold underline decoration-sky-400/40">
                      {siteDisplay}
                    </span>
                  </div>
                </>
              )}

              {support && (
                <div className="text-[11px] text-slate-300 pt-0.5">Nhân viên Hỗ trợ: {support}</div>
              )}

              <div className="flex items-center justify-end gap-1 text-[10px] text-slate-400 pt-1">
                <span>{nowTime}</span>
                <CheckCircle2 className="w-3 h-3 text-sky-400" />
              </div>
            </div>
          </div>
        </div>
      )}

      {previewChannel === 'DISCORD' && (
        <div className="rounded-xl bg-[#313338] border border-zinc-700/70 p-3.5 sm:p-4 space-y-2.5">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-[11px] font-black text-white shrink-0">
              LR
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-bold text-white">{brand} Auto Bot</span>
                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#5865f2] text-white">
                  APP
                </span>
                <span className="text-[10px] text-zinc-400">Hôm nay lúc {nowTime}</span>
              </div>

              <div
                className={`rounded-r-lg rounded-l-sm bg-[#2b2d31] border-l-4 ${discordBorderColor} p-3 space-y-2 text-xs text-zinc-200`}
              >
                {selectedTemplate === 'ORDER_ALERT' && (
                  <>
                    <div className="font-bold text-cyan-300">
                      {brand} &bull; {templates.orderAlert.title || 'Đơn hàng mới trên hệ thống'}
                    </div>
                    <p className="leading-relaxed">
                      Khách <strong className="text-white">{orderCustomer}</strong> vừa đặt dịch vụ{' '}
                      <strong className="text-white">{orderService}</strong>.
                      <br />
                      Truy cập ngay:{' '}
                      <span className="text-[#00a8fc] font-semibold">{siteDisplay}</span>
                    </p>
                  </>
                )}

                {selectedTemplate === 'HOT_PRICING' && (
                  <>
                    <div className="font-bold text-amber-300">
                      {brand} &bull;{' '}
                      {templates.hotPricing.title || 'Bảng giá Dịch Vụ HOT nhất tuần'}
                    </div>
                    <div className="space-y-1">
                      {pricingItems.map((item, idx) => (
                        <div key={`${item.serviceName}-${idx}`}>
                          &rsaquo;{' '}
                          {item.gameTag && (
                            <span className="px-1 py-0.5 rounded bg-zinc-800 text-[10px] text-zinc-300 mr-1">
                              {item.gameTag}
                            </span>
                          )}
                          <strong className="text-white">{item.serviceName}</strong> — Giá:{' '}
                          <strong className="text-amber-300">{item.priceText}</strong>
                        </div>
                      ))}
                    </div>
                    <div className="pt-1 border-t border-zinc-700/60">
                      <span className="text-[11px] font-bold text-zinc-300 block">
                        Đặt đơn ngay
                      </span>
                      <span className="text-[#00a8fc] font-semibold">{siteDisplay}</span>
                    </div>
                  </>
                )}

                {selectedTemplate === 'EVENT_PROMO' && (
                  <>
                    <div className="font-bold text-emerald-300">
                      {brand} &bull; {templates.eventPromo.title || 'Sự Kiện Ưu Đãi HOT'}
                    </div>
                    <p className="leading-relaxed">
                      {templates.eventPromo.headline ||
                        'Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00'}
                    </p>
                    <div>
                      Truy cập ngay:{' '}
                      <span className="text-[#00a8fc] font-semibold">{siteDisplay}</span>
                    </div>
                  </>
                )}

                <div className="text-[10px] text-zinc-400 pt-1">
                  {brand} {support ? `• Nhân viên Hỗ trợ: ${support}` : '• Hệ thống đa tựa game'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {previewChannel === 'ZALO' && (
        <div className="rounded-xl bg-[#dce6f2] border border-blue-300/30 p-3.5 sm:p-4">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-[11px] font-black text-white shrink-0">
              OA
            </div>
            <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-white px-3.5 py-2.5 text-xs sm:text-[13px] text-slate-800 shadow-sm space-y-1.5">
              <div className="text-[11px] font-bold text-blue-700">{brand} Official</div>
              {selectedTemplate === 'ORDER_ALERT' && (
                <p className="whitespace-pre-line leading-relaxed">{orderRendered}</p>
              )}
              {selectedTemplate === 'HOT_PRICING' && (
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold text-slate-900">
                    {templates.hotPricing.title || 'Bảng giá Dịch Vụ HOT nhất tuần'}
                  </div>
                  {pricingItems.map((item, idx) => (
                    <div key={`${item.serviceName}-${idx}`}>
                      - {item.gameTag ? `[${item.gameTag}] ` : ''}
                      {item.serviceName} - Giá: <strong>{item.priceText}</strong>
                    </div>
                  ))}
                  <div className="text-blue-600 font-semibold">{pricingFooter}</div>
                </div>
              )}
              {selectedTemplate === 'EVENT_PROMO' && (
                <div className="space-y-1 leading-relaxed">
                  <div className="font-bold text-slate-900">
                    {templates.eventPromo.title || 'Sự Kiện Ưu Đãi HOT'}
                  </div>
                  <div>{templates.eventPromo.headline}</div>
                  <div className="text-blue-600 font-semibold">{eventFooter}</div>
                </div>
              )}
              {support && <div className="text-[11px] text-slate-500">Nhân viên Hỗ trợ: {support}</div>}
              <div className="text-[10px] text-slate-400 text-right">{nowTime}</div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
          <Clock className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>Tự động luân phiên qua các kênh đã bật</span>
        </div>
        <button
          type="button"
          onClick={() => onSendTemplateNow(selectedTemplate)}
          disabled={sendingTemplate !== null}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-bold transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          {sendingTemplate === selectedTemplate ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>Bắn thử mẫu này</span>
        </button>
      </div>

      {/* Tips strip */}
      <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 flex items-start gap-2 text-[11px] text-zinc-400">
        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Mẹo: Chế độ <strong className="text-zinc-200">Khung Quote nổi bật</strong> hiển thị khung
          trích dẫn màu sắc nét trên Telegram và Embed Card trên Discord, dễ đọc và thu hút click
          vào <strong className="text-cyan-300">{siteDisplay}</strong>.
        </p>
      </div>

      <div className="sr-only">
        <MessageSquare />
        <Globe />
      </div>
    </div>
  );
}

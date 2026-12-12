'use client';

import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Save,
  Loader2,
  ShieldCheck,
  KeyRound,
  Share2,
  Film,
  AtSign,
  Clapperboard,
  Info,
  PlugZap,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { SocialChannelsState, SocialPlatform } from '../types';

interface Props {
  channels: SocialChannelsState | null;
  onUpdated: (next: SocialChannelsState) => void;
}

export default function SocialChannelsTab({ channels, onUpdated }: Props) {
  const [saving, setSaving] = useState(false);
  const [testingPlatform, setTestingPlatform] = useState<SocialPlatform | null>(null);
  const [testResults, setTestResults] = useState<
    Partial<Record<SocialPlatform, { ok: boolean; message: string }>>
  >({});

  // Form states (token fields always stay empty unless Admin types a new token)
  const [fbPageId, setFbPageId] = useState('');
  const [fbPageName, setFbPageName] = useState('');
  const [fbToken, setFbToken] = useState('');

  const [igUserId, setIgUserId] = useState('');
  const [igUsername, setIgUsername] = useState('');
  const [igToken, setIgToken] = useState('');

  const [xHandle, setXHandle] = useState('');
  const [xClientId, setXClientId] = useState('');
  const [xClientSecret, setXClientSecret] = useState('');
  const [xOAuth2AccessToken, setXOAuth2AccessToken] = useState('');
  const [xOAuth2RefreshToken, setXOAuth2RefreshToken] = useState('');

  const [ttHandle, setTtHandle] = useState('');
  const [ttOpenId, setTtOpenId] = useState('');
  const [ttToken, setTtToken] = useState('');

  const [thUserId, setThUserId] = useState('');
  const [thUsername, setThUsername] = useState('');
  const [thToken, setThToken] = useState('');

  useEffect(() => {
    if (!channels) return;
    setFbPageId(channels.facebook.pageId || '');
    setFbPageName(channels.facebook.pageName || '');
    setIgUserId(channels.instagram.igUserId || '');
    setIgUsername(channels.instagram.username || '');
    setXHandle(channels.x.handle || '');
    setXClientId(channels.x.clientId || '');
    setTtHandle(channels.tiktok.handle || '');
    setTtOpenId(channels.tiktok.openId || '');
    setThUserId(channels.threads?.threadsUserId || '');
    setThUsername(channels.threads?.username || '');
  }, [channels]);

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      const payload: Record<string, any> = {
        facebook: {
          enabled: Boolean(fbPageId.trim() && (fbToken.trim() || channels?.facebook.hasToken)),
          pageId: fbPageId.trim(),
          pageName: fbPageName.trim(),
          ...(fbToken.trim() ? { pageAccessToken: fbToken.trim() } : {}),
        },
        instagram: {
          enabled: Boolean(igUserId.trim() && (igToken.trim() || channels?.instagram.hasToken)),
          igUserId: igUserId.trim(),
          username: igUsername.trim(),
          ...(igToken.trim() ? { accessToken: igToken.trim() } : {}),
        },
        x: {
          enabled: Boolean(
            xOAuth2AccessToken.trim() || channels?.x.hasCredentials,
          ),
          handle: xHandle.trim(),
          clientId: xClientId.trim(),
          ...(xClientSecret.trim() ? { clientSecret: xClientSecret.trim() } : {}),
          ...(xOAuth2AccessToken.trim() ? { oauth2AccessToken: xOAuth2AccessToken.trim() } : {}),
          ...(xOAuth2RefreshToken.trim() ? { oauth2RefreshToken: xOAuth2RefreshToken.trim() } : {}),
        },
        tiktok: {
          enabled: Boolean(ttToken.trim() || channels?.tiktok.hasToken),
          handle: ttHandle.trim(),
          openId: ttOpenId.trim(),
          ...(ttToken.trim() ? { accessToken: ttToken.trim() } : {}),
        },
        threads: {
          enabled: Boolean(thUserId.trim() && (thToken.trim() || channels?.threads?.hasToken)),
          threadsUserId: thUserId.trim(),
          username: thUsername.trim(),
          ...(thToken.trim() ? { accessToken: thToken.trim() } : {}),
        },
      };

      const res = await apiFetch('/admin/marketing/channels', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res?.channels) {
        onUpdated(res.channels);
        setFbToken('');
        setIgToken('');
        setXClientSecret('');
        setXOAuth2AccessToken('');
        setXOAuth2RefreshToken('');
        setTtToken('');
        setThToken('');
        toast.success('Đã lưu & mã hóa AES-256 cấu hình các nền tảng thành công!');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình kênh mạng xã hội.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestChannel = async (platform: SocialPlatform) => {
    setTestingPlatform(platform);
    try {
      const res = await apiFetch(`/admin/marketing/channels/${platform}/test`, {
        method: 'POST',
      });
      const ok = Boolean(res?.ok);
      const msg = res?.message || (ok ? 'Kết nối thành công!' : 'Kết nối thất bại.');
      setTestResults((prev) => ({ ...prev, [platform]: { ok, message: msg } }));
      if (ok) toast.success(msg);
      else toast.error(msg);
    } catch (err: any) {
      const msg = err?.message || 'Lỗi khi kiểm tra kết nối.';
      setTestResults((prev) => ({ ...prev, [platform]: { ok: false, message: msg } }));
      toast.error(msg);
    } finally {
      setTestingPlatform(null);
    }
  };

  const TestConnectionBar = ({
    platform,
    configured,
  }: {
    platform: SocialPlatform;
    configured?: boolean;
  }) => {
    const result = testResults[platform];
    const isTesting = testingPlatform === platform;
    return (
      <div className="pt-2 border-t border-zinc-800/80 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-zinc-500">
            {configured ? 'Đã lưu khóa — bấm để kiểm tra API thật' : 'Lưu cấu hình trước khi kiểm tra'}
          </span>
          <button
            type="button"
            onClick={() => handleTestChannel(platform)}
            disabled={isTesting || !configured}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-cyan-300 transition disabled:opacity-45 cursor-pointer whitespace-nowrap shrink-0"
          >
            {isTesting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <PlugZap className="w-3.5 h-3.5" />
            )}
            <span>{isTesting ? 'Đang kiểm tra...' : 'Kiểm tra kết nối'}</span>
          </button>
        </div>
        {result && (
          <div
            className={`rounded-xl px-3 py-2 text-xs border flex items-start gap-2 ${
              result.ok
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {result.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span className="break-words">{result.message}</span>
          </div>
        )}
      </div>
    );
  };

  const StatusBadge = ({ ok }: { ok?: boolean }) =>
    ok ? (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Đã kết nối
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-400 text-[11px] font-bold whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5 shrink-0" /> Chưa cấu hình
      </span>
    );

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-cyan-500/25 bg-cyan-950/20 p-3.5 sm:p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          <p className="font-bold text-white mb-0.5">Bảo mật AES-256 cho toàn bộ Access Token</p>
          <p className="text-zinc-400">
            Mọi Token bạn nhập bên dưới đều được mã hóa trên Backend và không bao giờ hiển thị lại ra trình duyệt. Để giữ nguyên Token cũ, chỉ cần để trống ô Token khi bấm Lưu.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* 1. FACEBOOK PAGE */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
                <Share2 className="w-4 h-4 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">Facebook Page</h3>
                <p className="text-xs text-zinc-400 truncate">Meta Graph API v21.0 (Video / Ảnh / Bài viết)</p>
              </div>
            </div>
            <StatusBadge ok={channels?.facebook.isConfigured} />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Facebook Page ID</label>
              <input
                type="text"
                value={fbPageId}
                onChange={(e) => setFbPageId(e.target.value)}
                placeholder="VD: 102938475612345"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Tên Fanpage (tùy chọn)</label>
              <input
                type="text"
                value={fbPageName}
                onChange={(e) => setFbPageName(e.target.value)}
                placeholder="LEORANK GG"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Page Access Token {channels?.facebook.hasToken && <span className="text-emerald-400">(Đã lưu mã hóa)</span>}
              </label>
              <input
                type="password"
                value={fbToken}
                onChange={(e) => setFbToken(e.target.value)}
                placeholder={channels?.facebook.hasToken ? 'Nhập token mới nếu muốn thay thế...' : 'Dán Page Access Token (quyền pages_manage_posts)'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-blue-500 outline-none"
              />
            </div>
            <TestConnectionBar platform="FACEBOOK" configured={channels?.facebook.isConfigured} />
          </div>
        </div>

        {/* 2. INSTAGRAM REELS */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-pink-600/20 border border-pink-500/30 flex items-center justify-center shrink-0">
                <Film className="w-4 h-4 text-pink-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">Instagram Reels &amp; Feed</h3>
                <p className="text-xs text-zinc-400 truncate">Instagram Graph API (TK Business/Creator)</p>
              </div>
            </div>
            <StatusBadge ok={channels?.instagram.isConfigured} />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Instagram Business Account ID</label>
              <input
                type="text"
                value={igUserId}
                onChange={(e) => setIgUserId(e.target.value)}
                placeholder="VD: 17841400123456789"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-pink-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Username Instagram</label>
              <input
                type="text"
                value={igUsername}
                onChange={(e) => setIgUsername(e.target.value)}
                placeholder="@leorankgg.vn"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-pink-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Graph Access Token {channels?.instagram.hasToken && <span className="text-emerald-400">(Đã lưu mã hóa)</span>}
              </label>
              <input
                type="password"
                value={igToken}
                onChange={(e) => setIgToken(e.target.value)}
                placeholder={channels?.instagram.hasToken ? 'Nhập token mới nếu muốn thay thế...' : 'Dán Token (quyền instagram_content_publish)'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-pink-500 outline-none"
              />
            </div>
            <TestConnectionBar platform="INSTAGRAM" configured={channels?.instagram.isConfigured} />
          </div>
        </div>

        {/* 3. X (TWITTER) */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
                <AtSign className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">X (Twitter)</h3>
                <p className="text-xs text-zinc-400 truncate">X API v2 OAuth 2.0 (Tự động gia hạn Refresh Token)</p>
              </div>
            </div>
            <StatusBadge ok={channels?.x.isConfigured} />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Handle X (tùy chọn)</label>
              <input
                type="text"
                value={xHandle}
                onChange={(e) => setXHandle(e.target.value)}
                placeholder="@haruki24022"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={xClientId}
                onChange={(e) => setXClientId(e.target.value)}
                placeholder="OAuth 2.0 Client ID"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
              <input
                type="password"
                value={xClientSecret}
                onChange={(e) => setXClientSecret(e.target.value)}
                placeholder={channels?.x.hasOAuth2 ? 'Client Secret (Đã lưu)' : 'OAuth 2.0 Client Secret'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
              <input
                type="password"
                value={xOAuth2AccessToken}
                onChange={(e) => setXOAuth2AccessToken(e.target.value)}
                placeholder={channels?.x.hasOAuth2 ? 'Access Token (Đã lưu)' : 'OAuth 2.0 Access Token'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
              <input
                type="password"
                value={xOAuth2RefreshToken}
                onChange={(e) => setXOAuth2RefreshToken(e.target.value)}
                placeholder={channels?.x.hasRefreshToken ? 'Refresh Token (Đã lưu)' : 'OAuth 2.0 Refresh Token'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
            </div>
            <p className="text-[11px] text-zinc-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <span>Đảm bảo OAuth 2.0 Access Token trên console.x.com đã bật quyền <strong className="text-zinc-300">tweet.write</strong> và <strong className="text-zinc-300">offline.access</strong>.</span>
            </p>
            <TestConnectionBar platform="X" configured={channels?.x.isConfigured} />
          </div>
        </div>

        {/* 4. TIKTOK */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <Clapperboard className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">TikTok (Content Posting API v2)</h3>
                <p className="text-xs text-zinc-400 truncate">Đẩy video .mp4 thẳng vào Inbox / Nháp trên App</p>
              </div>
            </div>
            <StatusBadge ok={channels?.tiktok.isConfigured} />
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Handle TikTok</label>
              <input
                type="text"
                value={ttHandle}
                onChange={(e) => setTtHandle(e.target.value)}
                placeholder="@leorankgg.vn"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                TikTok OAuth Access Token {channels?.tiktok.hasToken && <span className="text-emerald-400">(Đã lưu mã hóa)</span>}
              </label>
              <input
                type="password"
                value={ttToken}
                onChange={(e) => setTtToken(e.target.value)}
                placeholder={channels?.tiktok.hasToken ? 'Nhập token mới nếu muốn thay thế...' : 'Dán Access Token (scope video.upload)'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
            </div>
            <p className="text-[11px] text-zinc-500 flex items-start gap-1.5">
              <Info className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
              <span>Khi chưa qua App Audit của TikTok, API sẽ tự gửi video vào hộp thư Nháp (Draft) trên điện thoại để bạn bấm đăng 1 chạm.</span>
            </p>
            <TestConnectionBar platform="TIKTOK" configured={channels?.tiktok.isConfigured} />
          </div>
        </div>

        {/* 5. THREADS (META) */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center shrink-0">
                <AtSign className="w-4 h-4 text-purple-300" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">Threads (Meta Threads API v1.0)</h3>
                <p className="text-xs text-zinc-400 truncate">Tự động đăng Text, Ảnh và Video (.mp4) trực tiếp lên Threads</p>
              </div>
            </div>
            <StatusBadge ok={channels?.threads?.isConfigured} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Threads User ID</label>
              <input
                type="text"
                value={thUserId}
                onChange={(e) => setThUserId(e.target.value)}
                placeholder="VD: 25123456789012345"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">Username Threads</label>
              <input
                type="text"
                value={thUsername}
                onChange={(e) => setThUsername(e.target.value)}
                placeholder="@leorankgg.vn"
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-purple-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Threads Access Token {channels?.threads?.hasToken && <span className="text-emerald-400">(Đã lưu mã hóa)</span>}
              </label>
              <input
                type="password"
                value={thToken}
                onChange={(e) => setThToken(e.target.value)}
                placeholder={channels?.threads?.hasToken ? 'Nhập token mới nếu muốn thay thế...' : 'Dán Long-Lived Token (threads_content_publish)'}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-purple-500 outline-none"
              />
            </div>
          </div>

          <TestConnectionBar platform="THREADS" configured={channels?.threads?.isConfigured} />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={saving}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-sm shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          <span>Lưu Cấu Hình Kênh</span>
        </button>
      </div>
    </div>
  );
}

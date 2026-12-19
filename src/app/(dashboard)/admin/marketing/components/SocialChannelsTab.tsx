'use client';

import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Plus,
  Loader2,
  ShieldCheck,
  PlugZap,
  Trash2,
  RefreshCw,
  Layers,
  BookOpen,
  ChevronDown,
  ExternalLink,
  Search,
  X,
  CheckSquare,
  Square,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import ConfirmModal from '@/components/ui/confirm-modal';
import GameGroupPicker from './GameGroupPicker';
import SocialPlatformIcon from './SocialPlatformIcon';
import type { SocialAccountItem, SocialPlatform } from '../types';

interface Props {
  accounts: SocialAccountItem[];
  onAccountsChanged: () => Promise<void>;
}

const PLATFORM_OPTIONS: { id: SocialPlatform; label: string; badgeCls: string }[] = [
  { id: 'FACEBOOK', label: 'Facebook Page', badgeCls: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  { id: 'INSTAGRAM', label: 'Instagram Reels', badgeCls: 'bg-pink-500/15 text-pink-300 border-pink-500/30' },
  { id: 'THREADS', label: 'Threads', badgeCls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' },
  { id: 'X', label: 'X (Twitter)', badgeCls: 'bg-zinc-700/60 text-white border-zinc-600' },
  { id: 'TIKTOK', label: 'TikTok', badgeCls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  { id: 'YOUTUBE', label: 'YouTube', badgeCls: 'bg-red-500/15 text-red-300 border-red-500/30' },
];

export default function SocialChannelsTab({ accounts, onAccountsChanged }: Props) {
  // 1. Bulk sync Facebook Pages + linked IG
  const [fbUserToken, setFbUserToken] = useState('');
  const [fbSyncGroup, setFbSyncGroup] = useState('Chung');
  const [syncingFb, setSyncingFb] = useState(false);

  // 1b. TikTok 1-Click OAuth Connect
  const [ttClientKey, setTtClientKey] = useState('');
  const [ttClientSecret, setTtClientSecret] = useState('');
  const [ttConfigured, setTtConfigured] = useState(false);
  const [ttHasSecret, setTtHasSecret] = useState(false);
  const [ttRedirectUri, setTtRedirectUri] = useState('https://www.leorankgg.vn/admin/marketing');
  const [ttGroupTag, setTtGroupTag] = useState('Chung');
  const [savingTtConfig, setSavingTtConfig] = useState(false);
  const [editingTtConfig, setEditingTtConfig] = useState(false);

  // 1c. Threads 1-Click OAuth Connect
  const [thAppId, setThAppId] = useState('');
  const [thAppSecret, setThAppSecret] = useState('');
  const [thConfigured, setThConfigured] = useState(false);
  const [thHasSecret, setThHasSecret] = useState(false);
  const [thRedirectUri, setThRedirectUri] = useState('https://www.leorankgg.vn/admin/marketing');
  const [thGroupTag, setThGroupTag] = useState('Chung');
  const [savingThConfig, setSavingThConfig] = useState(false);
  const [editingThConfig, setEditingThConfig] = useState(false);

  // 1d. YouTube 1-Click OAuth Connect
  const [ytClientId, setYtClientId] = useState('');
  const [ytClientSecret, setYtClientSecret] = useState('');
  const [ytConfigured, setYtConfigured] = useState(false);
  const [ytHasSecret, setYtHasSecret] = useState(false);
  const [ytRedirectUri, setYtRedirectUri] = useState('https://www.leorankgg.vn/admin/marketing');
  const [ytGroupTag, setYtGroupTag] = useState('Chung');
  const [savingYtConfig, setSavingYtConfig] = useState(false);
  const [editingYtConfig, setEditingYtConfig] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [ttRes, thRes, ytRes] = await Promise.all([
          apiFetch('/admin/marketing/tiktok/oauth/config').catch(() => null),
          apiFetch('/admin/marketing/threads/oauth/config').catch(() => null),
          apiFetch('/admin/marketing/youtube/oauth/config').catch(() => null),
        ]);
        if (!active) return;
        if (ttRes) {
          setTtConfigured(Boolean(ttRes.configured));
          setTtHasSecret(Boolean(ttRes.hasSecret));
          if (ttRes.clientKey) setTtClientKey(ttRes.clientKey);
          if (ttRes.redirectUri) setTtRedirectUri(ttRes.redirectUri);
        }
        if (thRes) {
          setThConfigured(Boolean(thRes.configured));
          setThHasSecret(Boolean(thRes.hasSecret));
          if (thRes.appId) setThAppId(thRes.appId);
          if (thRes.redirectUri) setThRedirectUri(thRes.redirectUri);
        }
        if (ytRes) {
          setYtConfigured(Boolean(ytRes.configured));
          setYtHasSecret(Boolean(ytRes.hasSecret));
          if (ytRes.clientId) setYtClientId(ytRes.clientId);
          if (ytRes.redirectUri) setYtRedirectUri(ytRes.redirectUri);
        }
      } catch {
        // Ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveThreadsConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thAppId.trim()) {
      toast.error('Vui lòng nhập Threads App ID.');
      return;
    }
    if (!thAppSecret.trim() && !thHasSecret) {
      toast.error('Vui lòng nhập Threads App Secret.');
      return;
    }
    setSavingThConfig(true);
    try {
      const res = await apiFetch('/admin/marketing/threads/oauth/config', {
        method: 'PUT',
        body: JSON.stringify({
          appId: thAppId.trim(),
          appSecret: thAppSecret.trim() || undefined,
          redirectUri: thRedirectUri.trim() || undefined,
        }),
      });
      setThConfigured(Boolean(res?.configured));
      setThHasSecret(Boolean(res?.hasSecret));
      setThAppSecret('');
      setEditingThConfig(false);
      toast.success(res?.message || 'Đã lưu cấu hình Threads OAuth!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình Threads OAuth.');
    } finally {
      setSavingThConfig(false);
    }
  };

  const handleConnectThreadsOAuth = () => {
    if (!thConfigured || !thAppId.trim()) {
      toast.error('Vui lòng lưu Threads App ID & App Secret trước.');
      return;
    }
    const redirectUri =
      typeof window !== 'undefined'
        ? `${window.location.origin}/admin/marketing`
        : thRedirectUri;
    const state = `threads_oauth:${encodeURIComponent(thGroupTag || 'Chung')}`;
    const url =
      `https://threads.net/oauth/authorize` +
      `?client_id=${encodeURIComponent(thAppId.trim())}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&scope=${encodeURIComponent('threads_basic,threads_content_publish')}` +
      `&response_type=code` +
      `&state=${encodeURIComponent(state)}`;
    window.location.href = url;
  };

  const handleSaveYouTubeConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ytClientId.trim()) {
      toast.error('Vui lòng nhập Google OAuth Client ID cho YouTube.');
      return;
    }
    if (!ytClientSecret.trim() && !ytHasSecret) {
      toast.error('Vui lòng nhập Google OAuth Client Secret cho YouTube.');
      return;
    }
    setSavingYtConfig(true);
    try {
      const res = await apiFetch('/admin/marketing/youtube/oauth/config', {
        method: 'PUT',
        body: JSON.stringify({
          clientId: ytClientId.trim(),
          clientSecret: ytClientSecret.trim() || undefined,
          redirectUri: ytRedirectUri.trim() || undefined,
        }),
      });
      setYtConfigured(Boolean(res?.configured));
      setYtHasSecret(Boolean(res?.hasSecret));
      setYtClientSecret('');
      setEditingYtConfig(false);
      toast.success(res?.message || 'Đã lưu cấu hình YouTube OAuth!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình YouTube OAuth.');
    } finally {
      setSavingYtConfig(false);
    }
  };

  const handleConnectYouTubeOAuth = () => {
    if (!ytConfigured || !ytClientId.trim()) {
      toast.error('Vui lòng lưu Google Client ID & Client Secret cho YouTube trước.');
      return;
    }
    const redirectUri =
      typeof window !== 'undefined'
        ? `${window.location.origin}/admin/marketing`
        : ytRedirectUri;
    const state = `youtube_oauth:${encodeURIComponent(ytGroupTag || 'Chung')}`;
    const url =
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${encodeURIComponent(ytClientId.trim())}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly')}` +
      `&access_type=offline` +
      `&prompt=consent` +
      `&state=${encodeURIComponent(state)}`;
    window.location.href = url;
  };

  const handleSaveTikTokConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttClientKey.trim()) {
      toast.error('Vui lòng nhập TikTok Client Key.');
      return;
    }
    if (!ttClientSecret.trim() && !ttHasSecret) {
      toast.error('Vui lòng nhập TikTok Client Secret.');
      return;
    }
    setSavingTtConfig(true);
    try {
      const res = await apiFetch('/admin/marketing/tiktok/oauth/config', {
        method: 'PUT',
        body: JSON.stringify({
          clientKey: ttClientKey.trim(),
          clientSecret: ttClientSecret.trim() || undefined,
          redirectUri: ttRedirectUri.trim() || undefined,
        }),
      });
      setTtConfigured(Boolean(res?.configured));
      setTtHasSecret(Boolean(res?.hasSecret));
      setTtClientSecret('');
      setEditingTtConfig(false);
      toast.success(res?.message || 'Đã lưu cấu hình TikTok OAuth!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình TikTok OAuth.');
    } finally {
      setSavingTtConfig(false);
    }
  };

  const handleConnectTikTokOAuth = () => {
    if (!ttConfigured || !ttClientKey.trim()) {
      toast.error('Vui lòng lưu TikTok Client Key & Client Secret trước.');
      return;
    }
    const redirectUri =
      typeof window !== 'undefined'
        ? `${window.location.origin}/admin/marketing`
        : ttRedirectUri;
    const state = `tiktok_oauth:${encodeURIComponent(ttGroupTag || 'Chung')}`;
    const url =
      `https://www.tiktok.com/v2/auth/authorize/` +
      `?client_key=${encodeURIComponent(ttClientKey.trim())}` +
      `&scope=${encodeURIComponent('user.info.basic,user.info.profile,video.upload')}` +
      `&response_type=code` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&state=${encodeURIComponent(state)}`;
    window.location.href = url;
  };

  // 2. Add single account form
  const [platform, setPlatform] = useState<SocialPlatform>('X');
  const [label, setLabel] = useState('');
  const [handle, setHandle] = useState('');
  const [externalId, setExternalId] = useState('');
  const [groupTag, setGroupTag] = useState('Chung');
  const [accessToken, setAccessToken] = useState('');
  const [xClientId, setXClientId] = useState('');
  const [xClientSecret, setXClientSecret] = useState('');
  const [xRefreshToken, setXRefreshToken] = useState('');
  const [adding, setAdding] = useState(false);

  // 3. List actions
  const [showGuide, setShowGuide] = useState(false);
  const [filterPlatform, setFilterPlatform] = useState<string>('ALL');
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testingAll, setTestingAll] = useState(false);
  const [testAllProgress, setTestAllProgress] = useState<{ done: number; total: number } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SocialAccountItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleSyncFacebook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbUserToken.trim()) {
      toast.error('Vui lòng dán Facebook User Access Token.');
      return;
    }
    setSyncingFb(true);
    try {
      const res = await apiFetch('/admin/marketing/accounts/sync-facebook', {
        method: 'POST',
        body: JSON.stringify({
          userAccessToken: fbUserToken.trim(),
          groupTag: fbSyncGroup,
        }),
      });
      toast.success(res?.message || 'Đã đồng bộ toàn bộ Fanpage Facebook!');
      setFbUserToken('');
      await onAccountsChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể kéo danh sách Fanpage từ Facebook.');
    } finally {
      setSyncingFb(false);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim()) {
      toast.error('Vui lòng nhập tên gợi nhớ cho tài khoản / Fanpage.');
      return;
    }
    setAdding(true);
    try {
      const payload: Record<string, any> = {
        platform,
        label: label.trim(),
        handle: handle.trim(),
        externalId: externalId.trim(),
        groupTag,
        accessToken: accessToken.trim(),
      };
      if (platform === 'X') {
        payload.clientId = xClientId.trim();
        payload.clientSecret = xClientSecret.trim();
        payload.oauth2AccessToken = accessToken.trim();
        payload.oauth2RefreshToken = xRefreshToken.trim();
      }
      await apiFetch('/admin/marketing/accounts', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      toast.success(`Đã thêm tài khoản "${label.trim()}" & mã hóa AES-256!`);
      setLabel('');
      setHandle('');
      setExternalId('');
      setAccessToken('');
      setXClientId('');
      setXClientSecret('');
      setXRefreshToken('');
      await onAccountsChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể thêm tài khoản.');
    } finally {
      setAdding(false);
    }
  };

  const handleTestAccount = async (id: string) => {
    setTestingId(id);
    try {
      const res = await apiFetch(`/admin/marketing/accounts/${id}/test`, {
        method: 'POST',
      });
      if (res?.ok) toast.success(res.message || 'Kết nối thành công!');
      else toast.error(res?.message || 'Kiểm tra kết nối thất bại.');
      await onAccountsChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi kiểm tra kết nối.');
    } finally {
      setTestingId(null);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const renderHighlight = (text: string | undefined | null, query: string) => {
    const str = String(text || '');
    const q = query.trim();
    if (!q || !str) return str;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = str.split(new RegExp(`(${escaped})`, 'gi'));
    return parts.map((part, idx) =>
      part.toLowerCase() === q.toLowerCase() ? (
        <mark
          key={idx}
          className="bg-amber-400/30 text-amber-200 rounded px-0.5 font-bold"
        >
          {part}
        </mark>
      ) : (
        <span key={idx}>{part}</span>
      ),
    );
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/admin/marketing/accounts/${deleteTarget._id}`, {
        method: 'DELETE',
      });
      toast.success(`Đã xóa tài khoản "${deleteTarget.label}".`);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget._id));
      setDeleteTarget(null);
      await onAccountsChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa tài khoản.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    let okCount = 0;
    let failCount = 0;
    try {
      const results = await Promise.allSettled(
        selectedIds.map((id) =>
          apiFetch(`/admin/marketing/accounts/${id}`, { method: 'DELETE' }),
        ),
      );
      results.forEach((r) => {
        if (r.status === 'fulfilled') okCount += 1;
        else failCount += 1;
      });
      if (okCount > 0) {
        toast.success(`Đã xóa thành công ${okCount} tài khoản.`);
      }
      if (failCount > 0) {
        toast.error(`Có ${failCount} tài khoản xóa thất bại.`);
      }
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      await onAccountsChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Lỗi khi xóa hàng loạt tài khoản.');
    } finally {
      setBulkDeleting(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const platformAccounts =
    filterPlatform === 'ALL'
      ? accounts
      : accounts.filter((a) => a.platform === filterPlatform);

  const visibleAccounts = normalizedQuery
    ? platformAccounts.filter((a) => {
        const label = (a.label || '').toLowerCase();
        const handle = (a.handle || '').toLowerCase();
        const extId = (a.externalId || '').toLowerCase();
        return (
          label.includes(normalizedQuery) ||
          handle.includes(normalizedQuery) ||
          extId.includes(normalizedQuery)
        );
      })
    : platformAccounts;

  const allVisibleSelected =
    visibleAccounts.length > 0 &&
    visibleAccounts.every((a) => selectedIds.includes(a._id));

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(visibleAccounts.map((a) => a._id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedIds((prev) => {
        const merged = new Set([...prev, ...visibleAccounts.map((a) => a._id)]);
        return Array.from(merged);
      });
    }
  };

  const handleTestAllVisible = async () => {
    if (visibleAccounts.length === 0 || testingAll) return;
    setTestingAll(true);
    setTestAllProgress({ done: 0, total: visibleAccounts.length });
    let okCount = 0;
    let failCount = 0;
    try {
      for (let i = 0; i < visibleAccounts.length; i += 1) {
        const acc = visibleAccounts[i];
        setTestingId(acc._id);
        try {
          const res = await apiFetch(`/admin/marketing/accounts/${acc._id}/test`, {
            method: 'POST',
          });
          if (res?.ok) okCount += 1;
          else failCount += 1;
        } catch {
          failCount += 1;
        }
        setTestAllProgress({ done: i + 1, total: visibleAccounts.length });
      }
      await onAccountsChanged();
      if (failCount === 0) {
        toast.success(`Tất cả ${okCount}/${visibleAccounts.length} kênh đều kết nối tốt!`);
      } else {
        toast.warning(`Hoàn tất: ${okCount} kênh OK, ${failCount} kênh gặp lỗi.`);
      }
    } finally {
      setTestingId(null);
      setTestingAll(false);
      setTestAllProgress(null);
    }
  };

  const renderPlatformIcon = (p: SocialPlatform) => (
    <SocialPlatformIcon platform={p} className="w-5 h-5" />
  );

  return (
    <div className="space-y-5">
      {/* Security Info */}
      <div className="rounded-2xl border border-cyan-500/25 bg-cyan-950/20 p-3.5 sm:p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
          <p className="font-bold text-white mb-0.5">Quản lý Đa Tài Khoản (Multi-Account) — Mã hóa AES-256</p>
          <p className="text-zinc-400">
            Bạn có thể thêm không giới hạn số lượng Fanpage Facebook, tài khoản TikTok, X, Threads và Instagram. Riêng Facebook hỗ trợ dán 1 User Token để tự động kéo toàn bộ Fanpage + Instagram gắn kèm chỉ bằng 1 chạm.
          </p>
        </div>
      </div>

      {/* Collapsible Step-by-Step Guide (Issue 7) */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer hover:bg-zinc-900/90 transition"
        >
          <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-white min-w-0">
            <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
            <span className="truncate">Hướng dẫn lấy ID, Token &amp; Secret cho 5 nền tảng (Facebook, IG, Threads, X, TikTok)</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform ${showGuide ? 'rotate-180 text-white' : ''}`}
          />
        </button>

        {showGuide && (
          <div className="px-4 pb-4 pt-1 border-t border-zinc-800/80 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-zinc-300 leading-relaxed">
            <div className="rounded-xl bg-zinc-950 border border-zinc-800/90 p-3 space-y-1.5">
              <p className="font-extrabold text-blue-300 flex items-center justify-between gap-2">
                <span>1. Facebook Page + Instagram Business (Khuyên dùng)</span>
                <a
                  href="https://developers.facebook.com/tools/explorer/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline whitespace-nowrap"
                >
                  Graph Explorer <ExternalLink className="w-3 h-3" />
                </a>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-zinc-400">
                <li>
                  Mở <strong>Graph API Explorer</strong> → chọn App Meta → tick quyền{' '}
                  <code className="text-zinc-200">pages_show_list</code>,{' '}
                  <code className="text-zinc-200">pages_manage_posts</code>,{' '}
                  <code className="text-zinc-200">pages_read_engagement</code> (thêm{' '}
                  <code className="text-zinc-200">instagram_basic</code>,{' '}
                  <code className="text-zinc-200">instagram_content_publish</code> nếu liên kết IG).
                </li>
                <li>
                  Bấm <strong>Generate Access Token</strong> → dán vào{' '}
                  <a
                    href="https://developers.facebook.com/tools/debug/accesstoken/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 underline"
                  >
                    Access Token Debugger
                  </a>{' '}
                  → bấm <strong>Extend Access Token</strong> (hạn 60 ngày).
                </li>
                <li>
                  Dán vào khung <strong>Kéo Hàng Loạt Fanpage</strong> bên dưới → bấm <strong>Đồng Bộ</strong>. Hệ thống tự lấy <strong>Facebook Page ID</strong>, Page Token và <strong>Instagram Business Account ID</strong> gắn kèm, không cần tự tìm thủ công.
                </li>
              </ol>
            </div>

            <div className="rounded-xl bg-zinc-950 border border-zinc-800/90 p-3 space-y-1.5">
              <p className="font-extrabold text-white flex items-center justify-between gap-2">
                <span>2. X (Twitter) — OAuth 2.0</span>
                <a
                  href="https://console.x.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline whitespace-nowrap"
                >
                  X Console <ExternalLink className="w-3 h-3" />
                </a>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-zinc-400">
                <li>
                  Trong <strong>User authentication settings</strong> bật OAuth 2.0 (Web App), Redirect URI:{' '}
                  <code className="text-zinc-200">https://www.leorankgg.vn</code>.
                </li>
                <li>
                  Sang tab <strong>Keys &amp; Tokens → OAuth 2.0 keys</strong> copy <strong>Client ID</strong>,{' '}
                  <strong>Client Secret</strong>.
                </li>
                <li>
                  Tạo Token với đủ scope <code className="text-zinc-200">tweet.read</code>,{' '}
                  <code className="text-zinc-200">tweet.write</code>,{' '}
                  <code className="text-zinc-200">users.read</code>,{' '}
                  <code className="text-zinc-200">offline.access</code> để lấy <strong>Access Token</strong> và{' '}
                  <strong>Refresh Token</strong> (tự gia hạn vĩnh viễn).
                </li>
              </ol>
            </div>

            <div className="rounded-xl bg-zinc-950 border border-zinc-800/90 p-3 space-y-1.5">
              <p className="font-extrabold text-purple-300 flex items-center justify-between gap-2">
                <span>3. Threads (Meta)</span>
                <a
                  href="https://developers.facebook.com/apps/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline whitespace-nowrap"
                >
                  Meta Apps <ExternalLink className="w-3 h-3" />
                </a>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-zinc-400">
                <li>
                  Tạo App Meta chọn loại <strong>Access the Threads API</strong>, thêm nick vào{' '}
                  <em>App Roles → Threads Testers</em> rồi mở app Threads bấm <strong>Accept</strong>.
                </li>
                <li>
                  Vào mục <strong>Use cases → Customize → Settings</strong> lấy <strong>User Token Generator</strong> (quyền{' '}
                  <code className="text-zinc-200">threads_basic</code>,{' '}
                  <code className="text-zinc-200">threads_content_publish</code>).
                </li>
                <li>
                  Lấy <strong>Threads User ID</strong> bằng cách gọi{' '}
                  <code className="text-zinc-200">graph.threads.net/v1.0/me?fields=id,username</code> với token vừa tạo.
                </li>
              </ol>
            </div>

            <div className="rounded-xl bg-zinc-950 border border-zinc-800/90 p-3 space-y-1.5">
              <p className="font-extrabold text-cyan-300 flex items-center justify-between gap-2">
                <span>4. TikTok (Content Posting API)</span>
                <a
                  href="https://developers.tiktok.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline whitespace-nowrap"
                >
                  TikTok Developers <ExternalLink className="w-3 h-3" />
                </a>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-zinc-400">
                <li>
                  Tạo App → thêm sản phẩm <strong>Content Posting API</strong> &amp; <strong>Login Kit</strong> (quyền{' '}
                  <code className="text-zinc-200">video.upload</code>, <code className="text-zinc-200">user.info.basic</code>).
                </li>
                <li>
                  Ở chế độ Sandbox, thêm tài khoản TikTok của bạn vào <em>Sandbox Target Users</em> và ủy quyền OAuth.
                </li>
                <li>
                  Kết quả trả về gồm <code className="text-zinc-200">open_id</code> (điền vào ô{' '}
                  <strong>TikTok Open ID</strong>) và <code className="text-zinc-200">access_token</code> (dán vào{' '}
                  <strong>Access Token</strong>).
                </li>
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* Top Row: Bulk Facebook Sync + Add Account Form */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-stretch min-w-0">
        {/* 1-Click Facebook Pages + IG Bulk Sync */}
        <form
          onSubmit={handleSyncFacebook}
          autoComplete="off"
          className="xl:col-span-5 min-w-0 h-full flex flex-col justify-between rounded-2xl border border-blue-500/30 bg-blue-950/15 p-3.5 sm:p-5 gap-4"
        >
          <div className="space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center shrink-0">
                <Layers className="w-4 h-4 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Kéo Hàng Loạt Fanpage Từ 1 Tài Khoản Facebook
                </h3>
                <p className="text-xs text-zinc-400">
                  Tự lấy toàn bộ Fanpage + tài khoản Instagram Business liên kết
                </p>
              </div>
            </div>

            <div>
              <label htmlFor="fb-bulk-user-token" className="block text-xs font-semibold text-zinc-400 mb-1">
                Facebook User Access Token (60 ngày)
              </label>
              <input
                id="fb-bulk-user-token"
                name="fbBulkUserToken"
                type="password"
                autoComplete="new-password"
                data-lpignore="true"
                value={fbUserToken}
                onChange={(e) => setFbUserToken(e.target.value)}
                placeholder="Dán User Token có quyền pages_show_list, pages_manage_posts..."
                className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-zinc-400 mb-1.5">
                Phân loại kênh theo game <span className="text-zinc-500 font-normal">(đọc động toàn bộ game trên hệ thống)</span>
              </span>
              <GameGroupPicker
                id="fb-bulk-group-tag"
                value={fbSyncGroup}
                onChange={(val) => setFbSyncGroup(val)}
                accent="blue"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={syncingFb}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer"
          >
            {syncingFb ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            <span>{syncingFb ? 'Đang đồng bộ...' : 'Đồng Bộ Toàn Bộ Fanpage & Instagram'}</span>
          </button>
        </form>

        {/* Add Any Single Account (TikTok #1, TikTok #2, X #1, X #2, Threads, FB, IG) */}
        <form
          onSubmit={handleAddAccount}
          autoComplete="off"
          className="xl:col-span-7 min-w-0 h-full flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-5 gap-4"
        >
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Thêm Tài Khoản Mạng Xã Hội Mới</span>
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {PLATFORM_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlatform(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer whitespace-nowrap ${
                      platform === opt.id
                        ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="min-w-0">
                <label htmlFor="social-acc-label" className="block text-xs font-semibold text-zinc-400 mb-1">
                  Tên gợi nhớ *
                </label>
                <input
                  id="social-acc-label"
                  name="socialAccountLabel"
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="VD: TikTok LeoRank LOL"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="social-acc-handle" className="block text-xs font-semibold text-zinc-400 mb-1">
                  Handle / @username
                </label>
                <input
                  id="social-acc-handle"
                  name="socialAccountHandle"
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="VD: @leorankgg.vn"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-zinc-400 mb-1.5">
                Phân loại kênh theo game <span className="text-zinc-500 font-normal">(đọc động toàn bộ game, tránh đăng nhầm game)</span>
              </span>
              <GameGroupPicker
                id="social-acc-group-tag"
                value={groupTag}
                onChange={(val) => setGroupTag(val)}
                accent="cyan"
              />
            </div>

            {platform === 'X' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  id="social-x-client-id"
                  name="socialXClientId"
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  value={xClientId}
                  onChange={(e) => setXClientId(e.target.value)}
                  placeholder="OAuth 2.0 Client ID"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
                <input
                  id="social-x-client-secret"
                  name="socialXClientSecret"
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={xClientSecret}
                  onChange={(e) => setXClientSecret(e.target.value)}
                  placeholder="OAuth 2.0 Client Secret"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
                <input
                  id="social-x-access-token"
                  name="socialXAccessToken"
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="OAuth 2.0 Access Token *"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
                <input
                  id="social-x-refresh-token"
                  name="socialXRefreshToken"
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={xRefreshToken}
                  onChange={(e) => setXRefreshToken(e.target.value)}
                  placeholder="OAuth 2.0 Refresh Token"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  id="social-external-id"
                  name="socialExternalId"
                  type="text"
                  autoComplete="off"
                  data-lpignore="true"
                  value={externalId}
                  onChange={(e) => setExternalId(e.target.value)}
                  placeholder={
                    platform === 'FACEBOOK'
                      ? 'Facebook Page ID *'
                      : platform === 'INSTAGRAM'
                      ? 'Instagram Business Account ID *'
                      : platform === 'THREADS'
                      ? 'Threads User ID *'
                      : 'TikTok Open ID (tùy chọn)'
                  }
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
                <input
                  id="social-access-token"
                  name="socialAccessToken"
                  type="password"
                  autoComplete="new-password"
                  data-lpignore="true"
                  value={accessToken}
                  onChange={(e) => setAccessToken(e.target.value)}
                  placeholder="Access Token *"
                  className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={adding}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Thêm Tài Khoản Vào Hệ Thống</span>
          </button>
        </form>
      </div>

      {/* 1-Click TikTok OAuth Connect (Multi-Account + Auto-Refresh Token) */}
      <div className="rounded-2xl border border-cyan-500/30 bg-cyan-950/15 p-3.5 sm:p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-cyan-500/30 flex items-center justify-center shrink-0">
              <SocialPlatformIcon platform="TIKTOK" className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Kết Nối Nhanh Tài Khoản TikTok (1 Chạm OAuth)
              </h3>
              <p className="text-xs text-zinc-400">
                Tự lấy Open ID + Access Token + Refresh Token (365 ngày) cho từng nick trong Sandbox Target Users — không cần chạy lệnh thủ công
              </p>
            </div>
          </div>

          {ttConfigured && !editingTtConfig && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Đã lưu App Key ({ttClientKey.slice(0, 6)}•••)</span>
              </span>
              <button
                type="button"
                onClick={() => setEditingTtConfig(true)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300 cursor-pointer whitespace-nowrap"
              >
                Đổi Key
              </button>
            </div>
          )}
        </div>

        {(!ttConfigured || editingTtConfig) && (
          <form
            onSubmit={handleSaveTikTokConfig}
            autoComplete="off"
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-xl bg-zinc-950/80 border border-zinc-800 p-3.5"
          >
            <div className="md:col-span-4 min-w-0">
              <label htmlFor="tt-oauth-client-key" className="block text-xs font-semibold text-zinc-400 mb-1">
                TikTok Client Key *
              </label>
              <input
                id="tt-oauth-client-key"
                type="text"
                value={ttClientKey}
                onChange={(e) => setTtClientKey(e.target.value)}
                placeholder="VD: sbaw6klwhy962de4tm"
                className="w-full min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
            </div>

            <div className="md:col-span-5 min-w-0">
              <label htmlFor="tt-oauth-client-secret" className="block text-xs font-semibold text-zinc-400 mb-1">
                TikTok Client Secret {ttHasSecret ? '(để trống nếu giữ nguyên)' : '*'}
              </label>
              <input
                id="tt-oauth-client-secret"
                type="password"
                autoComplete="new-password"
                data-lpignore="true"
                value={ttClientSecret}
                onChange={(e) => setTtClientSecret(e.target.value)}
                placeholder={ttHasSecret ? '•••••••••••• (đã mã hóa AES-256)' : 'Dán Client Secret từ TikTok Developers'}
                className="w-full min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-cyan-500 outline-none"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                disabled={savingTtConfig}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {savingTtConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Lưu App Key</span>
              </button>
              {editingTtConfig && (
                <button
                  type="button"
                  onClick={() => setEditingTtConfig(false)}
                  className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Phân loại nhóm game cho tài khoản TikTok sắp kết nối
            </span>
            <GameGroupPicker value={ttGroupTag} onChange={setTtGroupTag} />
          </div>
          <button
            type="button"
            onClick={handleConnectTikTokOAuth}
            disabled={!ttConfigured}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-500 hover:from-cyan-500 hover:to-teal-400 text-white font-bold text-xs sm:text-sm transition disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <SocialPlatformIcon platform="TIKTOK" className="w-4 h-4 !text-white" />
            <span>Kết Nối Tài Khoản TikTok (1 Chạm)</span>
          </button>
        </div>
      </div>

      {/* 1-Click Threads OAuth Connect (Auto 60-day Long-Lived + Auto-Refresh) */}
      <div className="rounded-2xl border border-purple-500/30 bg-purple-950/15 p-3.5 sm:p-5 space-y-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-purple-500/30 flex items-center justify-center shrink-0">
              <SocialPlatformIcon platform="THREADS" className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Kết Nối Nhanh Tài Khoản Threads (1 Chạm OAuth)
              </h3>
              <p className="text-xs text-zinc-400">
                Tự đổi sang Long-Lived Token 60 ngày + tự lấy Threads User ID &amp; @username + tự động gia hạn mỗi 7 ngày
              </p>
            </div>
          </div>

          {thConfigured && !editingThConfig && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Đã lưu Threads App ({thAppId.slice(0, 6)}•••)</span>
              </span>
              <button
                type="button"
                onClick={() => setEditingThConfig(true)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300 cursor-pointer whitespace-nowrap"
              >
                Đổi Key
              </button>
            </div>
          )}
        </div>

        {(!thConfigured || editingThConfig) && (
          <form
            onSubmit={handleSaveThreadsConfig}
            autoComplete="off"
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-xl bg-zinc-950/80 border border-zinc-800 p-3.5"
          >
            <div className="md:col-span-4 min-w-0">
              <label htmlFor="th-oauth-app-id" className="block text-xs font-semibold text-zinc-400 mb-1">
                Threads App ID *
              </label>
              <input
                id="th-oauth-app-id"
                type="text"
                value={thAppId}
                onChange={(e) => setThAppId(e.target.value)}
                placeholder="VD: 2909116912797756"
                className="w-full min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-purple-500 outline-none"
              />
            </div>

            <div className="md:col-span-5 min-w-0">
              <label htmlFor="th-oauth-app-secret" className="block text-xs font-semibold text-zinc-400 mb-1">
                Threads App Secret {thHasSecret ? '(để trống nếu giữ nguyên)' : '*'}
              </label>
              <input
                id="th-oauth-app-secret"
                type="password"
                autoComplete="new-password"
                data-lpignore="true"
                value={thAppSecret}
                onChange={(e) => setThAppSecret(e.target.value)}
                placeholder={thHasSecret ? '•••••••••••• (đã mã hóa AES-256)' : 'Bấm Show cạnh Threads app secret trên Meta'}
                className="w-full min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-purple-500 outline-none"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                disabled={savingThConfig}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {savingThConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Lưu App Key</span>
              </button>
              {editingThConfig && (
                <button
                  type="button"
                  onClick={() => setEditingThConfig(false)}
                  className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Phân loại nhóm game cho tài khoản Threads sắp kết nối
            </span>
            <GameGroupPicker value={thGroupTag} onChange={setThGroupTag} />
          </div>
          <button
            type="button"
            onClick={handleConnectThreadsOAuth}
            disabled={!thConfigured}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-fuchsia-500 hover:from-purple-500 hover:to-fuchsia-400 text-white font-bold text-xs sm:text-sm transition disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <SocialPlatformIcon platform="THREADS" className="w-4 h-4 !text-white" />
            <span>Kết Nối Tài Khoản Threads (1 Chạm)</span>
          </button>
        </div>
      </div>

      {/* 1d. YouTube 1-Click OAuth Connect */}
      <div className="rounded-2xl bg-gradient-to-br from-red-950/30 via-zinc-900/90 to-zinc-900/90 border border-red-500/25 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-red-500/30 flex items-center justify-center shrink-0">
              <SocialPlatformIcon platform="YOUTUBE" className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white">
                Kết Nối Nhanh Kênh YouTube (1 Chạm Google OAuth)
              </h3>
              <p className="text-xs text-zinc-400">
                Đăng Video &amp; YouTube Shorts tự động qua YouTube Data API v3 + tự gia hạn Refresh Token
              </p>
            </div>
          </div>

          {ytConfigured && !editingYtConfig && (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Đã lưu Google Client ({ytClientId.slice(0, 10)}•••)</span>
              </span>
              <button
                type="button"
                onClick={() => setEditingYtConfig(true)}
                className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300 cursor-pointer whitespace-nowrap"
              >
                Đổi Key
              </button>
            </div>
          )}
        </div>

        {(!ytConfigured || editingYtConfig) && (
          <form
            onSubmit={handleSaveYouTubeConfig}
            autoComplete="off"
            className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end rounded-xl bg-zinc-950/80 border border-zinc-800 p-3.5"
          >
            <div className="md:col-span-4 min-w-0">
              <label htmlFor="yt-oauth-client-id" className="block text-xs font-semibold text-zinc-400 mb-1">
                Google OAuth Client ID *
              </label>
              <input
                id="yt-oauth-client-id"
                type="text"
                value={ytClientId}
                onChange={(e) => setYtClientId(e.target.value)}
                placeholder="VD: 123456-abc.apps.googleusercontent.com"
                className="w-full min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-red-500 outline-none"
              />
            </div>

            <div className="md:col-span-5 min-w-0">
              <label htmlFor="yt-oauth-client-secret" className="block text-xs font-semibold text-zinc-400 mb-1">
                Google OAuth Client Secret {ytHasSecret ? '(để trống nếu giữ nguyên)' : '*'}
              </label>
              <input
                id="yt-oauth-client-secret"
                type="password"
                autoComplete="new-password"
                data-lpignore="true"
                value={ytClientSecret}
                onChange={(e) => setYtClientSecret(e.target.value)}
                placeholder={ytHasSecret ? '•••••••••••• (đã mã hóa AES-256)' : 'Nhập Client Secret từ Google Cloud Console'}
                className="w-full min-w-0 rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-base sm:text-sm text-white placeholder-zinc-600 focus:border-red-500 outline-none"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2">
              <button
                type="submit"
                disabled={savingYtConfig}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs sm:text-sm transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {savingYtConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                <span>Lưu Key</span>
              </button>
              {editingYtConfig && (
                <button
                  type="button"
                  onClick={() => setEditingYtConfig(false)}
                  className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold cursor-pointer"
                >
                  Hủy
                </button>
              )}
            </div>
          </form>
        )}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <span className="block text-xs font-semibold text-zinc-400 mb-1.5">
              Phân loại nhóm game cho kênh YouTube sắp kết nối
            </span>
            <GameGroupPicker value={ytGroupTag} onChange={setYtGroupTag} />
          </div>
          <button
            type="button"
            onClick={handleConnectYouTubeOAuth}
            disabled={!ytConfigured}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-500 hover:from-red-500 hover:to-rose-400 text-white font-bold text-xs sm:text-sm transition disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
          >
            <SocialPlatformIcon platform="YOUTUBE" className="w-4 h-4 !text-white" />
            <span>Kết Nối Kênh YouTube (1 Chạm)</span>
          </button>
        </div>
      </div>

      {/* Connected Multi-Account List */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-sm sm:text-base font-bold text-white">
              Danh Sách Tài Khoản &amp; Fanpage Đã Kết Nối ({accounts.length})
            </h3>
            {visibleAccounts.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleTestAllVisible}
                  disabled={testingAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/35 text-cyan-300 text-xs font-bold transition disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {testingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <PlugZap className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {testingAll && testAllProgress
                      ? `Đang kiểm tra ${testAllProgress.done}/${testAllProgress.total}...`
                      : `Kiểm tra tất cả (${visibleAccounts.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={toggleSelectAllVisible}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    allVisibleSelected
                      ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-200'
                      : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
                  }`}
                >
                  {allVisibleSelected ? (
                    <CheckSquare className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  ) : (
                    <Square className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  )}
                  <span>
                    {allVisibleSelected
                      ? 'Bỏ chọn tất cả'
                      : `Chọn tất cả (${visibleAccounts.length})`}
                  </span>
                </button>
              </>
            )}

            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkDeleteOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Xóa đã chọn ({selectedIds.length})</span>
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterPlatform('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                filterPlatform === 'ALL'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-zinc-900 text-zinc-400 border-zinc-800'
              }`}
            >
              Tất cả ({accounts.length})
            </button>
            {PLATFORM_OPTIONS.map((opt) => {
              const cnt = accounts.filter((a) => a.platform === opt.id).length;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterPlatform(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 cursor-pointer ${
                    filterPlatform === opt.id
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800'
                  }`}
                >
                  <SocialPlatformIcon platform={opt.id} className="w-3.5 h-3.5" />
                  <span>{opt.id} ({cnt})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search Bar with Highlighted Suggestion Dropdown */}
        {accounts.length > 0 && (
          <div className="relative">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                placeholder="Tìm nhanh theo tên Fanpage, kênh hoặc @username..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-zinc-900/90 border border-zinc-800 focus:border-amber-400/50 focus:outline-none text-base sm:text-xs text-white placeholder:text-zinc-500 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute right-2.5 p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchFocused && normalizedQuery.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1.5 z-30 rounded-xl border border-zinc-700/80 bg-zinc-950/95 backdrop-blur-xl shadow-2xl overflow-hidden max-h-72 overflow-y-auto">
                {visibleAccounts.length === 0 ? (
                  <div className="px-4 py-3 text-xs text-zinc-400">
                    Không tìm thấy tài khoản nào khớp với &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  <div className="divide-y divide-zinc-800/70">
                    {visibleAccounts.slice(0, 8).map((acc) => {
                      const isSelected = selectedIds.includes(acc._id);
                      return (
                        <button
                          key={acc._id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setSearchQuery(acc.label || acc.handle || '');
                            setSearchFocused(false);
                          }}
                          className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-zinc-900/90 transition text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
                              <SocialPlatformIcon platform={acc.platform} className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">
                                {renderHighlight(acc.label, searchQuery)}
                              </div>
                              <div className="text-[11px] text-zinc-400 truncate">
                                {acc.handle
                                  ? renderHighlight(acc.handle, searchQuery)
                                  : acc.externalId
                                  ? `ID: ${acc.externalId}`
                                  : acc.platform}
                              </div>
                            </div>
                          </div>
                          {isSelected && (
                            <span className="text-[10px] font-bold text-cyan-300 bg-cyan-500/15 border border-cyan-500/30 px-2 py-0.5 rounded-md shrink-0">
                              Đã chọn
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {visibleAccounts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 p-10 text-center">
            <p className="text-sm font-bold text-white mb-1">
              {normalizedQuery
                ? `Không tìm thấy tài khoản nào khớp "${searchQuery}"`
                : 'Chưa có tài khoản nào được thêm'}
            </p>
            <p className="text-xs text-zinc-500">
              {normalizedQuery
                ? 'Thử đổi từ khóa hoặc chọn lại bộ lọc nền tảng "Tất cả".'
                : 'Dùng khung Đồng bộ Fanpage Facebook hoặc Form Thêm Tài Khoản phía trên để kết nối nhiều Fanpage, TikTok, X, Threads, Instagram.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {visibleAccounts.map((acc) => {
              const pMeta = PLATFORM_OPTIONS.find((p) => p.id === acc.platform);
              const isTesting = testingId === acc._id;
              const isSelected = selectedIds.includes(acc._id);
              return (
                <div
                  key={acc._id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition ${
                    isSelected
                      ? 'border-cyan-500/55 bg-cyan-950/15 shadow-[0_0_20px_rgba(6,182,212,0.12)]'
                      : 'border-zinc-800 bg-zinc-900/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleSelectId(acc._id)}
                        aria-label={isSelected ? 'Bỏ chọn tài khoản' : 'Chọn tài khoản'}
                        className="p-0.5 rounded text-zinc-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-cyan-400" />
                        ) : (
                          <Square className="w-4 h-4 text-zinc-600 hover:text-zinc-400" />
                        )}
                      </button>
                      <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shrink-0">
                        {renderPlatformIcon(acc.platform)}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-white truncate">
                          {renderHighlight(acc.label, searchQuery)}
                        </h4>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
                              pMeta?.badgeCls || 'bg-zinc-800 text-zinc-300 border-zinc-700'
                            }`}
                          >
                            {acc.platform}
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-zinc-800 text-zinc-300 whitespace-nowrap">
                            {acc.groupTag || 'Chung'}
                          </span>
                          {acc.handle && (
                            <span className="text-[11px] text-zinc-400 truncate">
                              {renderHighlight(acc.handle, searchQuery)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(acc)}
                      aria-label="Xóa tài khoản"
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-400 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {acc.lastTestMessage && (
                    <div
                      className={`rounded-xl px-2.5 py-2 text-[11px] border flex items-start gap-1.5 ${
                        acc.lastTestOk
                          ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
                          : 'bg-rose-500/10 border-rose-500/25 text-rose-300'
                      }`}
                    >
                      {acc.lastTestOk ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span className="break-words">{acc.lastTestMessage}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/80">
                    <span className="text-[11px] text-zinc-500 truncate">
                      {acc.externalId ? `ID: ${acc.externalId}` : 'AES-256 Encrypted'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleTestAccount(acc._id)}
                      disabled={isTesting}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-cyan-300 transition disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {isTesting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <PlugZap className="w-3.5 h-3.5" />
                      )}
                      <span>{isTesting ? 'Đang test...' : 'Kiểm tra kết nối'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Xóa tài khoản mạng xã hội?"
        description={`Bạn có chắc muốn gỡ "${deleteTarget?.label || ''}" (${deleteTarget?.platform || ''}) khỏi danh sách tự động đăng bài?`}
        confirmText="Xóa tài khoản"
        variant="danger"
        isLoading={deleting}
      />

      <ConfirmModal
        isOpen={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={handleBulkDelete}
        title={`Xóa ${selectedIds.length} tài khoản đã chọn?`}
        description={`Bạn có chắc muốn gỡ hàng loạt ${selectedIds.length} tài khoản / Fanpage đã chọn khỏi danh sách tự động đăng bài? Hành động này không thể hoàn tác.`}
        confirmText={`Xóa ${selectedIds.length} tài khoản`}
        variant="danger"
        isLoading={bulkDeleting}
      />
    </div>
  );
}

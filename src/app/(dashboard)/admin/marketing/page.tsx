'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { toast } from 'sonner';
import {
  Clapperboard,
  CalendarClock,
  Link2,
  Loader2,
  CheckCircle2,
  Clock,
  Share2,
  Bot,
  Radio,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import VideoStudioTab from './components/VideoStudioTab';
import SocialSchedulerTab from './components/SocialSchedulerTab';
import SocialChannelsTab from './components/SocialChannelsTab';
import AiConfigTab from './components/AiConfigTab';
import BotAutoConfigTab from './components/BotAutoConfigTab';
import type { SocialAccountItem, SocialMediaType, SocialPostItem } from './types';

type TabKey = 'studio' | 'scheduler' | 'channels' | 'ai' | 'bot';
const VALID_TABS: TabKey[] = ['studio', 'scheduler', 'channels', 'ai', 'bot'];
const TAB_STORAGE_KEY = 'leorank_admin_marketing_tab';

function parseTab(val: string | null | undefined): TabKey | null {
  if (val && VALID_TABS.includes(val as TabKey)) return val as TabKey;
  return null;
}

function AdminMarketingContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlTab = parseTab(searchParams.get('tab'));
  const [activeTab, setActiveTab] = useState<TabKey>(() => {
    if (urlTab) return urlTab;
    if (typeof window !== 'undefined') {
      const saved = parseTab(sessionStorage.getItem(TAB_STORAGE_KEY));
      if (saved) return saved;
    }
    return 'studio';
  });

  const [accounts, setAccounts] = useState<SocialAccountItem[]>([]);
  const [posts, setPosts] = useState<SocialPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const tiktokExchangedRef = useRef<string | null>(null);
  const [draftFromStudio, setDraftFromStudio] = useState<{
    title: string;
    caption: string;
    mediaUrl: string;
    mediaType: SocialMediaType;
  } | null>(null);

  // Đồng bộ URL -> State khi người dùng bấm Back/Forward trình duyệt
  useEffect(() => {
    if (urlTab && urlTab !== activeTab) {
      setActiveTab(urlTab);
    } else if (!urlTab && typeof window !== 'undefined') {
      const saved = parseTab(sessionStorage.getItem(TAB_STORAGE_KEY));
      if (saved && saved !== 'studio') {
        setActiveTab(saved);
        router.replace(`${pathname}?tab=${saved}`, { scroll: false });
      }
    }
  }, [urlTab, activeTab, pathname, router]);

  const handleSelectTab = useCallback(
    (next: TabKey) => {
      setActiveTab(next);
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.setItem(TAB_STORAGE_KEY, next);
        } catch {}
      }
      const params = new URLSearchParams(searchParams.toString());
      params.set('tab', next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const loadData = useCallback(async () => {
    try {
      const [accRes, postsRes] = await Promise.all([
        apiFetch('/admin/marketing/accounts'),
        apiFetch('/admin/marketing/posts'),
      ]);
      if (Array.isArray(accRes?.accounts)) setAccounts(accRes.accounts);
      if (Array.isArray(postsRes?.posts)) setPosts(postsRes.posts);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Tự động đổi mã OAuth TikTok / Threads khi trình duyệt redirect về /admin/marketing?code=...&state=...
  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state') || '';
    const oauthError = searchParams.get('error');
    const isTikTok = state.startsWith('tiktok_oauth');
    const isThreads = state.startsWith('threads_oauth');
    const isYouTube = state.startsWith('youtube_oauth');
    if (!isTikTok && !isThreads && !isYouTube) return;

    const platformName = isYouTube ? 'YouTube' : isThreads ? 'Threads' : 'TikTok';

    if (oauthError) {
      toast.error(
        `${platformName} từ chối cấp quyền: ${searchParams.get('error_description') || oauthError}`,
      );
      setActiveTab('channels');
      router.replace(`${pathname}?tab=channels`, { scroll: false });
      return;
    }
    if (!code) return;
    if (tiktokExchangedRef.current === `${state}:${code}`) return;
    tiktokExchangedRef.current = `${state}:${code}`;

    setActiveTab('channels');
    const groupTag = decodeURIComponent(
      state.replace(/^(tiktok_oauth|threads_oauth|youtube_oauth):?/, '') || 'Chung',
    );
    const redirectUri =
      typeof window !== 'undefined' ? `${window.location.origin}${pathname}` : undefined;
    const endpoint = isYouTube
      ? '/admin/marketing/youtube/oauth/exchange'
      : isThreads
      ? '/admin/marketing/threads/oauth/exchange'
      : '/admin/marketing/tiktok/oauth/exchange';

    (async () => {
      const toastId = toast.loading(`Đang kết nối tài khoản ${platformName} tự động...`);
      try {
        const res = await apiFetch(endpoint, {
          method: 'POST',
          body: JSON.stringify({ code, groupTag, redirectUri }),
        });
        toast.success(res?.message || `Đã kết nối tài khoản ${platformName} thành công!`, {
          id: toastId,
        });
        if (Array.isArray(res?.accounts)) {
          setAccounts(res.accounts);
        } else {
          await loadData();
        }
      } catch (err: any) {
        toast.error(err?.message || `Không thể đổi mã OAuth ${platformName}.`, { id: toastId });
      } finally {
        router.replace(`${pathname}?tab=channels`, { scroll: false });
      }
    })();
  }, [searchParams, pathname, router, loadData]);

  const connectedCount = accounts.filter((a) => a.isActive).length;
  const scheduledCount = posts.filter((p) => p.status === 'SCHEDULED').length;
  const publishedCount = posts.filter(
    (p) => p.status === 'PUBLISHED' || p.status === 'PARTIAL',
  ).length;

  return (
    <div className="space-y-4 sm:space-y-6 pb-10 min-w-0 overflow-x-clip">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold uppercase tracking-wider mb-2 whitespace-nowrap">
            <Clapperboard className="w-3.5 h-3.5 shrink-0" />
            <span>LEORANK GG Marketing</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight break-words">
            Video Studio &amp; Auto-Post Đa Kênh
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Dựng video quảng cáo 9:16 chuẩn TikTok/Reels và hẹn lịch tự động đăng lên Facebook, Instagram, Threads, X, TikTok.
          </p>
        </div>

        {/* Compact KPI Strip */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-2.5 sm:px-3.5 py-2 text-center">
            <div className="text-base sm:text-lg font-black text-cyan-400 flex items-center justify-center gap-1 whitespace-nowrap">
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{connectedCount}</span>
            </div>
            <div className="text-[10px] text-zinc-400 whitespace-nowrap">Tài khoản</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-2.5 sm:px-3.5 py-2 text-center">
            <div className="text-base sm:text-lg font-black text-amber-400 flex items-center justify-center gap-1 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{scheduledCount}</span>
            </div>
            <div className="text-[10px] text-zinc-400 whitespace-nowrap">Chờ đăng</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-2.5 sm:px-3.5 py-2 text-center">
            <div className="text-base sm:text-lg font-black text-emerald-400 flex items-center justify-center gap-1 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{publishedCount}</span>
            </div>
            <div className="text-[10px] text-zinc-400 whitespace-nowrap">Đã đăng</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs — 2x2 grid on small mobile, single flex row on sm+ */}
      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 p-1 rounded-2xl bg-zinc-900/80 border border-zinc-800/80">
        {(
          [
            {
              id: 'studio' as const,
              shortLabel: 'Video Studio',
              fullLabel: 'Video Studio 9:16',
              icon: Clapperboard,
            },
            {
              id: 'scheduler' as const,
              shortLabel: `Lịch (${posts.length})`,
              fullLabel: `Lịch Đăng Bài (${posts.length})`,
              icon: CalendarClock,
            },
            {
              id: 'channels' as const,
              shortLabel: `Kênh (${connectedCount})`,
              fullLabel: `Kết Nối Kênh (${connectedCount})`,
              icon: Link2,
            },
            {
              id: 'ai' as const,
              shortLabel: 'Cấu hình AI',
              fullLabel: 'Cấu hình AI & Model',
              icon: Bot,
            },
            {
              id: 'bot' as const,
              shortLabel: 'Cấu hình Bot Auto',
              fullLabel: 'Cấu hình Bot Auto',
              icon: Radio,
            },
          ] as const
        ).map((tab, idx) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleSelectTab(tab.id)}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-sm font-bold border transition cursor-pointer whitespace-nowrap min-w-0 ${
                idx === 4 ? 'col-span-2 sm:col-span-1' : ''
              } ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-cyan-400/50 shadow-md shadow-cyan-500/20'
                  : 'bg-transparent text-zinc-400 border-transparent hover:text-white hover:bg-white/5'
              }`}
            >
              <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden truncate">{tab.shortLabel}</span>
              <span className="hidden sm:inline">{tab.fullLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      {loading ? (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
          <p className="text-xs text-zinc-400">Đang tải Marketing Studio...</p>
        </div>
      ) : activeTab === 'studio' ? (
        <VideoStudioTab
          onSendToScheduler={(payload) => {
            setDraftFromStudio(payload);
            handleSelectTab('scheduler');
          }}
          onOpenAiConfig={() => handleSelectTab('ai')}
        />
      ) : activeTab === 'scheduler' ? (
        <SocialSchedulerTab
          posts={posts}
          accounts={accounts}
          draftFromStudio={draftFromStudio}
          onClearStudioDraft={() => setDraftFromStudio(null)}
          onRefresh={loadData}
        />
      ) : activeTab === 'channels' ? (
        <SocialChannelsTab
          accounts={accounts}
          onAccountsChanged={loadData}
        />
      ) : activeTab === 'ai' ? (
        <AiConfigTab />
      ) : (
        <BotAutoConfigTab />
      )}
    </div>
  );
}

export default function AdminMarketingPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-7 h-7 text-cyan-400 animate-spin" />
          <p className="text-xs text-zinc-400">Đang tải Marketing Studio...</p>
        </div>
      }
    >
      <AdminMarketingContent />
    </Suspense>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Clapperboard,
  CalendarClock,
  Link2,
  Loader2,
  CheckCircle2,
  Clock,
  Share2,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import VideoStudioTab from './components/VideoStudioTab';
import SocialSchedulerTab from './components/SocialSchedulerTab';
import SocialChannelsTab from './components/SocialChannelsTab';
import type { SocialChannelsState, SocialMediaType, SocialPostItem } from './types';

type TabKey = 'studio' | 'scheduler' | 'channels';

export default function AdminMarketingPage() {
  const [activeTab, setActiveTab] = useState<TabKey>('studio');
  const [channels, setChannels] = useState<SocialChannelsState | null>(null);
  const [posts, setPosts] = useState<SocialPostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [draftFromStudio, setDraftFromStudio] = useState<{
    title: string;
    caption: string;
    mediaUrl: string;
    mediaType: SocialMediaType;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [chRes, postsRes] = await Promise.all([
        apiFetch('/admin/marketing/channels'),
        apiFetch('/admin/marketing/posts'),
      ]);
      if (chRes?.channels) setChannels(chRes.channels);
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

  const connectedCount = channels
    ? [
        channels.facebook.isConfigured,
        channels.instagram.isConfigured,
        channels.threads?.isConfigured,
        channels.x.isConfigured,
        channels.tiktok.isConfigured,
      ].filter(Boolean).length
    : 0;

  const scheduledCount = posts.filter((p) => p.status === 'SCHEDULED').length;
  const publishedCount = posts.filter(
    (p) => p.status === 'PUBLISHED' || p.status === 'PARTIAL',
  ).length;

  return (
    <div className="space-y-5 sm:space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold uppercase tracking-wider mb-2">
            <Clapperboard className="w-3.5 h-3.5 shrink-0" />
            <span>LEORANK GG Marketing Automation</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight">
            Video Studio &amp; Auto-Post Đa Kênh
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Dựng video quảng cáo 9:16 chuẩn TikTok/Reels và hẹn lịch tự động đăng lên Facebook, Instagram, Threads, X, TikTok.
          </p>
        </div>

        {/* Compact KPI Strip */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-center">
            <div className="text-base sm:text-lg font-black text-cyan-400 flex items-center justify-center gap-1">
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{connectedCount}/5</span>
            </div>
            <div className="text-[10px] text-zinc-400 whitespace-nowrap">Kênh kết nối</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-center">
            <div className="text-base sm:text-lg font-black text-amber-400 flex items-center justify-center gap-1">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>{scheduledCount}</span>
            </div>
            <div className="text-[10px] text-zinc-400 whitespace-nowrap">Chờ đăng</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 px-3 py-2 text-center">
            <div className="text-base sm:text-lg font-black text-emerald-400 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>{publishedCount}</span>
            </div>
            <div className="text-[10px] text-zinc-400 whitespace-nowrap">Đã đăng</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(
          [
            { id: 'studio', label: 'Video Studio 9:16', icon: Clapperboard },
            { id: 'scheduler', label: `Lịch Đăng Bài (${posts.length})`, icon: CalendarClock },
            { id: 'channels', label: `Kết Nối Kênh (${connectedCount}/5)`, icon: Link2 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white border-cyan-400/50 shadow-lg shadow-cyan-500/20'
                  : 'bg-zinc-900/80 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{tab.label}</span>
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
            setActiveTab('scheduler');
          }}
        />
      ) : activeTab === 'scheduler' ? (
        <SocialSchedulerTab
          posts={posts}
          channels={channels}
          draftFromStudio={draftFromStudio}
          onClearStudioDraft={() => setDraftFromStudio(null)}
          onRefresh={loadData}
        />
      ) : (
        <SocialChannelsTab
          channels={channels}
          onUpdated={(next) => setChannels(next)}
        />
      )}
    </div>
  );
}

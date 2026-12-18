'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  ShieldAlert,
  RefreshCw,
  Activity,
  FileText,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import ApplicationsTab from './components/ApplicationsTab';
import ActiveBoostersTab from './components/ActiveBoostersTab';
import RecentFormOverviewTab from './components/RecentFormOverviewTab';
import { AdminBoostersTabKey, getAuthHeaders } from './types';

export default function AdminBoostersPage() {
  const [activeTab, setActiveTab] = useState<AdminBoostersTabKey>('applications');
  const [refreshNonce, setRefreshNonce] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [appsCount, setAppsCount] = useState<number>(0);
  const [boostersCount, setBoostersCount] = useState<number>(0);

  // Sync initial tab from ?tab= query param
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'applications' || tabParam === 'list' || tabParam === 'recent-form') {
        setActiveTab(tabParam);
      }
    } catch {
      // ignore URL parse error
    }
  }, []);

  const handleTabChange = (nextTab: AdminBoostersTabKey) => {
    setActiveTab(nextTab);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', nextTab);
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore
    }
  };

  // Fetch accurate summary counts for tab badges
  const fetchSummaryCounts = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/boosters/applications', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.applications)) {
        setAppsCount(data.applications.filter((a: any) => a.status === 'pending').length);
      }
      if (typeof data.activeBoostersCount === 'number') {
        setBoostersCount(data.activeBoostersCount);
      }
    } catch {
      // silent fallback
    }
  }, []);

  useEffect(() => {
    // ApplicationsTab already fetches /api/admin/boosters/applications and syncs counts
    if (activeTab === 'applications') return;
    fetchSummaryCounts();
  }, [activeTab, fetchSummaryCounts, refreshNonce]);

  const handleCountsChange = useCallback(
    (counts: { pendingApps?: number; activeBoosters?: number }) => {
      if (typeof counts.pendingApps === 'number') {
        setAppsCount(counts.pendingApps);
      }
      if (typeof counts.activeBoosters === 'number') {
        setBoostersCount(counts.activeBoosters);
      }
    },
    [],
  );

  const handleRefresh = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setRefreshNonce((prev) => prev + 1);
    toast.info('Đang làm mới dữ liệu Boosters...');
    setTimeout(() => setIsRefreshing(false), 800);
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4 sm:space-y-5 overflow-x-clip">
      {/* Page Header */}
      <div className="flex flex-col gap-3.5 sm:gap-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-white flex items-center gap-2">
              <ShieldAlert className="text-amber-400 w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
              <span className="truncate">Quản lý Boosters</span>
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5 hidden sm:block">
              Xét duyệt hồ sơ ứng tuyển, quản trị đội ngũ hoạt động và giám sát phong độ đa chu kỳ.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isRefreshing}
            aria-label="Làm mới dữ liệu"
            className="min-h-[40px] px-3 sm:px-3.5 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-300 hover:text-white hover:bg-zinc-800 hover:border-zinc-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shrink-0 inline-flex items-center gap-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-4 h-4 shrink-0 ${isRefreshing ? 'animate-spin text-cyan-400' : ''}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </button>
        </div>

        {/* Multi-Device Tab Bar: 3-col fit at 360px mobile (zero clipping), full labels on sm+ */}
        <div
          role="tablist"
          aria-label="Phân mục Quản lý Boosters"
          className="grid grid-cols-3 sm:inline-flex sm:self-start bg-zinc-900/90 p-1 rounded-2xl border border-zinc-800/90 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'applications'}
            onClick={() => handleTabChange('applications')}
            className={`min-h-[40px] px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'applications'
                ? 'bg-zinc-800 text-white shadow-sm ring-1 ring-white/10'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/40'
            }`}
          >
            <FileText className="w-3.5 h-3.5 hidden sm:block shrink-0 text-amber-400" />
            <span className="sm:hidden">Đơn ĐK</span>
            <span className="hidden sm:inline">Đơn đăng ký</span>
            {appsCount > 0 && (
              <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full text-[10px] leading-none bg-amber-500 text-black font-black tabular-nums">
                {appsCount > 99 ? '99+' : appsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'list'}
            onClick={() => handleTabChange('list')}
            className={`min-h-[40px] px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'list'
                ? 'bg-zinc-800 text-white shadow-sm ring-1 ring-white/10'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/40'
            }`}
          >
            <Users className="w-3.5 h-3.5 hidden sm:block shrink-0 text-cyan-400" />
            <span className="sm:hidden">Hoạt động</span>
            <span className="hidden sm:inline">Danh sách hoạt động</span>
            {boostersCount > 0 && (
              <span className="px-1.5 py-0.5 min-w-[18px] text-center rounded-full text-[10px] leading-none bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30 tabular-nums">
                {boostersCount > 999 ? '999+' : boostersCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'recent-form'}
            onClick={() => handleTabChange('recent-form')}
            className={`min-h-[40px] px-2 sm:px-4 py-2 rounded-xl text-[11px] sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'recent-form'
                ? 'bg-zinc-800 text-cyan-300 shadow-sm ring-1 ring-cyan-500/20'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800/40'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
            <span className="sm:hidden">Phong độ</span>
            <span className="hidden sm:inline">Phong độ (30 ngày)</span>
          </button>
        </div>
      </div>

      {/* Active Tab Panel */}
      {activeTab === 'applications' ? (
        <ApplicationsTab refreshNonce={refreshNonce} onCountsChange={handleCountsChange} />
      ) : activeTab === 'list' ? (
        <ActiveBoostersTab refreshNonce={refreshNonce} onCountsChange={handleCountsChange} />
      ) : (
        <RecentFormOverviewTab refreshNonce={refreshNonce} />
      )}
    </div>
  );
}

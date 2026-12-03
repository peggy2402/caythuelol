import { useEffect, useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  ClipboardList,
  Eye,
  Gamepad2,
  Settings,
  UserCircle2,
  ExternalLink,
  ShieldCheck,
  Globe,
  CheckCircle2,
  AlertCircle,
  Info,
  X,
  Wifi,
  ArrowDownCircle,
  Loader2,
  RefreshCw,
  RotateCw,
  Sparkles,
} from 'lucide-react';

import { DevInspectorDrawer } from '@/components/DevInspectorDrawer';
import { Badge } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { cn } from '@/lib/cn';
import { desktopApi } from '@/services/desktopApi';
import { useDesktopStore } from '@/stores/useDesktopStore';
import type { DesktopRoute } from '@/types/desktop';

const NAV_ITEMS: Array<{
  route: DesktopRoute;
  icon: typeof LayoutDashboard;
}> = [
  { route: 'dashboard', icon: LayoutDashboard },
  { route: 'orders', icon: ClipboardList },
  { route: 'spectator', icon: Eye },
  { route: 'games', icon: Gamepad2 },
  { route: 'settings', icon: Settings },
  { route: 'account', icon: UserCircle2 },
];

export function DesktopLayout({ children }: { children: ReactNode }) {
  const {
    locale,
    setLocale,
    activeRoute,
    setRoute,
    appInfo,
    authState,
    isNativeRuntime,
    updateInfo,
    checkingUpdate,
    downloadingUpdate,
    restartingForUpdate,
    updateProgress,
    checkForUpdate,
    downloadUpdate,
    restartToUpdate,
    toggleDevInspector,
    toasts,
    dismissToast,
  } = useDesktopStore();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleDevInspector();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleDevInspector]);

  const t = TRANSLATIONS[locale];
  const currentVersion = appInfo?.version ?? '0.1.6';
  const isUpdateReady = updateInfo?.status === 'READY_TO_RESTART';
  const isUpdateAvailable = updateInfo?.status === 'AVAILABLE';
  const [bannerDismissedVersion, setBannerDismissedVersion] = useState<string | null>(null);

  const latestVersionKey = updateInfo?.latestVersion ?? null;
  const showTopUpdateBanner =
    downloadingUpdate ||
    isUpdateReady ||
    (isUpdateAvailable && bannerDismissedVersion !== latestVersionKey);

  const handleOpenWebsite = () => {
    void desktopApi.openExternalUrl('https://www.leorank.site/');
  };

  return (
    <div className="h-screen w-screen flex bg-zinc-950 text-zinc-100 overflow-hidden select-none">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 bg-zinc-950 border-r border-white/8 flex flex-col">
        {/* Brand */}
        <div className="h-16 px-4 flex items-center gap-3 border-b border-white/8">
          <img
            src="/logo.png"
            alt="LeoRank"
            className="w-9 h-9 rounded-xl object-contain bg-zinc-900 border border-white/10 p-1 shrink-0"
          />
          <div className="min-w-0">
            <div className="text-sm font-black tracking-tight text-white flex items-center gap-1.5">
              <span>LEORANK</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                DESKTOP
              </span>
            </div>
            <div className="text-[11px] text-zinc-400 font-mono flex items-center gap-1.5">
              <span>v{currentVersion}</span>
              <span className="text-zinc-600">•</span>
              <span className="uppercase text-zinc-500">
                {appInfo?.platform.arch ?? 'arm64'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav aria-label="Primary Navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map(({ route, icon: Icon }) => {
            const isActive = activeRoute === route;
            return (
              <button
                key={route}
                type="button"
                onClick={() => setRoute(route)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer',
                  isActive
                    ? 'bg-gradient-to-r from-blue-600/25 via-cyan-500/15 to-transparent text-white border border-cyan-400/30 shadow-sm shadow-cyan-500/10'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5 border border-transparent'
                )}
              >
                <Icon
                  className={cn(
                    'w-4 h-4 shrink-0',
                    isActive ? 'text-cyan-400' : 'text-zinc-500'
                  )}
                />
                <span className="truncate">{t.nav[route]}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer — Riot Client Version Panel & Antigravity Restart-to-Update */}
        <div className="p-3 border-t border-white/8 space-y-2.5">
          {isUpdateReady ? (
            <button
              type="button"
              disabled={restartingForUpdate}
              onClick={() => void restartToUpdate()}
              className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-cyan-500 hover:from-emerald-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center justify-between gap-2 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-70"
            >
              <span className="flex items-center gap-2 truncate">
                {restartingForUpdate ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <RotateCw className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {restartingForUpdate ? t.common.restarting : t.common.restartToUpdate}
                </span>
              </span>
              {updateInfo?.latestVersion && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/25 shrink-0">
                  v{updateInfo.latestVersion}
                </span>
              )}
            </button>
          ) : downloadingUpdate ? (
            <div className="px-3 py-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/30 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-cyan-200">
                <span className="flex items-center gap-1.5 truncate">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400 shrink-0" />
                  <span className="truncate">{t.common.downloadingUpdate}</span>
                </span>
                <span className="font-mono shrink-0">{updateProgress?.percent ?? 0}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-200"
                  style={{ width: `${Math.max(5, updateProgress?.percent ?? 5)}%` }}
                />
              </div>
            </div>
          ) : isUpdateAvailable ? (
            <button
              type="button"
              onClick={() => void downloadUpdate()}
              className="w-full px-3 py-2.5 rounded-xl bg-gradient-to-r from-blue-600/90 to-cyan-500/90 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center justify-between gap-2 shadow-lg shadow-blue-500/20 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2 truncate">
                <ArrowDownCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.common.updateNow}</span>
              </span>
              {updateInfo?.latestVersion && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/25 shrink-0">
                  v{updateInfo.latestVersion}
                </span>
              )}
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleOpenWebsite}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-zinc-900/80 hover:bg-zinc-900 border border-white/8 text-xs text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {t.common.openWebsite}
            </span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-500" />
          </button>

          <button
            type="button"
            disabled={checkingUpdate || downloadingUpdate}
            onClick={() => void checkForUpdate(false)}
            title={t.common.checkForUpdate}
            className="w-full px-2.5 py-1.5 rounded-lg hover:bg-white/5 flex items-center justify-between text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-60"
          >
            <span className="flex items-center gap-1.5 truncate">
              {checkingUpdate ? (
                <RefreshCw className="w-3 h-3 animate-spin text-cyan-400 shrink-0" />
              ) : (
                <span
                  className={cn(
                    'w-2 h-2 rounded-full shrink-0',
                    isUpdateReady
                      ? 'bg-emerald-400 animate-pulse'
                      : isUpdateAvailable
                        ? 'bg-cyan-400 animate-pulse'
                        : 'bg-emerald-400'
                  )}
                />
              )}
              <span className="truncate font-medium">
                {checkingUpdate
                  ? t.common.checkingUpdate
                  : isUpdateReady
                    ? t.common.restartToUpdate
                    : isUpdateAvailable
                      ? `v${updateInfo?.latestVersion ?? ''}`
                      : `v${currentVersion} · ${t.common.upToDateShort}`}
              </span>
            </span>
            <span className="font-mono uppercase text-[10px] text-zinc-500 shrink-0 ml-1">
              {appInfo?.platform.arch ?? 'arm64'}
            </span>
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Status Bar */}
        <header className="h-16 px-6 border-b border-white/8 bg-zinc-950/80 backdrop-blur-md flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm font-bold text-white truncate">
              {t.nav[activeRoute]}
            </h1>
            <Badge tone={isNativeRuntime ? 'emerald' : 'amber'}>
              <Wifi className="w-3 h-3" />
              {isNativeRuntime ? t.common.connected : t.common.previewMode}
            </Badge>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Antigravity-style Top Bar Update / Restart-to-Update Action */}
            {isUpdateReady ? (
              <button
                type="button"
                disabled={restartingForUpdate}
                onClick={() => void restartToUpdate()}
                className="h-8 px-3 rounded-lg bg-gradient-to-r from-emerald-600 to-cyan-500 hover:from-emerald-500 hover:to-cyan-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-70"
              >
                {restartingForUpdate ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RotateCw className="w-3.5 h-3.5" />
                )}
                <span>
                  {restartingForUpdate ? t.common.restarting : t.common.restartToUpdate}
                </span>
              </button>
            ) : downloadingUpdate ? (
              <div className="h-8 px-3 rounded-lg bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 text-xs font-semibold flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                <span className="font-mono">{updateProgress?.percent ?? 0}%</span>
              </div>
            ) : isUpdateAvailable ? (
              <button
                type="button"
                onClick={() => void downloadUpdate()}
                className="h-8 px-3 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ArrowDownCircle className="w-3.5 h-3.5 text-cyan-400" />
                <span>
                  {t.common.updateNow}{' '}
                  {updateInfo?.latestVersion ? `v${updateInfo.latestVersion}` : ''}
                </span>
              </button>
            ) : null}

            {/* Locale Toggle */}
            <button
              type="button"
              onClick={() => setLocale(locale === 'vi' ? 'en' : 'vi')}
              className="h-8 px-2.5 rounded-lg bg-zinc-900 border border-white/10 hover:border-white/20 text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Switch language"
            >
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>{locale.toUpperCase()}</span>
            </button>

            {/* User Pill */}
            <button
              type="button"
              onClick={() => setRoute('account')}
              className="h-8 px-3 rounded-lg bg-zinc-900 border border-white/10 hover:border-cyan-400/40 text-xs flex items-center gap-2 transition-colors cursor-pointer"
            >
              <UserCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="font-semibold text-zinc-200 max-w-[140px] truncate">
                {authState?.authenticated && authState.user
                  ? authState.user.username
                  : t.dashboard.goToAccount}
              </span>
            </button>
          </div>
        </header>

        {/* Unmissable Full-Width Update Banner (Riot / Antigravity / Discord Style) */}
        {showTopUpdateBanner && (
          <div
            className={cn(
              'px-6 py-3 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0 transition-all',
              isUpdateReady
                ? 'bg-gradient-to-r from-emerald-950/90 via-cyan-950/80 to-zinc-950 border-emerald-500/35'
                : 'bg-gradient-to-r from-blue-950/90 via-cyan-950/75 to-zinc-950 border-cyan-500/35'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={cn(
                  'w-9 h-9 rounded-xl border flex items-center justify-center shrink-0',
                  isUpdateReady
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                )}
              >
                {downloadingUpdate ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isUpdateReady ? (
                  <RotateCw className="w-4 h-4" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    {downloadingUpdate
                      ? `${t.common.downloadingUpdate} (${updateProgress?.percent ?? 0}%)`
                      : isUpdateReady
                        ? t.common.updateBannerReadyTitle
                        : t.common.updateBannerAvailableTitle}
                  </span>
                  {updateInfo?.latestVersion && (
                    <span className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-white/10 text-cyan-200 border border-white/15">
                      v{currentVersion} → v{updateInfo.latestVersion}
                    </span>
                  )}
                </div>

                {downloadingUpdate ? (
                  <div className="mt-1.5 h-1.5 w-full max-w-md rounded-full bg-zinc-900/90 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-200"
                      style={{ width: `${Math.max(5, updateProgress?.percent ?? 5)}%` }}
                    />
                  </div>
                ) : (
                  <p className="text-[11px] text-zinc-300 truncate mt-0.5">
                    {isUpdateReady
                      ? t.common.updateBannerReadyDesc
                      : t.common.updateBannerAvailableDesc}
                  </p>
                )}
              </div>
            </div>

            {!downloadingUpdate && (
              <div className="flex items-center gap-2 shrink-0">
                {isUpdateReady ? (
                  <button
                    type="button"
                    disabled={restartingForUpdate}
                    onClick={() => void restartToUpdate()}
                    className="h-9 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-zinc-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-emerald-500/25 transition-all cursor-pointer disabled:opacity-70"
                  >
                    {restartingForUpdate ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RotateCw className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {restartingForUpdate ? t.common.restarting : t.common.restartToUpdate}
                    </span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setBannerDismissedVersion(latestVersionKey)}
                      className="h-9 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
                    >
                      {t.common.updateLater}
                    </button>
                    <button
                      type="button"
                      onClick={() => void downloadUpdate()}
                      className="h-9 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-cyan-500/25 transition-all cursor-pointer"
                    >
                      <ArrowDownCircle className="w-3.5 h-3.5" />
                      <span>{t.common.updateNow}</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-[radial-gradient(ellipse_at_top_right,rgba(34,211,238,0.06),transparent_45%),radial-gradient(ellipse_at_bottom_left,rgba(59,130,246,0.06),transparent_45%)] select-text">
          <div className="max-w-5xl mx-auto">{children}</div>
        </main>
      </div>

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 w-80 pointer-events-none"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={cn(
                'pointer-events-auto flex items-start gap-2.5 p-3 rounded-xl border backdrop-blur-md shadow-xl text-xs',
                toast.tone === 'success' &&
                  'bg-emerald-950/90 border-emerald-500/35 text-emerald-100',
                toast.tone === 'error' &&
                  'bg-rose-950/90 border-rose-500/35 text-rose-100',
                toast.tone === 'info' &&
                  'bg-zinc-900/95 border-cyan-500/30 text-zinc-100'
              )}
            >
              {toast.tone === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )}
              {toast.tone === 'error' && (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              {toast.tone === 'info' && (
                <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              )}
              <span className="flex-1 leading-relaxed">{toast.text}</span>
              <button
                type="button"
                aria-label="Close notification"
                onClick={() => dismissToast(toast.id)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      {/* Built-in Developer Inspector (Cmd+Shift+D / Ctrl+Shift+D) */}
      <DevInspectorDrawer />
    </div>
  );
}

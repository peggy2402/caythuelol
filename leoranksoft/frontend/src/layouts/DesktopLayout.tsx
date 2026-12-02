import type { ReactNode } from 'react';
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
} from 'lucide-react';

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
    toasts,
    dismissToast,
  } = useDesktopStore();

  const t = TRANSLATIONS[locale];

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
            <div className="text-[11px] text-zinc-500 font-mono">
              v{appInfo?.version ?? '0.1.0'}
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

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/8 space-y-2.5">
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

          <div className="px-2 flex items-center justify-between text-[11px] text-zinc-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              {t.common.upToDate}
            </span>
            <span className="font-mono uppercase">
              {appInfo?.platform.arch ?? 'arm64'}
            </span>
          </div>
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
    </div>
  );
}

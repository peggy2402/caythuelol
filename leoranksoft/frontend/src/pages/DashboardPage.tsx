import {
  Activity,
  ClipboardList,
  Eye,
  FileJson,
  Gamepad2,
  RefreshCw,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

import { Badge, Button, Card } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';
import {
  getGameDisplay,
  getOrderStatusDisplay,
  getServiceDisplay,
} from '@/utils/orderLabels';

export function DashboardPage() {
  const {
    locale,
    authState,
    games,
    orders,
    spectatorState,
    isNativeRuntime,
    scanningGames,
    refreshGames,
    setRoute,
    generateDiagnostics,
  } = useDesktopStore();

  const t = TRANSLATIONS[locale];
  const installedCount = games.filter((g) => g.installed).length;

  const handleQuickDiagnostics = async () => {
    await generateDiagnostics();
    setRoute('settings');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            {t.dashboard.title}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">{t.dashboard.subtitle}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={scanningGames}
          onClick={() => void refreshGames()}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.common.refresh}
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.dashboard.connectionState}</span>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-base font-bold text-white">
            {isNativeRuntime ? t.common.connected : t.common.previewMode}
          </div>
          <Badge tone={authState?.authenticated ? 'emerald' : 'amber'}>
            {authState?.authenticated ? authState.user?.role : 'GUEST'}
          </Badge>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.dashboard.installedGames}</span>
            <Gamepad2 className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-base font-bold text-white font-mono">
            {installedCount} / {games.length}
          </div>
          <span className="text-[11px] text-zinc-500">
            League of Legends, VALORANT
          </span>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.dashboard.activeOrders}</span>
            <ClipboardList className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-base font-bold text-white font-mono">
            {orders.length}
          </div>
          <span className="text-[11px] text-zinc-500">
            Multi-Game All-to-All
          </span>
        </Card>

        <Card className="p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.dashboard.spectatorStatus}</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-base font-bold text-white font-mono">
            {spectatorState?.state ?? 'IDLE'}
          </div>
          <span className="text-[11px] text-zinc-500">leorank://spectate</span>
        </Card>
      </div>

      {/* Auth Callout when guest */}
      {!authState?.authenticated && (
        <Card className="p-5 border-cyan-500/25 bg-gradient-to-r from-cyan-950/30 via-zinc-900/90 to-zinc-900/90 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 shrink-0">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">
                {t.account.loginHeading}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t.dashboard.signInPrompt}
              </p>
            </div>
          </div>
          <Button type="button" onClick={() => setRoute('account')} className="shrink-0">
            {t.dashboard.goToAccount}
          </Button>
        </Card>
      )}

      {/* Quick Actions & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
            {t.dashboard.quickActions}
          </h3>
          <div className="space-y-2">
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-start"
              onClick={() => setRoute('games')}
            >
              <Gamepad2 className="w-4 h-4 text-cyan-400" />
              {t.dashboard.scanGamesAction}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-start"
              onClick={() => setRoute('spectator')}
            >
              <Eye className="w-4 h-4 text-blue-400" />
              {t.dashboard.openSpectatorAction}
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-start"
              onClick={() => void handleQuickDiagnostics()}
            >
              <FileJson className="w-4 h-4 text-emerald-400" />
              {t.dashboard.exportDiagnosticsAction}
            </Button>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              {t.dashboard.recentOrders}
            </h3>
            <button
              type="button"
              onClick={() => setRoute('orders')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
            >
              {t.nav.orders}
            </button>
          </div>

          {orders.length === 0 ? (
            <div className="py-10 text-center rounded-xl border border-dashed border-white/10 bg-zinc-950/50 space-y-2">
              <ClipboardList className="w-7 h-7 text-zinc-600 mx-auto" />
              <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                {t.dashboard.noOrdersYet}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {orders.slice(0, 4).map((order) => {
                const game = getGameDisplay(order.gameCode, locale);
                const serviceName = getServiceDisplay(order.serviceType, locale);
                const status = getOrderStatusDisplay(order.status, locale);
                return (
                  <div
                    key={order.id}
                    className="p-3 rounded-xl bg-zinc-950/70 border border-white/8 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge tone={game.tone}>{game.label}</Badge>
                        <span className="text-xs font-bold text-white truncate">
                          {serviceName}
                        </span>
                        <span className="font-mono text-[11px] text-zinc-500">
                          #{order.orderCode}
                        </span>
                      </div>
                      {order.ingameName && (
                        <div className="text-[11px] text-zinc-400 truncate">
                          Ingame: <span className="text-zinc-200">{order.ingameName}</span>
                        </div>
                      )}
                    </div>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

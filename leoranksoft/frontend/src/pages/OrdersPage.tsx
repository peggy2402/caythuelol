import { useMemo, useState } from 'react';
import { ClipboardList, Eye, RefreshCw, Search } from 'lucide-react';

import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';

const GAME_FILTERS = [
  { id: 'ALL', label: 'ALL' },
  { id: 'LOL', label: 'League of Legends' },
  { id: 'VALORANT', label: 'VALORANT' },
  { id: 'TFT', label: 'TFT' },
  { id: 'AOV', label: 'Liên Quân' },
];

export function OrdersPage() {
  const {
    locale,
    authState,
    orders,
    loadingOrders,
    launchingSpectator,
    refreshOrders,
    startOrderSpectator,
    setRoute,
  } = useDesktopStore();
  const [selectedGame, setSelectedGame] = useState('ALL');
  const [query, setQuery] = useState('');
  const t = TRANSLATIONS[locale];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      const gameMatch =
        selectedGame === 'ALL' ||
        order.gameCode.toUpperCase() === selectedGame;
      const textMatch =
        !q ||
        order.orderCode.toLowerCase().includes(q) ||
        (order.ingameName ?? '').toLowerCase().includes(q) ||
        order.serviceType.toLowerCase().includes(q);
      return gameMatch && textMatch;
    });
  }, [orders, selectedGame, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            {t.orders.title}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">{t.orders.subtitle}</p>
        </div>
        {authState?.authenticated && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={loadingOrders}
            onClick={() => void refreshOrders()}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {t.common.refresh}
          </Button>
        )}
      </div>

      {/* Multi-Game Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {GAME_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedGame(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                selectedGame === f.id
                  ? 'bg-cyan-500/15 text-cyan-200 border-cyan-400/40'
                  : 'bg-zinc-900/70 text-zinc-400 border-white/8 hover:text-white'
              }`}
            >
              {f.id === 'ALL' ? t.orders.allGames : f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.orders.searchPlaceholder}
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Order List or Empty State */}
      {filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-zinc-800/80 border border-white/10 flex items-center justify-center text-zinc-400 mx-auto">
            <ClipboardList className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-white">{t.orders.emptyTitle}</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto leading-relaxed">
            {authState?.authenticated
              ? t.orders.emptyAuthenticatedDesc
              : t.orders.emptyGuestDesc}
          </p>
          {!authState?.authenticated && (
            <div className="pt-2">
              <Button type="button" size="sm" onClick={() => setRoute('account')}>
                {t.dashboard.goToAccount}
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((order) => (
            <Card key={order.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-white">
                  #{order.orderCode}
                </span>
                <Badge tone="cyan">{order.gameCode}</Badge>
              </div>
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-zinc-100">
                  {order.serviceType}
                </div>
                {order.ingameName && (
                  <div className="text-zinc-400">
                    Ingame: <span className="text-zinc-200">{order.ingameName}</span>
                  </div>
                )}
              </div>
              <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                {order.spectatorEligible ? (
                  <Button
                    type="button"
                    size="sm"
                    loading={launchingSpectator}
                    onClick={() => void startOrderSpectator(order.id)}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {t.orders.spectatorReady}
                  </Button>
                ) : (
                  <Badge tone="neutral">
                    <Eye className="w-3 h-3" />
                    {t.orders.spectatorUnavailable}
                  </Badge>
                )}
                <span className="text-[11px] text-zinc-500 font-mono">
                  {order.status}
                </span>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

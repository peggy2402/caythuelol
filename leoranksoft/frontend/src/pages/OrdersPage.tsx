import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  ClipboardList,
  Eye,
  Gamepad2,
  RefreshCw,
  Search,
  User,
} from 'lucide-react';

import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';
import {
  formatVndPrice,
  getGameDisplay,
  getOrderStatusDisplay,
  getServiceDisplay,
} from '@/utils/orderLabels';

const GAME_FILTERS = [
  { id: 'ALL', labelVi: 'Tất cả tựa game', labelEn: 'All Games' },
  { id: 'LOL', labelVi: 'Liên Minh', labelEn: 'League of Legends' },
  { id: 'VALORANT', labelVi: 'VALORANT', labelEn: 'VALORANT' },
  { id: 'TFT', labelVi: 'ĐTCL (TFT)', labelEn: 'TFT' },
  { id: 'AOV', labelVi: 'Liên Quân', labelEn: 'Arena of Valor' },
  { id: 'WILDRIFT', labelVi: 'Tốc Chiến', labelEn: 'Wild Rift' },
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
      const gameDisplay = getGameDisplay(order.gameCode, locale);
      const serviceDisplay = getServiceDisplay(order.serviceType, locale);
      const statusDisplay = getOrderStatusDisplay(order.status, locale);

      const gameMatch =
        selectedGame === 'ALL' ||
        order.gameCode.toUpperCase() === selectedGame;
      const textMatch =
        !q ||
        order.orderCode.toLowerCase().includes(q) ||
        (order.ingameName ?? '').toLowerCase().includes(q) ||
        order.serviceType.toLowerCase().includes(q) ||
        serviceDisplay.toLowerCase().includes(q) ||
        gameDisplay.label.toLowerCase().includes(q) ||
        statusDisplay.label.toLowerCase().includes(q);
      return gameMatch && textMatch;
    });
  }, [orders, selectedGame, query, locale]);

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
              {locale === 'vi' ? f.labelVi : f.labelEn}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              locale === 'vi'
                ? 'Tìm mã đơn, dịch vụ, ingame...'
                : t.orders.searchPlaceholder
            }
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
          {filtered.map((order) => {
            const game = getGameDisplay(order.gameCode, locale);
            const serviceName = getServiceDisplay(order.serviceType, locale);
            const status = getOrderStatusDisplay(order.status, locale);
            const priceText = formatVndPrice(order.totalPrice);
            const createdDate = new Date(order.createdAt).toLocaleDateString(
              locale === 'vi' ? 'vi-VN' : 'en-US'
            );

            return (
              <Card
                key={order.id}
                className="p-4 flex flex-col justify-between gap-3.5 hover:border-white/15 transition-colors"
              >
                {/* Header: Game Badge + Status Badge */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge tone={game.tone}>
                        <Gamepad2 className="w-3 h-3 shrink-0" />
                        {game.label}
                      </Badge>
                      <span className="font-mono text-[11px] font-semibold text-zinc-400 truncate">
                        #{order.orderCode}
                      </span>
                    </div>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>

                  {/* Service Title & Optional Rank Progression */}
                  <div>
                    <div className="text-sm font-extrabold text-white tracking-tight">
                      {serviceName}
                    </div>
                    {order.currentRank && order.targetRank && (
                      <div className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-950/90 border border-white/8 text-[11px] font-semibold">
                        <span className="text-zinc-300">{order.currentRank}</span>
                        <ArrowRight className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="text-cyan-300">{order.targetRank}</span>
                      </div>
                    )}
                  </div>

                  {/* Ingame / Server / Date metadata */}
                  <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
                    {order.ingameName && (
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <User className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        <span className="text-zinc-200 font-medium truncate">
                          {order.ingameName}
                        </span>
                        {order.server && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-zinc-400">
                            {order.server}
                          </span>
                        )}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
                      <Calendar className="w-3 h-3 shrink-0" />
                      {createdDate}
                    </span>
                  </div>
                </div>

                {/* Footer: Spectator Action or Contextual Note + Price */}
                <div className="pt-2.5 border-t border-white/8 flex items-center justify-between gap-2">
                  {order.spectatorEligible ? (
                    <Button
                      type="button"
                      size="sm"
                      loading={launchingSpectator}
                      onClick={() => void startOrderSpectator(order.id)}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {locale === 'vi' ? 'Xem trận trực tiếp' : 'Watch Live Match'}
                    </Button>
                  ) : (
                    <span className="text-[11px] text-zinc-500 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-zinc-600 shrink-0" />
                      {status.isTerminal
                        ? locale === 'vi'
                          ? 'Đơn đã kết thúc'
                          : 'Order finished'
                        : game.code !== 'LOL'
                          ? locale === 'vi'
                            ? `${game.label} chưa hỗ trợ xem trực tiếp`
                            : `${game.label} has no live spectator`
                          : locale === 'vi'
                            ? 'Chờ đơn đang thực hiện'
                            : 'Available while in progress'}
                    </span>
                  )}

                  {priceText && (
                    <span className="font-mono text-xs font-bold text-emerald-400 shrink-0">
                      {priceText}
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

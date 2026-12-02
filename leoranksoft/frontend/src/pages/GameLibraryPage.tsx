import {
  CheckCircle2,
  FolderOpen,
  Gamepad2,
  RefreshCw,
  RotateCcw,
  XCircle,
} from 'lucide-react';

import { Badge, Button, Card } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { useDesktopStore } from '@/stores/useDesktopStore';

export function GameLibraryPage() {
  const {
    locale,
    games,
    gameStatuses,
    scanningGames,
    refreshGames,
    selectManualGamePath,
    resetManualGamePath,
  } = useDesktopStore();

  const t = TRANSLATIONS[locale];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">
            {t.games.title}
          </h2>
          <p className="text-xs text-zinc-400 mt-1">{t.games.subtitle}</p>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={scanningGames}
          onClick={() => void refreshGames()}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {t.games.rescan}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {games.map((game) => {
          const status = gameStatuses[game.gameId];
          const isRunning = Boolean(status?.isRunning || status?.clientRunning);

          return (
            <Card key={game.gameId} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-zinc-800 border border-white/10 flex items-center justify-center text-cyan-400 shrink-0">
                    <Gamepad2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-white">
                        {game.displayName}
                      </h3>
                      {game.bundleVersion && (
                        <span className="text-[11px] font-mono text-zinc-400">
                          v{game.bundleVersion}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <Badge tone={game.installed ? 'emerald' : 'neutral'}>
                        {game.installed ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <XCircle className="w-3 h-3" />
                        )}
                        {game.installed ? t.games.installed : t.games.notFound}
                      </Badge>

                      {game.installed && (
                        <Badge tone="blue">
                          {game.source === 'MANUAL_OVERRIDE'
                            ? t.games.manualOverride
                            : t.games.autoDetected}
                        </Badge>
                      )}

                      <Badge tone={isRunning ? 'cyan' : 'neutral'}>
                        {isRunning ? t.games.running : t.games.idle}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {game.source === 'MANUAL_OVERRIDE' && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void resetManualGamePath(game.gameId)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t.games.resetPath}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      void selectManualGamePath(
                        game.gameId,
                        `${t.games.selectFolder} — ${game.displayName}`
                      )
                    }
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    {t.games.selectFolder}
                  </Button>
                </div>
              </div>

              {(game.installDir || game.executablePath || game.notes) && (
                <div className="rounded-xl bg-zinc-950/75 border border-white/8 p-3.5 space-y-2 text-xs">
                  {game.installDir && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="text-zinc-500 shrink-0">
                        {t.games.installPath}:
                      </span>
                      <span className="font-mono text-zinc-200 truncate">
                        {game.installDir}
                      </span>
                    </div>
                  )}
                  {game.executablePath && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <span className="text-zinc-500 shrink-0">
                        {t.games.executablePath}:
                      </span>
                      <span className="font-mono text-cyan-300 truncate">
                        {game.executablePath}
                      </span>
                    </div>
                  )}
                  {game.notes && (
                    <p className="text-zinc-400 leading-relaxed">{game.notes}</p>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

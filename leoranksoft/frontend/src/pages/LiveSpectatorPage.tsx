import { useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Link2,
  Play,
  ShieldAlert,
} from 'lucide-react';

import { Badge, Button, Card, Input } from '@/components/ui/primitives';
import { TRANSLATIONS } from '@/i18n/translations';
import { desktopApi, normalizeDesktopError } from '@/services/desktopApi';
import { useDesktopStore } from '@/stores/useDesktopStore';
import type { ParsedDeepLink } from '@/types/desktop';

export function LiveSpectatorPage() {
  const {
    locale,
    games,
    spectatorState,
    lastSpectatorResult,
    allowExperimentalSpectatorLaunch,
    launchingSpectator,
    setAllowExperimentalSpectatorLaunch,
    consumeSpectatorSession,
    handleIncomingSpectateSession,
  } = useDesktopStore();
  const t = TRANSLATIONS[locale];

  const [deepLinkInput, setDeepLinkInput] = useState('');
  const [validating, setValidating] = useState(false);
  const [validatedResult, setValidatedResult] = useState<ParsedDeepLink | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleValidate = async (e: FormEvent) => {
    e.preventDefault();
    setValidating(true);
    setValidatedResult(null);
    setValidationError(null);
    try {
      const parsed = await desktopApi.validateDeepLink(deepLinkInput);
      setValidatedResult(parsed);
      handleIncomingSpectateSession(parsed.sessionId);
    } catch (err) {
      setValidationError(
        normalizeDesktopError(err, 'Liên kết Spectator không hợp lệ.').message
      );
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-white tracking-tight">
          {t.spectator.title}
        </h2>
        <p className="text-xs text-zinc-400 mt-1">{t.spectator.subtitle}</p>
      </div>

      {/* Vanguard & Riot Compliance Notice */}
      <Card className="p-4 border-amber-500/30 bg-amber-950/15 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="text-xs font-bold text-amber-200">
            {t.spectator.vanguardNoticeTitle}
          </div>
          <p className="text-xs text-zinc-300 leading-relaxed">
            {t.spectator.vanguardNoticeBody}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Session Monitor */}
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              {t.spectator.sessionMonitor}
            </h3>
            <Badge
              tone={
                spectatorState?.state === 'ACTIVE'
                  ? 'emerald'
                  : spectatorState?.state === 'FAILED'
                    ? 'rose'
                    : 'cyan'
              }
            >
              {spectatorState?.state ?? 'IDLE'}
            </Badge>
          </div>

          <div className="rounded-xl bg-zinc-950/80 border border-white/8 p-4 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">Session ID</span>
              <span className="font-mono text-zinc-200">
                {spectatorState?.activeSessionId
                  ? `${spectatorState.activeSessionId.slice(0, 12)}...`
                  : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-zinc-500">Order ID</span>
              <span className="font-mono text-zinc-200">
                {spectatorState?.orderId ?? '—'}
              </span>
            </div>
            {lastSpectatorResult?.liveMatch && (
              <div className="pt-2 border-t border-white/8 space-y-1 text-zinc-300">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Platform / Match ID</span>
                  <span className="font-mono text-cyan-300">
                    {lastSpectatorResult.platformId} • {lastSpectatorResult.matchId}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500">Chế độ trận</span>
                  <span className="font-semibold text-white">
                    {lastSpectatorResult.liveMatch.gameMode ?? 'CLASSIC'} (
                    {Math.floor((lastSpectatorResult.liveMatch.gameLengthSeconds ?? 0) / 60)}p)
                  </span>
                </div>
              </div>
            )}
            <div className="pt-2 border-t border-white/8 text-zinc-400 leading-relaxed">
              {spectatorState?.detail ??
                'Chưa có phiên xem trận nào đang hoạt động.'}
            </div>
            {lastSpectatorResult?.fallbackInstructions && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200 leading-relaxed">
                {lastSpectatorResult.fallbackInstructions}
              </div>
            )}
          </div>

          <label className="flex items-start gap-2 text-[11px] text-zinc-400 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={allowExperimentalSpectatorLaunch}
              onChange={(e) => setAllowExperimentalSpectatorLaunch(e.target.checked)}
              className="accent-cyan-500 mt-0.5"
            />
            <span>
              {locale === 'vi'
                ? 'Cho phép khởi chạy trực tiếp binary Spectator thử nghiệm (không dùng shell; có thể bị Vanguard chặn trên Windows).'
                : 'Allow experimental direct Spectator binary launch (no shell; may be blocked by Vanguard on Windows).'}
            </span>
          </label>
        </Card>

        {/* Deep Link Validator */}
        <Card className="p-5 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-2">
            <Link2 className="w-4 h-4 text-blue-400" />
            {t.spectator.deepLinkValidator}
          </h3>

          <form onSubmit={(e) => void handleValidate(e)} className="space-y-3">
            <Input
              value={deepLinkInput}
              onChange={(e) => setDeepLinkInput(e.target.value)}
              placeholder={t.spectator.deepLinkPlaceholder}
              className="font-mono text-xs"
            />
            <div className="flex items-center gap-2 flex-wrap">
              <Button type="submit" size="sm" loading={validating}>
                {t.spectator.validateLink}
              </Button>
              {validatedResult && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={launchingSpectator}
                  onClick={() =>
                    void consumeSpectatorSession(validatedResult.sessionId)
                  }
                >
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  {locale === 'vi' ? 'Tiêu thụ & Mở phiên' : 'Consume & Launch'}
                </Button>
              )}
            </div>
          </form>

          {validatedResult && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-mono truncate">
                OK: {validatedResult.action} ({validatedResult.sessionId})
              </span>
            </div>
          )}

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </Card>
      </div>

      {/* Per-Game Capability Matrix */}
      <Card className="p-5 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          {t.spectator.capabilityMatrix}
        </h3>
        <div className="divide-y divide-white/8">
          {games.map((game) => {
            const supported =
              game.spectatorSupport === 'LIVE_STATUS_WITH_EXPERIMENTAL_LAUNCH';
            return (
              <div
                key={game.gameId}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-white">
                    {game.displayName}
                  </div>
                  <div className="text-[11px] text-zinc-400 font-mono">
                    {game.gameId}
                  </div>
                </div>
                <Badge tone={supported ? 'cyan' : 'neutral'}>
                  {supported
                    ? t.spectator.supportedLiveStatus
                    : t.spectator.unsupportedGame}
                </Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

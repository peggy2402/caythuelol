'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { Gamepad2, ChevronDown, Search, Check, Sparkles } from 'lucide-react';
import { GAMES_CATALOG, getStoredGamesCatalog, type GameDefinition } from '@/lib/games';

export interface GameGroupOption {
  value: string;
  label: string;
  sublabel?: string;
  gameId?: string;
  banner?: string;
}

interface Props {
  value: string;
  onChange: (value: string, game?: GameDefinition | null) => void;
  /** Nhãn cho tùy chọn tổng hợp đa tựa game */
  generalLabel?: string;
  generalValue?: string;
  accent?: 'blue' | 'cyan';
  id?: string;
}

/**
 * Bộ chọn Nhóm Game / Tựa Game đọc động 100% từ danh mục đa tựa game của LEORANK
 * (GAMES_CATALOG + dữ liệu CMS đồng bộ). Không hardcode danh sách game cố định.
 */
export default function GameGroupPicker({
  value,
  onChange,
  generalLabel = 'Chung (Đa tựa game)',
  generalValue = 'Chung',
  accent = 'cyan',
  id,
}: Props) {
  const [games, setGames] = useState<GameDefinition[]>(GAMES_CATALOG);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const syncGames = () => {
      setGames(getStoredGamesCatalog().filter((g) => g.active !== false));
    };
    syncGames();
    window.addEventListener('games-catalog-updated', syncGames);
    window.addEventListener('storage', syncGames);
    return () => {
      window.removeEventListener('games-catalog-updated', syncGames);
      window.removeEventListener('storage', syncGames);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 30);
    } else {
      setQuery('');
    }
  }, [open]);

  const options = useMemo<GameGroupOption[]>(() => {
    const base: GameGroupOption[] = [
      {
        value: generalValue,
        label: generalLabel,
        sublabel: 'Tất cả tựa game trên hệ thống',
      },
    ];
    for (const g of games) {
      base.push({
        value: g.shortName,
        label: g.shortName,
        sublabel: g.name !== g.shortName ? g.name : undefined,
        gameId: g.id,
        banner: g.bannerUrl || g.banner,
      });
    }
    return base;
  }, [games, generalLabel, generalValue]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q)) ||
        (opt.gameId && opt.gameId.toLowerCase().includes(q)),
    );
  }, [options, query]);

  const selectedOpt = useMemo(
    () =>
      options.find(
        (o) =>
          o.value.toLowerCase() === (value || '').toLowerCase() ||
          (o.gameId && o.gameId.toLowerCase() === (value || '').toLowerCase()),
      ) || {
        value: value || generalValue,
        label: value || generalLabel,
      },
    [options, value, generalLabel, generalValue],
  );

  const activeBorder = accent === 'blue' ? 'border-blue-500/60 ring-1 ring-blue-500/30' : 'border-cyan-500/60 ring-1 ring-cyan-500/30';
  const activePill =
    accent === 'blue'
      ? 'bg-blue-600/25 text-blue-200 border-blue-500/50'
      : 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50';

  return (
    <div ref={containerRef} className="relative w-full min-w-0">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-w-0 flex items-center justify-between gap-2 rounded-xl bg-zinc-950 border px-3 py-2.5 text-left transition cursor-pointer ${
          open ? activeBorder : 'border-zinc-800 hover:border-zinc-700'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          {selectedOpt.value === generalValue ? (
            <Sparkles className={`w-4 h-4 shrink-0 ${accent === 'blue' ? 'text-blue-400' : 'text-cyan-400'}`} />
          ) : (
            <Gamepad2 className={`w-4 h-4 shrink-0 ${accent === 'blue' ? 'text-blue-400' : 'text-cyan-400'}`} />
          )}
          <span className="text-xs sm:text-sm font-semibold text-white truncate">
            {selectedOpt.label}
          </span>
          {selectedOpt.sublabel && selectedOpt.value !== generalValue && (
            <span className="hidden sm:inline text-[11px] text-zinc-500 truncate">
              — {selectedOpt.sublabel}
            </span>
          )}
        </span>
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="hidden 2xl:inline-block text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-zinc-900 border border-zinc-800 text-zinc-400">
            {games.length} game
          </span>
          <ChevronDown
            className={`w-4 h-4 text-zinc-400 transition-transform ${open ? 'rotate-180 text-white' : ''}`}
          />
        </span>
      </button>

      {open && (
        <div className="absolute z-40 left-0 right-0 mt-1.5 rounded-2xl border border-zinc-700/80 bg-zinc-950/95 backdrop-blur-xl shadow-2xl shadow-black/70 p-2.5 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Tìm trong ${games.length} tựa game (VD: CS2, Dota 2, NARAKA, PUBG...)`}
              className="w-full rounded-xl bg-zinc-900 border border-zinc-800 pl-8 pr-3 py-2 text-base sm:text-xs text-white placeholder-zinc-500 outline-none focus:border-cyan-500/60"
            />
          </div>

          <div className="max-h-56 overflow-y-auto overscroll-contain pr-0.5 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {filtered.map((opt) => {
              const isSelected =
                opt.value.toLowerCase() === (selectedOpt.value || '').toLowerCase();
              const matchedGame = opt.gameId
                ? games.find((g) => g.id === opt.gameId) || null
                : null;
              return (
                <button
                  key={opt.gameId || opt.value}
                  type="button"
                  onClick={() => {
                    onChange(opt.value, matchedGame);
                    setOpen(false);
                  }}
                  className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer min-w-0 ${
                    isSelected
                      ? activePill
                      : 'bg-zinc-900/70 text-zinc-300 border-zinc-800/80 hover:bg-zinc-800/80 hover:text-white'
                  } ${opt.value === generalValue ? 'col-span-2 sm:col-span-3' : ''}`}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{opt.label}</p>
                    {opt.sublabel && (
                      <p className="text-[10px] text-zinc-500 truncate">{opt.sublabel}</p>
                    )}
                  </div>
                  {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="col-span-full py-4 text-center space-y-2">
                <p className="text-xs text-zinc-500">
                  Không tìm thấy tựa game &ldquo;{query.trim()}&rdquo;
                </p>
                {query.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(query.trim(), null);
                      setOpen(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 text-xs font-bold hover:bg-cyan-500/25 cursor-pointer"
                  >
                    Dùng nhãn tùy chỉnh &ldquo;{query.trim()}&rdquo;
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

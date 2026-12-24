'use client';

import React, { useMemo } from 'react';
import { Star, Unlock, LayoutGrid } from 'lucide-react';

interface TftHexUnit {
  id: string;
  name: string;
  cost: number;
  icon: string;
  isStar: boolean;
  isUnlockable?: boolean;
  items: Array<{ id: string; name: string; icon: string }>;
}

interface TftHexBoardProps {
  units: TftHexUnit[];
  positioning?: Record<string, Array<{ cell: string; count: number }>> | null;
  loading?: boolean;
}

const COST_HEX_RING: Record<number, string> = {
  1: '#71717a',
  2: '#10b981',
  3: '#3b82f6',
  4: '#a855f7',
  5: '#f59e0b',
  7: '#fbbf24',
};

const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

export default function TftHexBoard({
  units,
  positioning,
  loading = false,
}: TftHexBoardProps) {
  // Gán mỗi tướng trong đội hình vào 1 ô duy nhất (0..27 -> displayRow 0..3, col 0..6)
  const boardGrid = useMemo(() => {
    const grid: Array<Array<TftHexUnit | null>> = Array.from({ length: 4 }, () =>
      Array.from({ length: 7 }, () => null),
    );
    if (!positioning) return grid;

    const occupied = new Set<string>();
    // Ưu tiên xếp tướng có dữ liệu vị trí rõ ràng nhất (count cao nhất) trước
    const sortedUnits = [...units.slice(0, 10)].sort((a, b) => {
      const aTop = positioning[a.id]?.[0]?.count || 0;
      const bTop = positioning[b.id]?.[0]?.count || 0;
      return bTop - aTop;
    });

    for (const u of sortedUnits) {
      const candidates = positioning[u.id] || [];
      let assigned = false;
      for (const cand of candidates) {
        if (!occupied.has(cand.cell)) {
          const num = Number(cand.cell.replace('cell_', ''));
          if (num >= 1 && num <= 28) {
            const idx = num - 1;
            const rowFromBottom = Math.floor(idx / 7);
            const displayRow = 3 - rowFromBottom;
            const col = idx % 7;
            if (displayRow >= 0 && displayRow < 4 && col >= 0 && col < 7) {
              grid[displayRow][col] = u;
              occupied.add(cand.cell);
              assigned = true;
              break;
            }
          }
        }
      }
      // Fallback nếu tất cả top cell của tướng đã bị chiếm
      if (!assigned && candidates.length > 0) {
        for (let num = 1; num <= 28; num++) {
          const key = `cell_${num}`;
          if (!occupied.has(key)) {
            const idx = num - 1;
            const displayRow = 3 - Math.floor(idx / 7);
            const col = idx % 7;
            grid[displayRow][col] = u;
            occupied.add(key);
            break;
          }
        }
      }
    }

    return grid;
  }, [units, positioning]);

  const hasAnyUnit = boardGrid.some((row) => row.some(Boolean));

  return (
    <div className="rounded-xl bg-[#0d1017] border border-zinc-800/90 p-3 sm:p-4 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5">
          <LayoutGrid size={13} className="text-cyan-400" />
          <span>Vị Trí Đặt Tướng Tham Khảo (4×7)</span>
        </div>
        <span className="text-[10px] text-zinc-500">Hàng trên: Tuyến đầu · Hàng dưới: Tuyến sau</span>
      </div>

      {loading ? (
        <div className="h-48 sm:h-56 rounded-xl bg-zinc-900/60 border border-zinc-800/70 animate-pulse" />
      ) : !hasAnyUnit ? (
        <div className="py-8 text-center text-xs text-zinc-500">
          Chưa có dữ liệu vị trí đặt cho đội hình này.
        </div>
      ) : (
        <div className="overflow-x-auto no-scrollbar py-1">
          <div className="min-w-[320px] max-w-[460px] mx-auto space-y-1 sm:space-y-1.5 select-none">
            {boardGrid.map((row, rIdx) => (
              <div
                key={rIdx}
                className={`grid grid-cols-7 gap-1 sm:gap-1.5 ${
                  rIdx % 2 === 1 ? 'pl-[6.8%]' : 'pr-[6.8%]'
                }`}
              >
                {row.map((unit, cIdx) => {
                  const ringColor = unit ? COST_HEX_RING[unit.cost] || '#71717a' : '#27272a';
                  return (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      title={unit ? `${unit.name}` : undefined}
                      className="relative aspect-[1/1.12] flex items-center justify-center"
                    >
                      {/* Outer hex border */}
                      <div
                        className="w-full h-full flex items-center justify-center transition-transform"
                        style={{
                          clipPath: HEX_CLIP,
                          backgroundColor: unit ? ringColor : '#1b1f2a',
                          padding: '2px',
                        }}
                      >
                        {/* Inner hex fill */}
                        <div
                          className="w-full h-full bg-[#12151e] flex items-center justify-center overflow-hidden relative"
                          style={{ clipPath: HEX_CLIP }}
                        >
                          {unit && (
                            <img
                              src={unit.icon}
                              alt={unit.name}
                              loading="lazy"
                              className="w-full h-full object-cover scale-110"
                            />
                          )}
                        </div>
                      </div>

                      {/* Badges & Name overlay */}
                      {unit && (
                        <>
                          {unit.isStar && (
                            <div className="absolute -top-1 left-1/2 -translate-x-1/2 z-20 flex items-center gap-[1px] bg-zinc-950/95 border border-amber-500/50 px-1 py-[1px] rounded-full text-amber-400">
                              <Star size={6} className="fill-amber-400" />
                              <Star size={6} className="fill-amber-400" />
                              <Star size={6} className="fill-amber-400" />
                            </div>
                          )}
                          {unit.isUnlockable && (
                            <div className="absolute -top-0.5 -left-0.5 z-20 w-3.5 h-3.5 rounded-full bg-[#12162e] border border-indigo-400/80 text-indigo-300 flex items-center justify-center">
                              <Unlock size={7} strokeWidth={2.5} />
                            </div>
                          )}
                          {unit.items.length > 0 && (
                            <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 flex items-center gap-[1px]">
                              {unit.items.slice(0, 3).map((it, idx) => (
                                <img
                                  key={`${it.id}-${idx}`}
                                  src={it.icon}
                                  alt={it.name}
                                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-[3px] border border-zinc-950 bg-zinc-900 object-cover"
                                />
                              ))}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Link2,
  Redo2,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Undo2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { AcademyGuideDto, AcademyItemDto, AcademyUnitDto } from './TftAcademyCompDetail';

interface AssetChampion {
  apiName: string;
  name: string;
  cost: number;
  icon: string;
  traits: string[];
  hexIndex: string;
}

interface AssetItem {
  apiName: string;
  name: string;
  icon: string;
  composition: string[];
  tags: string[];
}

interface AssetTrait {
  apiName: string;
  name: string;
  icon: string;
}

interface BoardCellUnit {
  apiName: string;
  name: string;
  cost: number;
  stars: number;
  icon: string;
  items: AcademyItemDto[];
}

const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

const COST_HEX_COLOR: Record<number, string> = {
  1: '#71717a',
  2: '#10b981',
  3: '#3b82f6',
  4: '#a855f7',
  5: '#f59e0b',
  7: '#fbbf24',
};

function classifyItem(it: AssetItem): 'craftable' | 'radiant' | 'artifact' | 'other' {
  const api = it.apiName.toLowerCase();
  if (api.includes('radiant')) return 'radiant';
  if (api.includes('ornn') || api.includes('artifact')) return 'artifact';
  if (api.includes('emblem')) return 'other';
  if (Array.isArray(it.composition) && it.composition.length === 2) return 'craftable';
  return 'other';
}

export default function TftTeamBuilder({
  initialCompSlug,
}: {
  initialCompSlug?: string;
}) {
  const [loading, setLoading] = useState(true);
  const [setNum, setSetNum] = useState(19);
  const [guide, setGuide] = useState<AcademyGuideDto | null>(null);
  const [champions, setChampions] = useState<AssetChampion[]>([]);
  const [items, setItems] = useState<AssetItem[]>([]);
  const [traits, setTraits] = useState<AssetTrait[]>([]);

  // 28 cells (4x7)
  const [board, setBoard] = useState<Array<BoardCellUnit | null>>(() => Array(28).fill(null));
  const [history, setHistory] = useState<Array<Array<BoardCellUnit | null>>>([]);
  const [future, setFuture] = useState<Array<Array<BoardCellUnit | null>>>([]);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);

  const [showNames, setShowNames] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [champSearch, setChampSearch] = useState('');
  const [champSort, setChampSort] = useState<'cost' | 'name'>('cost');
  const [itemFilter, setItemFilter] = useState<'all' | 'craftable' | 'radiant' | 'artifact' | 'other'>('craftable');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCodeText, setImportCodeText] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    const qs = new URLSearchParams({ set: '19', includeAssets: '1' });
    if (initialCompSlug) qs.set('slug', initialCompSlug);

    fetch(`/api/tft/academy?${qs.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.success) return;
        setSetNum(data.set || 19);
        setChampions(Array.isArray(data.allChampions) ? data.allChampions : []);
        setItems(Array.isArray(data.allItems) ? data.allItems : []);
        setTraits(Array.isArray(data.allTraits) ? data.allTraits : []);

        const g: AcademyGuideDto | null =
          Array.isArray(data.guides) && data.guides.length > 0 ? data.guides[0] : null;
        setGuide(g);

        if (g?.finalComp && g.finalComp.length > 0) {
          const nextBoard: Array<BoardCellUnit | null> = Array(28).fill(null);
          const unplaced: AcademyUnitDto[] = [];
          for (const u of g.finalComp) {
            const cellUnit: BoardCellUnit = {
              apiName: u.apiName,
              name: u.name,
              cost: u.cost,
              stars: u.stars || 2,
              icon: u.icon,
              items: u.items || [],
            };
            if (typeof u.boardIndex === 'number' && u.boardIndex >= 0 && u.boardIndex < 28 && !nextBoard[u.boardIndex]) {
              nextBoard[u.boardIndex] = cellUnit;
            } else {
              unplaced.push(u);
            }
          }
          for (const u of unplaced) {
            const emptyIdx = nextBoard.findIndex((c) => c === null);
            if (emptyIdx !== -1) {
              nextBoard[emptyIdx] = {
                apiName: u.apiName,
                name: u.name,
                cost: u.cost,
                stars: u.stars || 2,
                icon: u.icon,
                items: u.items || [],
              };
            }
          }
          setBoard(nextBoard);
        }
      })
      .catch(() => {
        if (active) toast.error('Không thể tải dữ liệu Công cụ Lập Đội');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialCompSlug]);

  const commitBoard = (nextBoard: Array<BoardCellUnit | null>) => {
    setHistory((prev) => [...prev.slice(-24), board]);
    setFuture([]);
    setBoard(nextBoard);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [board, ...f]);
    setBoard(prev);
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, board]);
    setBoard(next);
  };

  const handleClear = () => {
    if (board.every((c) => c === null)) return;
    commitBoard(Array(28).fill(null));
    setSelectedCell(null);
  };

  const champLookup = useMemo(() => {
    const m = new Map<string, AssetChampion>();
    champions.forEach((c) => m.set(c.apiName, c));
    return m;
  }, [champions]);

  const itemLookup = useMemo(() => {
    const m = new Map<string, AssetItem>();
    items.forEach((it) => m.set(it.apiName, it));
    return m;
  }, [items]);

    const traitLookup = useMemo(() => {
    const m = new Map<string, AssetTrait>();
    traits.forEach((t: any) => {
      if (t?.apiName) m.set(t.apiName, t);
      if (t?.id) m.set(t.id, t);
    });
    return m;
  }, [traits]);

  // Dynamic Traits, Level, Total Gold from board
  const { activeTraits, unitCount, totalGold, componentsCount } = useMemo(() => {
    const uniqueChamps = new Set<string>();
    const traitMap = new Map<string, number>();
    const compMap = new Map<string, { apiName: string; name: string; icon: string; count: number }>();
    let count = 0;
    let gold = 0;

    for (const cell of board) {
      if (!cell) continue;
      count += 1;
      const mult = cell.stars >= 3 ? 9 : cell.stars === 2 ? 3 : 1;
      gold += (cell.cost || 1) * mult;

      if (!uniqueChamps.has(cell.apiName)) {
        uniqueChamps.add(cell.apiName);
        const meta = champLookup.get(cell.apiName);
        for (const tr of meta?.traits || []) {
          traitMap.set(tr, (traitMap.get(tr) || 0) + 1);
        }
      }

      for (const eq of cell.items || []) {
        const metaIt = itemLookup.get(eq.apiName);
        const parts = metaIt?.composition || [];
        for (const partApi of parts) {
          const partMeta = itemLookup.get(partApi);
          const cur = compMap.get(partApi) || {
            apiName: partApi,
            name: partMeta?.name || partApi,
            icon: partMeta?.icon || `https://cdn.metatft.com/file/metatft/items/${partApi.toLowerCase()}.png`,
            count: 0,
          };
          cur.count += 1;
          compMap.set(partApi, cur);
        }
      }
    }

    const activeTraitsList = Array.from(traitMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([key, cnt]) => {
        const tm = traitLookup.get(key);
        const resolvedApi = tm?.apiName || key;
        return {
          apiName: resolvedApi,
          name: tm?.name || resolvedApi,
          icon: tm?.icon || `https://cdn.metatft.com/file/metatft/traits/${resolvedApi.toLowerCase()}.png`,
          count: cnt,
        };
      });

    return {
      activeTraits: activeTraitsList,
      unitCount: count,
      totalGold: gold,
      componentsCount: Array.from(compMap.values()).sort((a, b) => b.count - a.count),
    };
  }, [board, champLookup, itemLookup, traitLookup]);

  const currentTeamCode = useMemo(() => {
    const codes: string[] = [];
    for (const cell of board) {
      if (!cell) continue;
      const hex = champLookup.get(cell.apiName)?.hexIndex || '';
      if (hex.length === 3 && !codes.includes(hex)) {
        codes.push(hex);
      }
      if (codes.length >= 10) break;
    }
    if (codes.length === 0) return '';
    return `02${codes.concat(Array(10 - codes.length).fill('000')).join('')}TFTSet${setNum}`;
  }, [board, champLookup, setNum]);

  const handleCopyTeamCode = () => {
    if (!currentTeamCode) {
      toast.error('Hãy đặt ít nhất 1 tướng lên bàn cờ trước khi sao chép mã');
      return;
    }
    navigator.clipboard?.writeText(currentTeamCode);
    setCopiedCode(true);
    toast.success('Đã sao chép Team Code! Mở ĐTCL ➔ Công cụ lập đội ➔ Dán mã để dùng.');
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleCopyLink = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard?.writeText(window.location.href);
    toast.success('Đã sao chép liên kết Công cụ Lập Đội');
  };

  const handleImportTeamCode = () => {
    const raw = importCodeText.trim();
    const match = raw.match(/^02([0-9a-fA-F]{30})(TFTSet\d+)?$/);
    if (!match) {
      toast.error('Mã Team Code không hợp lệ (phải bắt đầu bằng 02 và đủ 30 ký tự hex)');
      return;
    }
    const hexBody = match[1].toLowerCase();
    const hexSlots: string[] = [];
    for (let i = 0; i < 30; i += 3) {
      const slot = hexBody.slice(i, i + 3);
      if (slot !== '000') hexSlots.push(slot);
    }

    const nextBoard: Array<BoardCellUnit | null> = Array(28).fill(null);
    let placed = 0;
    for (const hex of hexSlots) {
      const champ = champions.find((c) => c.hexIndex === hex);
      if (champ) {
        const emptyIdx = nextBoard.findIndex((c) => c === null);
        if (emptyIdx !== -1) {
          nextBoard[emptyIdx] = {
            apiName: champ.apiName,
            name: champ.name,
            cost: champ.cost,
            stars: 2,
            icon: champ.icon,
            items: [],
          };
          placed += 1;
        }
      }
    }
    if (placed === 0) {
      toast.error('Không tìm thấy tướng khớp trong Mùa 19 từ mã này');
      return;
    }
    commitBoard(nextBoard);
    setImportModalOpen(false);
    setImportCodeText('');
    toast.success(`Đã nhập ${placed} tướng từ Team Code!`);
  };

  const handlePlaceChampion = (champ: AssetChampion) => {
    const targetIdx =
      selectedCell !== null && board[selectedCell] === null
        ? selectedCell
        : board.findIndex((c) => c === null);
    if (targetIdx === -1) {
      toast.error('Bàn cờ đã đầy');
      return;
    }
    const next = [...board];
    next[targetIdx] = {
      apiName: champ.apiName,
      name: champ.name,
      cost: champ.cost,
      stars: 2,
      icon: champ.icon,
      items: [],
    };
    commitBoard(next);
    setSelectedCell(targetIdx);
  };

  const handleEquipItem = (it: AssetItem) => {
    if (selectedCell === null || !board[selectedCell]) {
      toast.info('Hãy bấm chọn 1 tướng trên bàn cờ trước khi gắn trang bị');
      return;
    }
    const current = board[selectedCell]!;
    if (current.items.length >= 3) {
      toast.error('Mỗi tướng tối đa 3 trang bị');
      return;
    }
    const next = [...board];
    next[selectedCell] = {
      ...current,
      items: [...current.items, { apiName: it.apiName, name: it.name, icon: it.icon }],
    };
    commitBoard(next);
  };

  const handleCellClick = (idx: number) => {
    if (selectedCell !== null && selectedCell !== idx && board[selectedCell]) {
      // Move or swap unit to clicked hex
      const next = [...board];
      const moving = next[selectedCell];
      next[selectedCell] = next[idx];
      next[idx] = moving;
      commitBoard(next);
      setSelectedCell(idx);
      return;
    }
    setSelectedCell(selectedCell === idx ? null : idx);
  };

  const handleRemoveUnit = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!board[idx]) return;
    const next = [...board];
    next[idx] = null;
    commitBoard(next);
    if (selectedCell === idx) setSelectedCell(null);
  };

  const filteredChampions = useMemo(() => {
    const q = champSearch.trim().toLowerCase();
    return [...champions]
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .sort((a, b) =>
        champSort === 'cost' ? a.cost - b.cost || a.name.localeCompare(b.name) : a.name.localeCompare(b.name),
      );
  }, [champions, champSearch, champSort]);

  const filteredItems = useMemo(() => {
    return items.filter((it) => {
      if (itemFilter === 'all') return true;
      return classifyItem(it) === itemFilter;
    });
  }, [items, itemFilter]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
        <p className="text-sm text-zinc-400">Đang khởi tạo Công cụ Lập Đội Mùa {setNum}...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Toolbar */}
      <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            href={guide?.compSlug ? `/tft/comps/${encodeURIComponent(guide.compSlug)}` : '/tft/comps'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-200 text-xs font-bold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </Link>

          <span className="px-3 py-1.5 rounded-xl bg-zinc-900 border border-white/10 text-xs font-extrabold text-amber-300">
            Mùa {setNum}
          </span>

          {guide && (
            <span className="text-xs sm:text-sm font-black text-white uppercase tracking-wide truncate max-w-[260px]">
              BUILDER: {guide.title}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Names toggle */}
          <button
            type="button"
            onClick={() => setShowNames((v) => !v)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              showNames
                ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                : 'bg-zinc-900 border-white/10 text-zinc-400'
            }`}
          >
            Tên tướng
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 flex items-center justify-center disabled:opacity-35 cursor-pointer"
            title="Hoàn tác"
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleRedo}
            disabled={future.length === 0}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 flex items-center justify-center disabled:opacity-35 cursor-pointer"
            title="Làm lại"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleClear}
            className="px-3 h-9 rounded-xl bg-zinc-900 hover:bg-rose-950/50 border border-white/10 text-zinc-300 hover:text-rose-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
            title="Xóa bàn cờ"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Xóa</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="w-9 h-9 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-amber-400 flex items-center justify-center cursor-pointer"
            title="Sao chép liên kết"
          >
            <Link2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleCopyTeamCode}
            className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition ${
              copiedCode
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                : 'bg-zinc-900 hover:bg-zinc-800 border-white/10 text-amber-400'
            }`}
            title="Sao chép Team Code"
          >
            {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="w-9 h-9 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 flex items-center justify-center cursor-pointer"
            title="Nhập Team Code"
          >
            <Upload className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Workspace: Traits (Left) | 4x7 Hex Board (Center) | Augments/Alt/Components (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Traits + Unit Count + Gold */}
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-3 space-y-2.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
            Tộc / Hệ
          </div>
          {activeTraits.length === 0 ? (
            <p className="text-xs text-zinc-500">Chưa có tướng trên bàn cờ</p>
          ) : (
            <div className="flex flex-wrap lg:flex-col gap-1.5">
              {activeTraits.slice(0, 9).map((tr) => (
                <div
                  key={tr.apiName}
                  className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/90 border border-white/10 px-2.5 py-1.5"
                  title={tr.name}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <img src={tr.icon} alt={tr.name} className="w-4 h-4 object-contain shrink-0" />
                    <span className="text-xs font-semibold text-zinc-200 truncate">{tr.name}</span>
                  </div>
                  <span className="text-xs font-black text-amber-300 shrink-0">{tr.count}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-bold text-zinc-300">
            <span className="inline-flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              {unitCount}
            </span>
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Coins className="w-3.5 h-3.5" />
              {totalGold}
            </span>
          </div>
        </div>

        {/* Center: Interactive 4x7 Hex Board */}
        <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-3 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Bấm vào ô để chọn / di chuyển tướng</span>
            {selectedCell !== null && board[selectedCell] && (
              <span className="text-amber-300 font-bold">
                Đang chọn: {board[selectedCell]?.name} (bấm trang bị bên dưới để gắn)
              </span>
            )}
          </div>

          <div className="overflow-x-auto pb-2 custom-dark-scrollbar">
            <div className="min-w-[340px] max-w-[600px] mx-auto space-y-1.5">
              {[0, 1, 2, 3].map((rIdx) => (
                <div
                  key={rIdx}
                  className={`grid grid-cols-7 gap-1 sm:gap-2 ${
                    rIdx % 2 === 1 ? 'translate-x-3 sm:translate-x-5' : ''
                  }`}
                >
                  {[0, 1, 2, 3, 4, 5, 6].map((cIdx) => {
                    const idx = rIdx * 7 + cIdx;
                    const cellUnit = board[idx];
                    const isSelected = selectedCell === idx;
                    const ring = cellUnit
                      ? COST_HEX_COLOR[cellUnit.cost] || '#71717a'
                      : isSelected
                        ? '#f59e0b'
                        : '#27272a';

                    return (
                      <div key={idx} className="flex flex-col items-center">
                        <div className="h-3 flex items-center justify-center gap-0.5 mb-0.5">
                          {cellUnit && cellUnit.stars >= 3 &&
                            Array.from({ length: 3 }).map((_, s) => (
                              <Star key={s} className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                            ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCellClick(idx)}
                          className={`group relative w-11 h-12 sm:w-14 sm:h-16 flex items-center justify-center cursor-pointer transition-transform ${
                            isSelected ? 'scale-105' : 'hover:scale-105'
                          }`}
                        >
                          <div
                            className="absolute inset-0"
                            style={{ clipPath: HEX_CLIP, backgroundColor: ring }}
                          />
                          <div
                            className="relative w-[calc(100%-4px)] h-[calc(100%-4px)] overflow-hidden bg-zinc-900/90 flex items-center justify-center"
                            style={{ clipPath: HEX_CLIP }}
                          >
                            {cellUnit && (
                              <>
                                <img
                                  src={cellUnit.icon}
                                  alt={cellUnit.name}
                                  className="w-full h-full object-cover"
                                />
                                {showNames && (
                                  <div className="absolute inset-x-0 bottom-1.5 bg-black/75 px-0.5 py-0.5 text-center">
                                    <span className="block text-[9px] sm:text-[10px] font-bold text-white leading-none truncate">
                                      {cellUnit.name}
                                    </span>
                                  </div>
                                )}
                              </>
                            )}
                          </div>

                          {cellUnit && isSelected && (
                            <span
                              onClick={(e) => handleRemoveUnit(idx, e)}
                              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center shadow z-20"
                              title="Xóa tướng khỏi ô"
                            >
                              <X className="w-2.5 h-2.5" />
                            </span>
                          )}
                        </button>

                        {cellUnit && cellUnit.items.length > 0 && (
                          <div className="flex items-center justify-center gap-0.5 -mt-1.5 z-10">
                            {cellUnit.items.slice(0, 3).map((eq, iIdx) => (
                              <img
                                key={`${eq.apiName}-${iIdx}`}
                                src={eq.icon}
                                alt={eq.name}
                                title={`${eq.name} (bấm để gỡ)`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const next = [...board];
                                  const cur = next[idx];
                                  if (!cur) return;
                                  next[idx] = {
                                    ...cur,
                                    items: cur.items.filter((_, k) => k !== iIdx),
                                  };
                                  commitBoard(next);
                                }}
                                className="w-4 h-4 rounded border border-zinc-800 bg-zinc-950 object-cover cursor-pointer hover:border-rose-400"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Augments, Alt Builds, Components */}
        <div className="lg:col-span-3 space-y-3">
          {guide?.augments && guide.augments.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-3.5 space-y-2.5">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Lõi Công Nghệ
              </h3>
              <div className="grid grid-cols-4 gap-2 justify-items-center">
                {guide.augments.map((aug, idx) => (
                  <img
                    key={`${aug.apiName}-${idx}`}
                    src={aug.icon}
                    alt={aug.name}
                    title={aug.name}
                    className="w-9 h-9 rounded-lg bg-zinc-900 border border-white/10 p-0.5 object-contain"
                  />
                ))}
              </div>
            </div>
          )}

          {guide?.altBuilds && guide.altBuilds.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-3.5 space-y-2.5">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Đồ Thay Thế
              </h3>
              <div className="flex flex-wrap justify-center gap-2.5">
                {guide.altBuilds.map((u, idx) => (
                  <div key={`${u.apiName}-${idx}`} className="flex flex-col items-center gap-1">
                    <img
                      src={u.icon}
                      alt={u.name}
                      className="w-10 h-10 rounded-xl border border-white/15 object-cover"
                    />
                    <div className="flex gap-0.5">
                      {u.items.slice(0, 3).map((it, i) => (
                        <img
                          key={`${it.apiName}-${i}`}
                          src={it.icon}
                          alt={it.name}
                          title={it.name}
                          className="w-4 h-4 rounded border border-zinc-800 object-cover"
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-[#0b0e17]/95 p-3.5 space-y-2.5">
            <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
              Mảnh Trang Bị Cần
            </h3>
            {componentsCount.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center">Chưa gắn trang bị ghép</p>
            ) : (
              <div className="flex flex-wrap justify-center gap-2">
                {componentsCount.map((c) => (
                  <div
                    key={c.apiName}
                    className="relative rounded-lg border border-white/10 bg-zinc-900 p-0.5"
                    title={c.name}
                  >
                    <img src={c.icon} alt={c.name} className="w-8 h-8 rounded object-cover" />
                    <span className="absolute -bottom-1 -right-1 px-1 rounded bg-zinc-950 border border-white/20 text-[10px] font-black text-amber-300">
                      ×{c.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Pickers: Champions + Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Champions Picker */}
        <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={champSearch}
                onChange={(e) => setChampSearch(e.target.value)}
                placeholder="Tìm tướng để đặt lên bàn cờ..."
                className="w-full rounded-xl bg-zinc-950 border border-white/10 pl-9 pr-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setChampSort('cost')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  champSort === 'cost' ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
                }`}
              >
                Theo Giá
              </button>
              <button
                type="button"
                onClick={() => setChampSort('name')}
                className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  champSort === 'name' ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
                }`}
              >
                Theo Tên
              </button>
            </div>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-1.5 max-h-[260px] overflow-y-auto pr-1 custom-dark-scrollbar">
            {filteredChampions.map((c) => {
              const border = COST_HEX_COLOR[c.cost] || '#71717a';
              return (
                <button
                  key={c.apiName}
                  type="button"
                  onClick={() => handlePlaceChampion(c)}
                  className="group relative aspect-square rounded-xl overflow-hidden border-2 bg-zinc-950 cursor-pointer hover:scale-105 transition-transform"
                  style={{ borderColor: border }}
                  title={`${c.name} (${c.cost} vàng)`}
                >
                  <img src={c.icon} alt={c.name} className="w-full h-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Items Picker */}
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#0b0e17]/95 p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Tất cả'],
                ['craftable', 'Đồ ghép'],
                ['radiant', 'Ánh sáng'],
                ['artifact', 'Tạo tác'],
                ['other', 'Khác'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setItemFilter(k)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  itemFilter === k ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-900 text-zinc-300'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-[260px] overflow-y-auto pr-1 custom-dark-scrollbar">
            {filteredItems.map((it) => (
              <button
                key={it.apiName}
                type="button"
                onClick={() => handleEquipItem(it)}
                className="aspect-square rounded-xl overflow-hidden border border-white/15 bg-zinc-950 hover:border-amber-400 hover:scale-105 transition-transform cursor-pointer"
                title={it.name}
              >
                <img src={it.icon} alt={it.name} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Import Team Code Modal */}
      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setImportModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-800 bg-[#0b0e17] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-white">Nhập Team Code ĐTCL</h3>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={importCodeText}
              onChange={(e) => setImportCodeText(e.target.value)}
              placeholder="Dán mã 02...TFTSet19 vào đây"
              className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3.5 py-2.5 text-base sm:text-sm text-white font-mono focus:outline-none focus:border-amber-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-400 hover:text-white cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleImportTeamCode}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold cursor-pointer"
              >
                Nhập vào bàn cờ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

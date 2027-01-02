'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  Coins,
  Copy,
  Link2,
  Lock,
  LogIn,
  Plus,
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
  category?: 'craftable' | 'radiant' | 'artifact' | 'other';
}

interface AssetTrait {
  id?: string;
  apiName: string;
  name: string;
  icon: string;
}

interface AssetAugment {
  apiName: string;
  name: string;
  description: string;
  tier: number; // 1=Silver, 2=Gold, 3=Prismatic
  stages: string[];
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
  if (it.category) return it.category;
  const api = it.apiName.toLowerCase();
  if (api.includes('radiant')) return 'radiant';
  if (api.includes('ornn') || api.includes('artifact')) return 'artifact';
  if (api.includes('emblem')) return 'other';
  if (Array.isArray(it.composition) && it.composition.length === 2) return 'craftable';
  return 'other';
}

function getAugmentTierStyle(tier: number) {
  if (tier === 1) {
    return {
      label: 'Bạc',
      badge: 'bg-zinc-300 text-zinc-900',
      ring: 'border-zinc-400/50',
      iconBg: 'bg-zinc-900',
      overlayGradient: 'from-slate-100 via-zinc-300 to-slate-400',
    };
  }
  if (tier === 3) {
    return {
      label: 'Kim cương',
      badge: 'bg-gradient-to-r from-cyan-300 via-fuchsia-300 to-amber-200 text-zinc-950',
      ring: 'border-cyan-300/60',
      iconBg: 'bg-zinc-950',
      overlayGradient: 'from-cyan-300 via-fuchsia-300 to-amber-200',
    };
  }
  return {
    label: 'Vàng',
    badge: 'bg-amber-400 text-zinc-950',
    ring: 'border-amber-400/60',
    iconBg: 'bg-zinc-950',
    overlayGradient: 'from-yellow-300 via-amber-400 to-orange-400',
  };
}

function TintedAugmentImg({
  src,
  alt,
  tier,
  title,
  onError,
  className = 'w-10 h-10',
}: {
  src: string;
  alt: string;
  tier: number;
  title?: string;
  onError?: () => void;
  className?: string;
}) {
  const ts = getAugmentTierStyle(tier);
  return (
    <div
      title={title}
      className={`relative ${className} rounded-lg overflow-hidden bg-black isolate shrink-0`}
    >
      <img
        src={src}
        alt={alt}
        onError={onError}
        style={{ filter: 'grayscale(1) brightness(1.65) contrast(1.5)' }}
        className="w-full h-full object-contain"
      />
      <div
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${ts.overlayGradient} mix-blend-multiply`}
      />
    </div>
  );
}

export default function TftTeamBuilder({
  initialCompSlug,
}: {
  initialCompSlug?: string;
}) {
  const [loading, setLoading] = useState(true);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [setNum, setSetNum] = useState(19);
  const [guide, setGuide] = useState<AcademyGuideDto | null>(null);
  const [customTitle, setCustomTitle] = useState<string>('');
  const [champions, setChampions] = useState<AssetChampion[]>([]);
  const [items, setItems] = useState<AssetItem[]>([]);
  const [traits, setTraits] = useState<AssetTrait[]>([]);
  const [allAugments, setAllAugments] = useState<AssetAugment[]>([]);

  // 28 cells (4x7)
  const [board, setBoard] = useState<Array<BoardCellUnit | null>>(() => Array(28).fill(null));
  const [history, setHistory] = useState<Array<Array<BoardCellUnit | null>>>([]);
  const [future, setFuture] = useState<Array<Array<BoardCellUnit | null>>>([]);
  const [selectedCell, setSelectedCell] = useState<number | null>(null);
  const [selectedAugments, setSelectedAugments] = useState<AssetAugment[]>([]);

  const [showNames, setShowNames] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [champSearch, setChampSearch] = useState('');
  const [champSort, setChampSort] = useState<'cost' | 'name'>('cost');
  const [selectedTraitFilter, setSelectedTraitFilter] = useState<{ apiName: string; name: string } | null>(null);
  const [itemFilter, setItemFilter] = useState<'all' | 'craftable' | 'radiant' | 'artifact' | 'other'>('craftable');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importCodeText, setImportCodeText] = useState('');

  // Augment Picker Modal
  const [augmentModalOpen, setAugmentModalOpen] = useState(false);
  const [augSearch, setAugSearch] = useState('');
  const [augTierFilter, setAugTierFilter] = useState<'all' | 1 | 2 | 3>('all');
  const [augStageFilter, setAugStageFilter] = useState<'all' | '2-1' | '3-2' | '4-2'>('all');
  const [hoveredAugment, setHoveredAugment] = useState<AssetAugment | null>(null);
  const [brokenAugIcons, setBrokenAugIcons] = useState<Record<string, boolean>>({});
  const [altBuildStars, setAltBuildStars] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setRequiresAuth(false);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setRequiresAuth(true);
      setLoading(false);
      return;
    }

    const qs = new URLSearchParams({ set: '19', includeAssets: '1' });
    if (initialCompSlug) qs.set('slug', initialCompSlug);

    fetch(`/api/tft/academy?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          if (active) setRequiresAuth(true);
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (!active || !data?.success) return;
        setSetNum(data.set || 19);
        setChampions(Array.isArray(data.allChampions) ? data.allChampions : []);
        setItems(Array.isArray(data.allItems) ? data.allItems : []);
        setTraits(Array.isArray(data.allTraits) ? data.allTraits : []);
        const augAssets: AssetAugment[] = Array.isArray(data.allAugments) ? data.allAugments : [];
        setAllAugments(augAssets);

        const g: AcademyGuideDto | null =
          Array.isArray(data.guides) && data.guides.length > 0 ? data.guides[0] : null;
        setGuide(g);

        if (g?.augments && g.augments.length > 0) {
          const augByApi = new Map(augAssets.map((a) => [a.apiName, a]));
          setSelectedAugments(
            g.augments.slice(0, 8).map((a) => {
              const found = augByApi.get(a.apiName);
              return (
                found || {
                  apiName: a.apiName,
                  name: a.name,
                  description: a.description || '',
                  tier: 2,
                  stages: [],
                  icon: a.icon,
                }
              );
            }),
          );
        }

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
    setGuide(null);
    setCustomTitle('Đội hình tùy chỉnh');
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
    traits.forEach((t) => {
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
    setGuide(null);
    setCustomTitle('Đội hình từ Team Code');
    setSelectedTraitFilter(null);
    setImportModalOpen(false);
    setImportCodeText('');
    toast.success(`Đã nhập ${placed} tướng từ Team Code!`);
  };

  const handlePlaceChampion = (champ: AssetChampion, explicitIdx?: number) => {
    const targetIdx =
      typeof explicitIdx === 'number'
        ? explicitIdx
        : selectedCell !== null && board[selectedCell] === null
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

  const handleEquipItem = (it: AssetItem, explicitIdx?: number) => {
    const targetIdx = typeof explicitIdx === 'number' ? explicitIdx : selectedCell;
    if (targetIdx === null || !board[targetIdx]) {
      toast.info('Hãy chọn hoặc kéo thả trang bị trực tiếp vào 1 tướng trên bàn cờ');
      return;
    }
    const current = board[targetIdx]!;
    if (current.items.length >= 3) {
      toast.error('Mỗi tướng tối đa 3 trang bị');
      return;
    }
    const next = [...board];
    next[targetIdx] = {
      ...current,
      items: [...current.items, { apiName: it.apiName, name: it.name, icon: it.icon }],
    };
    commitBoard(next);
  };

  const handleCellClick = (idx: number) => {
    if (selectedCell !== null && selectedCell !== idx && board[selectedCell]) {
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

  const handleCellDrop = (idx: number, e: React.DragEvent) => {
    e.preventDefault();
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return;
      const payload = JSON.parse(raw);
      if (payload.type === 'champ') {
        const champ = champLookup.get(payload.apiName);
        if (champ) handlePlaceChampion(champ, idx);
      } else if (payload.type === 'board_unit' && typeof payload.fromIdx === 'number') {
        if (payload.fromIdx === idx) return;
        const next = [...board];
        const moving = next[payload.fromIdx];
        next[payload.fromIdx] = next[idx];
        next[idx] = moving;
        commitBoard(next);
        setSelectedCell(idx);
      } else if (payload.type === 'item') {
        const it = itemLookup.get(payload.apiName);
        if (it) handleEquipItem(it, idx);
      }
    } catch {
      // ignore invalid drop
    }
  };

  const handleRemoveUnit = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!board[idx]) return;
    const next = [...board];
    next[idx] = null;
    commitBoard(next);
    if (selectedCell === idx) setSelectedCell(null);
  };

  const champMatchesTrait = (c: AssetChampion) => {
    if (!selectedTraitFilter) return true;
    return c.traits.some((tKey) => {
      const tm = traitLookup.get(tKey);
      return (
        tKey === selectedTraitFilter.apiName ||
        tm?.apiName === selectedTraitFilter.apiName ||
        tm?.name === selectedTraitFilter.name
      );
    });
  };

  const itemMatchesTrait = (it: AssetItem) => {
    if (!selectedTraitFilter) return true;
    const cleanTrait = selectedTraitFilter.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const apiClean = it.apiName.toLowerCase();
    const nameClean = it.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    return (
      apiClean.includes(cleanTrait) ||
      nameClean.includes(cleanTrait)
    );
  };

  const filteredChampions = useMemo(() => {
    const q = champSearch.trim().toLowerCase();
    return [...champions]
      .filter((c) => !q || c.name.toLowerCase().includes(q))
      .sort((a, b) => {
        // Khi đang lọc theo Tộc/Hệ, đẩy toàn bộ tướng khớp lên đầu hàng trước
        if (selectedTraitFilter) {
          const aMatch = champMatchesTrait(a) ? 1 : 0;
          const bMatch = champMatchesTrait(b) ? 1 : 0;
          if (aMatch !== bMatch) return bMatch - aMatch;
        }
        return champSort === 'cost'
          ? a.cost - b.cost || a.name.localeCompare(b.name)
          : a.name.localeCompare(b.name);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [champions, champSearch, champSort, selectedTraitFilter, traitLookup]);

  const filteredItems = useMemo(() => {
    const base = items.filter((it) => {
      if (itemFilter === 'all') return true;
      return classifyItem(it) === itemFilter;
    });
    if (!selectedTraitFilter) return base;
    // Khi đang lọc theo Tộc/Hệ, đẩy Ấn / trang bị liên quan lên đầu hàng
    return [...base].sort((a, b) => {
      const aMatch = itemMatchesTrait(a) ? 1 : 0;
      const bMatch = itemMatchesTrait(b) ? 1 : 0;
      return bMatch - aMatch;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, itemFilter, selectedTraitFilter]);

  const filteredModalAugments = useMemo(() => {
    const q = augSearch.trim().toLowerCase();
    const orderMap = new Map(selectedAugments.map((s, idx) => [s.apiName, idx]));
    return [...allAugments]
      .filter((a) => {
        if (augTierFilter !== 'all' && a.tier !== augTierFilter) return false;
        if (augStageFilter !== 'all' && a.stages.length > 0 && !a.stages.includes(augStageFilter)) {
          return false;
        }
        if (!q) return true;
        return a.name.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const aIdx = orderMap.get(a.apiName);
        const bIdx = orderMap.get(b.apiName);
        const aPicked = aIdx !== undefined;
        const bPicked = bIdx !== undefined;
        if (aPicked && bPicked) return (aIdx as number) - (bIdx as number);
        if (aPicked) return -1;
        if (bPicked) return 1;
        return 0;
      });
  }, [allAugments, selectedAugments, augSearch, augTierFilter, augStageFilter]);

  const toggleAugmentSelection = (aug: AssetAugment) => {
    setSelectedAugments((prev) => {
      const exists = prev.some((x) => x.apiName === aug.apiName);
      if (exists) return prev.filter((x) => x.apiName !== aug.apiName);
      if (prev.length >= 8) {
        toast.info('Chọn tối đa 8 lõi công nghệ');
        return prev;
      }
      return [...prev, aug];
    });
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-3">
        <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
        <p className="text-sm text-zinc-400">Đang khởi tạo Công cụ Lập Đội Mùa {setNum}...</p>
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-extrabold text-white">Vui lòng đăng nhập</h2>
        <p className="text-sm text-zinc-400">
          Bạn cần đăng nhập để sử dụng Công cụ Lập Đội ĐTCL (TFT Team Builder).
        </p>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs sm:text-sm transition"
        >
          <LogIn className="w-4 h-4" />
          <span>Đăng nhập ngay</span>
        </Link>
      </div>
    );
  }

  const headerTitle = guide?.title || customTitle || 'Đội hình mới';

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 space-y-4">
      {/* Top Toolbar */}
      <div className="rounded-2xl border border-white/10 bg-[#121216] px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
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

          <span className="text-xs sm:text-sm font-black text-white uppercase tracking-wide truncate max-w-[260px]">
            BUILDER: {headerTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
        {/* Left: Clickable Traits + Unit Count + Gold */}
        <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#121216] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
              Tộc / Hệ
            </span>
            {selectedTraitFilter && (
              <button
                type="button"
                onClick={() => setSelectedTraitFilter(null)}
                className="text-[10px] font-bold text-amber-400 hover:underline cursor-pointer"
              >
                Bỏ lọc
              </button>
            )}
          </div>
          {activeTraits.length === 0 ? (
            <p className="text-xs text-zinc-500">Chưa có tướng trên bàn cờ</p>
          ) : (
            <div className="flex flex-wrap lg:flex-col gap-1.5">
              {activeTraits.slice(0, 9).map((tr) => {
                const isActiveFilter = selectedTraitFilter?.apiName === tr.apiName;
                return (
                  <button
                    key={tr.apiName}
                    type="button"
                    onClick={() =>
                      setSelectedTraitFilter(isActiveFilter ? null : { apiName: tr.apiName, name: tr.name })
                    }
                    className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition cursor-pointer ${
                      isActiveFilter
                        ? 'bg-amber-500/20 border-amber-400 text-white'
                        : 'bg-zinc-900/90 border-white/10 hover:border-white/25 text-zinc-200'
                    }`}
                    title={`Nhấn để lọc tướng & ấn ${tr.name}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <img src={tr.icon} alt={tr.name} className="w-4 h-4 object-contain shrink-0" />
                      <span className="text-xs font-semibold truncate">{tr.name}</span>
                    </div>
                    <span className="text-xs font-black text-amber-300 shrink-0">{tr.count}</span>
                  </button>
                );
              })}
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

        {/* Center: Interactive Drag & Drop 4x7 Hex Board */}
        <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#121216] p-3 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
            <span>Kéo thả tướng vào ô hoặc kéo trang bị trực tiếp lên tướng</span>
            {selectedCell !== null && board[selectedCell] && (
              <div className="flex items-center gap-2">
                <span className="text-amber-300 font-bold">
                  {board[selectedCell]?.name} ({board[selectedCell]?.stars || 2}★)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = [...board];
                    const cur = next[selectedCell];
                    if (!cur) return;
                    const nextStars = cur.stars >= 4 ? 1 : (cur.stars || 2) + 1;
                    next[selectedCell] = { ...cur, stars: nextStars };
                    commitBoard(next);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold hover:bg-amber-500/30 cursor-pointer"
                  title="Đổi số sao (1★ → 4★)"
                >
                  Đổi sao ★
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto pb-2 custom-dark-scrollbar">
            <div className="min-w-[330px] max-w-[470px] mx-auto -space-y-1">
              {[0, 1, 2, 3].map((rIdx) => (
                <div
                  key={rIdx}
                  className={`grid grid-cols-7 gap-0.5 sm:gap-1 ${
                    rIdx % 2 === 1 ? 'translate-x-2.5 sm:translate-x-3.5' : ''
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
                      <div
                        key={idx}
                        className="relative flex flex-col items-center pt-1.5"
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => handleCellDrop(idx, e)}
                      >
                        {cellUnit && cellUnit.stars >= 3 && (
                          <div className="absolute top-0 z-20 flex items-center justify-center gap-0.5 px-1 py-0.5 rounded bg-amber-400 text-zinc-950 shadow">
                            {Array.from({ length: Math.min(4, cellUnit.stars) }).map((_, s) => (
                              <Star key={s} className="w-2 h-2 fill-zinc-950" />
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          draggable={Boolean(cellUnit)}
                          onDragStart={(e) => {
                            if (!cellUnit) return;
                            e.dataTransfer.setData(
                              'application/json',
                              JSON.stringify({ type: 'board_unit', fromIdx: idx }),
                            );
                          }}
                          onClick={() => handleCellClick(idx)}
                          className={`group relative w-11 h-12 sm:w-[54px] sm:h-[62px] flex items-center justify-center cursor-pointer transition-transform ${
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
                                  className="w-full h-full object-cover pointer-events-none"
                                />
                                {showNames && (
                                  <div className="absolute inset-x-0 bottom-1.5 bg-black/75 px-0.5 py-0.5 text-center pointer-events-none">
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

        {/* Right: Clickable Augments, Alt Builds, Components */}
        <div className="lg:col-span-3 space-y-3">
          <button
            type="button"
            onClick={() => setAugmentModalOpen(true)}
            className="w-full text-left rounded-2xl border border-white/10 hover:border-amber-500/40 bg-[#121216] p-3.5 space-y-2.5 transition cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Lõi Công Nghệ ({selectedAugments.length}/8)
              </h3>
              <span className="text-[10px] font-bold text-amber-400 group-hover:underline inline-flex items-center gap-0.5">
                <Plus className="w-3 h-3" /> Chọn lõi
              </span>
            </div>
            {selectedAugments.length > 0 ? (
              <div className="grid grid-cols-4 gap-2 justify-items-center">
                {selectedAugments.slice(0, 8).map((aug, idx) => {
                  const ts = getAugmentTierStyle(aug.tier);
                  return (
                    <div
                      key={`${aug.apiName}-${idx}`}
                      className={`rounded-lg border p-0.5 bg-black ${ts.ring}`}
                    >
                      <TintedAugmentImg
                        src={aug.icon}
                        alt={aug.name}
                        tier={aug.tier}
                        title={`${aug.name} (${ts.label})`}
                        className="w-8 h-8"
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 text-center py-2">
                Bấm để chọn tối đa 8 Lõi Công Nghệ
              </p>
            )}
          </button>

          {guide?.altBuilds && guide.altBuilds.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-[#121216] p-3.5 space-y-2.5">
              <h3 className="text-xs font-extrabold text-white text-center uppercase tracking-wider">
                Đồ Thay Thế
              </h3>
              <div className="flex flex-wrap justify-center gap-3">
                {guide.altBuilds.map((u, idx) => {
                  const altKey = `${u.apiName}-${idx}`;
                  const starCount = altBuildStars[altKey] ?? (u.stars || 2);
                  return (
                    <button
                      key={altKey}
                      type="button"
                      onClick={() =>
                        setAltBuildStars((prev) => ({
                          ...prev,
                          [altKey]: starCount >= 4 ? 1 : starCount + 1,
                        }))
                      }
                      title="Bấm để chuyển mốc sao (1★ → 2★ → 3★ → 4★)"
                      className="relative flex flex-col items-center gap-1 pt-2 cursor-pointer hover:scale-105 transition-transform"
                    >
                      {starCount >= 3 && (
                        <div className="absolute top-0 z-10 flex items-center gap-0.5 px-1 py-0.5 rounded bg-amber-400 text-zinc-950 shadow">
                          {Array.from({ length: Math.min(4, starCount) }).map((_, s) => (
                            <Star key={s} className="w-2 h-2 fill-zinc-950" />
                          ))}
                        </div>
                      )}
                      <img
                        src={u.icon}
                        alt={u.name}
                        className="w-11 h-11 rounded-xl border-2 object-cover"
                        style={{ borderColor: COST_HEX_COLOR[u.cost] || '#71717a' }}
                      />
                      <div className="flex gap-0.5 -mt-2 z-10">
                        {u.items.slice(0, 3).map((it, i) => (
                          <img
                            key={`${it.apiName}-${i}`}
                            src={it.icon}
                            alt={it.name}
                            title={it.name}
                            className="w-4 h-4 rounded border border-zinc-800 bg-zinc-950 object-cover"
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-[#121216] p-3.5 space-y-2.5">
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
        <div className="lg:col-span-7 rounded-3xl border border-white/10 bg-[#121216] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 flex items-center gap-2">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={champSearch}
                onChange={(e) => setChampSearch(e.target.value)}
                placeholder={selectedTraitFilter ? `Đang lọc: ${selectedTraitFilter.name}...` : 'Tìm tướng hoặc kéo lên bàn cờ...'}
                className="w-full rounded-xl bg-zinc-950 border border-white/10 pl-9 pr-3 py-2 text-base sm:text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/50"
              />
              {selectedTraitFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedTraitFilter(null)}
                  className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-bold shrink-0 inline-flex items-center gap-1 cursor-pointer"
                >
                  <span>{selectedTraitFilter.name}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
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
              const matched = champMatchesTrait(c);
              return (
                <button
                  key={c.apiName}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/json',
                      JSON.stringify({ type: 'champ', apiName: c.apiName }),
                    );
                  }}
                  onClick={() => handlePlaceChampion(c)}
                  className={`group relative aspect-square rounded-xl overflow-hidden border-2 bg-zinc-950 cursor-grab active:cursor-grabbing transition-all ${
                    matched ? 'hover:scale-105 opacity-100' : 'opacity-20 grayscale'
                  }`}
                  style={{ borderColor: border }}
                  title={`${c.name} (${c.cost} vàng)`}
                >
                  <img src={c.icon} alt={c.name} className="w-full h-full object-cover pointer-events-none" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Items Picker */}
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-[#121216] p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'Tất cả'],
                ['craftable', 'Đồ ghép'],
                ['radiant', 'Ánh sáng'],
                ['artifact', 'Tạo tác'],
                ['other', 'Ấn & Khác'],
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
            {filteredItems.map((it) => {
              const matched = itemMatchesTrait(it);
              const cat = classifyItem(it);
              const catStyle =
                cat === 'radiant'
                  ? 'border-2 border-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.45)] ring-1 ring-amber-300/40'
                  : cat === 'artifact'
                    ? 'border-2 border-emerald-400/80 shadow-[0_0_8px_rgba(52,211,153,0.3)]'
                    : 'border border-white/15';
              return (
                <button
                  key={it.apiName}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/json',
                      JSON.stringify({ type: 'item', apiName: it.apiName }),
                    );
                  }}
                  onClick={() => handleEquipItem(it)}
                  className={`relative aspect-square rounded-xl overflow-hidden bg-zinc-950 hover:border-amber-300 cursor-grab active:cursor-grabbing transition-all ${catStyle} ${
                    matched ? 'hover:scale-105 opacity-100' : 'opacity-20 grayscale'
                  }`}
                  title={`${it.name}${cat === 'radiant' ? ' (Ánh Sáng)' : cat === 'artifact' ? ' (Tạo Tác)' : ''}`}
                >
                  <img src={it.icon} alt={it.name} className="w-full h-full object-cover pointer-events-none" />
                  {cat === 'radiant' && (
                    <span className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 bg-amber-400 rounded-tl-md shadow" />
                  )}
                  {cat === 'artifact' && (
                    <span className="pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 rounded-tl-md shadow" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Augment Picker Modal (Matching Screenshots 2 & 6) */}
      {augmentModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setAugmentModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl h-[82dvh] min-h-[420px] flex flex-col rounded-3xl border border-zinc-800 bg-[#121216] p-4 sm:p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={augSearch}
                  onChange={(e) => setAugSearch(e.target.value)}
                  placeholder="Tìm kiếm lõi công nghệ..."
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 pl-10 pr-4 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setAugmentModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs sm:text-sm cursor-pointer shrink-0"
              >
                Đóng
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'Tất cả'],
                    [1, 'Bạc'],
                    [2, 'Vàng'],
                    [3, 'Kim cương'],
                  ] as const
                ).map(([tierVal, label]) => (
                  <button
                    key={String(tierVal)}
                    type="button"
                    onClick={() => setAugTierFilter(tierVal)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      augTierFilter === tierVal
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'Tất cả vòng'],
                    ['2-1', '2-1'],
                    ['3-2', '3-2'],
                    ['4-2', '4-2'],
                  ] as const
                ).map(([st, label]) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAugStageFilter(st)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                      augStageFilter === st
                        ? 'bg-amber-500 text-zinc-950'
                        : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Description Banner when hovering an Augment */}
            {hoveredAugment && (() => {
              const ts = getAugmentTierStyle(hoveredAugment.tier);
              return (
                <div className={`rounded-xl border bg-zinc-950/95 px-3.5 py-2.5 flex items-start gap-3 ${ts.ring}`}>
                  {brokenAugIcons[hoveredAugment.apiName] ? (
                    <div className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 text-amber-400 ${ts.iconBg} ${ts.ring}`}>
                      <Star className="w-4 h-4" />
                    </div>
                  ) : (
                    <TintedAugmentImg
                      src={hoveredAugment.icon}
                      alt={hoveredAugment.name}
                      tier={hoveredAugment.tier}
                      onError={() =>
                        setBrokenAugIcons((prev) => ({ ...prev, [hoveredAugment.apiName]: true }))
                      }
                      className="w-9 h-9"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-extrabold text-white">{hoveredAugment.name}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${ts.badge}`}>
                        {ts.label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">
                      {hoveredAugment.description || 'Lõi công nghệ Mùa 19'}
                    </p>
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 overflow-y-auto pr-1 custom-dark-scrollbar flex-1 min-h-0 content-start">
              {filteredModalAugments.length === 0 ? (
                <div className="col-span-full py-12 text-center text-sm text-zinc-400">
                  Không tìm thấy lõi công nghệ phù hợp với bộ lọc hiện tại.
                </div>
              ) : (
                filteredModalAugments.slice(0, 120).map((aug) => {
                const pickIndex = selectedAugments.findIndex((s) => s.apiName === aug.apiName);
                const isPicked = pickIndex !== -1;
                const ts = getAugmentTierStyle(aug.tier);
                return (
                  <button
                    key={aug.apiName}
                    type="button"
                    onMouseEnter={() => setHoveredAugment(aug)}
                    onClick={() => toggleAugmentSelection(aug)}
                    className={`relative flex flex-col items-center justify-center gap-2 rounded-2xl border p-3 text-center transition cursor-pointer ${
                      isPicked
                        ? `bg-[#1c1c22] ${ts.ring} text-white shadow-lg`
                        : 'bg-[#17171c]/70 border-white/5 text-zinc-400 opacity-55 hover:opacity-100 hover:border-white/20'
                    }`}
                  >
                    {isPicked && (
                      <span className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center ${ts.badge}`}>
                        {pickIndex + 1}
                      </span>
                    )}
                    {brokenAugIcons[aug.apiName] ? (
                      <div className="w-10 h-10 rounded-xl bg-zinc-800/80 border border-white/10 flex items-center justify-center text-amber-400">
                        <Star className="w-5 h-5" />
                      </div>
                    ) : (
                      <TintedAugmentImg
                        src={aug.icon}
                        alt={aug.name}
                        tier={aug.tier}
                        onError={() =>
                          setBrokenAugIcons((prev) => ({ ...prev, [aug.apiName]: true }))
                        }
                        className="w-10 h-10"
                      />
                    )}
                    <span className="text-[11px] font-extrabold uppercase leading-tight line-clamp-2">
                      {aug.name}
                    </span>
                  </button>
                );
              })
              )}
            </div>
          </div>
        </div>
      )}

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
            <p className="text-xs text-zinc-400 leading-relaxed">
              Dán mã đội hình trong game ĐTCL (bắt đầu bằng <code className="text-amber-300">02...</code>) để tự động xếp các tướng lên bàn cờ.
            </p>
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

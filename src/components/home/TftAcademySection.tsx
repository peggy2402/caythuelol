'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  RefreshCw,
  Sparkles,
  Layers,
  Shield,
  Package,
  ChevronDown,
  ChevronUp,
  Compass,
  Lightbulb,
  Star,
  AlertCircle,
} from 'lucide-react';

interface AcademyItem {
  apiName: string;
  name: string;
  icon: string;
}

interface AcademyUnit {
  apiName: string;
  name: string;
  cost: number;
  stars: number;
  boardIndex?: number;
  trait?: string;
  icon: string;
  items: AcademyItem[];
}

interface AcademyGuide {
  id: string;
  compSlug: string;
  title: string;
  metaTitle: string;
  tier: string;
  style: string;
  difficulty: string;
  set: number;
  mainChampion: { apiName: string; name: string; cost: number; icon: string };
  mainItem: AcademyItem | null;
  mainTrait: AcademyItem | null;
  earlyComp: AcademyUnit[];
  finalComp: AcademyUnit[];
  augments: Array<AcademyItem & { description?: string; disabled?: boolean }>;
  augmentTypes: string[];
  augmentsTip: string;
  carousel: AcademyItem[];
  tips: Array<{ stage: string; tip: string }>;
}

interface TierlistCategory {
  id: string;
  type: string;
  tiers: Record<string, AcademyItem[]>;
}

const TIER_STYLES: Record<string, { badge: string; box: string; label: string }> = {
  S: {
    badge: 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_0_20px_rgba(244,63,94,0.35)]',
    box: 'border-rose-500/30 bg-rose-950/10',
    label: 'S TIER',
  },
  A: {
    badge: 'bg-gradient-to-br from-orange-400 to-amber-600 text-zinc-950 shadow-[0_0_16px_rgba(249,115,22,0.3)]',
    box: 'border-orange-500/30 bg-orange-950/10',
    label: 'A TIER',
  },
  B: {
    badge: 'bg-gradient-to-br from-yellow-400 to-amber-400 text-zinc-950',
    box: 'border-yellow-500/25 bg-yellow-950/10',
    label: 'B TIER',
  },
  C: {
    badge: 'bg-gradient-to-br from-emerald-400 to-teal-500 text-zinc-950',
    box: 'border-emerald-500/25 bg-emerald-950/10',
    label: 'C TIER',
  },
  X: {
    badge: 'bg-gradient-to-br from-cyan-400 to-sky-500 text-zinc-950',
    box: 'border-cyan-500/25 bg-cyan-950/10',
    label: 'X TIER',
  },
};

const COST_BORDER: Record<number, string> = {
  1: 'border-zinc-500',
  2: 'border-emerald-500',
  3: 'border-sky-500',
  4: 'border-purple-500',
  5: 'border-amber-400',
};

const ITEM_TYPE_LABEL: Record<string, string> = {
  craftables: 'Trang bị ghép',
  radiants: 'Trang bị Ánh Sáng',
  ornns: 'Tạo tác Ornn',
  emblems: 'Ấn Tộc / Hệ',
};

export default function TftAcademySection() {
  const [subTab, setSubTab] = useState<'comps' | 'items' | 'augments'>('comps');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [patch, setPatch] = useState('19.2b');
  const [setNum, setSetNum] = useState(19);
  const [guides, setGuides] = useState<AcademyGuide[]>([]);
  const [itemsTierlist, setItemsTierlist] = useState<TierlistCategory[]>([]);
  const [augmentsTierlist, setAugmentsTierlist] = useState<TierlistCategory[]>([]);
  const [search, setSearch] = useState('');
  const [styleFilter, setStyleFilter] = useState('ALL');
  const [selectedGuideId, setSelectedGuideId] = useState<string | null>(null);
  const [itemCatType, setItemCatType] = useState('craftables');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/tft/academy?set=19');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Không thể tải dữ liệu TFTAcademy');
      }
      setPatch(data.patch || '19.2b');
      setSetNum(data.set || 19);
      const list: AcademyGuide[] = Array.isArray(data.guides) ? data.guides : [];
      setGuides(list);
      setItemsTierlist(Array.isArray(data.itemsTierlist) ? data.itemsTierlist : []);
      setAugmentsTierlist(Array.isArray(data.augmentsTierlist) ? data.augmentsTierlist : []);
      if (list.length > 0 && !selectedGuideId) {
        setSelectedGuideId(list[0].id);
      }
    } catch (err: any) {
      setError(err?.message || 'Lỗi tải dữ liệu TFTAcademy');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stylesList = useMemo(() => {
    const s = new Set<string>();
    guides.forEach((g) => {
      if (g.style) s.add(g.style);
    });
    return ['ALL', ...Array.from(s)];
  }, [guides]);

  const filteredGuides = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guides.filter((g) => {
      if (styleFilter !== 'ALL' && g.style !== styleFilter) return false;
      if (!q) return true;
      const inTitle = g.title.toLowerCase().includes(q) || g.metaTitle.toLowerCase().includes(q);
      const inUnits = g.finalComp.some((u) => u.name.toLowerCase().includes(q));
      return inTitle || inUnits;
    });
  }, [guides, search, styleFilter]);

  const groupedByTier = useMemo(() => {
    const tiers = ['S', 'A', 'B', 'C', 'X'];
    const map: Record<string, AcademyGuide[]> = { S: [], A: [], B: [], C: [], X: [] };
    for (const g of filteredGuides) {
      const t = tiers.includes(g.tier) ? g.tier : 'X';
      map[t].push(g);
    }
    return map;
  }, [filteredGuides]);

  const selectedGuide = useMemo(
    () => guides.find((g) => g.id === selectedGuideId) || filteredGuides[0] || null,
    [guides, filteredGuides, selectedGuideId],
  );

  const activeItemCat = useMemo(
    () => itemsTierlist.find((c) => c.type === itemCatType) || itemsTierlist[0] || null,
    [itemsTierlist, itemCatType],
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
      {/* Header & Controls */}
      <div className="rounded-3xl border border-white/10 bg-[#0b0e17]/90 p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>TFTAcademy • Mùa {setNum} (Patch {patch})</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Bảng Xếp Hạng Meta &amp; Hướng Dẫn Đội Hình Mùa {setNum}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              Đồng bộ trực tiếp từ TFTAcademy: Tier S/A/B/C, đội hình đầu/cuối trận, trang bị chuẩn, lõi công nghệ và mẹo theo từng vòng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSubTab('comps')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[40px] cursor-pointer ${
                subTab === 'comps'
                  ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                  : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Đội hình ({guides.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('items')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[40px] cursor-pointer ${
                subTab === 'items'
                  ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                  : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
              }`}
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Trang bị</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('augments')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[40px] cursor-pointer ${
                subTab === 'augments'
                  ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                  : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
              }`}
            >
              <Shield className="w-3.5 h-3.5 shrink-0" />
              <span>Lõi công nghệ</span>
            </button>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 text-xs font-bold min-h-[40px] cursor-pointer disabled:opacity-50"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {subTab === 'comps' && (
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên đội hình hoặc tên tướng..."
                className="w-full rounded-xl bg-zinc-950/90 border border-white/10 pl-10 pr-4 py-2.5 text-base sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/50"
              />
            </div>
            <select
              value={styleFilter}
              onChange={(e) => setStyleFilter(e.target.value)}
              className="rounded-xl bg-zinc-950/90 border border-white/10 px-3.5 py-2.5 text-base sm:text-sm text-zinc-200 focus:outline-none focus:border-amber-500/50"
            >
              {stylesList.map((st) => (
                <option key={st} value={st}>
                  {st === 'ALL' ? 'Tất cả lối chơi' : st}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Loading / Error */}
      {loading && (
        <div className="rounded-3xl border border-white/10 bg-[#0b0e17]/80 p-10 text-center space-y-3">
          <RefreshCw className="w-7 h-7 text-amber-400 animate-spin mx-auto" />
          <p className="text-sm text-zinc-400">Đang tải bảng xếp hạng Mùa {setNum} từ TFTAcademy...</p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-950/20 p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-rose-300 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3.5 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-bold cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* TAB 1: COMPS TIERLIST + GUIDE DETAIL */}
      {!loading && !error && subTab === 'comps' && (
        <div className="space-y-6">
          <div className="space-y-3">
            {(['S', 'A', 'B', 'C', 'X'] as const).map((tierKey) => {
              const items = groupedByTier[tierKey] || [];
              if (items.length === 0) return null;
              const styleCfg = TIER_STYLES[tierKey];
              return (
                <div
                  key={tierKey}
                  className={`rounded-2xl border p-3 sm:p-4 flex flex-col sm:flex-row gap-3 sm:gap-4 ${styleCfg.box}`}
                >
                  <div
                    className={`w-full sm:w-20 h-11 sm:h-auto rounded-xl flex sm:flex-col items-center justify-center gap-1.5 shrink-0 font-black ${styleCfg.badge}`}
                  >
                    <span className="text-2xl leading-none">{tierKey}</span>
                    <span className="text-[9px] tracking-widest opacity-85">{styleCfg.label}</span>
                  </div>

                  <div className="flex flex-wrap gap-2.5 flex-1">
                    {items.map((g) => {
                      const isSelected = selectedGuide?.id === g.id;
                      const costBorder = COST_BORDER[g.mainChampion.cost] || 'border-zinc-500';
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setSelectedGuideId(g.id)}
                          className={`group flex items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition cursor-pointer ${
                            isSelected
                              ? 'bg-amber-500/15 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                              : 'bg-zinc-950/80 border-white/10 hover:border-white/25 hover:bg-zinc-900'
                          }`}
                        >
                          <img
                            src={g.mainChampion.icon}
                            alt={g.mainChampion.name}
                            className={`w-10 h-10 rounded-xl object-cover border-2 shrink-0 ${costBorder}`}
                          />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-extrabold text-white truncate max-w-[160px]">
                              {g.title}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate max-w-[160px]">
                              {g.style}
                            </div>
                          </div>
                          {isSelected ? (
                            <ChevronUp className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-zinc-500 group-hover:text-zinc-300 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Comp Full Guide */}
          {selectedGuide && (
            <div className="rounded-3xl border border-amber-500/25 bg-[#0b0e17]/95 p-4 sm:p-6 space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center font-black text-xl shrink-0 ${
                      (TIER_STYLES[selectedGuide.tier] || TIER_STYLES.B).badge
                    }`}
                  >
                    {selectedGuide.tier}
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-white">{selectedGuide.metaTitle || selectedGuide.title}</h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 mt-0.5">
                      <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-zinc-200 font-semibold">
                        {selectedGuide.style}
                      </span>
                      <span>Độ khó: <strong className="text-zinc-200">{selectedGuide.difficulty}</strong></span>
                      {selectedGuide.augmentTypes.length > 0 && (
                        <span>Lõi ưu tiên: <strong className="text-amber-300">{selectedGuide.augmentTypes.join(' • ')}</strong></span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Early & Final Comp */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Early Comp */}
                <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>Đội hình Đầu trận (Early Comp)</span>
                  </div>
                  {selectedGuide.earlyComp.length === 0 ? (
                    <p className="text-xs text-zinc-500">Chưa có dữ liệu đội hình đầu trận.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2.5">
                      {selectedGuide.earlyComp.map((u, idx) => (
                        <div
                          key={`${u.apiName}-${idx}`}
                          className="flex flex-col items-center gap-1 bg-zinc-900/90 border border-white/10 rounded-xl p-2 w-[74px]"
                        >
                          <img
                            src={u.icon}
                            alt={u.name}
                            className={`w-11 h-11 rounded-lg object-cover border-2 ${COST_BORDER[u.cost] || 'border-zinc-500'}`}
                          />
                          <span className="text-[11px] font-semibold text-zinc-200 text-center leading-tight line-clamp-1">
                            {u.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Final Comp */}
                <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    <Layers className="w-4 h-4 shrink-0" />
                    <span>Đội hình Cuối trận (Final Comp &amp; Trang bị)</span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {selectedGuide.finalComp.map((u, idx) => (
                      <div
                        key={`${u.apiName}-${idx}`}
                        className="flex flex-col items-center gap-1 bg-zinc-900/90 border border-white/10 rounded-xl p-2 w-[82px]"
                      >
                        <div className="flex items-center gap-0.5 text-amber-400">
                          {Array.from({ length: Math.min(3, Math.max(1, u.stars || 2)) }).map((_, sIdx) => (
                            <Star key={sIdx} className="w-2.5 h-2.5 fill-amber-400" />
                          ))}
                        </div>
                        <img
                          src={u.icon}
                          alt={u.name}
                          className={`w-11 h-11 rounded-lg object-cover border-2 ${COST_BORDER[u.cost] || 'border-zinc-500'}`}
                        />
                        <span className="text-[11px] font-bold text-white text-center leading-tight line-clamp-1">
                          {u.name}
                        </span>
                        {u.items.length > 0 && (
                          <div className="flex items-center justify-center gap-0.5 mt-0.5">
                            {u.items.slice(0, 3).map((it, iIdx) => (
                              <img
                                key={`${it.apiName}-${iIdx}`}
                                src={it.icon}
                                alt={it.name}
                                title={it.name}
                                className="w-4 h-4 rounded border border-white/20 object-cover"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Carousel & Augments */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {selectedGuide.carousel.length > 0 && (
                  <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
                      Ưu tiên Vòng đi chợ (Carousel)
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {selectedGuide.carousel.map((c, idx) => (
                        <div key={`${c.apiName}-${idx}`} className="flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-white/10 px-2.5 py-1.5">
                          <img src={c.icon} alt={c.name} className="w-6 h-6 rounded object-cover" />
                          <span className="text-xs text-zinc-200 font-semibold">{c.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {(selectedGuide.augments.length > 0 || selectedGuide.augmentsTip) && (
                  <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-purple-300">
                      Lõi Công Nghệ Khuyên Dùng
                    </div>
                    {selectedGuide.augments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {selectedGuide.augments.map((aug, idx) => (
                          <div
                            key={`${aug.apiName}-${idx}`}
                            className="flex items-center gap-1.5 rounded-xl bg-zinc-900 border border-white/10 px-2.5 py-1.5"
                            title={aug.description || aug.name}
                          >
                            <img src={aug.icon} alt={aug.name} className="w-5 h-5 rounded object-cover" />
                            <span className="text-xs text-zinc-200 font-semibold">{aug.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    {selectedGuide.augmentsTip && (
                      <p className="text-xs text-zinc-400 leading-relaxed">{selectedGuide.augmentsTip}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Stage Tips */}
              {selectedGuide.tips.length > 0 && (
                <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    <Lightbulb className="w-4 h-4 shrink-0" />
                    <span>Hướng dẫn chi tiết theo từng Stage</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {selectedGuide.tips.map((t, idx) => (
                      <div key={idx} className="rounded-xl bg-zinc-900/80 border border-white/5 p-3 space-y-1">
                        <div className="text-xs font-extrabold text-cyan-300">{t.stage || `Giai đoạn ${idx + 1}`}</div>
                        <p className="text-xs text-zinc-300 leading-relaxed">{t.tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ITEMS TIERLIST */}
      {!loading && !error && subTab === 'items' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {itemsTierlist.map((cat) => (
              <button
                key={cat.id || cat.type}
                type="button"
                onClick={() => setItemCatType(cat.type)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeItemCat?.type === cat.type
                    ? 'bg-cyan-500 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
                }`}
              >
                {ITEM_TYPE_LABEL[cat.type] || cat.type}
              </button>
            ))}
          </div>

          {activeItemCat ? (
            <div className="space-y-3">
              {(['S', 'A', 'B', 'C'] as const).map((tierKey) => {
                const list = activeItemCat.tiers?.[tierKey] || [];
                if (list.length === 0) return null;
                const styleCfg = TIER_STYLES[tierKey];
                return (
                  <div key={tierKey} className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row gap-3 ${styleCfg.box}`}>
                    <div className={`w-full sm:w-16 h-10 sm:h-auto rounded-xl flex items-center justify-center font-black text-xl shrink-0 ${styleCfg.badge}`}>
                      {tierKey}
                    </div>
                    <div className="flex flex-wrap gap-2 flex-1">
                      {list.map((it, idx) => (
                        <div key={`${it.apiName}-${idx}`} className="flex items-center gap-2 rounded-xl bg-zinc-950/80 border border-white/10 px-2.5 py-1.5">
                          <img src={it.icon} alt={it.name} className="w-7 h-7 rounded object-cover" />
                          <span className="text-xs font-semibold text-zinc-200">{it.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-6 text-center text-sm text-zinc-400">
              Chưa có dữ liệu Items Tierlist cho Mùa {setNum}.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: AUGMENTS TIERLIST */}
      {!loading && !error && subTab === 'augments' && (
        <div className="space-y-3">
          {augmentsTierlist.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-zinc-950/70 p-6 text-center text-sm text-zinc-400">
              Chưa có dữ liệu Augments Tierlist cho Mùa {setNum}.
            </div>
          ) : (
            augmentsTierlist.map((cat) => (
              <div key={cat.id || cat.type} className="space-y-3">
                {(['S', 'A', 'B', 'C'] as const).map((tierKey) => {
                  const list = cat.tiers?.[tierKey] || [];
                  if (list.length === 0) return null;
                  const styleCfg = TIER_STYLES[tierKey];
                  return (
                    <div key={tierKey} className={`rounded-2xl border p-3.5 flex flex-col sm:flex-row gap-3 ${styleCfg.box}`}>
                      <div className={`w-full sm:w-16 h-10 sm:h-auto rounded-xl flex items-center justify-center font-black text-xl shrink-0 ${styleCfg.badge}`}>
                        {tierKey}
                      </div>
                      <div className="flex flex-wrap gap-2 flex-1">
                        {list.map((aug, idx) => (
                          <div key={`${aug.apiName}-${idx}`} className="flex items-center gap-2 rounded-xl bg-zinc-950/80 border border-white/10 px-2.5 py-1.5">
                            <img src={aug.icon} alt={aug.name} className="w-6 h-6 rounded object-cover" />
                            <span className="text-xs font-semibold text-zinc-200">{aug.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

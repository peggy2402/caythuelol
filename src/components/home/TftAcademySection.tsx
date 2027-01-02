'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  RefreshCw,
  Sparkles,
  Layers,
  Shield,
  Package,
  AlertCircle,
  Lock,
  LogIn,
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
  icon: string;
}

interface AcademyGuideSummary {
  id: string;
  compSlug: string;
  title: string;
  metaTitle: string;
  tier: string;
  style: string;
  set: number;
  mainChampion: { apiName: string; name: string; cost: number; icon: string };
  mainTrait: AcademyItem | null;
  finalComp: AcademyUnit[];
}

interface TierlistCategory {
  id: string;
  type: string;
  tiers: Record<string, AcademyItem[]>;
}

const HEX_CLIP = 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)';

const TIER_STYLES: Record<string, { badge: string; box: string; label: string }> = {
  S: {
    badge: 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_0_20px_rgba(244,63,94,0.35)]',
    box: 'border-rose-500/35 bg-rose-950/10',
    label: 'S TIER',
  },
  A: {
    badge: 'bg-gradient-to-br from-orange-400 to-amber-600 text-zinc-950 shadow-[0_0_16px_rgba(249,115,22,0.3)]',
    box: 'border-orange-500/35 bg-orange-950/10',
    label: 'A TIER',
  },
  B: {
    badge: 'bg-gradient-to-br from-yellow-400 to-amber-400 text-zinc-950',
    box: 'border-yellow-500/30 bg-yellow-950/10',
    label: 'B TIER',
  },
  C: {
    badge: 'bg-gradient-to-br from-emerald-400 to-teal-500 text-zinc-950',
    box: 'border-emerald-500/30 bg-emerald-950/10',
    label: 'C TIER',
  },
  X: {
    badge: 'bg-gradient-to-br from-cyan-400 to-sky-500 text-zinc-950',
    box: 'border-cyan-500/30 bg-cyan-950/10',
    label: 'X TIER',
  },
};

const COST_HEX_COLOR: Record<number, string> = {
  1: '#71717a',
  2: '#10b981',
  3: '#3b82f6',
  4: '#a855f7',
  5: '#f59e0b',
  7: '#fbbf24',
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
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [error, setError] = useState('');
  const [patch, setPatch] = useState('19.2b');
  const [setNum, setSetNum] = useState(19);
  const [guides, setGuides] = useState<AcademyGuideSummary[]>([]);
  const [itemsTierlist, setItemsTierlist] = useState<TierlistCategory[]>([]);
  const [augmentsTierlist, setAugmentsTierlist] = useState<TierlistCategory[]>([]);
  const [search, setSearch] = useState('');
  const [styleFilter, setStyleFilter] = useState('ALL');
  const [itemCatType, setItemCatType] = useState('craftables');

  const loadData = async () => {
    setLoading(true);
    setError('');
    setRequiresAuth(false);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      setRequiresAuth(true);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/tft/academy?set=19', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 401) {
        setRequiresAuth(true);
        return;
      }
      if (!res.ok || !data?.success) {
        throw new Error(data?.message || 'Không thể tải dữ liệu TFTAcademy');
      }
      setPatch(data.patch || '19.2b');
      setSetNum(data.set || 19);
      setGuides(Array.isArray(data.guides) ? data.guides : []);
      setItemsTierlist(Array.isArray(data.itemsTierlist) ? data.itemsTierlist : []);
      setAugmentsTierlist(Array.isArray(data.augmentsTierlist) ? data.augmentsTierlist : []);
    } catch (err: any) {
      setError(err?.message || 'Lỗi tải dữ liệu TFTAcademy');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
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
      const inUnits = g.finalComp?.some((u) => u.name.toLowerCase().includes(q));
      return inTitle || inUnits;
    });
  }, [guides, search, styleFilter]);

  const groupedByTier = useMemo(() => {
    const tiers = ['S', 'A', 'B', 'C', 'X'];
    const map: Record<string, AcademyGuideSummary[]> = { S: [], A: [], B: [], C: [], X: [] };
    for (const g of filteredGuides) {
      const t = tiers.includes(g.tier) ? g.tier : 'X';
      map[t].push(g);
    }
    return map;
  }, [filteredGuides]);

  const activeItemCat = useMemo(
    () => itemsTierlist.find((c) => c.type === itemCatType) || itemsTierlist[0] || null,
    [itemsTierlist, itemCatType],
  );

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 space-y-4 sm:space-y-5">
      {/* Header & Controls */}
      <div className="rounded-3xl border border-white/10 bg-[#121216] p-4 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Mùa {setNum} • Patch {patch}</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight">
              Bảng Xếp Hạng Đội Hình ĐTCL Mùa {setNum}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Nhấn vào bất kỳ bài đấu nào để xem đội hình 4×7, trang bị chuẩn, lõi công nghệ &amp; hướng dẫn từng vòng bằng Tiếng Việt.
            </p>
          </div>

          {!requiresAuth && (
            <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setSubTab('comps')}
                className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[38px] whitespace-nowrap shrink-0 cursor-pointer ${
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
                className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[38px] whitespace-nowrap shrink-0 cursor-pointer ${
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
                className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[38px] whitespace-nowrap shrink-0 cursor-pointer ${
                  subTab === 'augments'
                    ? 'bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20'
                    : 'bg-zinc-900 text-zinc-300 border border-white/10 hover:bg-zinc-800'
                }`}
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Lõi</span>
              </button>
              <button
                type="button"
                onClick={loadData}
                disabled={loading}
                className="inline-flex items-center justify-center w-[38px] h-[38px] rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-zinc-300 shrink-0 cursor-pointer disabled:opacity-50"
                title="Làm mới dữ liệu"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </div>

        {!requiresAuth && subTab === 'comps' && (
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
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

      {/* Loading / Auth Gate / Error */}
      {loading && (
        <div className="rounded-3xl border border-white/10 bg-[#121216] p-10 text-center space-y-3">
          <RefreshCw className="w-7 h-7 text-amber-400 animate-spin mx-auto" />
          <p className="text-sm text-zinc-400">Đang tải bảng xếp hạng Mùa {setNum}...</p>
        </div>
      )}

      {!loading && requiresAuth && (
        <div className="rounded-3xl border border-amber-500/25 bg-[#121216] p-6 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-extrabold text-white">
              Đăng nhập để xem Đội hình Meta Mùa {setNum}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-md mx-auto">
              Tính năng tra cứu bảng xếp hạng TFTAcademy, hướng dẫn từng vòng &amp; Công cụ Lập Đội chỉ dành cho thành viên đã đăng nhập.
            </p>
          </div>
          <Link
            href="/login"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs sm:text-sm transition"
          >
            <LogIn className="w-4 h-4" />
            <span>Đăng nhập ngay</span>
          </Link>
        </div>
      )}

      {!loading && !requiresAuth && error && (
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

      {/* TAB 1: COMPS TIERLIST (Hex Cards linking to /tft/comps/[slug]) */}
      {!loading && !requiresAuth && !error && subTab === 'comps' && (
        <div className="space-y-3.5">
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
                  <span className="text-2xl sm:text-3xl leading-none">{tierKey}</span>
                  <span className="text-[9px] tracking-widest opacity-85">{styleCfg.label}</span>
                </div>

                <div className="grid grid-cols-3 xs:grid-cols-4 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 flex-1">
                  {items.map((g) => {
                    const hexRing = COST_HEX_COLOR[g.mainChampion.cost] || '#71717a';
                    const slug = encodeURIComponent(g.compSlug || g.id);
                    return (
                      <Link
                        key={g.id}
                        href={`/tft/comps/${slug}`}
                        className="group flex flex-col items-center gap-1.5 p-1.5 rounded-2xl hover:bg-white/[0.04] transition"
                        title={`${g.title} • ${g.style}`}
                      >
                        <div className="relative w-16 h-[72px] sm:w-[72px] sm:h-20 flex items-center justify-center group-hover:scale-105 transition-transform">
                          <div
                            className="absolute inset-0"
                            style={{ clipPath: HEX_CLIP, backgroundColor: hexRing }}
                          />
                          <div
                            className="relative w-[calc(100%-5px)] h-[calc(100%-5px)] overflow-hidden bg-zinc-950"
                            style={{ clipPath: HEX_CLIP }}
                          >
                            <img
                              src={g.mainChampion.icon}
                              alt={g.mainChampion.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          {g.mainTrait && (
                            <div className="absolute -bottom-0.5 left-1 w-5 h-5 rounded-full bg-zinc-950 border border-white/25 flex items-center justify-center shadow">
                              <img
                                src={g.mainTrait.icon}
                                alt={g.mainTrait.name}
                                className="w-3.5 h-3.5 object-contain"
                              />
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-zinc-200 group-hover:text-amber-300 text-center leading-tight line-clamp-2 max-w-[82px]">
                          {g.title}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: ITEMS TIERLIST */}
      {!loading && !requiresAuth && !error && subTab === 'items' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {itemsTierlist.map((cat) => (
              <button
                key={cat.id || cat.type}
                type="button"
                onClick={() => setItemCatType(cat.type)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition min-h-[40px] cursor-pointer ${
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
      {!loading && !requiresAuth && !error && subTab === 'augments' && (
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

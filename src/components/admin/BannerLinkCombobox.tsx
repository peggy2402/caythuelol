'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import {
  Link2,
  ChevronDown,
  X,
  Check,
  ExternalLink,
  Home,
  Gamepad2,
  Users,
  Crown,
  Newspaper,
  Download,
  Trophy,
  Headphones,
  HelpCircle,
  Wallet,
  FileText,
  Globe,
} from 'lucide-react';
import GameLogo from '@/components/GameLogo';
import { GAMES_CATALOG } from '@/lib/games';

interface RouteSuggestion {
  path: string;
  label: string;
  keywords: string;
  group: 'main' | 'game';
  gameId?: string;
  iconKey?:
    | 'all'
    | 'home'
    | 'services'
    | 'boosters'
    | 'vip'
    | 'blogs'
    | 'download'
    | 'apply'
    | 'contact'
    | 'help'
    | 'wallet'
    | 'orders';
}

const MAIN_ROUTE_SUGGESTIONS: RouteSuggestion[] = [
  {
    path: '/',
    label: 'Trang chủ LeoRank (Mặc định khi để trống)',
    keywords: 'trang chu home mac dinh default',
    group: 'main',
    iconKey: 'home',
  },
  {
    path: '*',
    label: 'Tất cả các trang',
    keywords: 'tat ca all moi trang toan bo',
    group: 'main',
    iconKey: 'all',
  },
  {
    path: '/services',
    label: 'Dịch vụ (Tất cả tựa game)',
    keywords: 'dich vu service game cay thue',
    group: 'main',
    iconKey: 'services',
  },
  {
    path: '/boosters',
    label: 'Danh sách Pro Booster',
    keywords: 'booster cao thu thue nguoi cay',
    group: 'main',
    iconKey: 'boosters',
  },
  {
    path: '/vip',
    label: 'Hội Viên VIP',
    keywords: 'vip hoi vien uu dai giam gia pass',
    group: 'main',
    iconKey: 'vip',
  },
  {
    path: '/blogs',
    label: 'Tin tức & Meta Game',
    keywords: 'tin tuc blog bai viet su kien meta',
    group: 'main',
    iconKey: 'blogs',
  },
  {
    path: '/download',
    label: 'Tải LeoRank App',
    keywords: 'tai app download mobile ios android',
    group: 'main',
    iconKey: 'download',
  },
  {
    path: '/boosters/apply',
    label: 'Đăng ký Trở thành Booster',
    keywords: 'dang ky booster apply tuyen dung',
    group: 'main',
    iconKey: 'apply',
  },
  {
    path: '/wallet',
    label: 'Ví & Nạp tiền',
    keywords: 'vi nap tien wallet thanh toan',
    group: 'main',
    iconKey: 'wallet',
  },
  {
    path: '/orders',
    label: 'Đơn hàng của tôi',
    keywords: 'don hang order lich su',
    group: 'main',
    iconKey: 'orders',
  },
  {
    path: '/contact',
    label: 'Liên hệ hỗ trợ',
    keywords: 'lien he ho tro contact hotline',
    group: 'main',
    iconKey: 'contact',
  },
  {
    path: '/help',
    label: 'Trung tâm trợ giúp',
    keywords: 'tro giup help faq huong dan',
    group: 'main',
    iconKey: 'help',
  },
];

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function RouteIcon({ item }: { item: RouteSuggestion }) {
  if (item.group === 'game' && item.gameId) {
    return <GameLogo game={item.gameId} size="2xs" className="rounded shrink-0" />;
  }

  const cls = 'w-3.5 h-3.5 text-cyan-400 shrink-0';
  switch (item.iconKey) {
    case 'all':
      return <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />;
    case 'home':
      return <Home className={cls} />;
    case 'services':
      return <Gamepad2 className={cls} />;
    case 'boosters':
      return <Users className={cls} />;
    case 'vip':
      return <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />;
    case 'blogs':
      return <Newspaper className={cls} />;
    case 'download':
      return <Download className={cls} />;
    case 'apply':
      return <Trophy className="w-3.5 h-3.5 text-yellow-400 shrink-0" />;
    case 'wallet':
      return <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />;
    case 'orders':
      return <FileText className={cls} />;
    case 'contact':
      return <Headphones className={cls} />;
    case 'help':
      return <HelpCircle className={cls} />;
    default:
      return <Link2 className={cls} />;
  }
}

interface BannerLinkComboboxProps {
  value: string;
  onChange: (nextVal: string) => void;
}

export default function BannerLinkCombobox({
  value,
  onChange,
}: BannerLinkComboboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isHelpVisible, setIsHelpVisible] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const helpTriggerRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const allSuggestions = useMemo<RouteSuggestion[]>(() => {
    const gameRoutes: RouteSuggestion[] = GAMES_CATALOG.map((g) => ({
      path: `/services/${g.id}`,
      label: `Dịch vụ ${g.name}${g.shortName && g.shortName !== g.name ? ` (${g.shortName})` : ''}`,
      keywords: `${g.id} ${g.name} ${g.shortName || ''} dich vu game`,
      group: 'game',
      gameId: g.id,
    }));
    return [...MAIN_ROUTE_SUGGESTIONS, ...gameRoutes];
  }, []);

  const isExternalTyped = /^https?:\/\//i.test(value.trim());

  const filteredSuggestions = useMemo(() => {
    const raw = value.trim();
    // Khi ô trống hoặc mới gõ đúng dấu "/" thì hiện đầy đủ gợi ý
    if (!raw || raw === '/') return allSuggestions;
    if (isExternalTyped) return [];

    const normalizedQuery = stripDiacritics(raw);
    const queryWithoutLeadingSlash = normalizedQuery.replace(/^\/+/, '');

    return allSuggestions.filter((item) => {
      const pathNorm = stripDiacritics(item.path);
      const labelNorm = stripDiacritics(item.label);
      const kwNorm = stripDiacritics(item.keywords);
      return (
        pathNorm.includes(normalizedQuery) ||
        pathNorm.includes(queryWithoutLeadingSlash) ||
        labelNorm.includes(queryWithoutLeadingSlash) ||
        kwNorm.includes(queryWithoutLeadingSlash)
      );
    });
  }, [value, allSuggestions, isExternalTyped]);

  const mainMatches = useMemo(
    () => filteredSuggestions.filter((s) => s.group === 'main'),
    [filteredSuggestions]
  );
  const gameMatches = useMemo(
    () => filteredSuggestions.filter((s) => s.group === 'game'),
    [filteredSuggestions]
  );
  const flatOrdered = useMemo(
    () => [...mainMatches, ...gameMatches],
    [mainMatches, gameMatches]
  );

  useEffect(() => {
    setActiveIndex(0);
  }, [value, isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
      if (helpTriggerRef.current && !helpTriggerRef.current.contains(target)) {
        setIsHelpVisible(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  const handleSelect = (path: string) => {
    onChange(path);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      return;
    }

    if (!isOpen && (e.key === 'ArrowDown' || e.key === '/')) {
      setIsOpen(true);
      return;
    }

    if (!isOpen || flatOrdered.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatOrdered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatOrdered.length) % flatOrdered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = flatOrdered[activeIndex];
      if (chosen) handleSelect(chosen.path);
    }
  };

  const renderSuggestionRow = (item: RouteSuggestion, flatIdx: number) => {
    const isSelected = value.trim() === item.path;
    const isHighlighted = flatIdx === activeIndex;

    return (
      <button
        key={item.path}
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={() => setActiveIndex(flatIdx)}
        onClick={() => handleSelect(item.path)}
        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer touch-manipulation ${
          isSelected
            ? 'bg-blue-600/20 text-white border border-blue-500/30'
            : isHighlighted
              ? 'bg-white/[0.07] text-white border border-transparent'
              : 'text-zinc-300 hover:bg-white/[0.05] border border-transparent'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-6 h-6 rounded-md bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0">
            <RouteIcon item={item} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-zinc-100 truncate">
              {item.label}
            </div>
            <div className="text-[11px] font-mono text-cyan-400/90 truncate">
              {item.path}
            </div>
          </div>
        </div>
        {isSelected && <Check className="w-3.5 h-3.5 text-blue-400 shrink-0" />}
      </button>
    );
  };

  return (
    <div
      ref={containerRef}
      className={`relative ${isOpen || isHelpVisible ? 'z-40' : 'z-10'}`}
    >
      {/* Bảng hướng dẫn chi tiết khi hover vào dấu hỏi (?) — tự co giãn vừa vặn từ Mobile 360px tới Desktop */}
      {isHelpVisible && (
        <div
          role="tooltip"
          className="pointer-events-none absolute left-0 right-0 sm:left-auto sm:right-0 bottom-full mb-2 sm:w-[370px] max-w-[calc(100vw-2rem)] z-50 animate-in fade-in slide-in-from-bottom-1 duration-150"
        >
          <div className="rounded-xl border border-cyan-500/30 bg-zinc-950/98 backdrop-blur-xl shadow-2xl shadow-black/80 p-3 sm:p-3.5 space-y-2.5 text-left">
            <div className="flex items-center gap-2 pb-2 border-b border-zinc-800/90">
              <div className="w-6 h-6 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center shrink-0">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-white leading-tight">
                  Hướng dẫn dùng Trang hiển thị / Liên kết
                </div>
                <div className="text-[10.5px] text-zinc-400 leading-tight mt-0.5">
                  Chọn trang muốn hiển thị Banner hoặc dán link ngoài
                </div>
              </div>
            </div>

            <div className="space-y-2 text-[11px] sm:text-xs leading-relaxed">
              <div className="flex items-start gap-2">
                <Home className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
                <p className="text-zinc-300 min-w-0">
                  <span className="font-semibold text-white">Để trống hoặc chọn </span>
                  <code className="px-1 py-0.5 rounded bg-zinc-800 text-cyan-300 font-mono text-[10.5px]">/</code>
                  <span>: Banner mặc định hiển thị ở </span>
                  <span className="font-semibold text-cyan-300">Trang chủ</span>.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                <p className="text-zinc-300 min-w-0">
                  <span className="font-semibold text-white">Chọn </span>
                  <code className="px-1 py-0.5 rounded bg-zinc-800 text-blue-300 font-mono text-[10.5px]">*</code>
                  <span>: Hiển thị bộ banner này trên </span>
                  <span className="font-semibold text-blue-300">tất cả các trang</span>.
                </p>
              </div>

              <div className="flex items-start gap-2">
                <Gamepad2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-zinc-300 min-w-0">
                  <span className="font-semibold text-white">Chọn trang cụ thể </span>
                  <code className="px-1 py-0.5 rounded bg-zinc-800 text-emerald-300 font-mono text-[10.5px]">/services</code>
                  <span>, </span>
                  <code className="px-1 py-0.5 rounded bg-zinc-800 text-emerald-300 font-mono text-[10.5px]">/vip</code>
                  <span>...: Chỉ hiển thị đúng tại trang đó (gõ </span>
                  <code className="px-1 py-0.5 rounded bg-zinc-800 text-cyan-300 font-mono text-[10.5px]">/</code>
                  <span> để lọc nhanh).</span>
                </p>
              </div>

              <div className="flex items-start gap-2">
                <ExternalLink className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-zinc-300 min-w-0">
                  <span className="font-semibold text-white">Dán link ngoài </span>
                  <code className="px-1 py-0.5 rounded bg-zinc-800 text-amber-300 font-mono text-[10.5px]">https://...</code>
                  <span>: Hiện ở Trang chủ và mở </span>
                  <span className="font-semibold text-amber-300">tab mới</span>
                  <span> khi khách bấm vào banner.</span>
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-cyan-500/[0.08] border border-cyan-500/20 px-2.5 py-2 text-[10.5px] sm:text-[11px] text-cyan-200/90 leading-relaxed">
              <span className="font-bold text-cyan-300">Mẹo:</span> Muốn mỗi trang hiện ảnh khác nhau, bấm{' '}
              <span className="font-semibold text-white">+ Thêm URL</span> ở góc trên để tạo Banner #2 rồi chọn trang riêng (VD: Banner #1 để trống cho Trang chủ, Banner #2 chọn{' '}
              <code className="px-1 py-0.5 rounded bg-zinc-900/90 text-cyan-300 font-mono text-[10px]">/services</code>).
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 mb-1">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Link2 className="w-3 h-3 shrink-0" />
          <span className="truncate">Trang hiển thị / Liên kết (Để trống = Trang chủ)</span>
        </span>
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
          <span className="text-[10px] text-zinc-500">
            Gõ <code className="px-1 py-0.5 rounded bg-zinc-800 text-cyan-300 font-mono">/</code> chọn trang
          </span>
          {/* Biểu tượng dấu hỏi (?) nằm bên phải, chỉ hiển thị hướng dẫn khi hover, không bấm được */}
          <span
            ref={helpTriggerRef}
            aria-label="Hướng dẫn cách dùng ô Trang hiển thị và Liên kết"
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setIsHelpVisible(true);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setIsHelpVisible(false);
            }}
            onTouchStart={() => setIsHelpVisible(true)}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className={`inline-flex items-center justify-center w-5 h-5 rounded-full transition-colors cursor-help select-none shrink-0 ${
              isHelpVisible
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-zinc-400 hover:bg-cyan-500/10 hover:text-cyan-300'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </span>
        </div>
      </div>

      <div className="relative flex items-center">
        <input
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-3 pr-16 py-2 text-white text-sm focus:border-blue-500 outline-none transition-colors"
          placeholder="Để trống = Trang chủ (/), hoặc gõ / để chọn trang..."
          autoComplete="off"
        />

        <div className="absolute right-1.5 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                onChange('');
                setIsOpen(true);
              }}
              title="Xóa liên kết"
              aria-label="Xóa liên kết"
              className="p-1.5 rounded-md text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer touch-manipulation"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setIsOpen((prev) => !prev)}
            title="Hiện danh sách trang gợi ý"
            aria-label="Hiện danh sách trang gợi ý"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer touch-manipulation"
          >
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isOpen ? 'rotate-180 text-blue-400' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Dropdown gợi ý trang */}
      {isOpen && (
        <div
          ref={listRef}
          className="absolute left-0 right-0 mt-1.5 rounded-xl border border-zinc-700/90 bg-zinc-950/98 backdrop-blur-xl shadow-2xl shadow-black/70 overflow-hidden z-50"
        >
          <div className="max-h-[min(280px,45dvh)] overflow-y-auto overscroll-contain custom-dark-scrollbar p-1.5 space-y-2">
            {isExternalTyped ? (
              <div className="px-3 py-2.5 flex items-center gap-2.5 text-xs text-zinc-300">
                <ExternalLink className="w-4 h-4 text-cyan-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-white">Liên kết bên ngoài (mở tab mới)</div>
                  <div className="text-[11px] text-zinc-400 truncate font-mono">{value.trim()}</div>
                </div>
              </div>
            ) : flatOrdered.length === 0 ? (
              <div className="px-3 py-3 text-center text-xs text-zinc-500">
                Không có trang gợi ý khớp — bạn vẫn có thể giữ nguyên đường dẫn tùy chỉnh này.
              </div>
            ) : (
              <>
                {mainMatches.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Trang chính
                    </div>
                    {mainMatches.map((item, idx) => renderSuggestionRow(item, idx))}
                  </div>
                )}

                {gameMatches.length > 0 && (
                  <div className="space-y-0.5 pt-1 border-t border-zinc-800/80">
                    <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                      Trang dịch vụ theo tựa game
                    </div>
                    {gameMatches.map((item, idx) =>
                      renderSuggestionRow(item, mainMatches.length + idx)
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

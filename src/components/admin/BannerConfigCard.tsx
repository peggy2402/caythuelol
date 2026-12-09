'use client';

import { useState } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Link2,
} from 'lucide-react';
import {
  BannerConfigState,
  BannerGroupItem,
  createEmptyBannerGroup,
} from '@/lib/bannerConfig';

interface BannerConfigCardProps {
  value: BannerConfigState;
  onChange: (next: BannerConfigState) => void;
}

function SinglePreviewBanner({ url, label }: { url: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const trimmed = url.trim();
  if (!trimmed || failed) return null;

  return (
    <div className="relative w-full h-16 sm:h-20 rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950">
      <img
        src={trimmed}
        alt={label}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur-sm text-[10px] font-medium text-zinc-200 border border-white/10">
        Xem trước
      </span>
    </div>
  );
}

function MultiPreviewChip({ url, index }: { url: string; index: number }) {
  const [failed, setFailed] = useState(false);
  const trimmed = url.trim();
  if (!trimmed || failed) return null;

  return (
    <div className="relative h-14 sm:h-16 w-32 sm:w-40 shrink-0 rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950">
      <img
        src={trimmed}
        alt={`Xem trước ${index + 1}`}
        onError={() => setFailed(true)}
        className="w-full h-full object-cover object-center"
      />
      <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-black/75 backdrop-blur-sm text-[10px] font-mono font-bold text-zinc-200 border border-white/10 leading-none">
        #{index + 1}
      </span>
    </div>
  );
}

export default function BannerConfigCard({
  value,
  onChange,
}: BannerConfigCardProps) {
  const items = value.items.length > 0 ? value.items : [createEmptyBannerGroup()];

  const updateItems = (nextItems: BannerGroupItem[]) => {
    const safeItems = nextItems.length > 0 ? nextItems : [createEmptyBannerGroup()];
    const first = safeItems[0];
    onChange({
      ...value,
      items: safeItems,
      imageUrls: first.imageUrls,
      mobileImageUrls: first.mobileImageUrls,
      imageUrl: first.imageUrl,
      mobileImageUrl: first.mobileImageUrl,
      link: first.link,
    });
  };

  const syncGroupFields = (group: BannerGroupItem): BannerGroupItem => {
    const safeDesktop = group.imageUrls.length > 0 ? group.imageUrls : [''];
    const safeMobile = group.mobileImageUrls.length > 0 ? group.mobileImageUrls : [''];
    return {
      ...group,
      imageUrls: safeDesktop,
      mobileImageUrls: safeMobile,
      imageUrl: safeDesktop.find((u) => u.trim()) || safeDesktop[0] || '',
      mobileImageUrl: safeMobile.find((u) => u.trim()) || safeMobile[0] || '',
    };
  };

  const handleAddBannerGroup = () => {
    updateItems([...items, createEmptyBannerGroup()]);
  };

  const handleRemoveBannerGroup = (groupIdx: number) => {
    if (items.length <= 1) {
      updateItems([createEmptyBannerGroup()]);
      return;
    }
    updateItems(items.filter((_, idx) => idx !== groupIdx));
  };

  const handleMoveBannerGroup = (groupIdx: number, direction: -1 | 1) => {
    const targetIdx = groupIdx + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(groupIdx, 1);
    next.splice(targetIdx, 0, moved);
    updateItems(next);
  };

  const handleUpdateUrl = (
    groupIdx: number,
    listType: 'desktop' | 'mobile',
    urlIdx: number,
    nextVal: string
  ) => {
    const next = items.map((group, idx) => {
      if (idx !== groupIdx) return group;
      if (listType === 'desktop') {
        const imageUrls = group.imageUrls.map((u, i) => (i === urlIdx ? nextVal : u));
        return syncGroupFields({ ...group, imageUrls });
      }
      const mobileImageUrls = group.mobileImageUrls.map((u, i) =>
        i === urlIdx ? nextVal : u
      );
      return syncGroupFields({ ...group, mobileImageUrls });
    });
    updateItems(next);
  };

  const handleAddUrlInGroup = (groupIdx: number, listType: 'desktop' | 'mobile') => {
    const next = items.map((group, idx) => {
      if (idx !== groupIdx) return group;
      if (listType === 'desktop') {
        return syncGroupFields({ ...group, imageUrls: [...group.imageUrls, ''] });
      }
      return syncGroupFields({
        ...group,
        mobileImageUrls: [...group.mobileImageUrls, ''],
      });
    });
    updateItems(next);
  };

  const handleRemoveUrlInGroup = (
    groupIdx: number,
    listType: 'desktop' | 'mobile',
    urlIdx: number
  ) => {
    const next = items.map((group, idx) => {
      if (idx !== groupIdx) return group;
      if (listType === 'desktop') {
        const imageUrls =
          group.imageUrls.length > 1
            ? group.imageUrls.filter((_, i) => i !== urlIdx)
            : [''];
        return syncGroupFields({ ...group, imageUrls });
      }
      const mobileImageUrls =
        group.mobileImageUrls.length > 1
          ? group.mobileImageUrls.filter((_, i) => i !== urlIdx)
          : [''];
      return syncGroupFields({ ...group, mobileImageUrls });
    });
    updateItems(next);
  };

  const handleUpdateLink = (groupIdx: number, linkVal: string) => {
    const next = items.map((group, idx) =>
      idx === groupIdx ? { ...group, link: linkVal } : group
    );
    updateItems(next);
  };

  // Tổng số URL ảnh Desktop (kể cả dòng đang nhập) trên tất cả các Banner
  const totalDesktopSlots = items.reduce(
    (sum, g) => sum + Math.max(1, g.imageUrls.length),
    0
  );

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 sm:p-6 hover:border-zinc-700 transition-colors">
      <div className="flex items-center gap-3 mb-5 sm:mb-6">
        <div className="p-2.5 sm:p-3 bg-blue-500/10 rounded-xl text-blue-500 border border-blue-500/20 shrink-0">
          <ImageIcon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base sm:text-lg font-bold text-white">Banner Thông báo</h3>
          <p className="text-xs sm:text-sm text-zinc-400">
            Hiển thị banner quảng cáo/thông báo ở trang chủ (hỗ trợ nhiều URL chạy slide).
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {/* Toggle bật/tắt Banner */}
        <div className="flex items-center justify-between gap-3 bg-zinc-950/70 border border-zinc-800/80 rounded-xl px-3.5 py-3">
          <span className="text-sm font-medium text-zinc-200">Hiển thị Banner</span>
          <button
            type="button"
            onClick={() => onChange({ ...value, active: !value.active })}
            aria-label="Bật hoặc tắt hiển thị Banner"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer touch-manipulation ${
              value.active ? 'bg-blue-500' : 'bg-zinc-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                value.active ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Subheader + Nút + Thêm URL (giữ nguyên như mẫu) */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Danh sách Banner
            </span>
            <span className="px-2 py-0.5 rounded-md bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[11px] font-bold font-mono tabular-nums whitespace-nowrap shrink-0">
              {totalDesktopSlots} URL
            </span>
          </div>
          <button
            type="button"
            onClick={handleAddBannerGroup}
            title="Thêm Banner mới"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/35 text-blue-300 hover:text-white text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Thêm URL</span>
          </button>
        </div>

        {/* Danh sách các khối Banner */}
        <div className="space-y-3">
          {items.map((group, groupIdx) => {
            const desktopUrls = group.imageUrls.length > 0 ? group.imageUrls : [''];
            const mobileUrls =
              group.mobileImageUrls.length > 0 ? group.mobileImageUrls : [''];
            const validDesktopPreviews = desktopUrls
              .map((url, idx) => ({ url: url.trim(), idx }))
              .filter((p) => p.url.length > 0);

            return (
              <div
                key={`banner-group-${groupIdx}`}
                className="rounded-xl bg-zinc-950/80 border border-zinc-800/90 p-3.5 sm:p-4 space-y-3"
              >
                {/* Header của từng Banner */}
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800/70">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center h-5 min-w-[22px] px-1.5 rounded-md bg-zinc-800 text-zinc-200 text-[11px] font-bold font-mono shrink-0">
                      #{groupIdx + 1}
                    </span>
                    <span className="text-xs font-semibold text-zinc-300 truncate">
                      Banner {groupIdx + 1}
                    </span>
                  </div>

                  {items.length > 1 && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveBannerGroup(groupIdx, -1)}
                        disabled={groupIdx === 0}
                        title="Đưa lên trên"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer touch-manipulation"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveBannerGroup(groupIdx, 1)}
                        disabled={groupIdx === items.length - 1}
                        title="Đưa xuống dưới"
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer touch-manipulation"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveBannerGroup(groupIdx)}
                        title="Xóa banner này"
                        className="p-1.5 rounded-lg text-rose-400/80 hover:text-rose-300 hover:bg-rose-500/15 transition-colors cursor-pointer touch-manipulation"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Xem trước ảnh Desktop của Banner */}
                {validDesktopPreviews.length === 1 && (
                  <SinglePreviewBanner
                    key={validDesktopPreviews[0].url}
                    url={validDesktopPreviews[0].url}
                    label={`Banner ${groupIdx + 1}`}
                  />
                )}
                {validDesktopPreviews.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                    {validDesktopPreviews.map((p) => (
                      <MultiPreviewChip
                        key={`${p.url}-${p.idx}`}
                        url={p.url}
                        index={p.idx}
                      />
                    ))}
                  </div>
                )}

                {/* Ảnh Banner Desktop (có nút + thêm nhiều URL trong cùng 1 banner) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs text-zinc-400 min-w-0">
                      Ảnh Banner Desktop (Khuyên dùng: 1920 × 280 px hoặc 2464 × 352 px)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleAddUrlInGroup(groupIdx, 'desktop')}
                      title="Thêm URL ảnh Banner Desktop"
                      aria-label="Thêm URL ảnh Banner Desktop"
                      className="w-7 h-7 rounded-lg bg-blue-500/15 hover:bg-blue-500/30 border border-blue-500/35 text-blue-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 touch-manipulation"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {desktopUrls.map((url, urlIdx) => (
                      <div key={`desktop-${groupIdx}-${urlIdx}`} className="flex items-center gap-2">
                        {desktopUrls.length > 1 && (
                          <span className="text-[11px] font-mono font-bold text-zinc-500 w-6 text-center shrink-0">
                            #{urlIdx + 1}
                          </span>
                        )}
                        <input
                          type="text"
                          value={url}
                          onChange={(e) =>
                            handleUpdateUrl(groupIdx, 'desktop', urlIdx, e.target.value)
                          }
                          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 outline-none"
                          placeholder="https://example.com/banner-desktop.jpg"
                        />
                        {desktopUrls.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveUrlInGroup(groupIdx, 'desktop', urlIdx)
                            }
                            title="Xóa URL này"
                            aria-label={`Xóa URL ảnh Desktop ${urlIdx + 1}`}
                            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-rose-400/80 hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0 touch-manipulation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Ảnh Banner Mobile (có nút + thêm nhiều URL trong cùng 1 banner) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs text-zinc-500 min-w-0">
                      Ảnh Banner Mobile (Tùy chọn • Khuyên dùng: 800 × 260 px — bỏ trống sẽ tự dùng ảnh Desktop)
                    </label>
                    <button
                      type="button"
                      onClick={() => handleAddUrlInGroup(groupIdx, 'mobile')}
                      title="Thêm URL ảnh Banner Mobile"
                      aria-label="Thêm URL ảnh Banner Mobile"
                      className="w-7 h-7 rounded-lg bg-blue-500/15 hover:bg-blue-500/30 border border-blue-500/35 text-blue-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 touch-manipulation"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {mobileUrls.map((url, urlIdx) => (
                      <div key={`mobile-${groupIdx}-${urlIdx}`} className="flex items-center gap-2">
                        {mobileUrls.length > 1 && (
                          <span className="text-[11px] font-mono font-bold text-zinc-500 w-6 text-center shrink-0">
                            #{urlIdx + 1}
                          </span>
                        )}
                        <input
                          type="text"
                          value={url}
                          onChange={(e) =>
                            handleUpdateUrl(groupIdx, 'mobile', urlIdx, e.target.value)
                          }
                          className="flex-1 min-w-0 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 outline-none"
                          placeholder="https://example.com/banner-mobile.jpg"
                        />
                        {mobileUrls.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveUrlInGroup(groupIdx, 'mobile', urlIdx)
                            }
                            title="Xóa URL này"
                            aria-label={`Xóa URL ảnh Mobile ${urlIdx + 1}`}
                            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-rose-400/80 hover:text-rose-300 hover:border-rose-500/40 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0 touch-manipulation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Liên kết khi click */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs text-zinc-500 mb-1">
                    <Link2 className="w-3 h-3 shrink-0" />
                    <span>Liên kết khi click (Optional)</span>
                  </label>
                  <input
                    type="text"
                    value={group.link}
                    onChange={(e) => handleUpdateLink(groupIdx, e.target.value)}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-white text-sm focus:border-blue-500 outline-none"
                    placeholder="/services"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

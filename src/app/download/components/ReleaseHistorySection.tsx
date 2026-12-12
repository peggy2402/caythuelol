'use client';

import { useState } from 'react';
import {
  Apple,
  Calendar,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  History,
  Monitor,
  Package,
  Sparkles,
} from 'lucide-react';

export interface DesktopReleaseAssetClient {
  platform: 'macos-arm64' | 'macos-x64' | 'windows-x64';
  name: string;
  sizeBytes: number;
  downloadUrl: string;
}

export interface DesktopReleaseItemClient {
  version: string;
  tag: string;
  isLatest: boolean;
  publishedAt: string | null;
  releaseNotes: string;
  highlights: string[];
  downloads: {
    macosArm64: DesktopReleaseAssetClient | null;
    macosX64: DesktopReleaseAssetClient | null;
    windowsX64: DesktopReleaseAssetClient | null;
  };
}

type PlatformFilter = 'all' | 'macos-arm64' | 'macos-x64' | 'windows-x64';

interface ReleaseHistorySectionProps {
  releases: DesktopReleaseItemClient[];
  loading: boolean;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatReleaseDate(iso: string | null): string {
  if (!iso) return 'Đang cập nhật';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Đang cập nhật';
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const PLATFORM_META: Record<
  'macos-arm64' | 'macos-x64' | 'windows-x64',
  {
    shortLabel: string;
    ext: string;
    icon: typeof Apple;
    accentClass: string;
  }
> = {
  'macos-arm64': {
    shortLabel: 'macOS Apple Silicon',
    ext: '.dmg',
    icon: Apple,
    accentClass: 'hover:border-cyan-400/50 hover:bg-cyan-500/10 hover:text-cyan-200',
  },
  'macos-x64': {
    shortLabel: 'macOS Intel',
    ext: '.dmg',
    icon: Cpu,
    accentClass: 'hover:border-blue-400/50 hover:bg-blue-500/10 hover:text-blue-200',
  },
  'windows-x64': {
    shortLabel: 'Windows x64',
    ext: '.exe',
    icon: Monitor,
    accentClass: 'hover:border-emerald-400/50 hover:bg-emerald-500/10 hover:text-emerald-200',
  },
};

export default function ReleaseHistorySection({
  releases,
  loading,
}: ReleaseHistorySectionProps) {
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [expandedTags, setExpandedTags] = useState<Record<string, boolean>>({});

  const toggleExpanded = (tag: string, defaultOpen: boolean) => {
    setExpandedTags((prev) => ({
      ...prev,
      [tag]: !(prev[tag] ?? defaultOpen),
    }));
  };

  const filterButtons: { id: PlatformFilter; label: string }[] = [
    { id: 'all', label: 'Tất cả nền tảng' },
    { id: 'macos-arm64', label: 'macOS Silicon' },
    { id: 'macos-x64', label: 'macOS Intel' },
    { id: 'windows-x64', label: 'Windows' },
  ];

  return (
    <section
      id="release-history"
      className="rounded-3xl bg-zinc-900/60 border border-white/10 p-3.5 sm:p-6 space-y-5 scroll-mt-24"
    >
      {/* Header + Platform Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-400/25 flex items-center justify-center text-cyan-400 shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold text-white">
                  Lịch sử phiên bản
                </h2>
                {!loading && releases.length > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[11px] font-semibold text-zinc-300 whitespace-nowrap shrink-0">
                    {releases.length} bản phát hành
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Tải lại các bản cài đặt trước đó hoặc xem chi tiết thay đổi theo từng phiên bản.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterButtons.map((btn) => {
            const active = platformFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setPlatformFilter(btn.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer border whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200 shadow-sm shadow-cyan-500/10'
                    : 'bg-zinc-950/60 border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl bg-zinc-950/60 border border-white/10 p-3.5 sm:p-5 animate-pulse space-y-3"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="h-5 w-44 rounded-lg bg-zinc-800" />
                <div className="h-4 w-24 rounded-lg bg-zinc-800" />
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="h-9 w-40 rounded-xl bg-zinc-800" />
                <div className="h-9 w-36 rounded-xl bg-zinc-800" />
                <div className="h-9 w-36 rounded-xl bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      ) : releases.length === 0 ? (
        <div className="rounded-2xl bg-zinc-950/60 border border-white/10 p-8 text-center space-y-2">
          <Package className="w-8 h-8 text-zinc-500 mx-auto" />
          <p className="text-sm font-semibold text-zinc-300">
            Chưa có dữ liệu lịch sử phiên bản
          </p>
          <p className="text-xs text-zinc-500">
            Danh sách phiên bản sẽ tự động hiển thị ngay khi hệ thống đồng bộ xong gói cài đặt.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {releases.map((rel, index) => {
            const defaultOpen = index === 0;
            const isExpanded = expandedTags[rel.tag] ?? defaultOpen;

            const allAssets: DesktopReleaseAssetClient[] = [
              rel.downloads.macosArm64,
              rel.downloads.macosX64,
              rel.downloads.windowsX64,
            ].filter((a): a is DesktopReleaseAssetClient => Boolean(a));

            const visibleAssets =
              platformFilter === 'all'
                ? allAssets
                : allAssets.filter((a) => a.platform === platformFilter);

            return (
              <div
                key={rel.tag}
                className={`rounded-2xl border transition-colors ${
                  rel.isLatest
                    ? 'bg-gradient-to-br from-zinc-950/90 via-zinc-950/80 to-cyan-950/20 border-cyan-500/30'
                    : 'bg-zinc-950/65 border-white/10 hover:border-white/20'
                }`}
              >
                <div className="p-3.5 sm:p-5 space-y-4">
                  {/* Top Row: Version Meta + Expand Notes Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center flex-wrap gap-2.5">
                      <span className="font-mono text-sm sm:text-base font-extrabold text-white tracking-tight whitespace-nowrap shrink-0">
                        v{rel.version}
                      </span>

                      {rel.isLatest ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[11px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                          <Sparkles className="w-3 h-3 shrink-0" />
                          Mới nhất
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-zinc-800/90 border border-white/10 text-[11px] font-semibold text-zinc-400 whitespace-nowrap shrink-0">
                          Phiên bản cũ
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400 whitespace-nowrap shrink-0">
                        <Calendar className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                        {formatReleaseDate(rel.publishedAt)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpanded(rel.tag, defaultOpen)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{isExpanded ? 'Ẩn ghi chú' : 'Ghi chú phiên bản'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  </div>

                  {/* Direct Download Buttons per Platform */}
                  {visibleAssets.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {visibleAssets.map((asset) => {
                        const meta = PLATFORM_META[asset.platform];
                        const Icon = meta.icon;
                        const sizeText = formatBytes(asset.sizeBytes);

                        return (
                          <a
                            key={`${rel.tag}-${asset.platform}`}
                            href={asset.downloadUrl}
                            download={asset.name || true}
                            className={`inline-flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto px-3.5 py-2 rounded-xl bg-zinc-900/90 border border-white/10 text-xs font-semibold text-zinc-200 transition-all ${meta.accentClass}`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <Icon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{meta.shortLabel}</span>
                              <span className="text-[11px] font-mono text-zinc-400 whitespace-nowrap shrink-0">
                                {sizeText ? `(${meta.ext} · ${sizeText})` : `(${meta.ext})`}
                              </span>
                            </span>
                            <Download className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          </a>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-500 italic">
                      Chưa có gói cài đặt cho nền tảng đang chọn ở phiên bản này.
                    </p>
                  )}

                  {/* Collapsible Release Notes */}
                  {isExpanded && (
                    <div className="pt-3 border-t border-white/10">
                      {rel.highlights.length > 0 ? (
                        <ul className="space-y-1.5 text-xs text-zinc-400 leading-relaxed">
                          {rel.highlights.map((line, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400/70 mt-1.5 shrink-0" />
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-zinc-400 leading-relaxed whitespace-pre-line">
                          {rel.releaseNotes ||
                            'Cải thiện hiệu năng, độ ổn định và bảo mật cho LeoRank GG.'}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

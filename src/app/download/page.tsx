'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Apple,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  Gamepad2,
  KeyRound,
  Loader2,
  Monitor,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';

import Navbar from '@/components/Navbar';
import BackButton from '@/components/BackButton';

interface DesktopReleaseAsset {
  name: string;
  downloadUrl: string;
  sizeBytes: number;
}

interface DesktopReleaseInfo {
  hasRelease: boolean;
  version: string;
  tag: string;
  publishedAt: string | null;
  releaseNotes: string;
  releaseUrl: string;
  releasesPageUrl: string;
  downloads: {
    macosArm64: DesktopReleaseAsset | null;
    macosX64: DesktopReleaseAsset | null;
    windowsX64: DesktopReleaseAsset | null;
  };
}

type DetectedOs = 'macos' | 'windows' | 'other';

const GITHUB_REPO = 'peggy2402/caythuelol';
const RELEASES_PAGE_URL = `https://github.com/${GITHUB_REPO}/releases`;

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function parseGitHubReleases(releases: any[]): DesktopReleaseInfo | null {
  const published = releases.filter((r) => r && !r.draft);
  const target =
    published.find((r) => String(r.tag_name || '').startsWith('desktop-v')) || published[0];
  if (!target) return null;

  const assets: any[] = Array.isArray(target.assets) ? target.assets : [];
  const toAsset = (a: any): DesktopReleaseAsset | null =>
    a
      ? {
          name: String(a.name || ''),
          downloadUrl: String(a.browser_download_url || ''),
          sizeBytes: Number(a.size || 0),
        }
      : null;

  const macosArm64 = toAsset(
    assets.find((a) => {
      const n = String(a.name || '').toLowerCase();
      return n.endsWith('.dmg') && (n.includes('aarch64') || n.includes('arm64'));
    }),
  );

  const macosX64 = toAsset(
    assets.find((a) => {
      const n = String(a.name || '').toLowerCase();
      return n.endsWith('.dmg') && (n.includes('x64') || n.includes('x86_64') || n.includes('intel'));
    }),
  );

  const windowsX64 = toAsset(
    assets.find((a) => {
      const n = String(a.name || '').toLowerCase();
      return n.endsWith('.exe') && !n.endsWith('.sig');
    }) ||
      assets.find((a) => {
        const n = String(a.name || '').toLowerCase();
        return n.endsWith('.msi') && !n.endsWith('.sig');
      }),
  );

  const rawTag = String(target.tag_name || 'desktop-v0.1.0');
  const cleanVersion = rawTag.replace(/^desktop-v/i, '').replace(/^v/i, '');

  return {
    hasRelease: Boolean(macosArm64 || macosX64 || windowsX64),
    version: cleanVersion,
    tag: rawTag,
    publishedAt: target.published_at || null,
    releaseNotes: String(target.body || '').trim(),
    releaseUrl: String(target.html_url || RELEASES_PAGE_URL),
    releasesPageUrl: RELEASES_PAGE_URL,
    downloads: {
      macosArm64,
      macosX64,
      windowsX64,
    },
  };
}

const MACOS_QUARANTINE_CMD = 'xattr -cr "/Applications/LeoRank Desktop.app"';

export default function DownloadDesktopPage() {
  const [release, setRelease] = useState<DesktopReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [detectedOs, setDetectedOs] = useState<DetectedOs>('other');
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyMacCmd = async () => {
    try {
      await navigator.clipboard.writeText(MACOS_QUARANTINE_CMD);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    } catch {
      setCopiedCmd(false);
    }
  };

  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      const ua = navigator.userAgent.toLowerCase();
      if (ua.includes('mac os') || ua.includes('macintosh')) {
        setDetectedOs('macos');
      } else if (ua.includes('windows')) {
        setDetectedOs('windows');
      }
    }

    let cancelled = false;

    const loadRelease = async () => {
      let resolved: DesktopReleaseInfo | null = null;

      // 1. Ưu tiên gọi Backend API (đã cache 10 phút)
      try {
        const res = await fetch('/api/desktop/app/version', { cache: 'no-store' });
        if (res.ok) {
          const data: DesktopReleaseInfo = await res.json();
          if (data?.hasRelease) {
            resolved = data;
          }
        }
      } catch {
        // Fallback sang GitHub API trực tiếp từ trình duyệt người dùng
      }

      // 2. Fallback trực tiếp GitHub Public Releases API nếu backend đang cache cũ hoặc bị rate-limit IP dùng chung
      if (!resolved) {
        try {
          const ghRes = await fetch(
            `https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=10`,
            {
              headers: { Accept: 'application/vnd.github+json' },
              cache: 'no-store',
            },
          );
          if (ghRes.ok) {
            const ghData = await ghRes.json();
            if (Array.isArray(ghData)) {
              resolved = parseGitHubReleases(ghData);
            }
          }
        } catch {
          // Safe fallback below
        }
      }

      if (!cancelled) {
        setRelease(
          resolved || {
            hasRelease: false,
            version: '0.1.0',
            tag: 'desktop-v0.1.0',
            publishedAt: null,
            releaseNotes: '',
            releaseUrl: RELEASES_PAGE_URL,
            releasesPageUrl: RELEASES_PAGE_URL,
            downloads: {
              macosArm64: null,
              macosX64: null,
              windowsX64: null,
            },
          },
        );
        setLoading(false);
      }
    };

    void loadRelease();

    return () => {
      cancelled = true;
    };
  }, []);

  const cards = [
    {
      id: 'macos-arm64',
      title: 'macOS — Apple Silicon',
      subtitle: 'Chip M1 / M2 / M3 / M4 (ARM64)',
      ext: '.dmg',
      icon: Apple,
      recommended: detectedOs === 'macos',
      asset: release?.downloads.macosArm64 ?? null,
      accent: 'from-cyan-500/20 to-blue-600/10 border-cyan-500/35',
    },
    {
      id: 'macos-x64',
      title: 'macOS — Intel',
      subtitle: 'Mac dùng chip Intel 64-bit (x64)',
      ext: '.dmg',
      icon: Cpu,
      recommended: false,
      asset: release?.downloads.macosX64 ?? null,
      accent: 'from-blue-500/15 to-indigo-600/10 border-blue-500/30',
    },
    {
      id: 'windows-x64',
      title: 'Windows 10 / 11',
      subtitle: 'Hệ điều hành Windows 64-bit (x64)',
      ext: '.exe / .msi',
      icon: Monitor,
      recommended: detectedOs === 'windows',
      asset: release?.downloads.windowsX64 ?? null,
      accent: 'from-emerald-500/15 to-teal-600/10 border-emerald-500/30',
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-20 space-y-10">
        <div>
          <BackButton fallbackUrl="/" />
        </div>

        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-950 to-blue-950/30 p-7 sm:p-10 shadow-2xl">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-xs font-bold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Rust + Tauri 2 Native Desktop App</span>
              {release && (
                <span className="font-mono text-white bg-cyan-500/20 px-2 py-0.5 rounded-full">
                  v{release.version}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              Tải <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">LeoRank Desktop</span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Ứng dụng gọn nhẹ, bảo mật dành riêng cho khách hàng và Booster LeoRank trên{' '}
              <strong className="text-zinc-200">macOS</strong> &{' '}
              <strong className="text-zinc-200">Windows</strong>. Quản lý đơn hàng đa tựa game, tự động phát hiện game bản địa và theo dõi trận đấu an toàn.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10">
                <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                OS Keychain / Credential Manager
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                Tự động cập nhật có chữ ký số
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10">
                <Gamepad2 className="w-3.5 h-3.5 text-blue-400" />
                Hỗ trợ Đa tựa game (LoL, VALORANT...)
              </span>
            </div>
          </div>
        </section>

        {/* Download Cards */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-white">
              Chọn phiên bản phù hợp với máy tính của bạn
            </h2>
            {release && (
              <a
                href={release.releasesPageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                <span>Xem toàn bộ lịch sử phiên bản (GitHub Releases)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center gap-3 text-zinc-400 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
              <span>Đang kiểm tra bản phát hành mới nhất...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {cards.map((card) => {
                const Icon = card.icon;
                const downloadHref = card.asset?.downloadUrl || release?.releasesPageUrl || '#';
                const isDirect = Boolean(card.asset?.downloadUrl);

                return (
                  <div
                    key={card.id}
                    className={`rounded-2xl p-6 border bg-gradient-to-b ${card.accent} flex flex-col justify-between gap-6 transition-all hover:scale-[1.01]`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-11 h-11 rounded-2xl bg-zinc-950/80 border border-white/10 flex items-center justify-center text-white">
                          <Icon className="w-5 h-5" />
                        </div>
                        {card.recommended && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                            Đề xuất cho máy bạn
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white">{card.title}</h3>
                        <p className="text-xs text-zinc-400 mt-1">{card.subtitle}</p>
                      </div>

                      <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between pt-2 border-t border-white/10">
                        <span>Định dạng: {card.ext}</span>
                        <span>
                          {card.asset?.sizeBytes ? formatBytes(card.asset.sizeBytes) : `v${release?.version ?? '0.1.0'}`}
                        </span>
                      </div>
                    </div>

                    <a
                      href={downloadHref}
                      download={isDirect ? card.asset?.name || true : undefined}
                      target={isDirect ? undefined : '_blank'}
                      rel={isDirect ? undefined : 'noreferrer'}
                      className={`h-11 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all ${
                        isDirect
                          ? 'bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-lg shadow-blue-500/25'
                          : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-white/15'
                      }`}
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>
                        {isDirect
                          ? `Download (${card.ext})`
                          : 'Đang đóng gói bản cài đặt...'}
                      </span>
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Installation Guide (macOS & Windows Beta) */}
        <section className="rounded-2xl bg-zinc-900/70 border border-amber-500/25 p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-400" />
              Hướng dẫn mở ứng dụng lần đầu (Bản Beta)
            </h3>
            <span className="text-[11px] text-zinc-400">
              Áp dụng cho bản thử nghiệm chưa ký chứng chỉ Apple/Windows
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-zinc-950/80 border border-white/10 p-4 space-y-2.5">
              <div className="font-bold text-white flex items-center gap-2">
                <Apple className="w-4 h-4 text-cyan-400" />
                macOS (MacBook M1 / M2 / M3 / M4 & Intel)
              </div>
              <p className="text-zinc-400 leading-relaxed">
                1. Mở tệp <code className="text-zinc-200">.dmg</code> và kéo <strong className="text-white">LeoRank Desktop</strong> vào thư mục <strong className="text-white">Applications</strong>.<br />
                2. Nếu macOS hiện thông báo không mở được, mở <strong className="text-white">Terminal</strong> và dán lệnh sau:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 border border-white/10 px-3 py-2 font-mono text-[11px] text-cyan-300">
                <span className="truncate">{MACOS_QUARANTINE_CMD}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyMacCmd()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-sans font-semibold shrink-0 cursor-pointer transition-colors"
                >
                  {copiedCmd ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCmd ? 'Đã chép' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-zinc-950/80 border border-white/10 p-4 space-y-2.5">
              <div className="font-bold text-white flex items-center gap-2">
                <Monitor className="w-4 h-4 text-emerald-400" />
                Windows 10 / 11 (64-bit)
              </div>
              <p className="text-zinc-400 leading-relaxed">
                1. Chạy tệp cài đặt <code className="text-zinc-200">.exe</code> vừa tải về.<br />
                2. Nếu Windows Defender SmartScreen hiện cảnh báo xanh, chọn <strong className="text-white">More info (Thông tin thêm)</strong> ➔ bấm <strong className="text-white">Run anyway (Vẫn chạy)</strong> để hoàn tất cài đặt.
              </p>
            </div>
          </div>
        </section>

        {/* Release Metadata & Security Guarantees */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-zinc-900/70 border border-white/10 p-6 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Cam kết an toàn & minh bạch
            </h3>
            <ul className="space-y-2 text-xs text-zinc-400 leading-relaxed">
              <li>• Không lưu mật khẩu game hoặc token dưới dạng văn bản thuần.</li>
              <li>• Không tự động thay đổi quyền file hệ thống hay chạy lệnh shell ngầm.</li>
              <li>• Liên kết xem trận <code className="text-cyan-300">leorank://spectate</code> chỉ có hiệu lực 1 lần trong thời gian ngắn.</li>
              <li>• Tự động đóng gói sạch trên GitHub Actions từ mã nguồn đã kiểm duyệt.</li>
            </ul>
          </div>

          <div className="rounded-2xl bg-zinc-900/70 border border-white/10 p-6 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400" />
              Thông tin phiên bản mới nhất
            </h3>
            <div className="text-xs space-y-1.5 text-zinc-400">
              <div>
                Phiên bản:{' '}
                <strong className="font-mono text-white">
                  {release?.tag ?? 'desktop-v0.1.0'}
                </strong>
              </div>
              {release?.publishedAt && (
                <div>
                  Ngày phát hành:{' '}
                  <strong className="text-zinc-200">
                    {new Date(release.publishedAt).toLocaleDateString('vi-VN')}
                  </strong>
                </div>
              )}
              <p className="pt-2 text-zinc-400 leading-relaxed whitespace-pre-line">
                {release?.releaseNotes ||
                  'Mỗi lần nâng cấp phiên bản, ứng dụng sẽ tự động thông báo bản cập nhật mới và cho phép cập nhật ngay trong app.'}
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/services"
                className="text-xs font-semibold text-cyan-400 hover:text-cyan-300"
              >
                Quay lại danh sách dịch vụ LeoRank →
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

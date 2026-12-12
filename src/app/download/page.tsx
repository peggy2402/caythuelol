'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Apple,
  ArrowDown,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Gamepad2,
  History,
  KeyRound,
  Loader2,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
} from 'lucide-react';

import Navbar from '@/components/Navbar';
import Banner from '@/components/home/Banner';
import BackButton from '@/components/BackButton';
import MobileAppStoreBadges from '@/components/common/MobileAppStoreBadges';
import EsportsFooter from '@/components/home/EsportsFooter';
import ReleaseHistorySection, {
  type DesktopReleaseItemClient,
} from './components/ReleaseHistorySection';

interface DesktopReleasesResponse {
  hasRelease: boolean;
  latest: DesktopReleaseItemClient | null;
  releases: DesktopReleaseItemClient[];
  totalCount: number;
}

type DetectedOs = 'macos' | 'windows' | 'other';

const MACOS_INSTALL_CMD = 'curl -fsSL https://www.leorankgg.vn/install.sh | sh';
const MACOS_QUARANTINE_CMD = 'xattr -cr "/Applications/LeoRank GG.app"';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export default function DownloadDesktopPage() {
  const [latest, setLatest] = useState<DesktopReleaseItemClient | null>(null);
  const [releases, setReleases] = useState<DesktopReleaseItemClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [detectedOs, setDetectedOs] = useState<DetectedOs>('other');
  const [copiedInstallCmd, setCopiedInstallCmd] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const handleCopyInstallCmd = async () => {
    try {
      await navigator.clipboard.writeText(MACOS_INSTALL_CMD);
      setCopiedInstallCmd(true);
      window.setTimeout(() => setCopiedInstallCmd(false), 2000);
    } catch {
      setCopiedInstallCmd(false);
    }
  };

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

    const loadReleases = async () => {
      try {
        const res = await fetch('/download/releases', { cache: 'no-store' });
        if (res.ok) {
          const data: DesktopReleasesResponse = await res.json();
          if (!cancelled) {
            setLatest(data.latest ?? null);
            setReleases(Array.isArray(data.releases) ? data.releases : []);
          }
        }
      } catch {
        // Giữ trạng thái mặc định an toàn nếu mạng tạm gián đoạn
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadReleases();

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
      asset: latest?.downloads.macosArm64 ?? null,
      accent: 'from-cyan-500/20 to-blue-600/10 border-cyan-500/35',
    },
    {
      id: 'macos-x64',
      title: 'macOS — Intel',
      subtitle: 'Mac dùng chip Intel 64-bit (x64)',
      ext: '.dmg',
      icon: Cpu,
      recommended: false,
      asset: latest?.downloads.macosX64 ?? null,
      accent: 'from-blue-500/15 to-indigo-600/10 border-blue-500/30',
    },
    {
      id: 'windows-x64',
      title: 'Windows 10 / 11',
      subtitle: 'Hệ điều hành Windows 64-bit (x64)',
      ext: '.exe / .msi',
      icon: Monitor,
      recommended: detectedOs === 'windows',
      asset: latest?.downloads.windowsX64 ?? null,
      accent: 'from-emerald-500/15 to-teal-600/10 border-emerald-500/30',
    },
  ];

  const scrollToHistory = () => {
    const el = document.getElementById('release-history');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 overflow-x-clip">
      <Navbar />

      <main className="max-w-5xl mx-auto px-3 sm:px-6 pt-24 pb-16 sm:pb-24 space-y-8 sm:space-y-10">
        <Banner />

        <div>
          <BackButton fallbackUrl="/" />
        </div>

        {/* Hero */}
        <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-zinc-900 via-zinc-950 to-blue-950/30 p-4 sm:p-8 lg:p-10 shadow-2xl">
          <div className="relative z-10 max-w-2xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-xs font-bold text-cyan-300 whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Tauri 2 Native App</span>
              <span className="hidden sm:inline">Rust + Tauri 2 Native Desktop App</span>
              {latest && (
                <span className="font-mono text-white bg-cyan-500/20 px-2 py-0.5 rounded-full whitespace-nowrap shrink-0">
                  v{latest.version}
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              Tải{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
                LeoRank GG
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Ứng dụng gọn nhẹ, bảo mật dành riêng cho khách hàng và Booster LeoRank trên{' '}
              <strong className="text-zinc-200">macOS</strong> &{' '}
              <strong className="text-zinc-200">Windows</strong>. Quản lý đơn hàng đa tựa game, tự động phát hiện game bản địa và theo dõi trận đấu an toàn.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-2 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10">
                <KeyRound className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                OS Keychain / Credential Manager
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                Kiểm duyệt tính toàn vẹn gói cài đặt
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900/90 border border-white/10">
                <Gamepad2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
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
            {releases.length > 0 && (
              <button
                type="button"
                onClick={scrollToHistory}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span>Xem lịch sử phiên bản ({releases.length})</span>
                <ArrowDown className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center gap-3 text-zinc-400 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-cyan-400 shrink-0" />
              <span>Đang kiểm tra bản phát hành mới nhất...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {cards.map((card) => {
                const Icon = card.icon;
                const isDirect = Boolean(card.asset?.downloadUrl);

                return (
                  <div
                    key={card.id}
                    className={`rounded-2xl p-4 sm:p-6 border bg-gradient-to-b ${card.accent} flex flex-col justify-between gap-5 sm:gap-6 transition-all hover:scale-[1.01] min-w-0`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-11 h-11 rounded-2xl bg-zinc-950/80 border border-white/10 flex items-center justify-center text-white shrink-0">
                          <Icon className="w-5 h-5" />
                        </div>
                        {card.recommended && (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-[10px] font-bold uppercase tracking-wider text-emerald-300 whitespace-nowrap shrink-0">
                            <span className="lg:hidden">Đề xuất</span>
                            <span className="hidden lg:inline">Đề xuất cho máy bạn</span>
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-white">{card.title}</h3>
                        <p className="text-xs text-zinc-400 mt-1">{card.subtitle}</p>
                      </div>

                      <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                        <span className="whitespace-nowrap shrink-0">Định dạng: {card.ext}</span>
                        <span className="whitespace-nowrap shrink-0">
                          {card.asset?.sizeBytes
                            ? formatBytes(card.asset.sizeBytes)
                            : latest
                              ? `v${latest.version}`
                              : 'Đang cập nhật'}
                        </span>
                      </div>
                    </div>

                    {isDirect && card.asset ? (
                      <a
                        href={card.asset.downloadUrl}
                        download={card.asset.name || true}
                        className="h-11 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white shadow-lg shadow-blue-500/25 whitespace-nowrap shrink-0"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Download ({card.ext})</span>
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        className="h-11 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 bg-zinc-900/90 text-zinc-400 border border-white/10 cursor-not-allowed whitespace-nowrap shrink-0"
                      >
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>Đang đóng gói bản cài đặt...</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Mobile App Store Section (iOS & Android) */}
        <section className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-gradient-to-r from-zinc-900/90 via-indigo-950/35 to-cyan-950/30 p-3.5 sm:p-6 lg:p-8 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-xl min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-[11px] font-bold text-indigo-300 whitespace-nowrap">
                <Smartphone className="w-3.5 h-3.5 shrink-0" />
                <span>LeoRank Mobile — iOS & Android</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                Theo dõi đơn hàng mọi lúc trên điện thoại
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Nhận thông báo tiến độ cày rank tức thì, nhắn tin trực tiếp với Booster và quản lý ví an toàn ngay trên App Store & Google Play.
              </p>
            </div>

            <div className="shrink-0">
              <MobileAppStoreBadges size="md" />
            </div>
          </div>
        </section>

        {/* Quick Installation Guide (macOS & Windows Beta) */}
        <section className="rounded-2xl bg-zinc-900/70 border border-amber-500/25 p-3.5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-amber-400 shrink-0" />
              Hướng dẫn mở ứng dụng lần đầu (Bản Beta)
            </h3>
            <span className="text-[11px] text-zinc-400">
              Áp dụng cho bản thử nghiệm chưa ký chứng chỉ Apple/Windows
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="rounded-xl bg-zinc-950/80 border border-cyan-500/25 p-3 sm:p-4 space-y-3 min-w-0">
              <div className="font-bold text-white flex items-center justify-between gap-2 flex-wrap">
                <span className="flex items-center gap-2 min-w-0">
                  <Apple className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>macOS (MacBook M1 / M2 / M3 / M4 & Intel)</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 whitespace-nowrap shrink-0">
                  Khuyên dùng
                </span>
              </div>
              <p className="text-zinc-300 leading-relaxed">
                <strong className="text-white">Cách 1 — Cài nhanh 1 lệnh (Không bị Gatekeeper chặn):</strong> Mở <strong className="text-white">Terminal</strong> và dán lệnh sau, hệ thống tự tải đúng bản chip, cài vào Applications và mở app ngay:
              </p>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 border border-cyan-500/30 px-3 py-2 font-mono text-[11px] text-cyan-300 min-w-0">
                <span className="min-w-0 flex-1 truncate">{MACOS_INSTALL_CMD}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyInstallCmd()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-100 font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {copiedInstallCmd ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-3 h-3 shrink-0" />
                  )}
                  <span>{copiedInstallCmd ? 'Đã chép' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-zinc-400 leading-relaxed pt-1 border-t border-white/10">
                <strong className="text-zinc-200">Cách 2 — Nếu tải tệp .dmg thủ công:</strong> Kéo app vào <strong className="text-white">Applications</strong> rồi chạy 1 lần duy nhất lệnh gỡ quarantine (các lần cập nhật sau dùng nút <strong className="text-zinc-200">Khởi động lại để cập nhật</strong> trong app sẽ không cần chạy lại):
              </p>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 border border-white/10 px-3 py-2 font-mono text-[11px] text-zinc-300 min-w-0">
                <span className="min-w-0 flex-1 truncate">{MACOS_QUARANTINE_CMD}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyMacCmd()}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white font-sans font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {copiedCmd ? (
                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                  ) : (
                    <Copy className="w-3 h-3 shrink-0" />
                  )}
                  <span>{copiedCmd ? 'Đã chép' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl bg-zinc-950/80 border border-white/10 p-3 sm:p-4 space-y-2.5 min-w-0">
              <div className="font-bold text-white flex items-center gap-2">
                <Monitor className="w-4 h-4 text-emerald-400 shrink-0" />
                Windows 10 / 11 (64-bit)
              </div>
              <p className="text-zinc-400 leading-relaxed">
                1. Chạy tệp cài đặt <code className="text-zinc-200">.exe</code> vừa tải về.<br />
                2. Nếu Windows Defender SmartScreen hiện cảnh báo xanh, chọn{' '}
                <strong className="text-white">More info (Thông tin thêm)</strong>
                <ArrowRight className="inline w-3.5 h-3.5 mx-0.5 text-zinc-400" />
                bấm{' '}
                <strong className="text-white">Run anyway (Vẫn chạy)</strong> để hoàn tất cài đặt.
              </p>
            </div>
          </div>
        </section>

        {/* Release History Archive */}
        <ReleaseHistorySection releases={releases} loading={loading} />

        {/* Security Guarantees & Latest Metadata */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <div className="rounded-2xl bg-zinc-900/70 border border-white/10 p-3.5 sm:p-6 space-y-3 min-w-0">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              Cam kết an toàn & minh bạch
            </h3>
            <ul className="space-y-2 text-xs text-zinc-400 leading-relaxed">
              <li>• Không lưu mật khẩu game hoặc token dưới dạng văn bản thuần.</li>
              <li>• Không tự động thay đổi quyền file hệ thống hay chạy lệnh shell ngầm.</li>
              <li>
                • Liên kết xem trận <code className="text-cyan-300">leorank://spectate</code> chỉ có hiệu lực 1 lần trong thời gian ngắn.
              </li>
              <li>
                • Quy trình đóng gói khép kín, tự động kiểm tra tính toàn vẹn gói cài đặt trước khi phát hành.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl bg-zinc-900/70 border border-white/10 p-3.5 sm:p-6 space-y-3 min-w-0">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-cyan-400 shrink-0" />
              Thông tin bản phát hành hiện tại
            </h3>
            <div className="text-xs space-y-1.5 text-zinc-400">
              <div>
                Phiên bản mới nhất:{' '}
                <strong className="font-mono text-white whitespace-nowrap">
                  {latest ? `v${latest.version}` : 'Đang đồng bộ'}
                </strong>
              </div>
              {latest?.publishedAt && (
                <div>
                  Ngày phát hành:{' '}
                  <strong className="text-zinc-200 whitespace-nowrap">
                    {new Date(latest.publishedAt).toLocaleDateString('vi-VN')}
                  </strong>
                </div>
              )}
              <p className="pt-2 text-zinc-400 leading-relaxed">
                Bạn luôn có thể cài lại các bản cũ hơn trong mục{' '}
                <button
                  type="button"
                  onClick={scrollToHistory}
                  className="text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-2 cursor-pointer"
                >
                  Lịch sử phiên bản
                </button>{' '}
                ở trên nếu cần tương thích với cấu hình máy tính của mình.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                <span>Quay lại danh sách dịch vụ LeoRank</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <EsportsFooter />
    </div>
  );
}

'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Headphones, Shield, Clock } from 'lucide-react';
import { FaDiscord, FaFacebook, FaInstagram, FaTelegramPlane, FaTiktok } from 'react-icons/fa';
import { FaXTwitter, FaThreads } from 'react-icons/fa6';
import ZaloIcon from '@/components/icons/ZaloIcon';
import { openFeedbackModal } from '@/components/home/FeedbackModal';
import MobileAppStoreBadges from '@/components/common/MobileAppStoreBadges';
import {
  CONTACT_SCROLL_STORAGE_KEY,
  scrollToContactSection,
} from '@/lib/smoothScroll';

export default function EsportsFooter() {
  const currentYear = new Date().getFullYear();

  useEffect(() => {
    // Xử lý tự động cuộn mượt (< 1s) khi người dùng bấm nút "Liên hệ" từ trang khác chuyển về trang chủ
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    try {
      const pendingTarget = sessionStorage.getItem(CONTACT_SCROLL_STORAGE_KEY);
      const hasContactHash =
        window.location.hash === '#contact-footer' || window.location.hash === '#contact-info';

      if (pendingTarget === 'contact-footer' || hasContactHash) {
        if (pendingTarget) sessionStorage.removeItem(CONTACT_SCROLL_STORAGE_KEY);
        scrollTimer = setTimeout(() => {
          scrollToContactSection();
        }, 120);
      }
    } catch {
      // Bỏ qua nếu trình duyệt chặn sessionStorage (chế độ ẩn danh nghiêm ngặt)
    }

    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
    };
  }, []);

  return (
    <footer
      id="contact-footer"
      className="relative bg-[#040507] border-t border-zinc-900 pt-14 sm:pt-20 pb-10 sm:pb-12 overflow-hidden scroll-mt-20"
    >
      {/* Subtle Glow Line */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[300px] bg-cyan-600/5 blur-[120px] rounded-full pointer-events-none" />

      <div className="container mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 sm:gap-10 lg:gap-8 mb-12 sm:mb-16">

          {/* Brand Col */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-6">
              <div className="relative h-10 w-10">
                <Image src="/logo.png" alt="Logo" fill className="object-contain" />
              </div>
              <span className="text-2xl font-black text-white tracking-tighter">
                LEO<span className="text-cyan-400">RANK</span>
              </span>
            </div>
            <p className="text-zinc-400 text-sm leading-relaxed mb-6 max-w-sm">
              Nền tảng cung ứng dịch vụ hỗ trợ, huấn luyện và nâng hạng game đa tựa game trực tuyến. Cam kết bảo mật tài khoản tuyệt đối, thanh toán trực tiếp minh bạch theo từng đơn hàng và chính sách hoàn tiền rõ ràng.
            </p>

            {/* Social Channels - Bổ sung Zalo, Facebook, X, Instagram, Threads, TikTok, Messenger, Discord */}
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href="https://facebook.com/leorankgg.vn"
                target="_blank"
                rel="noopener noreferrer"
                title="Facebook Fanpage"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] transition-all shadow-md group"
              >
                <FaFacebook size={18} />
              </a>
              <a
                href="https://zalo.me/g/pnwrml1xczj5n3ygiyg2"
                target="_blank"
                rel="noopener noreferrer"
                title="Zalo Hotline: 0862.587.229"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#0068FF] hover:text-white hover:border-[#0068FF] transition-all shadow-md group"
              >
                <ZaloIcon size={19} />
              </a>
              <a
                href="https://discord.gg/QKjmtKae9R"
                target="_blank"
                rel="noopener noreferrer"
                title="Discord Community"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#5865F2] hover:text-white hover:border-[#5865F2] transition-all shadow-md group"
              >
                <FaDiscord size={18} />
              </a>
              <a
                href="https://tiktok.com/@leorankgg.vn"
                target="_blank"
                rel="noopener noreferrer"
                title="TikTok @leorankgg.vn"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-black hover:text-white hover:border-zinc-700 transition-all shadow-md group"
              >
                <FaTiktok size={16} />
              </a>
              <a
                href="https://instagram.com/leorankgg.vn"
                target="_blank"
                rel="noopener noreferrer"
                title="Instagram @leorankgg.vn"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-gradient-to-tr hover:from-amber-500 hover:via-rose-500 hover:to-purple-600 hover:text-white hover:border-transparent transition-all shadow-md group"
              >
                <FaInstagram size={18} />
              </a>
              <a
                href="https://threads.net/@leorankgg.vn"
                target="_blank"
                rel="noopener noreferrer"
                title="Threads @leorankgg.vn"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-black hover:text-white hover:border-zinc-700 transition-all shadow-md group"
              >
                <FaThreads size={16} />
              </a>
              <a
                href="https://x.com/haruki24022"
                target="_blank"
                rel="noopener noreferrer"
                title="X (Twitter) @leorankgg.vn"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-black hover:text-white hover:border-zinc-700 transition-all shadow-md group"
              >
                <FaXTwitter size={16} />
              </a>
              <a
                href="https://t.me/leorankggvn"
                target="_blank"
                rel="noopener noreferrer"
                title="Telegram Channel @leorankggvn"
                aria-label="Telegram Channel @leorankggvn"
                className="w-10 h-10 rounded-xl bg-zinc-900/90 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:bg-[#229ED9] hover:text-white hover:border-[#229ED9] transition-all shadow-md group"
              >
                <FaTelegramPlane size={17} />
              </a>
            </div>

            {/* Mobile App Store Badges */}
            <div className="mt-6 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                Tải ứng dụng di động
              </p>
              <MobileAppStoreBadges size="sm" />
            </div>
          </div>

          {/* Services Col */}
          <div>
            <h3 className="text-white font-bold mb-5 uppercase tracking-wider text-xs">Dịch Vụ Nổi Bật</h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li><Link href="/services/lol/rank-boost" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Cày Rank / Elo LMHT</Link></li>
              <li><Link href="/services/valorant" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Valorant Radiant Boost</Link></li>
              <li><Link href="/services/tft" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> ĐTCL / TFT Rank</Link></li>
              <li><Link href="/services/wildrift" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Tốc Chiến Rank</Link></li>
              <li><Link href="/services/lol/coaching" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Huấn Luyện & Duo 1-1</Link></li>
            </ul>
          </div>

          {/* Customer Support Col */}
          <div>
            <h3 className="text-white font-bold mb-5 uppercase tracking-wider text-xs">Hỗ Trợ Khách Hàng</h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li><Link href="/download" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Tải LeoRank App</Link></li>
              <li><Link href="/tft/comps" className="hover:text-amber-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Đội Hình ĐTCL (Meta TFT)</Link></li>
              <li><Link href="/help" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Trung tâm trợ giúp</Link></li>
              <li><Link href="/contact" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Liên hệ hỗ trợ</Link></li>
              <li>
                <button
                  type="button"
                  onClick={() => openFeedbackModal()}
                  className="hover:text-cyan-300 transition-colors flex items-center gap-1.5 text-left text-zinc-400 group cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-cyan-400 transition-colors" />
                  <span>Góp ý & Báo lỗi</span>
                </button>
              </li>
              <li><Link href="/terms" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Điều khoản dịch vụ</Link></li>
              <li><Link href="/chinh-sach-bao-mat" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Chính sách bảo mật</Link></li>
              <li><Link href="/co-che-giai-quyet-khieu-nai" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Giải quyết khiếu nại</Link></li>
              <li><Link href="/chinh-sach-gia" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Chính sách giá</Link></li>
              <li><Link href="/chinh-sach-thanh-toan" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Chính sách thanh toán</Link></li>
              <li><Link href="/dieu-kien-cung-cap-dich-vu" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Điều kiện cung cấp dịch vụ</Link></li>
              <li><Link href="/chinh-sach-hoan-tien-cham-dut-dich-vu" className="hover:text-cyan-300 transition-colors flex items-center gap-1.5"><ChevronRight className="w-3.5 h-3.5 text-zinc-600" /> Chấm dứt &amp; Hoàn tiền</Link></li>
            </ul>
          </div>

          {/* Contact Col */}
          <div id="contact-info" className="scroll-mt-24">
            <h3 className="text-white font-bold mb-5 uppercase tracking-wider text-xs">Thông Tin Liên Hệ</h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-cyan-400 shrink-0"><Headphones size={13} /></div>
                <a href="mailto:tranvanchien24022003@gmail.com" className="hover:text-cyan-300 transition-colors text-xs break-all">tranvanchien24022003@gmail.com</a>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-cyan-400 shrink-0"><Shield size={13} /></div>
                <a href="tel:0862587229" className="font-mono text-xs text-white hover:text-cyan-300 transition-colors whitespace-nowrap">Hotline: 0862.587.229</a>
              </li>
              <li className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-cyan-400 shrink-0"><Clock size={13} /></div>
                <span className="text-xs">Hỗ trợ 24/7 (Cả ngày lễ)</span>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-zinc-900 pt-7 space-y-4 text-xs text-zinc-500">
          <div className="rounded-xl bg-zinc-950/70 border border-zinc-900 p-4 space-y-1.5 text-[11px] sm:text-xs text-zinc-400 leading-relaxed">
            <p className="font-bold text-zinc-200">
              Thông tin chủ sở hữu nền tảng TMĐT (leorankgg.vn):
            </p>
            <p>
              Chủ sở hữu: <span className="text-zinc-200 font-medium">Trần Văn Chiến</span> • MST/CCCD:{' '}
              <span className="text-zinc-200 font-mono">031203010921</span>
            </p>
            <p>Địa chỉ: TDP Quảng Thanh 3, P. Lê Ích Mộc, TP. Hải Phòng</p>
            <p>
              Hotline: <span className="text-zinc-200 font-mono">0862.587.229</span> • Email:{' '}
              <span className="text-zinc-200">tranvanchien24022003@gmail.com</span>
            </p>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <span>&copy; {currentYear} LEORANK. All rights reserved. Nền tảng cung ứng dịch vụ game trực tuyến.</span>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-5">
              <Link href="/chinh-sach-bao-mat" className="hover:text-zinc-300 transition-colors">Chính sách bảo mật</Link>
              <Link href="/co-che-giai-quyet-khieu-nai" className="hover:text-zinc-300 transition-colors">Giải quyết khiếu nại</Link>
              <Link href="/chinh-sach-gia" className="hover:text-zinc-300 transition-colors">Chính sách giá</Link>
              <Link href="/chinh-sach-thanh-toan" className="hover:text-zinc-300 transition-colors">Thanh toán</Link>
              <Link href="/dieu-kien-cung-cap-dich-vu" className="hover:text-zinc-300 transition-colors">Điều kiện dịch vụ</Link>
              <Link href="/chinh-sach-hoan-tien-cham-dut-dich-vu" className="hover:text-zinc-300 transition-colors">Hoàn tiền</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

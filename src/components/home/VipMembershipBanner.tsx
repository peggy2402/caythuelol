'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Crown, Shield, Check } from 'lucide-react';

const benefitVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  }),
};

export default function VipMembershipBanner() {
  const [vipPrice, setVipPrice] = useState('199.000 đ');
  const [vipName, setVipName] = useState('LeoRank VIP Pass');
  const [discountPercent, setDiscountPercent] = useState(10);
  const [isMarqueePaused, setIsMarqueePaused] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('leorank_vip_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.price) setVipPrice(`${Number(parsed.price).toLocaleString('vi-VN')} đ`);
        if (parsed.name) setVipName(parsed.name);
        if (parsed.discountPercent) setDiscountPercent(parsed.discountPercent);
      }
    } catch {}
  }, []);

  const benefits = useMemo(
    () => [
      {
        title: `Giảm ${discountPercent}% Tất Cả Đơn Hàng`,
        desc: `Tự động áp dụng chiết khấu ${discountPercent}% cho mọi dịch vụ LMHT, Valorant, TFT và game khác.`,
      },
      {
        title: 'Ưu Tiên Ghép Booster 3 Phút',
        desc: 'Đơn hàng VIP được đưa lên đầu hàng đợi và gán cho Booster Thách Đấu điểm cao nhất.',
      },
      {
        title: 'Miễn Phí Chọn Tướng & Đường',
        desc: 'Tiết kiệm thêm 30% phụ phí khi yêu cầu booster thi đấu đúng vị trí và tướng yêu thích.',
      },
      {
        title: 'Chuyên Viên Hỗ Trợ 1-1',
        desc: 'Hỗ trợ riêng qua Telegram/Zalo VIP, xử lý mọi yêu cầu phát sinh trong vòng 5 phút.',
      },
      {
        title: 'Bảo Hiểm Tài Khoản 100%',
        desc: 'Cam kết bồi thường 100% giá trị tài khoản nếu xảy ra bất kỳ rủi ro phạt nào do booster.',
      },
      {
        title: 'Tích Điểm LeoPoint Đổi Quà',
        desc: 'Nhận x2 điểm thưởng khi hoàn thành đơn để đổi Skin, Battle Pass hoặc thẻ cào.',
      },
    ],
    [discountPercent],
  );

  const marqueeBenefits = useMemo(() => [...benefits, ...benefits], [benefits]);

  return (
    <section className="py-10 sm:py-16 relative z-10">
      <style jsx>{`
        @keyframes vipBenefitsMarquee {
          0% {
            transform: translate3d(0, 0, 0);
          }
          100% {
            transform: translate3d(-50%, 0, 0);
          }
        }
        .vip-marquee-track {
          animation: vipBenefitsMarquee 26s linear infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .vip-marquee-track {
            animation: none;
          }
        }
      `}</style>
      <div className="container mx-auto px-3.5 sm:px-6">
        <div className="relative rounded-2xl sm:rounded-3xl bg-gradient-to-br from-emerald-950/40 via-cyan-950/30 to-zinc-950 border border-emerald-500/30 p-5 sm:p-8 md:p-12 overflow-hidden shadow-[0_0_80px_rgba(16,185,129,0.15)]">
          {/* Decorative Lighting */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-emerald-500/10 blur-[130px] pointer-events-none rounded-full" />
          <div className="absolute -bottom-20 -left-20 w-[400px] h-[400px] bg-cyan-500/10 blur-[130px] pointer-events-none rounded-full" />

          <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-center relative z-10">
            {/* Left Card: 3D Shield Emblem & Pricing */}
            <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left min-w-0">
              <div className="inline-flex items-center gap-1.5 sm:gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider mb-4 sm:mb-6 whitespace-nowrap">
                <Crown className="w-3.5 h-3.5 shrink-0" />
                <span>Đặc Quyền Thành Viên Cao Cấp</span>
              </div>

              {/* 3D Glowing Shield Motif with Gentle Float */}
              <motion.div
                animate={{ y: [-5, 5, -5], rotate: [-1.5, 1.5, -1.5] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
                className="relative w-22 h-22 sm:w-28 sm:h-28 mb-4 sm:mb-6 flex items-center justify-center"
              >
                <div className="absolute inset-0 bg-emerald-500/30 blur-2xl rounded-full animate-pulse" />
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 p-0.5 shadow-[0_0_40px_rgba(16,185,129,0.4)]">
                  <div className="w-full h-full bg-zinc-950 rounded-2xl flex items-center justify-center">
                    <Shield className="w-10 h-10 sm:w-12 sm:h-12 text-emerald-400" />
                  </div>
                </div>
              </motion.div>

              <h3 className="text-2xl sm:text-4xl font-black text-white tracking-tight mb-2">
                {vipName}
              </h3>
              <p className="text-zinc-400 text-xs sm:text-sm max-w-sm mb-4 sm:mb-6 leading-relaxed">
                Tối ưu chi phí leo rank dài hạn với mức giảm giá {discountPercent}% trọn đời và đặc quyền ghép nhanh Booster Pro.
              </p>

              <div className="flex items-baseline justify-center lg:justify-start gap-2 mb-5 sm:mb-6 flex-wrap">
                <span className="text-3xl sm:text-4xl font-black text-white font-mono whitespace-nowrap tabular-nums">
                  {vipPrice}
                </span>
                <span className="text-zinc-400 text-xs sm:text-sm whitespace-nowrap">/ tháng</span>
              </div>

              <Link
                href="/vip"
                className="w-full sm:w-auto text-center px-6 sm:px-8 py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-sm shadow-[0_0_25px_rgba(16,185,129,0.4)] hover:shadow-[0_0_35px_rgba(16,185,129,0.6)] transition-all hover:scale-[1.03] active:scale-[0.98] touch-manipulation whitespace-nowrap"
              >
                Đăng Ký Hội Viên VIP Ngay
              </Link>
            </div>

            {/* Right Card: VIP Benefits */}
            <div className="lg:col-span-7 min-w-0">
              {/* Mobile (< sm): Continuous Infinite Marquee (Chạy băng chuyền liên tục) */}
              <div
                className="sm:hidden relative -mx-5 overflow-hidden py-1"
                style={{
                  WebkitMaskImage:
                    'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
                  maskImage:
                    'linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)',
                }}
                onTouchStart={() => setIsMarqueePaused(true)}
                onTouchEnd={() => setIsMarqueePaused(false)}
                onTouchCancel={() => setIsMarqueePaused(false)}
                onPointerDown={() => setIsMarqueePaused(true)}
                onPointerUp={() => setIsMarqueePaused(false)}
                onPointerCancel={() => setIsMarqueePaused(false)}
                onMouseEnter={() => setIsMarqueePaused(true)}
                onMouseLeave={() => setIsMarqueePaused(false)}
                role="region"
                aria-label="Đặc quyền Hội viên VIP LeoRank"
              >
                <div
                  className="vip-marquee-track flex items-stretch gap-3 pr-3 w-max"
                  style={{
                    animationPlayState: isMarqueePaused ? 'paused' : 'running',
                  }}
                >
                  {marqueeBenefits.map((benefit, idx) => (
                    <div
                      key={idx}
                      aria-hidden={idx >= benefits.length}
                      className="w-[268px] shrink-0 p-4 rounded-2xl bg-zinc-900/75 border border-emerald-500/30 shadow-[0_8px_24px_rgba(16,185,129,0.12)] flex items-start gap-3 backdrop-blur-sm select-none"
                    >
                      <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0 mt-0.5 border border-emerald-500/25">
                        <Check className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-[13.5px] font-bold text-white leading-snug mb-1">
                          {benefit.title}
                        </h4>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {benefit.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tablet & Desktop (sm+): 2-Column Grid with Staggered Scroll Reveal */}
              <div className="hidden sm:grid sm:grid-cols-2 gap-4">
                {benefits.map((benefit, idx) => (
                  <motion.div
                    key={idx}
                    custom={idx}
                    variants={benefitVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.15 }}
                    className="p-4 rounded-xl bg-zinc-900/60 border border-emerald-500/20 flex items-start gap-3 backdrop-blur-sm hover:border-emerald-500/40 transition-colors"
                  >
                    <div className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 shrink-0 mt-0.5">
                      <Check className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white mb-0.5">{benefit.title}</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">{benefit.desc}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

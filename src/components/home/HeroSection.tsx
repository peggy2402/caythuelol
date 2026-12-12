'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Star, Shield, Flame, ArrowRight, Gamepad2 } from 'lucide-react';
import { useLanguage, Language } from '@/lib/i18n';
import { smoothScrollToElement } from '@/lib/smoothScroll';
import Banner from '@/components/home/Banner';

const HERO_COPY: Record<
  Language,
  {
    trustRating: string;
    trustCompleted: string;
    headlineSub: string;
    typewriterWords: string[];
    descBefore: string;
    descAfter: string;
    ctaCalc: string;
    ctaServices: string;
    topGame: string;
    tags: string[];
  }
> = {
  vi: {
    trustRating: 'Đánh giá 4.9/5 trên Trustpilot & Hệ thống',
    trustCompleted: '25.000+ Đơn hoàn thành',
    headlineSub: 'Nâng Tầm Đẳng Cấp Xếp Hạng',
    typewriterWords: [
      'Dịch vụ Cày Thuê LoL & Đa Game Uy Tín #1',
      'Bảo chứng tài chính 100% qua LeoRank Escrow',
      'Booster Thách Đấu 1000+ LP định danh KYC',
      'Chế độ VPN riêng & Offline ẩn danh tuyệt đối',
    ],
    descBefore:
      'Sàn giao dịch cày thuê esports đầu tiên bảo chứng giao dịch 100% bằng cơ chế ký quỹ ',
    descAfter:
      '. Booster Thách Đấu thi đấu ẩn danh, theo dõi trực tiếp từng trận qua Dashboard.',
    ctaCalc: 'Tính Giá & Đặt Cày Ngay',
    ctaServices: 'Khám Phá Dịch Vụ',
    topGame: 'Top Game:',
    tags: ['LMHT Rank Đơn', 'Valorant Radiant', 'TFT ĐTCL', 'Tốc Chiến', 'CS2 Faceit', 'Coaching 1-1'],
  },
  en: {
    trustRating: 'Rated 4.9/5 on Trustpilot & Platform',
    trustCompleted: '25,000+ Completed Orders',
    headlineSub: 'Elevate Your Competitive Rank',
    typewriterWords: [
      '#1 Trusted LoL & Multi-Game Boosting Platform',
      '100% Financial Guarantee via LeoRank Escrow',
      'KYC-Verified 1000+ LP Challenger Boosters',
      'Dedicated VPN & Full Offline Stealth Mode',
    ],
    descBefore:
      'The first esports boosting marketplace with 100% protected transactions via ',
    descAfter:
      '. Challenger Boosters play anonymously while you track every match live on your Dashboard.',
    ctaCalc: 'Calculate Price & Order Now',
    ctaServices: 'Explore Services',
    topGame: 'Top Games:',
    tags: ['LoL Solo/Duo', 'Valorant Radiant', 'TFT', 'Wild Rift', 'CS2 Faceit', '1-on-1 Coaching'],
  },
  kr: {
    trustRating: 'Trustpilot 및 시스템 평점 4.9/5',
    trustCompleted: '25,000+건 완료',
    headlineSub: '차원이 다른 랭크 상승의 시작',
    typewriterWords: [
      '신뢰도 1위 LoL & 멀티게임 대리 부스팅 플랫폼',
      'LeoRank 에스크로 100% 안전 결제 보장',
      'KYC 인증 1000+ LP 챌린저 부스터 팀',
      '전용 VPN 및 오프라인 완벽 익명 모드 지원',
    ],
    descBefore:
      '에스크로 보호 시스템으로 100% 안전 거래를 보장하는 최초의 이스포츠 부스팅 마켓플레이스 ',
    descAfter:
      '. 챌린저 부스터가 익명으로 진행하며 대시보드에서 매 경기를 실시간으로 확인할 수 있습니다.',
    ctaCalc: '가격 계산 & 지금 주문',
    ctaServices: '서비스 둘러보기',
    topGame: '인기 게임:',
    tags: ['롤 솔로랭크', '발로란트 레디언트', '전략적 팀 전투', '와일드 리프트', 'CS2 Faceit', '1:1 코칭'],
  },
  jp: {
    trustRating: 'Trustpilot・プラットフォーム評価 4.9/5',
    trustCompleted: '25,000件以上の実績',
    headlineSub: 'ランク体験を次のステージへ',
    typewriterWords: [
      '信頼度No.1 LoL＆マルチゲーム・ブースティング',
      'LeoRank エスクローで100%安全な決済保証',
      'KYC認証済み 1000+ LP チャレンジャーブースター',
      '専用VPN＆完全オフライン匿名モード対応',
    ],
    descBefore:
      'エスクロー保護システムで取引を100%保証する初のeスポーツ・ブースティングプラットフォーム ',
    descAfter:
      '。チャレンジャーブースターが匿名でプレイし、ダッシュボードから全試合をリアルタイム追跡できます。',
    ctaCalc: '料金計算＆今すぐ注文',
    ctaServices: 'サービスを見る',
    topGame: '人気ゲーム:',
    tags: ['LoL ソロランク', 'Valorant レディアント', 'TFT', 'ワイルドリフト', 'CS2 Faceit', '1対1コーチング'],
  },
};

// Lightweight Custom Typewriter Hook (resets cleanly on language change)
const Typewriter = ({ words, resetKey }: { words: string[]; resetKey: string }) => {
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [reverse, setReverse] = useState(false);

  useEffect(() => {
    setIndex(0);
    setSubIndex(0);
    setReverse(false);
  }, [resetKey]);

  useEffect(() => {
    const currentWord = words[index] || words[0] || '';
    if (subIndex === currentWord.length + 1 && !reverse) {
      const timeout = setTimeout(() => setReverse(true), 2500);
      return () => clearTimeout(timeout);
    }
    if (subIndex === 0 && reverse) {
      setReverse(false);
      setIndex((prev) => (prev + 1) % words.length);
      return;
    }
    const timeout = setTimeout(
      () => {
        setSubIndex((prev) => prev + (reverse ? -1 : 1));
      },
      reverse ? 40 : 75
    );
    return () => clearTimeout(timeout);
  }, [subIndex, index, reverse, words]);

  const activeWord = words[index] || words[0] || '';

  return (
    <span className="inline-block min-w-[20px]" data-no-translate="true">
      {activeWord.substring(0, subIndex)}
      <span className="animate-pulse text-cyan-400">|</span>
    </span>
  );
};

export default function HeroSection() {
  const { language } = useLanguage();
  const { scrollY } = useScroll();
  const yHeroGlow = useTransform(scrollY, [0, 600], [0, 150]);
  const opacityHero = useTransform(scrollY, [0, 500], [1, 0.4]);

  const copy = useMemo(() => HERO_COPY[language] || HERO_COPY.vi, [language]);

  return (
    <section className="hero-full-viewport relative w-full flex flex-col justify-center overflow-hidden pt-[calc(5rem+clamp(0.5rem,2vh,1.75rem))] pb-[calc(clamp(1rem,3vh,2.25rem)+env(safe-area-inset-bottom,0px))]">
      {/* Interactive Parallax Ambient Lighting */}
      <motion.div
        style={{ y: yHeroGlow, opacity: opacityHero }}
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-cyan-500/10 blur-[130px] rounded-full pointer-events-none"
      />

      {/* Banner Thông báo mặc định ở Trang chủ (tự ẩn hoàn toàn nếu không cấu hình cho '/') */}
      <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 relative z-10">
        <Banner className="mb-5 sm:mb-7" />
      </div>

      <div className="container mx-auto px-3.5 sm:px-6 relative z-10">
        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
          {/* Top Trust Indicator Pill */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-2xl sm:rounded-full border border-cyan-500/30 bg-cyan-950/30 px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs md:text-sm font-semibold text-cyan-300 mb-[clamp(0.75rem,2.4vh,1.75rem)] backdrop-blur-xl shadow-[0_0_20px_rgba(6,182,212,0.15)] max-w-full"
          >
            <div className="flex items-center gap-0.5 text-amber-400 shrink-0">
              <Star className="w-3.5 h-3.5 fill-current" />
              <Star className="w-3.5 h-3.5 fill-current" />
              <Star className="w-3.5 h-3.5 fill-current" />
              <Star className="w-3.5 h-3.5 fill-current" />
              <Star className="w-3.5 h-3.5 fill-current" />
            </div>
            <span className="hidden sm:inline text-zinc-500">|</span>
            <span className="text-zinc-200">{copy.trustRating}</span>
            <span className="hidden sm:inline text-zinc-500">|</span>
            <span className="text-cyan-400 font-bold whitespace-nowrap">{copy.trustCompleted}</span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-[length:clamp(1.65rem,min(7.2vw,6.6vh),4.5rem)] font-black tracking-tight text-white mb-[clamp(0.65rem,2vh,1.5rem)] leading-[1.08] uppercase"
          >
            LeoRank Esports Marketplace <br />
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-amber-300 bg-clip-text text-transparent">
              {copy.headlineSub}
            </span>
          </motion.h1>

          {/* Typewriter Dynamic Subtitle */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="min-h-[1.75rem] sm:min-h-[2rem] mb-[clamp(0.65rem,2.2vh,1.75rem)] text-[length:clamp(0.9rem,min(3.8vw,2.4vh),1.5rem)] font-medium text-zinc-300 flex items-start sm:items-center justify-center gap-2 text-center"
          >
            <Shield className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 shrink-0 mt-1 sm:mt-0" />
            <Typewriter words={copy.typewriterWords} resetKey={language} />
          </motion.div>

          {/* Sub-description */}
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="text-[length:clamp(0.875rem,min(3.4vw,2vh),1.125rem)] text-zinc-400 mb-[clamp(1rem,3.2vh,2.25rem)] max-w-2xl leading-relaxed"
          >
            {copy.descBefore}
            <span className="text-white font-semibold" data-no-translate="true">
              Escrow Protection
            </span>
            {copy.descAfter}
          </motion.p>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto mb-[clamp(1.1rem,3.6vh,2.75rem)]"
          >
            <a
              href="#calculator-section"
              onClick={(e) => {
                e.preventDefault();
                smoothScrollToElement('calculator-section', {
                  maxDurationMs: 720,
                  offsetPx: 64,
                });
              }}
              className="relative group flex h-12 sm:h-[clamp(2.85rem,5.8vh,3.5rem)] w-full sm:w-auto items-center justify-center gap-2.5 sm:gap-3 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 sm:px-8 text-sm sm:text-base font-bold text-white shadow-[0_0_35px_rgba(6,182,212,0.4)] hover:shadow-[0_0_50px_rgba(6,182,212,0.6)] transition-all hover:scale-[1.02] active:scale-[0.98] whitespace-nowrap"
            >
              <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-amber-300 animate-pulse shrink-0" />
              <span>{copy.ctaCalc}</span>
              <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5 transition-transform group-hover:translate-x-1 shrink-0" />
            </a>

            <Link
              href="/services"
              className="flex h-12 sm:h-[clamp(2.85rem,5.8vh,3.5rem)] w-full sm:w-auto items-center justify-center gap-2.5 sm:gap-3 rounded-xl bg-zinc-900/80 px-6 sm:px-8 text-sm sm:text-base font-bold text-zinc-300 border border-zinc-700/80 hover:border-zinc-500 hover:text-white hover:bg-zinc-800 transition-all backdrop-blur-md whitespace-nowrap"
            >
              <Gamepad2 className="w-4 h-4 sm:w-5 sm:h-5 text-cyan-400 shrink-0" />
              <span>{copy.ctaServices}</span>
            </Link>
          </motion.div>

          {/* Quick Game Tags */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-zinc-400">
            <span className="w-full sm:w-auto text-zinc-500 font-semibold uppercase tracking-wider sm:mr-1 mb-0.5 sm:mb-0">
              {copy.topGame}
            </span>
            {copy.tags.map((tag, i) => {
              const tagRoutes = [
                '/services/lol',
                '/services/valorant',
                '/services/tft',
                '/services/wildrift',
                '/services/cs2',
                '/services/lol/coaching',
              ];
              return (
                <Link
                  key={i}
                  href={tagRoutes[i] || '/services'}
                  className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-lg bg-zinc-900/60 border border-zinc-800 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors whitespace-nowrap"
                >
                  {tag}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

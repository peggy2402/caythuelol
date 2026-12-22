import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ChevronLeft,
  Gamepad2,
  Lock,
  QrCode,
  ShieldCheck,
  Swords,
  TrendingUp,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { SUPPORTED_GAMES } from '@/shared/constants/games';
import { useOnboardingStore } from '../stores/onboarding.store';

const BRAND_LOGO = require('../../../../assets/logo.png');

interface OnboardingSlide {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  accentColor: string;
  accentBg: string;
  accentBorder: string;
  highlights: readonly string[];
  visualType: 'multigame' | 'progress' | 'escrow' | 'security';
}

const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'multigame',
    eyebrow: 'ĐA TỰA GAME ALL-TO-ALL',
    title: 'Đặt dịch vụ cày rank mọi tựa game yêu thích',
    description:
      'Hỗ trợ đầy đủ LMHT, VALORANT, ĐTCL, Tốc Chiến & Liên Quân — chọn mục tiêu, xem báo giá minh bạch và đặt đơn ngay trên di động.',
    accentColor: Colors.cyan,
    accentBg: Colors.cyanBg,
    accentBorder: Colors.cyanBorder,
    highlights: [
      'Cày Rank, Trận Thắng, Phân Hạng & Cấp Độ',
      'Tự chọn Booster uy tín hoặc điều phối tự động',
    ],
    visualType: 'multigame',
  },
  {
    id: 'progress',
    eyebrow: 'THEO DÕI REALTIME',
    title: 'Cập nhật tiến độ & lịch sử từng trận đấu',
    description:
      'Theo dõi thanh tiến độ Rank, điểm LP/RR/Sao, từng ván Thắng/Thua và trò chuyện trực tiếp với Booster ngay trong ứng dụng.',
    accentColor: Colors.emerald,
    accentBg: Colors.emeraldBg,
    accentBorder: Colors.emeraldBorder,
    highlights: [
      'Hiển thị chính xác đơn vị từng game (LP / RR / Sao)',
      'Chat trực tiếp & thông báo biến động ngay lập tức',
    ],
    visualType: 'progress',
  },
  {
    id: 'escrow',
    eyebrow: 'KÝ QUỸ AN TOÀN',
    title: 'Nạp SePay VietQR tự động & bảo vệ Escrow',
    description:
      'Tiền thanh toán được giữ an toàn qua cơ chế ký quỹ LeoRank. Nạp tiền QR cộng ví tức thì, hỗ trợ khiếu nại và hoàn tiền minh bạch.',
    accentColor: Colors.amber,
    accentBg: Colors.amberBg,
    accentBorder: Colors.amberBorder,
    highlights: [
      'Quét VietQR tự động đối soát chỉ trong vài giây',
      'Hủy đơn trước khi cày hoàn 100% về ví LeoRank',
    ],
    visualType: 'escrow',
  },
  {
    id: 'security',
    eyebrow: 'BẢO MẬT ĐA THIẾT BỊ',
    title: 'Xác thực OTP 1 thiết bị & đồng bộ hoàn hảo',
    description:
      'Bảo vệ tài khoản bằng mã OTP 6 số khi đăng nhập trên thiết bị mới. Toàn bộ dữ liệu Khách hàng, Booster & Quản trị đồng bộ 100% với bản Web.',
    accentColor: Colors.purple,
    accentBg: Colors.purpleBg,
    accentBorder: Colors.purpleBorder,
    highlights: [
      'Cảnh báo đăng nhập lạ & chặn từ xa chỉ với 1 chạm',
      'Hỗ trợ thông báo đẩy đầy đủ trên cả iOS & Android',
    ],
    visualType: 'security',
  },
];

function SlideVisualCard({
  slide,
  compact,
}: {
  slide: OnboardingSlide;
  compact: boolean;
}) {
  const cardHeight = compact ? 178 : 226;

  return (
    <LinearGradient
      colors={['#131722', '#0D111A']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[
        styles.visualCard,
        { height: cardHeight, borderColor: slide.accentBorder },
      ]}
    >
      <View
        style={[
          styles.visualIconBadge,
          { backgroundColor: slide.accentBg, borderColor: slide.accentBorder },
        ]}
      >
        {slide.visualType === 'multigame' ? (
          <Gamepad2 size={compact ? 26 : 30} color={slide.accentColor} />
        ) : slide.visualType === 'progress' ? (
          <TrendingUp size={compact ? 26 : 30} color={slide.accentColor} />
        ) : slide.visualType === 'escrow' ? (
          <QrCode size={compact ? 26 : 30} color={slide.accentColor} />
        ) : (
          <ShieldCheck size={compact ? 26 : 30} color={slide.accentColor} />
        )}
      </View>

      {slide.visualType === 'multigame' ? (
        <View style={styles.gameGridPreview}>
          {SUPPORTED_GAMES.map((g) => (
            <View
              key={g.code}
              style={[
                styles.gameMiniChip,
                { backgroundColor: g.badgeBg, borderColor: g.badgeBorder },
              ]}
            >
              <Text
                style={[styles.gameMiniText, { color: g.accentColor }]}
                maxFontSizeMultiplier={1.15}
              >
                {g.shortName}
              </Text>
            </View>
          ))}
        </View>
      ) : slide.visualType === 'progress' ? (
        <View style={styles.progressPreviewBox}>
          <View style={styles.progressPreviewTop}>
            <View style={styles.inlineIconText}>
              <Swords size={13} color={Colors.emerald} />
              <Text style={styles.previewLabel} maxFontSizeMultiplier={1.15}>
                Tiến độ đơn #BK-PRO
              </Text>
            </View>
            <Text style={styles.previewPct} maxFontSizeMultiplier={1.15}>
              75%
            </Text>
          </View>
          <View style={styles.previewBarTrack}>
            <View style={styles.previewBarFill} />
          </View>
          <View style={styles.matchBadgesRow}>
            <View style={styles.winMiniPill}>
              <Text style={styles.winMiniText} maxFontSizeMultiplier={1.1}>
                THẮNG +24 LP
              </Text>
            </View>
            <View style={styles.winMiniPill}>
              <Text style={styles.winMiniText} maxFontSizeMultiplier={1.1}>
                THẮNG +26 RR
              </Text>
            </View>
          </View>
        </View>
      ) : slide.visualType === 'escrow' ? (
        <View style={styles.escrowPreviewBox}>
          <View style={styles.escrowRow}>
            <Text style={styles.previewMuted} maxFontSizeMultiplier={1.15}>
              Cổng thanh toán
            </Text>
            <Text style={styles.escrowHighlight} maxFontSizeMultiplier={1.15}>
              SePay VietQR 24/7
            </Text>
          </View>
          <View style={styles.escrowDivider} />
          <View style={styles.escrowRow}>
            <Text style={styles.previewMuted} maxFontSizeMultiplier={1.15}>
              Bảo vệ đơn hàng
            </Text>
            <Text style={styles.escrowSafe} maxFontSizeMultiplier={1.15}>
              Ký quỹ Escrow 100%
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.otpPreviewWrap}>
          <View style={styles.otpDigitsRow}>
            {['8', '4', '2', '9', '1', '6'].map((d, idx) => (
              <View key={idx} style={styles.otpMiniBox}>
                <Text style={styles.otpMiniDigit} maxFontSizeMultiplier={1.15}>
                  {d}
                </Text>
              </View>
            ))}
          </View>
          <View style={styles.inlineIconText}>
            <Lock size={12} color={Colors.purple} />
            <BellRing size={12} color={Colors.cyan} />
            <Text style={styles.previewMuted} maxFontSizeMultiplier={1.15}>
              Xác thực thiết bị mới &amp; Push Realtime
            </Text>
          </View>
        </View>
      )}
    </LinearGradient>
  );
}

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const isCompact = height < 700;

  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);

  const isLastSlide = activeIndex === ONBOARDING_SLIDES.length - 1;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, nextIndex));
      setActiveIndex(clamped);
      listRef.current?.scrollToIndex({ index: clamped, animated: true });
      void Haptics.selectionAsync().catch(() => {});
    },
    []
  );

  // Android hardware Back button steps backward through onboarding slides instead of closing abruptly
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeIndex > 0) {
        goToSlide(activeIndex - 1);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeIndex, goToSlide]);

  const handleFinish = useCallback(async () => {
    if (finishing) return;
    setFinishing(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await completeOnboarding();
    router.replace('/(auth)/login');
  }, [finishing, completeOnboarding, router]);

  const handleNextOrFinish = useCallback(() => {
    if (isLastSlide) {
      void handleFinish();
      return;
    }
    goToSlide(activeIndex + 1);
  }, [isLastSlide, handleFinish, goToSlide, activeIndex]);

  const handleMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      if (width <= 0) return;
      const idx = Math.round(offsetX / width);
      const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, idx));
      setActiveIndex(clamped);
    },
    [width]
  );

  const getItemLayout = useCallback(
    (_data: ArrayLike<OnboardingSlide> | null | undefined, index: number) => ({
      length: width,
      offset: width * index,
      index,
    }),
    [width]
  );

  const renderSlide = useCallback(
    ({ item }: { item: OnboardingSlide }) => (
      <View style={[styles.slideContainer, { width }]}>
        <SlideVisualCard slide={item} compact={isCompact} />

        <View style={[styles.copyBlock, isCompact ? styles.copyBlockCompact : null]}>
          <View
            style={[
              styles.eyebrowPill,
              { backgroundColor: item.accentBg, borderColor: item.accentBorder },
            ]}
          >
            <Text
              style={[styles.eyebrowText, { color: item.accentColor }]}
              maxFontSizeMultiplier={1.2}
            >
              {item.eyebrow}
            </Text>
          </View>

          <Text
            style={[styles.slideTitle, isCompact ? styles.slideTitleCompact : null]}
            maxFontSizeMultiplier={1.25}
          >
            {item.title}
          </Text>

          <Text
            style={[styles.slideDesc, isCompact ? styles.slideDescCompact : null]}
            maxFontSizeMultiplier={1.25}
          >
            {item.description}
          </Text>

          <View style={styles.highlightsList}>
            {item.highlights.map((hl) => (
              <View key={hl} style={styles.highlightRow}>
                <CheckCircle2 size={15} color={item.accentColor} />
                <Text style={styles.highlightText} maxFontSizeMultiplier={1.2}>
                  {hl}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    ),
    [width, isCompact]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header: Brand Logo + Skip */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.miniLogoWrap}>
            <Image source={BRAND_LOGO} style={styles.miniLogo} contentFit="contain" />
          </View>
          <Text style={styles.brandName} maxFontSizeMultiplier={1.2}>
            LEO<Text style={styles.brandNameAccent}>RANK</Text>
          </Text>
        </View>

        {!isLastSlide ? (
          <Pressable
            onPress={() => void handleFinish()}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Bỏ qua hướng dẫn"
            style={({ pressed }) => [styles.skipBtn, pressed ? styles.pressed : null]}
          >
            <Text style={styles.skipText} maxFontSizeMultiplier={1.2}>
              Bỏ qua
            </Text>
          </Pressable>
        ) : (
          <View style={styles.stepCountBadge}>
            <Text style={styles.stepCountText} maxFontSizeMultiplier={1.15}>
              4 / 4
            </Text>
          </View>
        )}
      </View>

      {/* Paged Slides */}
      <View style={styles.slidesArea}>
        <FlatList
          ref={listRef}
          data={ONBOARDING_SLIDES}
          keyExtractor={(item) => item.id}
          renderItem={renderSlide}
          horizontal
          pagingEnabled
          bounces={false}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          getItemLayout={getItemLayout}
          onMomentumScrollEnd={handleMomentumEnd}
          scrollEventThrottle={16}
        />
      </View>

      {/* Bottom Controls — Safe-Area Aware for iOS Home Indicator & Android Nav Bar */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 16) + Spacing.sm },
        ]}
      >
        {/* Interactive Pagination Dots */}
        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((s, idx) => {
            const active = idx === activeIndex;
            return (
              <Pressable
                key={s.id}
                onPress={() => goToSlide(idx)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`Bước ${idx + 1}`}
                style={[
                  styles.dot,
                  active ? styles.dotActive : null,
                  active ? { backgroundColor: s.accentColor } : null,
                ]}
              />
            );
          })}
        </View>

        {/* Action Row: Back (slides 2-4) + Primary Next / Start Login CTA */}
        <View style={styles.ctaRow}>
          {activeIndex > 0 ? (
            <Pressable
              onPress={() => goToSlide(activeIndex - 1)}
              accessibilityRole="button"
              accessibilityLabel="Quay lại bước trước"
              style={({ pressed }) => [styles.backCircleBtn, pressed ? styles.pressed : null]}
            >
              <ChevronLeft size={22} color={Colors.textPrimary} />
            </Pressable>
          ) : null}

          <Pressable
            disabled={finishing}
            onPress={handleNextOrFinish}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryCtaWrap, pressed ? styles.pressed : null]}
          >
            <LinearGradient
              colors={isLastSlide ? ['#0EA5E9', '#2563EB'] : ['#2563EB', '#06B6D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.primaryCta}
            >
              <Text style={styles.primaryCtaText} maxFontSizeMultiplier={1.2}>
                {isLastSlide ? 'Bắt đầu đăng nhập' : 'Tiếp tục'}
              </Text>
              <ArrowRight size={18} color={Colors.white} />
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniLogoWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  miniLogo: {
    width: '100%',
    height: '100%',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: 1.5,
  },
  brandNameAccent: {
    color: Colors.cyan,
  },
  skipBtn: {
    minWidth: 44,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepCountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.purpleBg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
  },
  stepCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.purple,
  },
  slidesArea: {
    flex: 1,
  },
  slideContainer: {
    flex: 1,
    paddingHorizontal: Spacing.xl,
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  visualCard: {
    width: '100%',
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
  },
  visualIconBadge: {
    width: 58,
    height: 58,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameGridPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  gameMiniChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  gameMiniText: {
    fontSize: 12,
    fontWeight: '800',
  },
  progressPreviewBox: {
    width: '100%',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 8,
  },
  progressPreviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inlineIconText: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  previewLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  previewPct: {
    fontSize: 12,
    fontWeight: '900',
    color: Colors.emerald,
  },
  previewBarTrack: {
    height: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceElevated,
    overflow: 'hidden',
  },
  previewBarFill: {
    width: '75%',
    height: '100%',
    borderRadius: Radius.full,
    backgroundColor: Colors.emerald,
  },
  matchBadgesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  winMiniPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    backgroundColor: Colors.emeraldBg,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
  },
  winMiniText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.emerald,
  },
  escrowPreviewBox: {
    width: '100%',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 8,
  },
  escrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  escrowDivider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  previewMuted: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  escrowHighlight: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.amber,
  },
  escrowSafe: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.emerald,
  },
  otpPreviewWrap: {
    width: '100%',
    alignItems: 'center',
    gap: 10,
  },
  otpDigitsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  otpMiniBox: {
    width: 36,
    height: 40,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpMiniDigit: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.white,
  },
  copyBlock: {
    gap: Spacing.sm,
  },
  copyBlockCompact: {
    gap: 6,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  eyebrowText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  slideTitle: {
    fontSize: 23,
    fontWeight: '900',
    color: Colors.textPrimary,
    lineHeight: 30,
  },
  slideTitleCompact: {
    fontSize: 20,
    lineHeight: 26,
  },
  slideDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  slideDescCompact: {
    fontSize: 13,
    lineHeight: 19,
  },
  highlightsList: {
    gap: 8,
    marginTop: 4,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  bottomBar: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    gap: Spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.borderStrong,
  },
  dotActive: {
    width: 26,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  backCircleBtn: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryCtaWrap: {
    flex: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  primaryCta: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: Spacing.lg,
  },
  primaryCtaText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.86,
  },
});

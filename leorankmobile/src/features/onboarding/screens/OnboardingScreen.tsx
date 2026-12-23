import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  FlatList,
  type LayoutChangeEvent,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  Defs,
  Pattern,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { ShieldCheck, Sparkles, Zap } from 'lucide-react-native';

import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { useOnboardingStore } from '../stores/onboarding.store';

const HERO_JETT = require('../../../../assets/onboarding/onboarding-jett.png');
const HERO_YASUO = require('../../../../assets/onboarding/onboarding-yasuo.png');
const HERO_NAKROTH = require('../../../../assets/onboarding/onboarding-nakroth.png');

const OUTER_NAVY = '#1E2235';
const CARD_SURFACE = '#1C1D21';
const HERO_BLACK = '#000000';
const DESC_GRAY = '#8E8E93';
const INACTIVE_DOT = '#3A3B42';
const GRADIENT_START = '#B28CF0';
const GRADIENT_END = '#8B5CF6';

const FONT_URBANIST = Platform.select({
  web: '"Urbanist", -apple-system, BlinkMacSystemFont, sans-serif',
  ios: 'AvenirNext-Bold',
  android: 'sans-serif-medium',
  default: undefined,
});

const FONT_NUNITO = Platform.select({
  web: '"Nunito", -apple-system, BlinkMacSystemFont, sans-serif',
  ios: 'AvenirNext-Regular',
  android: 'sans-serif',
  default: undefined,
});

interface OnboardingSlide {
  id: string;
  roleLabel: string;
  roleFontSize: number;
  title: string;
  description: string;
  highlight: string;
  highlightIcon: 'escrow' | 'vpn' | 'qr';
  ctaLabel: string;
  heroImage: number;
}

const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'valorant-jett',
    roleLabel: 'VALORANT',
    roleFontSize: 32,
    title: 'Leo rank không\ncòn là nỗi lo',
    description: 'Booster cho nhiều tựa game, chọn mức rank bạn muốn đạt',
    highlight: '18+ tựa game · Bảo vệ ký quỹ Escrow 100%',
    highlightIcon: 'escrow',
    ctaLabel: 'Tiếp tục',
    heroImage: HERO_JETT,
  },
  {
    id: 'lmht-yasuo',
    roleLabel: 'LMHT',
    roleFontSize: 36,
    title: 'Đúng game,\nđúng trình',
    description: 'Đơn được ghép với booster phù hợp tựa game và mức rank',
    highlight: 'Giám sát VPN riêng · Cập nhật tiến độ từng trận',
    highlightIcon: 'vpn',
    ctaLabel: 'Tiếp tục',
    heroImage: HERO_YASUO,
  },
  {
    id: 'aov-nakroth',
    roleLabel: 'LIÊN QUÂN MOBILE',
    roleFontSize: 21,
    title: 'Chào mừng đến\nLeoRankGG',
    description: 'Đặt đơn nhanh và bắt đầu hành trình leo rank của bạn',
    highlight: 'Nạp VietQR tự động 24/7 · Hỗ trợ 1-1 trực tiếp',
    highlightIcon: 'qr',
    ctaLabel: 'Bắt đầu ngay',
    heroImage: HERO_NAKROTH,
  },
];

function DotGridBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id="leorankDotGrid"
            width="18"
            height="18"
            patternUnits="userSpaceOnUse"
          >
            <Circle cx="2" cy="2" r="1.15" fill="rgba(255, 255, 255, 0.085)" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#leorankDotGrid)" />
      </Svg>
    </View>
  );
}

function VerticalOutlineLabel({
  label,
  fontSize,
  height,
}: {
  label: string;
  fontSize: number;
  height: number;
}) {
  const safeHeight = Math.max(220, height);
  const centerY = Math.round(safeHeight * 0.48);

  return (
    <View style={styles.outlineLabelWrap} pointerEvents="none">
      <Svg width={54} height={safeHeight}>
        <SvgText
          x={32}
          y={centerY}
          fill="none"
          stroke="rgba(255, 255, 255, 0.62)"
          strokeWidth={1.3}
          fontSize={fontSize}
          fontWeight="800"
          fontFamily={FONT_URBANIST}
          letterSpacing={2.5}
          textAnchor="middle"
          transform={`rotate(-90, 32, ${centerY})`}
        >
          {label}
        </SvgText>
      </Svg>
    </View>
  );
}

function HighlightIcon({ kind }: { kind: OnboardingSlide['highlightIcon'] }) {
  if (kind === 'escrow') {
    return <ShieldCheck size={13} color={GRADIENT_START} />;
  }
  if (kind === 'vpn') {
    return <Zap size={13} color={GRADIENT_START} />;
  }
  return <Sparkles size={13} color={GRADIENT_START} />;
}

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [heroMeasuredHeight, setHeroMeasuredHeight] = useState(380);

  const isCompactHeight = height < 720;
  const isSmallWidth = width < 370;
  const isLastSlide = activeIndex === ONBOARDING_SLIDES.length - 1;

  // Khung chuẩn 390×844 căn giữa đẹp trên cả Web / Tablet / Mobile
  const frameWidth = Math.min(width, 412);
  const cardWidth = Math.max(280, frameWidth - 32);
  const topSafe = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 16);
  const bottomSafe = Math.max(insets.bottom, Platform.OS === 'ios' ? 26 : 16);
  // Độ tràn nhẹ nhân vật lên trên mép trên thẻ (khớp đúng tỷ lệ 10% vùng trong suốt của ảnh PNG -> 10/90 ≈ 0.111)
  const popOutPx = Math.round(heroMeasuredHeight * 0.111);
  const titleFontSize = isCompactHeight ? 28 : isSmallWidth ? 32 : 36;
  const titleLineHeight = isCompactHeight ? 34 : isSmallWidth ? 38 : 42;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, nextIndex));
      setActiveIndex(clamped);
      listRef.current?.scrollToOffset({ offset: clamped * frameWidth, animated: true });
      void Haptics.selectionAsync().catch(() => {});
    },
    [frameWidth]
  );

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
      if (frameWidth <= 0) return;
      const idx = Math.round(offsetX / frameWidth);
      const clamped = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, idx));
      setActiveIndex(clamped);
    },
    [frameWidth]
  );

  const handleHeroLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 120) {
      setHeroMeasuredHeight((prev) => (Math.abs(prev - h) > 2 ? h : prev));
    }
  }, []);

  const getItemLayout = useCallback(
    (_data: ArrayLike<OnboardingSlide> | null | undefined, index: number) => ({
      length: frameWidth,
      offset: frameWidth * index,
      index,
    }),
    [frameWidth]
  );

  const renderSlide = useCallback(
    ({ item, index }: { item: OnboardingSlide; index: number }) => (
      <View style={[styles.slideOuter, { width: frameWidth, paddingTop: popOutPx }]}>
        <View
          style={[
            styles.card,
            {
              width: cardWidth,
            },
          ]}
        >
          {/* 60% PHÍA TRÊN: NỀN ĐEN #000000 + NHÂN VẬT TRÀN MÉP TRÊN + CHỮ VIỀN TRẮNG RỖNG + CẮT CHÉO */}
          <View style={styles.heroZone} onLayout={index === 0 ? handleHeroLayout : undefined}>
            {/* Nền đen bo góc 16px phía trên */}
            <View style={styles.heroBlackStage} />

            {/* Ảnh nhân vật 4K tràn nhẹ ra ngoài mép trên thẻ tạo chiều sâu 3D */}
            <View
              style={[
                styles.heroPopOutLayer,
                { top: -popOutPx },
              ]}
              pointerEvents="none"
            >
              <Image
                source={item.heroImage}
                contentFit="cover"
                contentPosition="top"
                transition={160}
                style={styles.heroImage}
              />
            </View>

            {/* Tên tựa game / vai trò viết hoa, viền trắng rỗng bên trái */}
            <VerticalOutlineLabel
              label={item.roleLabel}
              fontSize={isCompactHeight ? Math.max(18, item.roleFontSize - 5) : item.roleFontSize}
              height={heroMeasuredHeight}
            />

            {/* Cạnh dưới vùng ảnh cắt chéo, thấp dần từ trái sang phải */}
            <View style={styles.diagonalCutWrap} pointerEvents="none">
              <Svg
                width="100%"
                height="100%"
                viewBox="0 0 100 46"
                preserveAspectRatio="none"
              >
                <Polygon points="0,0 100,46 0,46" fill={CARD_SURFACE} />
              </Svg>
            </View>
          </View>

          {/* 40% PHÍA DƯỚI: TIÊU ĐỀ 36px URBANIST + MÔ TẢ 14px NUNITO + 3 CHẤM + NÚT GRADIENT TÍM */}
          <View style={styles.bottomZone}>
            <View style={styles.copyStack}>
              <Text
                style={[
                  styles.titleText,
                  {
                    fontSize: titleFontSize,
                    lineHeight: titleLineHeight,
                  },
                ]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.82}
                maxFontSizeMultiplier={1.15}
              >
                {item.title}
              </Text>

              <Text
                style={styles.descText}
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
              >
                {item.description}
              </Text>

              <View style={styles.highlightRow}>
                <HighlightIcon kind={item.highlightIcon} />
                <Text
                  style={styles.highlightText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.highlight}
                </Text>
              </View>
            </View>

            {/* 3 chấm chuyển trang (chấm đang chọn màu trắng, còn lại xám đậm) */}
            <View style={styles.footerControls}>
              <View style={styles.dotsRow}>
                {ONBOARDING_SLIDES.map((s, dotIdx) => {
                  const isActive = dotIdx === activeIndex;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => goToSlide(dotIdx)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Màn hình ${dotIdx + 1}`}
                      style={[
                        styles.dot,
                        isActive ? styles.dotActive : styles.dotInactive,
                      ]}
                    />
                  );
                })}
              </View>

              {/* Nút bo tròn hoàn toàn, rộng hết thẻ chừa lề 12px, gradient tím #B28CF0 -> #8B5CF6 */}
              <AnimatedPressable
                disabled={finishing}
                onPress={handleNextOrFinish}
                scaleTo={0.97}
                haptic
                accessibilityRole="button"
                accessibilityLabel={item.ctaLabel}
                style={styles.ctaWrap}
              >
                <LinearGradient
                  colors={[GRADIENT_START, GRADIENT_END]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ctaGradient}
                >
                  <Text style={styles.ctaText} maxFontSizeMultiplier={1.15}>
                    {item.ctaLabel}
                  </Text>
                </LinearGradient>
              </AnimatedPressable>
            </View>
          </View>
        </View>
      </View>
    ),
    [
      frameWidth,
      cardWidth,
      popOutPx,
      handleHeroLayout,
      isCompactHeight,
      heroMeasuredHeight,
      titleFontSize,
      titleLineHeight,
      activeIndex,
      goToSlide,
      finishing,
      handleNextOrFinish,
    ]
  );

  return (
    <View style={styles.screenRoot}>
      <DotGridBackdrop />

      <View
        style={[
          styles.frameShell,
          {
            width: frameWidth,
            paddingTop: topSafe,
            paddingBottom: bottomSafe,
          },
        ]}
      >
        {/* Top Safe Bar: Brand Wordmark + Nút "Bỏ qua" nhỏ góc trên phải ở màn 1 và 2 */}
        <View style={styles.topBar}>
          <Text style={styles.brandMark} maxFontSizeMultiplier={1.15}>
            LEORANK<Text style={styles.brandMarkAccent}>GG</Text>
          </Text>

          {!isLastSlide ? (
            <AnimatedPressable
              onPress={() => void handleFinish()}
              scaleTo={0.93}
              haptic
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Bỏ qua hướng dẫn"
              style={styles.skipBtn}
            >
              <Text style={styles.skipText} maxFontSizeMultiplier={1.15}>
                Bỏ qua
              </Text>
            </AnimatedPressable>
          ) : (
            <View style={styles.skipPlaceholder} />
          )}
        </View>

        {/* Paged 3-Screen Onboarding Carousel */}
        <View style={styles.carouselArea}>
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
            style={styles.flatList}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: OUTER_NAVY,
    alignItems: 'center',
  },
  frameShell: {
    flex: 1,
    maxHeight: 920,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    height: 40,
    zIndex: 20,
  },
  brandMark: {
    fontSize: 14,
    fontWeight: '900',
    fontFamily: FONT_URBANIST,
    color: '#FFFFFF',
    letterSpacing: 1.6,
  },
  brandMarkAccent: {
    color: GRADIENT_START,
  },
  skipBtn: {
    minWidth: 44,
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 12.5,
    fontWeight: '600',
    fontFamily: FONT_NUNITO,
    color: '#C7CBE0',
  },
  skipPlaceholder: {
    width: 44,
    height: 34,
  },
  carouselArea: {
    flex: 1,
  },
  flatList: {
    flex: 1,
  },
  slideOuter: {
    flex: 1,
    alignItems: 'center',
    paddingBottom: 6,
  },
  card: {
    flex: 1,
    backgroundColor: CARD_SURFACE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.07)',
    overflow: 'visible',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.42,
    shadowRadius: 24,
    elevation: 12,
  },
  heroZone: {
    flex: 60,
    position: 'relative',
    overflow: 'visible',
  },
  heroBlackStage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: HERO_BLACK,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  heroPopOutLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  outlineLabelWrap: {
    position: 'absolute',
    left: 4,
    top: 0,
    bottom: 24,
    justifyContent: 'center',
    zIndex: 4,
  },
  diagonalCutWrap: {
    position: 'absolute',
    left: -0.5,
    right: -0.5,
    bottom: -1,
    height: 46,
    zIndex: 5,
  },
  bottomZone: {
    flex: 40,
    backgroundColor: CARD_SURFACE,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 14,
    justifyContent: 'space-between',
    zIndex: 6,
  },
  copyStack: {
    alignItems: 'flex-start',
    gap: 8,
  },
  titleText: {
    fontFamily: FONT_URBANIST,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.6,
    textAlign: 'left',
  },
  descText: {
    fontFamily: FONT_NUNITO,
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 20,
    color: DESC_GRAY,
    textAlign: 'left',
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  highlightText: {
    fontFamily: FONT_NUNITO,
    fontSize: 12,
    fontWeight: '600',
    color: '#B5B8C8',
    textAlign: 'left',
    flexShrink: 1,
  },
  footerControls: {
    gap: 14,
    paddingTop: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 7,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  dotActive: {
    width: 24,
    backgroundColor: '#FFFFFF',
  },
  dotInactive: {
    width: 6,
    backgroundColor: INACTIVE_DOT,
  },
  ctaWrap: {
    marginHorizontal: -4, // 16px card padding - 4px = 12px lề trái/phải chuẩn spec
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: GRADIENT_END,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 14,
    elevation: 6,
  },
  ctaGradient: {
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontFamily: FONT_URBANIST,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});

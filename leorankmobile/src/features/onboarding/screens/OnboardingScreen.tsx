import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import { ArrowRight, ShieldCheck, Sparkles, Zap } from 'lucide-react-native';

import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { useOnboardingStore } from '../stores/onboarding.store';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const SILKY_EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

const BG_ARENA_BLURRED = require('../../../../assets/onboarding/onboarding-bg-blurred.jpg');
const HERO_JETT = require('../../../../assets/onboarding/onboarding-jett.png');
const HERO_YASUO = require('../../../../assets/onboarding/onboarding-yasuo.png');
const HERO_NAKROTH = require('../../../../assets/onboarding/onboarding-nakroth.png');

const CARD_SURFACE = '#141720';
const HERO_BLACK = '#05070C';
const DESC_LIGHT = '#B8BDD0';
const INACTIVE_DOT = 'rgba(255, 255, 255, 0.22)';
const GRADIENT_START = '#B28CF0';
const GRADIENT_END = '#8B5CF6';

/**
 * Font Esports hiện đại hỗ trợ đầy đủ dấu Tiếng Việt:
 * - Chakra Petch (700): góc cạnh, đậm chất Gaming / Riot / Valorant cho tiêu đề & nhãn game.
 * - Be Vietnam Pro (400–700): sắc nét, dễ đọc trên mọi kích cỡ màn hình cho mô tả & badge.
 */
const FONT_GAMING = Platform.select({
  web: '"Chakra Petch", "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif',
  ios: 'AvenirNext-Heavy',
  android: 'sans-serif-condensed',
  default: undefined,
});

const FONT_BODY = Platform.select({
  web: '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif',
  ios: 'AvenirNext-Medium',
  android: 'sans-serif',
  default: undefined,
});

interface OnboardingSlide {
  id: string;
  stepTag: string;
  roleLabel: string;
  roleFontSize: number;
  titleLines: readonly [string, string];
  description: string;
  highlight: string;
  highlightIcon: 'escrow' | 'vpn' | 'qr';
  ctaLabel: string;
  accentColor: string;
  accentGlow: string;
  cardBorder: string;
  heroImage: number;
}

const ONBOARDING_SLIDES: readonly OnboardingSlide[] = [
  {
    id: 'valorant-jett',
    stepTag: '01 // VALORANT',
    roleLabel: 'VALORANT',
    roleFontSize: 30,
    titleLines: ['Leo rank không', 'còn là nỗi lo'],
    description: 'Booster cho nhiều tựa game, chọn mức rank bạn muốn đạt',
    highlight: '18+ tựa game · Bảo vệ ký quỹ Escrow 100%',
    highlightIcon: 'escrow',
    ctaLabel: 'Tiếp tục',
    accentColor: '#38BDF8',
    accentGlow: 'rgba(56, 189, 248, 0.26)',
    cardBorder: 'rgba(56, 189, 248, 0.36)',
    heroImage: HERO_JETT,
  },
  {
    id: 'lmht-yasuo',
    stepTag: '02 // LMHT',
    roleLabel: 'LMHT',
    roleFontSize: 34,
    titleLines: ['Đúng game,', 'đúng trình'],
    description: 'Đơn được ghép với booster phù hợp tựa game và mức rank',
    highlight: 'Giám sát VPN riêng · Cập nhật tiến độ từng trận',
    highlightIcon: 'vpn',
    ctaLabel: 'Tiếp tục',
    accentColor: '#22D3EE',
    accentGlow: 'rgba(34, 211, 238, 0.24)',
    cardBorder: 'rgba(34, 211, 238, 0.34)',
    heroImage: HERO_YASUO,
  },
  {
    id: 'aov-nakroth',
    stepTag: '03 // LIÊN QUÂN MOBILE',
    roleLabel: 'LIÊN QUÂN',
    roleFontSize: 27,
    titleLines: ['Chào mừng đến', 'LeoRankGG'],
    description: 'Đặt đơn nhanh và bắt đầu hành trình leo rank của bạn',
    highlight: 'Nạp VietQR tự động 24/7 · Hỗ trợ 1-1 trực tiếp',
    highlightIcon: 'qr',
    ctaLabel: 'Bắt đầu ngay',
    accentColor: '#B28CF0',
    accentGlow: 'rgba(178, 140, 240, 0.28)',
    cardBorder: 'rgba(178, 140, 240, 0.40)',
    heroImage: HERO_NAKROTH,
  },
];

function VerticalOutlineLabel({
  label,
  fontSize,
  height,
}: {
  label: string;
  fontSize: number;
  height: number;
}) {
  const safeHeight = Math.max(240, height);
  const centerY = Math.round(safeHeight * 0.48);

  return (
    <View style={styles.outlineLabelWrap} pointerEvents="none">
      <Svg width={52} height={safeHeight}>
        <SvgText
          x={30}
          y={centerY}
          fill="none"
          stroke="rgba(255, 255, 255, 0.68)"
          strokeWidth={1.35}
          fontSize={fontSize}
          fontWeight="700"
          fontFamily={FONT_GAMING}
          letterSpacing={2.8}
          textAnchor="middle"
          transform={`rotate(-90, 30, ${centerY})`}
        >
          {label}
        </SvgText>
      </Svg>
    </View>
  );
}

function HighlightIcon({
  kind,
  color,
}: {
  kind: OnboardingSlide['highlightIcon'];
  color: string;
}) {
  if (kind === 'escrow') return <ShieldCheck size={14} color={color} />;
  if (kind === 'vpn') return <Zap size={14} color={color} />;
  return <Sparkles size={14} color={color} />;
}

interface OnboardingSlideCardProps {
  item: OnboardingSlide;
  isActive: boolean;
  activeIndex: number;
  frameWidth: number;
  availableSlideHeight: number;
  popOutPx: number;
  cardWidth: number;
  cardHeight: number;
  heroHeight: number;
  bottomHeight: number;
  isCompactHeight: boolean;
  titleFontSize: number;
  titleLineHeight: number;
  finishing: boolean;
  onSelectDot: (index: number) => void;
  onPressCta: () => void;
}

/**
 * Thẻ Onboarding có biên đạo chuyển động 60–120fps riêng biệt:
 * - Nhân vật 4K bay nhẹ lơ lửng + vầng sáng spotlight thở liên tục.
 * - Từng dòng chữ trong vùng thông tin chạy vào tuần tự (Tag -> Dòng 1 -> Dòng 2 -> Mô tả -> Pill ánh sáng quét ngang -> CTA mũi tên nhịp động).
 */
function OnboardingSlideCard({
  item,
  isActive,
  activeIndex,
  frameWidth,
  availableSlideHeight,
  popOutPx,
  cardWidth,
  cardHeight,
  heroHeight,
  bottomHeight,
  isCompactHeight,
  titleFontSize,
  titleLineHeight,
  finishing,
  onSelectDot,
  onPressCta,
}: OnboardingSlideCardProps) {
  const [heroEnter] = useState(() => new Animated.Value(0));
  const [floatLoop] = useState(() => new Animated.Value(0));
  const [shimmerLoop] = useState(() => new Animated.Value(0));
  const [arrowNudge] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isActive) {
      heroEnter.setValue(0);
      return;
    }

    heroEnter.setValue(0);
    const enterAnim = Animated.timing(heroEnter, {
      toValue: 1,
      duration: 580,
      easing: SILKY_EASE_OUT,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    enterAnim.start();

    const levitate = Animated.loop(
      Animated.sequence([
        Animated.timing(floatLoop, {
          toValue: 1,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(floatLoop, {
          toValue: 0,
          duration: 2400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(shimmerLoop, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(shimmerLoop, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(2000),
      ])
    );

    const nudge = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowNudge, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(arrowNudge, {
          toValue: 0,
          duration: 850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    levitate.start();
    shimmer.start();
    nudge.start();

    return () => {
      enterAnim.stop();
      levitate.stop();
      shimmer.stop();
      nudge.stop();
    };
  }, [isActive, heroEnter, floatLoop, shimmerLoop, arrowNudge]);

  const heroTranslateY = Animated.add(
    heroEnter.interpolate({
      inputRange: [0, 1],
      outputRange: [18, 0],
    }),
    floatLoop.interpolate({
      inputRange: [0, 1],
      outputRange: [0, -5],
    })
  );

  const heroScale = heroEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [1.06, 1],
  });

  const spotlightScale = floatLoop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.1],
  });

  const spotlightOpacity = floatLoop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.7],
  });

  const shimmerTranslateX = shimmerLoop.interpolate({
    inputRange: [0, 1],
    outputRange: [-120, cardWidth + 60],
  });

  const arrowTranslateX = arrowNudge.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View
      style={[
        styles.slideOuter,
        {
          width: frameWidth,
          height: availableSlideHeight,
          paddingTop: popOutPx,
        },
      ]}
    >
      <FadeSlideIn
        active={isActive}
        delay={40}
        offsetY={20}
        scaleFrom={0.965}
        duration={480}
        style={[
          styles.card,
          {
            width: cardWidth,
            height: cardHeight,
            borderColor: item.cardBorder,
          },
        ]}
      >
        {/* VÙNG HERO 56% NỔI BẬT PHÍA TRÊN: SPOTLIGHT THỞ + NHÂN VẬT 4K LƠ LỬNG + CHỮ DỌC TRƯỢT VÀO */}
        <View style={[styles.heroZone, { height: heroHeight }]}>
          <View style={styles.heroBlackStage}>
            <Animated.View
              style={[
                styles.heroSpotlight,
                {
                  backgroundColor: item.accentGlow,
                  opacity: spotlightOpacity,
                  transform: [{ scale: spotlightScale }],
                },
              ]}
              pointerEvents="none"
            />
          </View>

          <Animated.View
            style={[
              styles.heroPopOutLayer,
              {
                top: -popOutPx,
                height: heroHeight + popOutPx,
                opacity: heroEnter,
                transform: [{ translateY: heroTranslateY }, { scale: heroScale }],
              },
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
          </Animated.View>

          <FadeSlideIn
            active={isActive}
            delay={110}
            offsetY={24}
            scaleFrom={1}
            duration={500}
            style={styles.outlineAnimWrap}
          >
            <VerticalOutlineLabel
              label={item.roleLabel}
              fontSize={isCompactHeight ? Math.max(22, item.roleFontSize - 4) : item.roleFontSize}
              height={heroHeight}
            />
          </FadeSlideIn>

          <View style={styles.diagonalCutWrap} pointerEvents="none">
            <Svg
              width="100%"
              height="100%"
              viewBox="0 0 100 44"
              preserveAspectRatio="none"
            >
              <Polygon points="0,0 100,44 0,44" fill={CARD_SURFACE} />
            </Svg>
          </View>
        </View>

        {/* VÙNG NỘI DUNG 44% PHÍA DƯỚI: TỪNG DÒNG CHỮ CHẠY VÀO TUẦN TỰ + SHIMMER QUÉT SÁNG */}
        <View style={[styles.bottomZone, { height: bottomHeight }]}>
          <View style={styles.copyStack}>
            {/* 1. Tech tag trượt ngang từ trái + chấm radar phát sóng */}
            <FadeSlideIn
              active={isActive}
              delay={130}
              offsetX={-18}
              offsetY={0}
              scaleFrom={0.96}
              duration={440}
            >
              <View
                style={[
                  styles.stepTagPill,
                  {
                    borderColor: item.cardBorder,
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  },
                ]}
              >
                <PulseDot color={item.accentColor} size={6} />
                <Text
                  style={[styles.stepTagText, { color: item.accentColor }]}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.stepTag}
                </Text>
              </View>
            </FadeSlideIn>

            {/* 2. Tiêu đề 2 dòng chạy lên so le mượt mà như trailer Esports */}
            <View style={styles.titleLinesWrap}>
              <FadeSlideIn
                active={isActive}
                delay={200}
                offsetY={20}
                scaleFrom={0.97}
                duration={480}
              >
                <Text
                  style={[
                    styles.titleText,
                    {
                      fontSize: titleFontSize,
                      lineHeight: titleLineHeight,
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.titleLines[0]}
                </Text>
              </FadeSlideIn>

              <FadeSlideIn
                active={isActive}
                delay={285}
                offsetY={22}
                scaleFrom={0.97}
                duration={500}
              >
                <Text
                  style={[
                    styles.titleText,
                    {
                      fontSize: titleFontSize,
                      lineHeight: titleLineHeight,
                    },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.titleLines[1]}
                </Text>
              </FadeSlideIn>
            </View>

            {/* 3. Mô tả 2 dòng trượt lên mượt mà */}
            <FadeSlideIn
              active={isActive}
              delay={375}
              offsetY={16}
              scaleFrom={0.99}
              duration={460}
            >
              <Text
                style={styles.descText}
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
              >
                {item.description}
              </Text>
            </FadeSlideIn>

            {/* 4. Pill nổi bật + hiệu ứng vệt sáng shimmer lướt mượt định kỳ */}
            <FadeSlideIn
              active={isActive}
              delay={460}
              offsetY={14}
              scaleFrom={0.95}
              duration={480}
              style={styles.highlightOuter}
            >
              <View style={styles.highlightPill}>
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.shimmerBeam,
                    {
                      transform: [{ translateX: shimmerTranslateX }, { skewX: '-22deg' }],
                    },
                  ]}
                />
                <HighlightIcon kind={item.highlightIcon} color={item.accentColor} />
                <Text
                  style={styles.highlightText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.highlight}
                </Text>
              </View>
            </FadeSlideIn>
          </View>

          {/* 5. Thanh điều khiển đáy (Dots + Nút Gradient CTA mũi tên nhịp động) */}
          <FadeSlideIn
            active={isActive}
            delay={530}
            offsetY={14}
            scaleFrom={0.98}
            duration={460}
            style={styles.footerControls}
          >
            <View style={styles.dotsRow}>
              {ONBOARDING_SLIDES.map((s, dotIdx) => {
                const dotActive = dotIdx === activeIndex;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => onSelectDot(dotIdx)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={`Màn hình ${dotIdx + 1}`}
                    style={[
                      styles.dot,
                      dotActive ? styles.dotActive : styles.dotInactive,
                    ]}
                  />
                );
              })}
            </View>

            <AnimatedPressable
              disabled={finishing}
              onPress={onPressCta}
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
                <Animated.View style={{ transform: [{ translateX: arrowTranslateX }] }}>
                  <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.5} />
                </Animated.View>
              </LinearGradient>
            </AnimatedPressable>
          </FadeSlideIn>
        </View>
      </FadeSlideIn>
    </View>
  );
}

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [bgEnter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const run = Animated.timing(bgEnter, {
      toValue: 1,
      duration: 720,
      easing: SILKY_EASE_OUT,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    run.start();
    return () => run.stop();
  }, [bgEnter]);

  const isCompactHeight = height < 720;
  const isSmallWidth = width < 370;
  const isLastSlide = activeIndex === ONBOARDING_SLIDES.length - 1;

  // Tính kích thước tường minh theo viewport (tránh lỗi FlatList web co flex: 1)
  const frameWidth = Math.min(width, 412);
  const cardWidth = Math.max(280, frameWidth - 32);
  const topSafe = Math.max(insets.top, Platform.OS === 'ios' ? 44 : 14);
  const bottomSafe = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 14);
  const topBarHeight = 42;

  const availableSlideHeight = Math.max(
    560,
    Math.min(height - topSafe - bottomSafe - topBarHeight, 770)
  );
  const popOutPx = Math.round(availableSlideHeight * 0.052);
  const cardHeight = availableSlideHeight - popOutPx - 8;
  const heroHeight = Math.round(cardHeight * 0.56);
  const bottomHeight = cardHeight - heroHeight;

  const titleFontSize = isCompactHeight ? 26 : isSmallWidth ? 29 : 33;
  const titleLineHeight = isCompactHeight ? 32 : isSmallWidth ? 36 : 40;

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
      <OnboardingSlideCard
        item={item}
        isActive={index === activeIndex}
        activeIndex={activeIndex}
        frameWidth={frameWidth}
        availableSlideHeight={availableSlideHeight}
        popOutPx={popOutPx}
        cardWidth={cardWidth}
        cardHeight={cardHeight}
        heroHeight={heroHeight}
        bottomHeight={bottomHeight}
        isCompactHeight={isCompactHeight}
        titleFontSize={titleFontSize}
        titleLineHeight={titleLineHeight}
        finishing={finishing}
        onSelectDot={goToSlide}
        onPressCta={handleNextOrFinish}
      />
    ),
    [
      activeIndex,
      frameWidth,
      availableSlideHeight,
      popOutPx,
      cardWidth,
      cardHeight,
      heroHeight,
      bottomHeight,
      isCompactHeight,
      titleFontSize,
      titleLineHeight,
      finishing,
      goToSlide,
      handleNextOrFinish,
    ]
  );

  const bgScale = bgEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [1.08, 1],
  });

  const bgOpacity = bgEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  return (
    <View style={styles.screenRoot}>
      {/* BACKGROUND TOÀN MÀN HÌNH: ẢNH CARD 3 TƯỚNG LÀM MỜ CÓ HIỆU ỨNG ZOOM-OUT MƯỢT KHI VÀO APP */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.fullBgImage,
          {
            opacity: bgOpacity,
            transform: [{ scale: bgScale }],
          },
        ]}
      >
        <Image
          source={BG_ARENA_BLURRED}
          contentFit="cover"
          contentPosition="center"
          style={styles.fullBgImage}
        />
      </Animated.View>
      <LinearGradient
        colors={[
          'rgba(8, 11, 20, 0.45)',
          'rgba(8, 11, 22, 0.62)',
          'rgba(5, 7, 14, 0.86)',
        ]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.fullBgScrim}
        pointerEvents="none"
      />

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
        {/* Top Safe Bar trượt xuống mượt mà khi mở app */}
        <FadeSlideIn
          delay={60}
          offsetY={-14}
          scaleFrom={0.98}
          duration={460}
          style={[styles.topBar, { height: topBarHeight }]}
        >
          <View style={styles.brandBadge}>
            <Text style={styles.brandMark} maxFontSizeMultiplier={1.15}>
              LEORANK<Text style={styles.brandMarkAccent}>GG</Text>
            </Text>
          </View>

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
        </FadeSlideIn>

        {/* Paged 3-Screen Onboarding Carousel */}
        <View style={{ height: availableSlideHeight }}>
          <FlatList
            ref={listRef}
            data={ONBOARDING_SLIDES}
            keyExtractor={(item) => item.id}
            renderItem={renderSlide}
            extraData={activeIndex}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            getItemLayout={getItemLayout}
            onMomentumScrollEnd={handleMomentumEnd}
            scrollEventThrottle={16}
            style={{ width: frameWidth, height: availableSlideHeight }}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#070910',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fullBgImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  fullBgScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  frameShell: {
    flex: 1,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    zIndex: 20,
  },
  brandBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(10, 13, 22, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  brandMark: {
    fontSize: 14,
    fontWeight: '700',
    fontFamily: FONT_GAMING,
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  brandMarkAccent: {
    color: GRADIENT_START,
  },
  skipBtn: {
    minWidth: 52,
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(12, 16, 28, 0.68)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 12.5,
    fontWeight: '600',
    fontFamily: FONT_BODY,
    color: '#E2E6F5',
  },
  skipPlaceholder: {
    width: 52,
    height: 34,
  },
  slideOuter: {
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  card: {
    backgroundColor: CARD_SURFACE,
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'visible',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.65,
    shadowRadius: 28,
    elevation: 16,
  },
  heroZone: {
    width: '100%',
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
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroSpotlight: {
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  heroPopOutLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 2,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  outlineAnimWrap: {
    position: 'absolute',
    left: 4,
    top: 0,
    bottom: 24,
    justifyContent: 'center',
    zIndex: 4,
  },
  outlineLabelWrap: {
    justifyContent: 'center',
  },
  diagonalCutWrap: {
    position: 'absolute',
    left: -0.5,
    right: -0.5,
    bottom: -1,
    height: 44,
    zIndex: 5,
  },
  bottomZone: {
    width: '100%',
    backgroundColor: CARD_SURFACE,
    borderBottomLeftRadius: 15,
    borderBottomRightRadius: 15,
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 14,
    justifyContent: 'space-between',
    zIndex: 6,
  },
  copyStack: {
    alignItems: 'flex-start',
    gap: 7,
  },
  stepTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 6,
    borderWidth: 1,
  },
  stepTagText: {
    fontFamily: FONT_GAMING,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  titleLinesWrap: {
    width: '100%',
  },
  titleText: {
    fontFamily: FONT_GAMING,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
    textAlign: 'left',
  },
  descText: {
    fontFamily: FONT_BODY,
    fontSize: 13.5,
    fontWeight: '400',
    lineHeight: 20,
    color: DESC_LIGHT,
    textAlign: 'left',
  },
  highlightOuter: {
    maxWidth: '100%',
    marginTop: 2,
  },
  highlightPill: {
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  shimmerBeam: {
    position: 'absolute',
    top: -6,
    bottom: -6,
    width: 48,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  highlightText: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    fontWeight: '600',
    color: '#E6E9F4',
    textAlign: 'left',
    flexShrink: 1,
  },
  footerControls: {
    gap: 12,
    paddingTop: 6,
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
    width: 26,
    backgroundColor: '#FFFFFF',
  },
  dotInactive: {
    width: 6,
    backgroundColor: INACTIVE_DOT,
  },
  ctaWrap: {
    marginHorizontal: -4,
    borderRadius: 999,
    overflow: 'hidden',
    shadowColor: GRADIENT_END,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  ctaGradient: {
    height: 50,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: FONT_GAMING,
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
});

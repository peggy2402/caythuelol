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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon, Text as SvgText } from 'react-native-svg';
import { ArrowRight, ShieldCheck, Sparkles, Zap } from 'lucide-react-native';

import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { useOnboardingStore } from '../stores/onboarding.store';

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
  title: string;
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
    title: 'Leo rank không\ncòn là nỗi lo',
    description: 'Booster cho nhiều tựa game, chọn mức rank bạn muốn đạt',
    highlight: '18+ tựa game · Bảo vệ ký quỹ Escrow 100%',
    highlightIcon: 'escrow',
    ctaLabel: 'Tiếp tục',
    accentColor: '#38BDF8',
    accentGlow: 'rgba(56, 189, 248, 0.24)',
    cardBorder: 'rgba(56, 189, 248, 0.34)',
    heroImage: HERO_JETT,
  },
  {
    id: 'lmht-yasuo',
    stepTag: '02 // LMHT',
    roleLabel: 'LMHT',
    roleFontSize: 34,
    title: 'Đúng game,\nđúng trình',
    description: 'Đơn được ghép với booster phù hợp tựa game và mức rank',
    highlight: 'Giám sát VPN riêng · Cập nhật tiến độ từng trận',
    highlightIcon: 'vpn',
    ctaLabel: 'Tiếp tục',
    accentColor: '#22D3EE',
    accentGlow: 'rgba(34, 211, 238, 0.22)',
    cardBorder: 'rgba(34, 211, 238, 0.32)',
    heroImage: HERO_YASUO,
  },
  {
    id: 'aov-nakroth',
    stepTag: '03 // LIÊN QUÂN MOBILE',
    roleLabel: 'LIÊN QUÂN',
    roleFontSize: 27,
    title: 'Chào mừng đến\nLeoRankGG',
    description: 'Đặt đơn nhanh và bắt đầu hành trình leo rank của bạn',
    highlight: 'Nạp VietQR tự động 24/7 · Hỗ trợ 1-1 trực tiếp',
    highlightIcon: 'qr',
    ctaLabel: 'Bắt đầu ngay',
    accentColor: '#B28CF0',
    accentGlow: 'rgba(178, 140, 240, 0.26)',
    cardBorder: 'rgba(178, 140, 240, 0.38)',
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

export function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [finishing, setFinishing] = useState(false);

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
  // Tỷ lệ tràn mép trên khớp với vùng trong suốt 10% của 3 ảnh PNG 4K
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
    ({ item }: { item: OnboardingSlide }) => (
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
        <View
          style={[
            styles.card,
            {
              width: cardWidth,
              height: cardHeight,
              borderColor: item.cardBorder,
            },
          ]}
        >
          {/* VÙNG HERO 56% NỔI BẬT PHÍA TRÊN: NỀN ĐEN + ÁNH SÁNG SPOTLIGHT + NHÂN VẬT 4K TRÀN MÉP TRÊN */}
          <View style={[styles.heroZone, { height: heroHeight }]}>
            <View style={styles.heroBlackStage}>
              {/* Vầng sáng spotlight nhẹ phía sau giúp nhân vật nổi bật hẳn so với nền mờ phía sau */}
              <View
                style={[styles.heroSpotlight, { backgroundColor: item.accentGlow }]}
                pointerEvents="none"
              />
            </View>

            {/* Ảnh nhân vật 4K sắc nét tràn nhẹ lên mép trên thẻ tạo chiều sâu 3D */}
            <View
              style={[
                styles.heroPopOutLayer,
                {
                  top: -popOutPx,
                  height: heroHeight + popOutPx,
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
            </View>

            {/* Chữ dọc viền trắng rỗng bên trái */}
            <VerticalOutlineLabel
              label={item.roleLabel}
              fontSize={isCompactHeight ? Math.max(22, item.roleFontSize - 4) : item.roleFontSize}
              height={heroHeight}
            />

            {/* Cạnh dưới cắt chéo thấp dần từ trái sang phải */}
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

          {/* VÙNG NỘI DUNG 44% PHÍA DƯỚI: HIGHLIGHT CHỮ ESPORTS + 3 CHẤM + NÚT GRADIENT TÍM */}
          <View style={[styles.bottomZone, { height: bottomHeight }]}>
            <View style={styles.copyStack}>
              {/* Tech tag góc gaming nhỏ tạo điểm nhấn */}
              <View
                style={[
                  styles.stepTagPill,
                  {
                    borderColor: item.cardBorder,
                    backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  },
                ]}
              >
                <View
                  style={[styles.stepTagDot, { backgroundColor: item.accentColor }]}
                />
                <Text
                  style={[styles.stepTagText, { color: item.accentColor }]}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.stepTag}
                </Text>
              </View>

              {/* Tiêu đề lớn 2 dòng đậm chất game thủ (Chakra Petch) */}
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

              {/* Mô tả 2 dòng sáng rõ trên nền tối (Be Vietnam Pro) */}
              <Text
                style={styles.descText}
                numberOfLines={2}
                maxFontSizeMultiplier={1.2}
              >
                {item.description}
              </Text>

              {/* Dòng nổi bật giới thiệu giá trị cốt lõi của app */}
              <View style={styles.highlightPill}>
                <HighlightIcon kind={item.highlightIcon} color={item.accentColor} />
                <Text
                  style={styles.highlightText}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.15}
                >
                  {item.highlight}
                </Text>
              </View>
            </View>

            {/* 3 chấm chuyển trang + Nút bo tròn hoàn toàn rộng hết thẻ chừa lề 12px */}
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
                  <ArrowRight size={17} color="#FFFFFF" strokeWidth={2.5} />
                </LinearGradient>
              </AnimatedPressable>
            </View>
          </View>
        </View>
      </View>
    ),
    [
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
      activeIndex,
      goToSlide,
      finishing,
      handleNextOrFinish,
    ]
  );

  return (
    <View style={styles.screenRoot}>
      {/* BACKGROUND TOÀN MÀN HÌNH: ẢNH CARD 3 TƯỚNG ĐƯỢC LÀM MỜ SÂU + LỚP PHỦ TỐI TẠO CHIỀU SÂU */}
      <Image
        source={BG_ARENA_BLURRED}
        contentFit="cover"
        contentPosition="center"
        style={styles.fullBgImage}
      />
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
        {/* Top Safe Bar: Brand Wordmark Esports + Nút "Bỏ qua" góc trên phải màn 1 & 2 */}
        <View style={[styles.topBar, { height: topBarHeight }]}>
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
        </View>

        {/* Paged 3-Screen Onboarding Carousel (Explicit height prevents Web collapse) */}
        <View style={{ height: availableSlideHeight }}>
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
    opacity: 0.55,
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
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  stepTagDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stepTagText: {
    fontFamily: FONT_GAMING,
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.2,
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
  highlightPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
    marginTop: 2,
    maxWidth: '100%',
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
    marginHorizontal: -4, // 16px card padding - 4px = 12px lề trái/phải chuẩn spec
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

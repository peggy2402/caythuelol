import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ShieldCheck } from 'lucide-react-native';

import { env } from '@/core/config/env';
import { Colors, Radius, Spacing } from '@/design-system';

const BRAND_LOGO = require('../../../../assets/logo.png');
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface BrandedSplashScreenProps {
  readyToExit: boolean;
  onFirstLayout?: () => void;
  onFinish: () => void;
}

const MIN_SPLASH_MS = 950;

export function BrandedSplashScreen({
  readyToExit,
  onFirstLayout,
  onFinish,
}: BrandedSplashScreenProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const isCompact = height < 700;

  const [anim] = useState(() => ({
    containerOpacity: new Animated.Value(1),
    logoScale: new Animated.Value(0.86),
    logoOpacity: new Animated.Value(0),
    textTranslateY: new Animated.Value(14),
    textOpacity: new Animated.Value(0),
    progressScaleX: new Animated.Value(0.12),
  }));

  const minTimerPassedRef = useRef(false);
  const readyRef = useRef(readyToExit);
  const exitedRef = useRef(false);
  const layoutReportedRef = useRef(false);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const tryFadeOut = useCallback(() => {
    if (exitedRef.current || !minTimerPassedRef.current || !readyRef.current) {
      return;
    }
    exitedRef.current = true;
    Animated.timing(anim.progressScaleX, {
      toValue: 1,
      duration: 140,
      easing: Easing.out(Easing.quad),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(() => {
      Animated.timing(anim.containerOpacity, {
        toValue: 0,
        duration: 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start(() => {
        onFinishRef.current();
      });
    });
  }, [anim]);

  useEffect(() => {
    readyRef.current = readyToExit;
    tryFadeOut();
  }, [readyToExit, tryFadeOut]);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(anim.logoScale, {
        toValue: 1,
        tension: 65,
        friction: 8,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(anim.logoOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(anim.textTranslateY, {
        toValue: 0,
        duration: 420,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(anim.textOpacity, {
        toValue: 1,
        duration: 420,
        delay: 120,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(anim.progressScaleX, {
        toValue: 0.78,
        duration: MIN_SPLASH_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();

    const timer = setTimeout(() => {
      minTimerPassedRef.current = true;
      tryFadeOut();
    }, MIN_SPLASH_MS);

    return () => clearTimeout(timer);
  }, [anim, tryFadeOut]);

  const logoBoxSize = isCompact ? 88 : 104;

  return (
    <Animated.View
      onLayout={() => {
        if (!layoutReportedRef.current) {
          layoutReportedRef.current = true;
          onFirstLayout?.();
        }
      }}
      style={[styles.overlay, { opacity: anim.containerOpacity }]}
    >
      <LinearGradient
        colors={['#09090B', '#0B1324', '#09090B']}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={styles.gradientFill}
      >
        {/* Subtle Ambient Glows */}
        <View style={styles.topGlow} pointerEvents="none" />
        <View style={styles.bottomGlow} pointerEvents="none" />

        {/* Center Brand Identity */}
        <View style={styles.centerContent}>
          <Animated.View
            style={[
              styles.logoFrame,
              {
                width: logoBoxSize,
                height: logoBoxSize,
                borderRadius: isCompact ? 24 : 28,
                opacity: anim.logoOpacity,
                transform: [{ scale: anim.logoScale }],
              },
            ]}
          >
            <Image
              source={BRAND_LOGO}
              style={styles.logoImg}
              contentFit="contain"
            />
          </Animated.View>

          <Animated.View
            style={[
              styles.brandTextWrap,
              {
                opacity: anim.textOpacity,
                transform: [{ translateY: anim.textTranslateY }],
              },
            ]}
          >
            <Text style={styles.brandWordmark} maxFontSizeMultiplier={1.2}>
              LEO<Text style={styles.brandAccent}>RANK</Text>
            </Text>
            <Text style={styles.tagline} maxFontSizeMultiplier={1.2}>
              Nền tảng cày rank đa tựa game an toàn &amp; minh bạch
            </Text>
          </Animated.View>
        </View>

        {/* Bottom Loading Progress & Safe-Area Protected Footer */}
        <View
          style={[
            styles.footer,
            { paddingBottom: Math.max(insets.bottom, 20) + Spacing.md },
          ]}
        >
          <View style={styles.progressTrack}>
            <Animated.View
              style={[
                styles.progressFill,
                { transform: [{ scaleX: anim.progressScaleX }] },
              ]}
            />
          </View>

          <View style={styles.securityRow}>
            <ShieldCheck size={14} color={Colors.emerald} />
            <Text style={styles.footerText} maxFontSizeMultiplier={1.2}>
              Đang đồng bộ phiên bảo mật · v{env.appVersion}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999,
    backgroundColor: Colors.bg,
  },
  gradientFill: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  topGlow: {
    position: 'absolute',
    top: -120,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(34, 211, 238, 0.11)',
  },
  bottomGlow: {
    position: 'absolute',
    bottom: -140,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(59, 130, 246, 0.10)',
  },
  centerContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.lg,
  },
  logoFrame: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  brandTextWrap: {
    alignItems: 'center',
    gap: 6,
  },
  brandWordmark: {
    fontSize: 30,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: 3,
  },
  brandAccent: {
    color: Colors.cyan,
  },
  tagline: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 19,
  },
  footer: {
    width: '100%',
    maxWidth: 280,
    alignItems: 'center',
    gap: Spacing.md,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    borderRadius: Radius.full,
    backgroundColor: Colors.cyan,
  },
  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
});

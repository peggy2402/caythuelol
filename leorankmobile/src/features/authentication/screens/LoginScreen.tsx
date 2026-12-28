import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  useWindowDimensions,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react-native';

import { platformCapabilities } from '@/core/platform';
import { Colors, Radius } from '@/design-system';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { GoogleGIcon } from '../components/GoogleGIcon';
import { OtpCodeInput } from '../components/OtpCodeInput';
import { useAuthStore } from '../stores/auth.store';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const SILKY_EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

const LOGIN_COLLAGE_BG = require('../../../../assets/auth/login-games-collage.jpg');
const BRAND_LOGO_OUTLINE = require('../../../../assets/auth/logo-neon-outline.png');
const BRAND_LOGO_GLOW = require('../../../../assets/auth/logo-neon-glow.png');

const MIDNIGHT_BG = '#050922';
const INPUT_BG = 'rgba(255, 255, 255, 0.08)';
const INPUT_BORDER = 'rgba(255, 255, 255, 0.11)';
const INPUT_BORDER_FOCUS = 'rgba(146, 238, 255, 0.72)';
const NEON_CYAN = '#92EEFF';
const TEXT_MUTED_NAVY = '#94A3C8';
const DIVIDER_NAVY = 'rgba(255, 255, 255, 0.09)';

const WEB_INPUT_NO_OUTLINE: TextStyle | undefined =
  Platform.OS === 'web'
    ? ({
        outlineStyle: 'none',
        outlineWidth: 0,
        outlineColor: 'transparent',
      } as unknown as TextStyle)
    : undefined;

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

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const signingIn = useAuthStore((s) => s.signingIn);
  const googleSigningIn = useAuthStore((s) => s.googleSigningIn);
  const verifyingOtp = useAuthStore((s) => s.verifyingOtp);
  const resendingOtp = useAuthStore((s) => s.resendingOtp);
  const pendingDeviceOtp = useAuthStore((s) => s.pendingDeviceOtp);
  const pendingEmailOtp = useAuthStore((s) => s.pendingEmailOtp);
  const otpInfoMessage = useAuthStore((s) => s.otpInfoMessage);
  const error = useAuthStore((s) => s.error);

  const loginWithPassword = useAuthStore((s) => s.loginWithPassword);
  const verifyPendingOtp = useAuthStore((s) => s.verifyPendingOtp);
  const resendPendingOtp = useAuthStore((s) => s.resendPendingOtp);
  const cancelPendingOtp = useAuthStore((s) => s.cancelPendingOtp);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const clearError = useAuthStore((s) => s.clearError);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [focusedField, setFocusedField] = useState<'identifier' | 'password' | null>(null);

  const [otpCode, setOtpCode] = useState('');
  const [resendReadyAt, setResendReadyAt] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // GPU-driven entrance & ambient animations
  const [bannerEnter] = useState(() => new Animated.Value(0));
  const [ambientLoop] = useState(() => new Animated.Value(0));
  const [ctaShimmer] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const enter = Animated.timing(bannerEnter, {
      toValue: 1,
      duration: 740,
      easing: SILKY_EASE_OUT,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    enter.start();

    const drift = Animated.loop(
      Animated.sequence([
        Animated.timing(ambientLoop, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ambientLoop, {
          toValue: 0,
          duration: 3200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const shimmer = Animated.loop(
      Animated.sequence([
        Animated.delay(1600),
        Animated.timing(ctaShimmer, {
          toValue: 1,
          duration: 1050,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ctaShimmer, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(2400),
      ])
    );

    drift.start();
    shimmer.start();

    return () => {
      enter.stop();
      drift.stop();
      shimmer.stop();
    };
  }, [bannerEnter, ambientLoop, ctaShimmer]);

  const isOtpStep = Boolean(pendingDeviceOtp || pendingEmailOtp);
  const busy = signingIn || googleSigningIn || verifyingOtp || resendingOtp;

  const remainingSeconds = pendingDeviceOtp?.expiresAt
    ? Math.max(0, Math.floor((new Date(pendingDeviceOtp.expiresAt).getTime() - nowMs) / 1000))
    : 0;
  const resendCooldown =
    resendReadyAt > nowMs ? Math.ceil((resendReadyAt - nowMs) / 1000) : 0;

  // Cập nhật đồng hồ đếm ngược 1s khi đang ở bước nhập OTP
  useEffect(() => {
    if (!isOtpStep) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOtpStep]);

  const handlePasswordSubmit = async () => {
    if (!identifier.trim() || !password) return;
    setOtpCode('');
    const ok = await loginWithPassword(identifier, password, rememberMe);
    if (!ok) {
      const state = useAuthStore.getState();
      if (state.pendingDeviceOtp || state.pendingEmailOtp) {
        const now = Date.now();
        setNowMs(now);
        setResendReadyAt(now + 30_000);
      }
    }
  };

  const handleOtpSubmit = async () => {
    if (otpCode.length !== 6 || verifyingOtp) return;
    await verifyPendingOtp(otpCode);
  };

  const handleResendOtp = async (preferEmail = false) => {
    if (resendingOtp || (!preferEmail && resendCooldown > 0)) return;
    const ok = await resendPendingOtp(preferEmail);
    if (ok) {
      const now = Date.now();
      setNowMs(now);
      setResendReadyAt(now + 30_000);
      setOtpCode('');
    }
  };

  const handleCancelOtp = () => {
    setOtpCode('');
    setResendReadyAt(0);
    cancelPendingOtp();
  };

  // Responsive dimensions (centered sleek mobile shell on Desktop/Tablet, full-bleed on phones)
  const shellWidth = Math.min(width, 440);
  const isCompact = height < 700;
  const heroHeight = isCompact ? 196 : Math.min(256, Math.round(height * 0.3));
  const topSafe = Math.max(insets.top, Platform.OS === 'ios' ? 40 : 12);
  const bottomSafe = Math.max(insets.bottom, Platform.OS === 'ios' ? 24 : 18);

  const bannerScale = bannerEnter.interpolate({
    inputRange: [0, 1],
    outputRange: [1.12, 1.02],
  });
  const bannerDriftY = ambientLoop.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -5],
  });
  const logoGlowOpacity = ambientLoop.interpolate({
    inputRange: [0, 1],
    outputRange: [0.42, 0.95],
  });
  const shimmerX = ctaShimmer.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, shellWidth + 60],
  });

  const canSubmitLogin = !busy && Boolean(identifier.trim()) && Boolean(password);

  return (
    <View style={styles.outerRoot}>
      <KeyboardAvoidingView
        style={[styles.shell, { width: shellWidth }]}
        behavior={platformCapabilities.keyboardBehavior}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: bottomSafe + 14 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* TOP HERO BANNER: ẢNH TỔNG HỢP CÁC TỰA GAME + FADE MƯỢT VÀO NỀN NAVY + LOGO & "Leo Rank GG" Ở GIỮA */}
          <View style={[styles.heroBannerWrap, { height: heroHeight + topSafe }]}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.heroCollageLayer,
                {
                  opacity: bannerEnter,
                  transform: [{ scale: bannerScale }, { translateY: bannerDriftY }],
                },
              ]}
            >
              <Image
                source={LOGIN_COLLAGE_BG}
                contentFit="cover"
                contentPosition="center"
                style={styles.heroCollageImage}
              />
            </Animated.View>

            {/* Lớp phủ mờ mượt từ ảnh game chuyển sang xanh đêm #050922 */}
            <LinearGradient
              colors={[
                'rgba(5, 9, 34, 0.22)',
                'rgba(5, 9, 34, 0.56)',
                'rgba(5, 9, 34, 0.94)',
                MIDNIGHT_BG,
              ]}
              locations={[0, 0.38, 0.72, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.heroFadeOverlay}
              pointerEvents="none"
            />

            {/* LOGO + CHỮ "Leo Rank GG" NỔI BẬT KHÔNG VIỀN CHÍNH GIỮA ẢNH */}
            <FadeSlideIn
              delay={110}
              offsetY={18}
              scaleFrom={0.9}
              duration={520}
              style={styles.centerBrandAnchor}
            >
              <View style={styles.brandRow}>
                <View style={styles.logoWrap}>
                  <Animated.View
                    pointerEvents="none"
                    style={[styles.logoOutlineGlowLayer, { opacity: logoGlowOpacity }]}
                  >
                    <Image
                      source={BRAND_LOGO_GLOW}
                      style={styles.logoImg}
                      contentFit="contain"
                    />
                  </Animated.View>
                  <Image
                    source={BRAND_LOGO_OUTLINE}
                    style={styles.logoImg}
                    contentFit="contain"
                  />
                </View>

                <View style={styles.brandWordmarkWrap}>
                  <Text style={styles.brandWordmark} maxFontSizeMultiplier={1.15}>
                    Leo Rank{' '}
                    <Text style={styles.brandWordmarkAccent}>GG</Text>
                  </Text>
                </View>
              </View>
            </FadeSlideIn>
          </View>

          {/* PHẦN NỘI DUNG CHÍNH: TIÊU ĐỀ CHÀO MỪNG + FORM ĐĂNG NHẬP / OTP */}
          <View style={styles.formContainer}>
            {/* Tiêu đề chào mừng căn giữa (khớp bố cục ảnh mẫu) */}
            <FadeSlideIn delay={180} offsetY={16} scaleFrom={0.98} duration={460}>
              <Text style={styles.welcomeHeading} maxFontSizeMultiplier={1.2}>
                {isOtpStep
                  ? pendingDeviceOtp
                    ? 'Xác thực thiết bị mới'
                    : 'Xác thực Email OTP'
                  : 'Chào mừng đến Leo Rank GG'}
              </Text>
            </FadeSlideIn>

            <FadeSlideIn delay={240} offsetY={14} scaleFrom={0.99} duration={460}>
              <Text style={styles.welcomeSubheading} maxFontSizeMultiplier={1.2}>
                {isOtpStep
                  ? pendingDeviceOtp
                    ? 'Mỗi tài khoản chỉ đăng nhập 1 thiết bị tại một thời điểm'
                    : 'Nhập mã 6 số đã gửi để kích hoạt tài khoản của bạn'
                  : 'Nền tảng cày rank đa tựa game chuyên nghiệp & an toàn'}
              </Text>
            </FadeSlideIn>

            <FadeSlideIn delay={290} offsetY={10} scaleFrom={1} duration={420}>
              <View style={styles.topDivider} />
              {!isOtpStep ? (
                <Text style={styles.helperCaption} maxFontSizeMultiplier={1.2}>
                  Vui lòng nhập tên đăng nhập hoặc email để tiếp tục.
                </Text>
              ) : null}
            </FadeSlideIn>

            {/* BƯỚC 2: XÁC THỰC OTP (THIẾT BỊ MỚI HOẶC EMAIL) — MIDNIGHT NEON CUSTOM */}
            {isOtpStep ? (
              <View key="otp-step" style={styles.otpFormStack}>
                {/* Banner trạng thái nguồn nhận mã OTP */}
                <FadeSlideIn delay={60} offsetY={14} scaleFrom={0.985} duration={420}>
                  {pendingDeviceOtp ? (
                    <View
                      style={[
                        styles.channelBanner,
                        pendingDeviceOtp.deliveryChannel === 'EMAIL'
                          ? styles.channelBannerAmber
                          : styles.channelBannerCyan,
                      ]}
                    >
                      <View
                        style={[
                          styles.channelIconWrap,
                          pendingDeviceOtp.deliveryChannel === 'EMAIL'
                            ? styles.channelIconAmber
                            : styles.channelIconCyan,
                        ]}
                      >
                        {pendingDeviceOtp.deliveryChannel === 'EMAIL' ? (
                          <Mail size={18} color={Colors.amber} />
                        ) : (
                          <Smartphone size={18} color={NEON_CYAN} />
                        )}
                        <View style={styles.channelPulsePos}>
                          <PulseDot
                            color={
                              pendingDeviceOtp.deliveryChannel === 'EMAIL'
                                ? Colors.amber
                                : NEON_CYAN
                            }
                            size={6}
                          />
                        </View>
                      </View>
                      <View style={styles.channelTextWrap}>
                        <Text style={styles.channelHeading} numberOfLines={2}>
                          {pendingDeviceOtp.deliveryChannel === 'EMAIL'
                            ? `Đã gửi OTP tới ${pendingDeviceOtp.maskedEmail}`
                            : `Mã đang hiện trên ${pendingDeviceOtp.oldDeviceLabel}`}
                        </Text>
                        <Text style={styles.channelDesc}>
                          {pendingDeviceOtp.deliveryChannel === 'EMAIL'
                            ? 'Thiết bị cũ đang ngoại tuyến. Kiểm tra hộp thư đến hoặc mục Spam để lấy mã 6 số.'
                            : 'Mở thiết bị cũ để xem mã 6 chữ số, hoặc chuyển sang nhận qua Email bên dưới.'}
                        </Text>
                      </View>
                    </View>
                  ) : pendingEmailOtp ? (
                    <View style={[styles.channelBanner, styles.channelBannerCyan]}>
                      <View style={[styles.channelIconWrap, styles.channelIconCyan]}>
                        <Mail size={18} color={NEON_CYAN} />
                        <View style={styles.channelPulsePos}>
                          <PulseDot color={NEON_CYAN} size={6} />
                        </View>
                      </View>
                      <View style={styles.channelTextWrap}>
                        <Text style={styles.channelHeading} numberOfLines={2}>
                          Đã gửi OTP tới {pendingEmailOtp.email}
                        </Text>
                        <Text style={styles.channelDesc}>
                          Kiểm tra hộp thư đến hoặc mục Spam để nhập mã kích hoạt 6 chữ số.
                        </Text>
                      </View>
                    </View>
                  ) : null}
                </FadeSlideIn>

                {/* Nhãn + Đồng hồ đếm ngược + 6 ô nhập OTP */}
                <FadeSlideIn delay={120} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.otpInputBlock}>
                    <View style={styles.otpLabelRow}>
                      <Text style={styles.fieldLabel}>Nhập mã OTP 6 chữ số</Text>
                      {pendingDeviceOtp ? (
                        <View
                          style={[
                            styles.timerPill,
                            remainingSeconds <= 30 ? styles.timerPillUrgent : null,
                          ]}
                        >
                          <Clock
                            size={12}
                            color={remainingSeconds > 30 ? NEON_CYAN : Colors.rose}
                          />
                          <Text
                            style={[
                              styles.timerText,
                              remainingSeconds <= 30 ? styles.timerExpired : null,
                            ]}
                          >
                            {remainingSeconds > 0
                              ? formatCountdown(remainingSeconds)
                              : 'Hết hạn'}
                          </Text>
                        </View>
                      ) : null}
                    </View>

                    <OtpCodeInput
                      value={otpCode}
                      onChange={(next) => {
                        setOtpCode(next);
                        if (error) clearError();
                      }}
                      disabled={verifyingOtp}
                    />
                  </View>
                </FadeSlideIn>

                {otpInfoMessage ? (
                  <FadeSlideIn delay={0} offsetY={8} duration={260}>
                    <View style={styles.infoBox}>
                      <Text style={styles.infoText}>{otpInfoMessage}</Text>
                    </View>
                  </FadeSlideIn>
                ) : null}

                {error ? (
                  <FadeSlideIn delay={0} offsetY={8} duration={260}>
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  </FadeSlideIn>
                ) : null}

                {/* Nút CTA chính: Xác nhận & Đăng nhập (Neon Cyan + Shimmer khi đủ 6 số) */}
                <FadeSlideIn delay={180} offsetY={16} scaleFrom={0.98} duration={440}>
                  <AnimatedPressable
                    disabled={verifyingOtp || otpCode.length !== 6}
                    onPress={() => void handleOtpSubmit()}
                    scaleTo={0.97}
                    haptic
                    style={[
                      styles.otpPrimaryBtnWrap,
                      otpCode.length === 6 && !verifyingOtp
                        ? styles.otpPrimaryBtnGlow
                        : styles.otpPrimaryBtnMutedWrap,
                    ]}
                  >
                    {otpCode.length === 6 ? (
                      <LinearGradient
                        colors={['#AEF4FF', NEON_CYAN, '#58E0FF']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={styles.primaryBtn}
                      >
                        {!verifyingOtp ? (
                          <Animated.View
                            pointerEvents="none"
                            style={[
                              styles.ctaShimmerBeam,
                              {
                                transform: [
                                  { translateX: shimmerX },
                                  { skewX: '-22deg' },
                                ],
                              },
                            ]}
                          />
                        ) : null}
                        {verifyingOtp ? (
                          <ActivityIndicator size="small" color="#050922" />
                        ) : (
                          <View style={styles.primaryBtnInner}>
                            <ShieldCheck size={18} color="#050922" strokeWidth={2.4} />
                            <Text style={styles.primaryBtnText}>
                              Xác nhận &amp; Đăng nhập
                            </Text>
                          </View>
                        )}
                      </LinearGradient>
                    ) : (
                      <View style={styles.otpPrimaryBtnMuted}>
                        <ShieldCheck
                          size={18}
                          color="rgba(146, 238, 255, 0.55)"
                          strokeWidth={2.2}
                        />
                        <Text style={styles.otpPrimaryBtnMutedText}>
                          Xác nhận &amp; Đăng nhập
                        </Text>
                      </View>
                    )}
                  </AnimatedPressable>
                </FadeSlideIn>

                {/* Thẻ chuyển nhận OTP qua Email dự phòng (thay thế nút vàng rối mắt cũ) */}
                {pendingDeviceOtp &&
                pendingDeviceOtp.deliveryChannel === 'DEVICE' &&
                pendingDeviceOtp.maskedEmail ? (
                  <FadeSlideIn delay={230} offsetY={14} scaleFrom={0.985} duration={420}>
                    <View style={styles.otpDividerRow}>
                      <View style={styles.dividerLine} />
                      <Text style={styles.dividerText}>HOẶC NHẬN QUA EMAIL</Text>
                      <View style={styles.dividerLine} />
                    </View>

                    <AnimatedPressable
                      disabled={resendingOtp}
                      onPress={() => void handleResendOtp(true)}
                      scaleTo={0.98}
                      haptic
                      style={[
                        styles.emailFallbackCard,
                        resendingOtp ? styles.disabled : null,
                      ]}
                    >
                      <View style={styles.emailFallbackIconWrap}>
                        <Mail size={17} color={NEON_CYAN} />
                      </View>
                      <View style={styles.emailFallbackTextCol}>
                        <Text style={styles.emailFallbackTitle} numberOfLines={1}>
                          Gửi mã qua Email dự phòng
                        </Text>
                        <Text style={styles.emailFallbackEmail} numberOfLines={1}>
                          {pendingDeviceOtp.maskedEmail}
                        </Text>
                      </View>
                      <View style={styles.emailFallbackActionPill}>
                        {resendingOtp ? (
                          <ActivityIndicator size="small" color={NEON_CYAN} />
                        ) : (
                          <>
                            <Text style={styles.emailFallbackActionText}>Gửi ngay</Text>
                            <ChevronRight size={13} color={NEON_CYAN} />
                          </>
                        )}
                      </View>
                    </AnimatedPressable>
                  </FadeSlideIn>
                ) : null}

                {/* Hàng thao tác phụ gọn gàng: Gửi lại mã + Quay lại đăng nhập */}
                <FadeSlideIn delay={270} offsetY={12} duration={400}>
                  <View style={styles.otpFooterActions}>
                    <AnimatedPressable
                      disabled={resendingOtp || resendCooldown > 0}
                      onPress={() => void handleResendOtp(false)}
                      scaleTo={0.96}
                      haptic
                      style={[
                        styles.otpGhostBtn,
                        resendingOtp || resendCooldown > 0
                          ? styles.otpGhostBtnDisabled
                          : null,
                      ]}
                    >
                      {resendingOtp ? (
                        <ActivityIndicator size="small" color={NEON_CYAN} />
                      ) : (
                        <>
                          <RefreshCw
                            size={13}
                            color={resendCooldown > 0 ? TEXT_MUTED_NAVY : NEON_CYAN}
                          />
                          <Text
                            style={[
                              styles.resendActionText,
                              resendCooldown > 0 ? styles.resendActionDisabled : null,
                            ]}
                          >
                            {resendCooldown > 0
                              ? `Gửi lại sau ${resendCooldown}s`
                              : 'Gửi lại mã'}
                          </Text>
                        </>
                      )}
                    </AnimatedPressable>

                    <View style={styles.otpActionDot} />

                    <AnimatedPressable
                      disabled={verifyingOtp}
                      onPress={handleCancelOtp}
                      scaleTo={0.96}
                      haptic
                      style={styles.otpGhostBtn}
                    >
                      <ArrowLeft size={14} color={TEXT_MUTED_NAVY} />
                      <Text style={styles.backLoginText}>Quay lại</Text>
                    </AnimatedPressable>
                  </View>
                </FadeSlideIn>
              </View>
            ) : (
              /* BƯỚC 1: FORM ĐĂNG NHẬP PHONG CÁCH MIDNIGHT GAMING (KHỚP ẢNH MẪU) */
              <View style={styles.loginFormStack}>
                {/* Field 1: Tên đăng nhập hoặc Email */}
                <FadeSlideIn delay={340} offsetY={18} scaleFrom={0.98} duration={460}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Tên đăng nhập hoặc Email</Text>
                    <View
                      style={[
                        styles.inputBox,
                        focusedField === 'identifier' ? styles.inputBoxFocused : null,
                      ]}
                    >
                      <User
                        size={18}
                        color={focusedField === 'identifier' ? NEON_CYAN : TEXT_MUTED_NAVY}
                      />
                      <TextInput
                        value={identifier}
                        onChangeText={(v) => {
                          setIdentifier(v);
                          if (error) clearError();
                        }}
                        onFocus={() => setFocusedField('identifier')}
                        onBlur={() => setFocusedField((prev) => (prev === 'identifier' ? null : prev))}
                        placeholder="Nhập username hoặc email..."
                        placeholderTextColor="rgba(148, 163, 200, 0.55)"
                        selectionColor={NEON_CYAN}
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!busy}
                        returnKeyType="next"
                        style={[styles.textInput, WEB_INPUT_NO_OUTLINE]}
                      />
                    </View>
                  </View>
                </FadeSlideIn>

                {/* Field 2: Mật khẩu */}
                <FadeSlideIn delay={410} offsetY={18} scaleFrom={0.98} duration={460}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Mật khẩu</Text>
                    <View
                      style={[
                        styles.inputBox,
                        focusedField === 'password' ? styles.inputBoxFocused : null,
                      ]}
                    >
                      <Lock
                        size={18}
                        color={focusedField === 'password' ? NEON_CYAN : TEXT_MUTED_NAVY}
                      />
                      <TextInput
                        value={password}
                        onChangeText={(v) => {
                          setPassword(v);
                          if (error) clearError();
                        }}
                        onFocus={() => setFocusedField('password')}
                        onBlur={() => setFocusedField((prev) => (prev === 'password' ? null : prev))}
                        placeholder="Nhập mật khẩu..."
                        placeholderTextColor="rgba(148, 163, 200, 0.55)"
                        selectionColor={NEON_CYAN}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        editable={!busy}
                        returnKeyType="done"
                        onSubmitEditing={() => void handlePasswordSubmit()}
                        style={[styles.textInput, WEB_INPUT_NO_OUTLINE]}
                      />
                      <AnimatedPressable
                        onPress={() => setShowPassword((prev) => !prev)}
                        hitSlop={8}
                        scaleTo={0.9}
                        haptic
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        style={[
                          styles.eyeButton,
                          showPassword ? styles.eyeButtonActive : null,
                        ]}
                      >
                        {showPassword ? (
                          <EyeOff size={17} color={NEON_CYAN} />
                        ) : (
                          <Eye size={17} color={TEXT_MUTED_NAVY} />
                        )}
                      </AnimatedPressable>
                    </View>
                  </View>
                </FadeSlideIn>

                {/* Remember Me Row */}
                <FadeSlideIn delay={470} offsetY={14} scaleFrom={0.99} duration={440}>
                  <Pressable
                    onPress={() => setRememberMe((prev) => !prev)}
                    style={styles.rememberRow}
                  >
                    <View style={[styles.checkbox, rememberMe ? styles.checkboxChecked : null]}>
                      {rememberMe ? <Check size={12} color="#070B1E" strokeWidth={3} /> : null}
                    </View>
                    <Text style={styles.rememberText}>
                      Duy trì đăng nhập trên thiết bị này (30 ngày)
                    </Text>
                  </Pressable>
                </FadeSlideIn>

                {error ? (
                  <FadeSlideIn delay={0} offsetY={8} duration={260}>
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  </FadeSlideIn>
                ) : null}

                {/* Nút Đăng nhập Neon Xanh Nước Biển #92EEFF + Vệt sáng shimmer */}
                <FadeSlideIn delay={520} offsetY={16} scaleFrom={0.97} duration={480}>
                  <AnimatedPressable
                    disabled={!canSubmitLogin}
                    onPress={() => void handlePasswordSubmit()}
                    scaleTo={0.97}
                    haptic
                    accessibilityRole="button"
                    accessibilityLabel="Đăng nhập"
                    style={[
                      styles.primaryBtnWrap,
                      !canSubmitLogin ? styles.primaryDisabled : null,
                    ]}
                  >
                    <LinearGradient
                      colors={[NEON_CYAN, '#74E8FF', '#52DFFF']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryBtn}
                    >
                      {canSubmitLogin ? (
                        <Animated.View
                          pointerEvents="none"
                          style={[
                            styles.ctaShimmerBeam,
                            {
                              transform: [{ translateX: shimmerX }, { skewX: '-24deg' }],
                            },
                          ]}
                        />
                      ) : null}
                      {signingIn ? (
                        <ActivityIndicator size="small" color="#070B1E" />
                      ) : (
                        <Text style={styles.primaryBtnText}>Đăng nhập</Text>
                      )}
                    </LinearGradient>
                  </AnimatedPressable>
                </FadeSlideIn>

                {/* Divider + Google OAuth */}
                <FadeSlideIn delay={590} offsetY={14} scaleFrom={0.98} duration={460}>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>HOẶC</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <AnimatedPressable
                    disabled={busy}
                    onPress={() => void loginWithGoogle(rememberMe)}
                    scaleTo={0.97}
                    haptic
                    accessibilityRole="button"
                    accessibilityLabel="Tiếp tục với Google"
                    style={[styles.googleButton, busy ? styles.disabled : null]}
                  >
                    {googleSigningIn ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <GoogleGIcon />
                        <Text style={styles.googleButtonText}>Tiếp tục với Google</Text>
                      </>
                    )}
                  </AnimatedPressable>

                  {/* Liên kết sang trang Đăng ký tài khoản */}
                  <View style={styles.switchAuthRow}>
                    <Text style={styles.switchAuthMuted}>Chưa có tài khoản?</Text>
                    <AnimatedPressable
                      disabled={busy}
                      onPress={() => {
                        clearError();
                        router.push('/(auth)/register');
                      }}
                      scaleTo={0.94}
                      haptic
                      hitSlop={8}
                    >
                      <Text style={styles.switchAuthLink}>Đăng ký ngay</Text>
                    </AnimatedPressable>
                  </View>
                </FadeSlideIn>
              </View>
            )}

            {/* Security Footer */}
            <FadeSlideIn
              delay={650}
              offsetY={12}
              scaleFrom={1}
              duration={440}
              style={styles.securityFooter}
            >
              <View style={styles.footerDivider} />
              <View style={styles.securityNote}>
                <ShieldCheck size={14} color={Colors.emerald} />
                <Text style={styles.securityNoteText}>
                  Phiên đăng nhập được mã hóa trong {platformCapabilities.secureStorageLabel}.
                </Text>
              </View>
            </FadeSlideIn>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  outerRoot: {
    flex: 1,
    backgroundColor: MIDNIGHT_BG,
    alignItems: 'center',
  },
  shell: {
    flex: 1,
    backgroundColor: MIDNIGHT_BG,
  },
  scrollContent: {
    flexGrow: 1,
  },

  /* Top Multi-Game Collage Hero */
  heroBannerWrap: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  heroCollageLayer: {
    position: 'absolute',
    top: -10,
    right: -10,
    bottom: -10,
    left: -10,
  },
  heroCollageImage: {
    width: '100%',
    height: '100%',
  },
  heroFadeOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  centerBrandAnchor: {
    paddingBottom: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    zIndex: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  logoWrap: {
    position: 'relative',
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoOutlineGlowLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: 64,
    height: 64,
  },
  brandWordmarkWrap: {
    justifyContent: 'center',
  },
  brandWordmark: {
    fontFamily: FONT_GAMING,
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.9,
    textShadowColor: 'rgba(5, 9, 34, 0.95)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 12,
  },
  brandWordmarkAccent: {
    color: NEON_CYAN,
    textShadowColor: 'rgba(146, 238, 255, 0.55)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 14,
  },

  /* Form Content */
  formContainer: {
    paddingHorizontal: 22,
    paddingTop: 6,
  },
  welcomeHeading: {
    fontFamily: FONT_GAMING,
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  welcomeSubheading: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    color: TEXT_MUTED_NAVY,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  topDivider: {
    height: 1,
    backgroundColor: DIVIDER_NAVY,
    marginTop: 18,
    marginBottom: 14,
  },
  helperCaption: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    color: 'rgba(180, 192, 224, 0.85)',
    textAlign: 'center',
    marginBottom: 18,
  },

  loginFormStack: {
    gap: 14,
  },
  fieldGroup: {
    gap: 7,
  },
  fieldLabel: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    fontWeight: '600',
    color: '#E6EBFA',
    paddingLeft: 2,
  },
  inputBox: {
    height: 52,
    borderRadius: 13,
    backgroundColor: INPUT_BG,
    borderWidth: 1,
    borderColor: INPUT_BORDER,
    paddingLeft: 14,
    paddingRight: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  inputBoxFocused: {
    borderColor: INPUT_BORDER_FOCUS,
    backgroundColor: 'rgba(146, 238, 255, 0.06)',
  },
  textInput: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    color: '#FFFFFF',
    backgroundColor: 'transparent',
    fontFamily: FONT_BODY,
    fontSize: 16,
    paddingVertical: 0,
  },
  eyeButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  eyeButtonActive: {
    backgroundColor: 'rgba(146, 238, 255, 0.14)',
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(148, 163, 200, 0.5)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: NEON_CYAN,
    borderColor: NEON_CYAN,
  },
  rememberText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    color: TEXT_MUTED_NAVY,
    flex: 1,
  },

  /* Primary Neon Cyan #92EEFF Glowing CTA */
  primaryBtnWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 4,
    shadowColor: NEON_CYAN,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
    elevation: 8,
  },
  primaryBtn: {
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  ctaShimmerBeam: {
    position: 'absolute',
    top: -10,
    bottom: -10,
    width: 56,
    backgroundColor: 'rgba(255, 255, 255, 0.38)',
  },
  primaryBtnText: {
    fontFamily: FONT_GAMING,
    fontSize: 16.5,
    fontWeight: '700',
    color: '#050922',
    letterSpacing: 0.6,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: DIVIDER_NAVY,
  },
  dividerText: {
    fontFamily: FONT_GAMING,
    fontSize: 11,
    fontWeight: '700',
    color: TEXT_MUTED_NAVY,
    letterSpacing: 1.4,
  },
  googleButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleButtonText: {
    fontFamily: FONT_BODY,
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  switchAuthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 16,
  },
  switchAuthMuted: {
    fontFamily: FONT_BODY,
    fontSize: 13.5,
    color: TEXT_MUTED_NAVY,
  },
  switchAuthLink: {
    fontFamily: FONT_GAMING,
    fontSize: 14,
    fontWeight: '700',
    color: NEON_CYAN,
    letterSpacing: 0.3,
  },

  /* OTP Step — Seamless Midnight Neon Layout */
  otpFormStack: {
    gap: 16,
  },
  otpInputBlock: {
    gap: 10,
  },
  channelBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderRadius: 15,
    borderWidth: 1,
  },
  channelBannerCyan: {
    backgroundColor: 'rgba(146, 238, 255, 0.065)',
    borderColor: 'rgba(146, 238, 255, 0.22)',
  },
  channelBannerAmber: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: 'rgba(245, 158, 11, 0.26)',
  },
  channelIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    position: 'relative',
  },
  channelPulsePos: {
    position: 'absolute',
    top: -2,
    right: -2,
  },
  channelIconCyan: {
    backgroundColor: 'rgba(146, 238, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.28)',
  },
  channelIconAmber: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.28)',
  },
  channelTextWrap: {
    flex: 1,
    gap: 3,
  },
  channelHeading: {
    fontFamily: FONT_BODY,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 18,
  },
  channelDesc: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    color: TEXT_MUTED_NAVY,
    lineHeight: 17,
  },
  otpLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(146, 238, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.22)',
  },
  timerPillUrgent: {
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderColor: 'rgba(244, 63, 94, 0.30)',
  },
  timerText: {
    fontFamily: FONT_GAMING,
    fontSize: 12.5,
    fontWeight: '700',
    color: NEON_CYAN,
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.4,
  },
  timerExpired: {
    color: Colors.rose,
  },
  otpPrimaryBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  otpPrimaryBtnGlow: {
    shadowColor: NEON_CYAN,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.48,
    shadowRadius: 18,
    elevation: 8,
  },
  otpPrimaryBtnMutedWrap: {
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.22)',
  },
  otpPrimaryBtnMuted: {
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(146, 238, 255, 0.11)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  otpPrimaryBtnMutedText: {
    fontFamily: FONT_GAMING,
    fontSize: 16,
    fontWeight: '700',
    color: 'rgba(146, 238, 255, 0.62)',
    letterSpacing: 0.5,
  },
  primaryBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  otpDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  emailFallbackCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.055)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.20)',
  },
  emailFallbackIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(146, 238, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  emailFallbackTextCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  emailFallbackTitle: {
    fontFamily: FONT_BODY,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emailFallbackEmail: {
    fontFamily: FONT_BODY,
    fontSize: 12,
    color: TEXT_MUTED_NAVY,
  },
  emailFallbackActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(146, 238, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.26)',
    flexShrink: 0,
  },
  emailFallbackActionText: {
    fontFamily: FONT_BODY,
    fontSize: 11.5,
    fontWeight: '700',
    color: NEON_CYAN,
  },
  otpFooterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 4,
  },
  otpGhostBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.045)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  otpGhostBtnDisabled: {
    opacity: 0.65,
  },
  otpActionDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(148, 163, 200, 0.35)',
  },
  resendActionText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    fontWeight: '700',
    color: NEON_CYAN,
  },
  resendActionDisabled: {
    color: TEXT_MUTED_NAVY,
  },
  backLoginText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    fontWeight: '600',
    color: TEXT_MUTED_NAVY,
  },

  /* Feedback Alerts */
  infoBox: {
    padding: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.28)',
  },
  infoText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    color: '#67E8F9',
    textAlign: 'center',
  },
  errorBox: {
    padding: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(244, 63, 94, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.30)',
  },
  errorText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#FDA4AF',
    textAlign: 'center',
  },

  /* Security Footer */
  securityFooter: {
    marginTop: 22,
  },
  footerDivider: {
    height: 1,
    backgroundColor: DIVIDER_NAVY,
    marginBottom: 14,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  securityNoteText: {
    fontFamily: FONT_BODY,
    fontSize: 11.5,
    color: 'rgba(148, 163, 200, 0.72)',
    textAlign: 'center',
    flexShrink: 1,
  },
  primaryDisabled: {
    opacity: 0.72,
  },
  disabled: {
    opacity: 0.48,
  },
});

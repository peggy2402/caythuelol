import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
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
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react-native';

import { platformCapabilities } from '@/core/platform';
import { Colors, Radius } from '@/design-system';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { PulseDot } from '@/shared/components/ui/PulseDot';
import { GoogleGIcon } from '../components/GoogleGIcon';
import { OtpCodeInput } from '../components/OtpCodeInput';
import {
  evaluatePasswordStrength,
  validateRegisterForm,
} from '../services/register-validation';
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

type FocusedRegisterField =
  | 'username'
  | 'email'
  | 'phoneNumber'
  | 'password'
  | 'confirmPassword'
  | null;

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function RegisterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const registering = useAuthStore((s) => s.registering);
  const googleSigningIn = useAuthStore((s) => s.googleSigningIn);
  const verifyingOtp = useAuthStore((s) => s.verifyingOtp);
  const resendingOtp = useAuthStore((s) => s.resendingOtp);
  const pendingEmailOtp = useAuthStore((s) => s.pendingEmailOtp);
  const otpInfoMessage = useAuthStore((s) => s.otpInfoMessage);
  const storeError = useAuthStore((s) => s.error);

  const registerAccount = useAuthStore((s) => s.registerAccount);
  const verifyPendingOtp = useAuthStore((s) => s.verifyPendingOtp);
  const resendPendingOtp = useAuthStore((s) => s.resendPendingOtp);
  const cancelPendingOtp = useAuthStore((s) => s.cancelPendingOtp);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const clearError = useAuthStore((s) => s.clearError);

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<FocusedRegisterField>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [otpCode, setOtpCode] = useState('');
  const [otpExpiresAtMs, setOtpExpiresAtMs] = useState(0);
  const [resendReadyAt, setResendReadyAt] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [bannerEnter] = useState(() => new Animated.Value(0));
  const [ambientLoop] = useState(() => new Animated.Value(0));
  const [ctaShimmer] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const enter = Animated.timing(bannerEnter, {
      toValue: 1,
      duration: 720,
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

  const isOtpStep = Boolean(pendingEmailOtp);
  const busy = registering || googleSigningIn || verifyingOtp || resendingOtp;
  const activeError = localError || storeError;
  const strength = evaluatePasswordStrength(password);

  const remainingSeconds =
    otpExpiresAtMs > nowMs ? Math.ceil((otpExpiresAtMs - nowMs) / 1000) : 0;
  const resendCooldown =
    resendReadyAt > nowMs ? Math.ceil((resendReadyAt - nowMs) / 1000) : 0;

  useEffect(() => {
    if (!isOtpStep) return;
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, [isOtpStep]);

  const clearAllErrors = () => {
    if (localError) setLocalError(null);
    if (storeError) clearError();
  };

  const handleRegisterSubmit = async () => {
    if (busy) return;
    const validationErr = validateRegisterForm({
      username,
      email,
      phoneNumber,
      password,
      confirmPassword,
    });
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }

    clearAllErrors();
    setOtpCode('');
    const ok = await registerAccount({
      username,
      email,
      phoneNumber,
      password,
    });
    if (ok) {
      const now = Date.now();
      setNowMs(now);
      setOtpExpiresAtMs(now + 5 * 60 * 1000);
      setResendReadyAt(now + 30_000);
    }
  };

  const handleVerifyOtp = async () => {
    if (otpCode.length !== 6 || verifyingOtp) return;
    clearAllErrors();
    await verifyPendingOtp(otpCode);
  };

  const handleResendOtp = async () => {
    if (resendingOtp || resendCooldown > 0) return;
    clearAllErrors();
    const ok = await resendPendingOtp(true);
    if (ok) {
      const now = Date.now();
      setNowMs(now);
      setOtpExpiresAtMs(now + 5 * 60 * 1000);
      setResendReadyAt(now + 30_000);
      setOtpCode('');
    }
  };

  const handleBackToForm = () => {
    setOtpCode('');
    setLocalError(null);
    cancelPendingOtp();
  };

  const handleGoToLogin = () => {
    setLocalError(null);
    cancelPendingOtp();
    router.replace('/(auth)/login');
  };

  const shellWidth = Math.min(width, 440);
  const isCompact = height < 700;
  const heroHeight = isCompact ? 168 : Math.min(214, Math.round(height * 0.25));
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

  const isFormFilled =
    Boolean(username.trim()) &&
    Boolean(email.trim()) &&
    Boolean(phoneNumber.trim()) &&
    Boolean(password) &&
    Boolean(confirmPassword);
  const canSubmitRegister = !busy && isFormFilled;
  const confirmMatches =
    confirmPassword.length > 0 && password === confirmPassword;
  const confirmMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  return (
    <View style={styles.outerRoot}>
      <KeyboardAvoidingView
        style={[styles.shell, { width: shellWidth }]}
        behavior={platformCapabilities.keyboardBehavior}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: bottomSafe + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* TOP HERO BANNER: COLLAGE ĐA TỰA GAME + NÚT QUAY LẠI + LOGO & "Leo Rank GG" */}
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

            <LinearGradient
              colors={[
                'rgba(5, 9, 34, 0.25)',
                'rgba(5, 9, 34, 0.58)',
                'rgba(5, 9, 34, 0.94)',
                MIDNIGHT_BG,
              ]}
              locations={[0, 0.36, 0.72, 1]}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 1 }}
              style={styles.heroFadeOverlay}
              pointerEvents="none"
            />

            {/* Nút quay lại trang Đăng nhập góc trên trái */}
            <AnimatedPressable
              onPress={isOtpStep ? handleBackToForm : handleGoToLogin}
              scaleTo={0.9}
              haptic
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Quay lại đăng nhập"
              style={[styles.topBackBtn, { top: topSafe + 6 }]}
            >
              <ArrowLeft size={18} color="#FFFFFF" />
            </AnimatedPressable>

            {/* LOGO BÁM VIỀN NEON + CHỮ "Leo Rank GG" Ở GIỮA */}
            <FadeSlideIn
              delay={90}
              offsetY={16}
              scaleFrom={0.9}
              duration={500}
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

          {/* FORM ĐĂNG KÝ / XÁC THỰC OTP */}
          <View style={styles.formContainer}>
            <FadeSlideIn delay={150} offsetY={14} scaleFrom={0.98} duration={440}>
              <Text style={styles.welcomeHeading} maxFontSizeMultiplier={1.2}>
                {isOtpStep ? 'Kích hoạt tài khoản OTP' : 'Tạo tài khoản mới'}
              </Text>
            </FadeSlideIn>

            <FadeSlideIn delay={200} offsetY={12} scaleFrom={0.99} duration={440}>
              <Text style={styles.welcomeSubheading} maxFontSizeMultiplier={1.2}>
                {isOtpStep
                  ? 'Nhập mã xác thực 6 chữ số đã gửi về email để hoàn tất'
                  : 'Đăng ký nhanh trong 30 giây để trải nghiệm dịch vụ leo rank'}
              </Text>
            </FadeSlideIn>

            <FadeSlideIn delay={240} offsetY={10} scaleFrom={1} duration={400}>
              <View style={styles.topDivider} />
            </FadeSlideIn>

            {isOtpStep && pendingEmailOtp ? (
              <View key="register-otp-step" style={styles.otpFormStack}>
                <FadeSlideIn delay={60} offsetY={14} scaleFrom={0.985} duration={420}>
                  <View style={styles.channelBanner}>
                    <View style={styles.channelIconWrap}>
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
                        Kiểm tra hộp thư đến hoặc mục Spam / Quảng cáo để lấy mã kích hoạt 6 số.
                      </Text>
                    </View>
                  </View>
                </FadeSlideIn>

                <FadeSlideIn delay={120} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.otpInputBlock}>
                    <View style={styles.otpLabelRow}>
                      <Text style={styles.fieldLabel}>Nhập mã OTP 6 chữ số</Text>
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
                    </View>

                    <OtpCodeInput
                      value={otpCode}
                      onChange={(next) => {
                        setOtpCode(next);
                        clearAllErrors();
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

                {activeError ? (
                  <FadeSlideIn delay={0} offsetY={8} duration={260}>
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>{activeError}</Text>
                    </View>
                  </FadeSlideIn>
                ) : null}

                <FadeSlideIn delay={180} offsetY={16} scaleFrom={0.98} duration={440}>
                  <AnimatedPressable
                    disabled={verifyingOtp || otpCode.length !== 6}
                    onPress={() => void handleVerifyOtp()}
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
                              Xác nhận &amp; Kích hoạt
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
                          Xác nhận &amp; Kích hoạt
                        </Text>
                      </View>
                    )}
                  </AnimatedPressable>
                </FadeSlideIn>

                <FadeSlideIn delay={230} offsetY={12} duration={400}>
                  <View style={styles.otpFooterActions}>
                    <AnimatedPressable
                      disabled={resendingOtp || resendCooldown > 0}
                      onPress={() => void handleResendOtp()}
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
                      onPress={handleBackToForm}
                      scaleTo={0.96}
                      haptic
                      style={styles.otpGhostBtn}
                    >
                      <ArrowLeft size={14} color={TEXT_MUTED_NAVY} />
                      <Text style={styles.backFormText}>Sửa thông tin</Text>
                    </AnimatedPressable>
                  </View>
                </FadeSlideIn>
              </View>
            ) : (
              <View style={styles.formStack}>
                {/* 1. Tên đăng nhập */}
                <FadeSlideIn delay={270} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Tên đăng nhập</Text>
                    <View
                      style={[
                        styles.inputBox,
                        focusedField === 'username' ? styles.inputBoxFocused : null,
                      ]}
                    >
                      <User
                        size={18}
                        color={focusedField === 'username' ? NEON_CYAN : TEXT_MUTED_NAVY}
                      />
                      <TextInput
                        value={username}
                        onChangeText={(v) => {
                          setUsername(v);
                          clearAllErrors();
                        }}
                        onFocus={() => setFocusedField('username')}
                        onBlur={() =>
                          setFocusedField((prev) => (prev === 'username' ? null : prev))
                        }
                        placeholder="Chữ cái & số, không dấu (vd: player99)"
                        placeholderTextColor="rgba(148, 163, 200, 0.52)"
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

                {/* 2. Email */}
                <FadeSlideIn delay={320} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Email</Text>
                    <View
                      style={[
                        styles.inputBox,
                        focusedField === 'email' ? styles.inputBoxFocused : null,
                      ]}
                    >
                      <Mail
                        size={18}
                        color={focusedField === 'email' ? NEON_CYAN : TEXT_MUTED_NAVY}
                      />
                      <TextInput
                        value={email}
                        onChangeText={(v) => {
                          setEmail(v);
                          clearAllErrors();
                        }}
                        onFocus={() => setFocusedField('email')}
                        onBlur={() =>
                          setFocusedField((prev) => (prev === 'email' ? null : prev))
                        }
                        placeholder="Nhập địa chỉ email nhận mã OTP..."
                        placeholderTextColor="rgba(148, 163, 200, 0.52)"
                        selectionColor={NEON_CYAN}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!busy}
                        returnKeyType="next"
                        style={[styles.textInput, WEB_INPUT_NO_OUTLINE]}
                      />
                    </View>
                  </View>
                </FadeSlideIn>

                {/* 3. Số điện thoại */}
                <FadeSlideIn delay={370} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.fieldGroup}>
                    <Text style={styles.fieldLabel}>Số điện thoại</Text>
                    <View
                      style={[
                        styles.inputBox,
                        focusedField === 'phoneNumber' ? styles.inputBoxFocused : null,
                      ]}
                    >
                      <Phone
                        size={18}
                        color={focusedField === 'phoneNumber' ? NEON_CYAN : TEXT_MUTED_NAVY}
                      />
                      <TextInput
                        value={phoneNumber}
                        onChangeText={(v) => {
                          setPhoneNumber(v.replace(/[^0-9+]/g, ''));
                          clearAllErrors();
                        }}
                        onFocus={() => setFocusedField('phoneNumber')}
                        onBlur={() =>
                          setFocusedField((prev) => (prev === 'phoneNumber' ? null : prev))
                        }
                        placeholder="VD: 0987654321"
                        placeholderTextColor="rgba(148, 163, 200, 0.52)"
                        selectionColor={NEON_CYAN}
                        keyboardType="phone-pad"
                        maxLength={12}
                        editable={!busy}
                        returnKeyType="next"
                        style={[styles.textInput, WEB_INPUT_NO_OUTLINE]}
                      />
                    </View>
                  </View>
                </FadeSlideIn>

                {/* 4. Mật khẩu + Thanh đo độ mạnh */}
                <FadeSlideIn delay={420} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>Mật khẩu</Text>
                      {strength.level > 0 ? (
                        <Text style={[styles.strengthLabel, { color: strength.color }]}>
                          Độ mạnh: {strength.label}
                        </Text>
                      ) : null}
                    </View>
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
                          clearAllErrors();
                        }}
                        onFocus={() => setFocusedField('password')}
                        onBlur={() =>
                          setFocusedField((prev) => (prev === 'password' ? null : prev))
                        }
                        placeholder="Tối thiểu 6 ký tự..."
                        placeholderTextColor="rgba(148, 163, 200, 0.52)"
                        selectionColor={NEON_CYAN}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        editable={!busy}
                        returnKeyType="next"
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

                    {strength.level > 0 ? (
                      <View style={styles.strengthBarsRow}>
                        {[1, 2, 3].map((step) => (
                          <View
                            key={step}
                            style={[
                              styles.strengthBar,
                              step <= strength.level
                                ? { backgroundColor: strength.color }
                                : null,
                            ]}
                          />
                        ))}
                      </View>
                    ) : null}
                  </View>
                </FadeSlideIn>

                {/* 5. Xác nhận mật khẩu */}
                <FadeSlideIn delay={470} offsetY={16} scaleFrom={0.985} duration={440}>
                  <View style={styles.fieldGroup}>
                    <View style={styles.fieldLabelRow}>
                      <Text style={styles.fieldLabel}>Xác nhận mật khẩu</Text>
                      {confirmMatches ? (
                        <View style={styles.matchRow}>
                          <CheckCircle2 size={12} color={Colors.emerald} />
                          <Text style={styles.matchOkText}>Khớp mật khẩu</Text>
                        </View>
                      ) : confirmMismatch ? (
                        <Text style={styles.matchErrText}>Chưa khớp</Text>
                      ) : null}
                    </View>
                    <View
                      style={[
                        styles.inputBox,
                        focusedField === 'confirmPassword' ? styles.inputBoxFocused : null,
                        confirmMismatch ? styles.inputBoxError : null,
                      ]}
                    >
                      <ShieldCheck
                        size={18}
                        color={
                          confirmMismatch
                            ? Colors.rose
                            : focusedField === 'confirmPassword'
                              ? NEON_CYAN
                              : TEXT_MUTED_NAVY
                        }
                      />
                      <TextInput
                        value={confirmPassword}
                        onChangeText={(v) => {
                          setConfirmPassword(v);
                          clearAllErrors();
                        }}
                        onFocus={() => setFocusedField('confirmPassword')}
                        onBlur={() =>
                          setFocusedField((prev) =>
                            prev === 'confirmPassword' ? null : prev
                          )
                        }
                        placeholder="Nhập lại mật khẩu..."
                        placeholderTextColor="rgba(148, 163, 200, 0.52)"
                        selectionColor={NEON_CYAN}
                        secureTextEntry={!showConfirmPassword}
                        autoCapitalize="none"
                        editable={!busy}
                        returnKeyType="done"
                        onSubmitEditing={() => void handleRegisterSubmit()}
                        style={[styles.textInput, WEB_INPUT_NO_OUTLINE]}
                      />
                      <AnimatedPressable
                        onPress={() => setShowConfirmPassword((prev) => !prev)}
                        hitSlop={8}
                        scaleTo={0.9}
                        haptic
                        accessibilityRole="button"
                        accessibilityLabel={
                          showConfirmPassword
                            ? 'Ẩn xác nhận mật khẩu'
                            : 'Hiện xác nhận mật khẩu'
                        }
                        style={[
                          styles.eyeButton,
                          showConfirmPassword ? styles.eyeButtonActive : null,
                        ]}
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={17} color={NEON_CYAN} />
                        ) : (
                          <Eye size={17} color={TEXT_MUTED_NAVY} />
                        )}
                      </AnimatedPressable>
                    </View>
                  </View>
                </FadeSlideIn>

                {activeError ? (
                  <FadeSlideIn delay={0} offsetY={8} duration={260}>
                    <View style={styles.errorBox}>
                      <Text style={styles.errorText}>{activeError}</Text>
                    </View>
                  </FadeSlideIn>
                ) : null}

                {/* Nút Đăng ký tài khoản Neon #92EEFF */}
                <FadeSlideIn delay={520} offsetY={16} scaleFrom={0.97} duration={460}>
                  <AnimatedPressable
                    disabled={!canSubmitRegister}
                    onPress={() => void handleRegisterSubmit()}
                    scaleTo={0.97}
                    haptic
                    accessibilityRole="button"
                    accessibilityLabel="Đăng ký tài khoản"
                    style={[
                      styles.primaryBtnWrap,
                      !canSubmitRegister ? styles.primaryDisabled : null,
                    ]}
                  >
                    <LinearGradient
                      colors={[NEON_CYAN, '#74E8FF', '#52DFFF']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryBtn}
                    >
                      {canSubmitRegister ? (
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
                      {registering ? (
                        <ActivityIndicator size="small" color="#050922" />
                      ) : (
                        <Text style={styles.primaryBtnText}>Đăng ký tài khoản</Text>
                      )}
                    </LinearGradient>
                  </AnimatedPressable>
                </FadeSlideIn>

                {/* Divider + Google OAuth */}
                <FadeSlideIn delay={570} offsetY={14} scaleFrom={0.98} duration={440}>
                  <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>HOẶC</Text>
                    <View style={styles.dividerLine} />
                  </View>

                  <AnimatedPressable
                    disabled={busy}
                    onPress={() => void loginWithGoogle(true)}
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
                        <Text style={styles.googleButtonText}>Đăng ký nhanh với Google</Text>
                      </>
                    )}
                  </AnimatedPressable>
                </FadeSlideIn>

                {/* Liên kết quay lại Đăng nhập */}
                <FadeSlideIn delay={610} offsetY={12} scaleFrom={1} duration={420}>
                  <View style={styles.switchAuthRow}>
                    <Text style={styles.switchAuthMuted}>Đã có tài khoản?</Text>
                    <AnimatedPressable
                      onPress={handleGoToLogin}
                      scaleTo={0.94}
                      haptic
                      hitSlop={8}
                    >
                      <Text style={styles.switchAuthLink}>Đăng nhập ngay</Text>
                    </AnimatedPressable>
                  </View>
                </FadeSlideIn>
              </View>
            )}

            {/* Security Footer */}
            <FadeSlideIn
              delay={650}
              offsetY={10}
              scaleFrom={1}
              duration={420}
              style={styles.securityFooter}
            >
              <View style={styles.footerDivider} />
              <View style={styles.securityNote}>
                <ShieldCheck size={14} color={Colors.emerald} />
                <Text style={styles.securityNoteText}>
                  Thông tin tài khoản được mã hóa chuẩn bảo mật LeoRankGG.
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

  /* Hero Banner */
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
  topBackBtn: {
    position: 'absolute',
    left: 16,
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(5, 9, 34, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  centerBrandAnchor: {
    paddingBottom: 10,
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
    width: 58,
    height: 58,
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
    width: 58,
    height: 58,
  },
  brandWordmarkWrap: {
    justifyContent: 'center',
  },
  brandWordmark: {
    fontFamily: FONT_GAMING,
    fontSize: 26,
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

  /* Form Body */
  formContainer: {
    paddingHorizontal: 22,
    paddingTop: 4,
  },
  welcomeHeading: {
    fontFamily: FONT_GAMING,
    fontSize: 23,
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
    marginTop: 5,
    lineHeight: 19,
  },
  topDivider: {
    height: 1,
    backgroundColor: DIVIDER_NAVY,
    marginTop: 14,
    marginBottom: 14,
  },
  formStack: {
    gap: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldLabel: {
    fontFamily: FONT_BODY,
    fontSize: 13,
    fontWeight: '600',
    color: '#E6EBFA',
    paddingLeft: 2,
  },
  strengthLabel: {
    fontFamily: FONT_BODY,
    fontSize: 11.5,
    fontWeight: '700',
  },
  strengthBarsRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 3,
    paddingHorizontal: 2,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  matchOkText: {
    fontFamily: FONT_BODY,
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.emerald,
  },
  matchErrText: {
    fontFamily: FONT_BODY,
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.rose,
  },
  inputBox: {
    height: 50,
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
  inputBoxError: {
    borderColor: 'rgba(244, 63, 94, 0.55)',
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

  /* Primary Neon #92EEFF CTA */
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
    marginTop: 4,
    marginBottom: 12,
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
    paddingTop: 6,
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
    backgroundColor: 'rgba(146, 238, 255, 0.065)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.22)',
  },
  channelIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(146, 238, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.28)',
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
  backFormText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    fontWeight: '600',
    color: TEXT_MUTED_NAVY,
  },

  /* Alerts */
  infoBox: {
    padding: 11,
    borderRadius: 10,
    backgroundColor: 'rgba(146, 238, 255, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(146, 238, 255, 0.28)',
  },
  infoText: {
    fontFamily: FONT_BODY,
    fontSize: 12.5,
    color: NEON_CYAN,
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

  /* Footer */
  securityFooter: {
    marginTop: 18,
  },
  footerDivider: {
    height: 1,
    backgroundColor: DIVIDER_NAVY,
    marginBottom: 12,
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

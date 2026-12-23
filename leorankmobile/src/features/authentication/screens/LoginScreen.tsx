import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react-native';

import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { GoogleGIcon } from '../components/GoogleGIcon';
import { OtpCodeInput } from '../components/OtpCodeInput';
import { useAuthStore } from '../stores/auth.store';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function LoginScreen() {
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

  const [otpCode, setOtpCode] = useState('');
  const [resendReadyAt, setResendReadyAt] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={platformCapabilities.keyboardBehavior}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Brand Header */}
          <FadeSlideIn delay={0} offsetY={-12} scaleFrom={0.96} duration={460} style={styles.brandBlock}>
            <View style={styles.logoFrame}>
              <Image
                source={require('../../../../assets/logo.png')}
                style={styles.logoImg}
                contentFit="contain"
              />
            </View>
            <Text style={styles.brandTitle}>
              LEO<Text style={styles.brandAccent}>RANK</Text>
            </Text>
            <Text style={styles.brandSubtitle}>
              Ứng dụng đa tựa game cho Khách hàng &amp; Booster
            </Text>
          </FadeSlideIn>

          {/* BƯỚC 2: XÁC THỰC OTP (THIẾT BỊ MỚI HOẶC KÍCH HOẠT EMAIL) */}
          {isOtpStep ? (
            <FadeSlideIn key="otp-panel" delay={90} offsetY={22} scaleFrom={0.97} duration={460} style={styles.card}>
              <View style={styles.otpHeaderCenter}>
                <View style={styles.otpIconBadge}>
                  {pendingDeviceOtp ? (
                    <ShieldCheck size={24} color={Colors.cyan} />
                  ) : (
                    <Mail size={24} color={Colors.cyan} />
                  )}
                </View>
                <Text style={styles.otpTitle}>
                  {pendingDeviceOtp ? 'Xác thực thiết bị mới' : 'Xác thực Email OTP'}
                </Text>
                <Text style={styles.otpSubtitle}>
                  {pendingDeviceOtp
                    ? 'Mỗi tài khoản chỉ được phép đăng nhập trên 1 thiết bị tại một thời điểm.'
                    : 'Nhập mã OTP 6 chữ số để kích hoạt tài khoản và đăng nhập.'}
                </Text>
              </View>

              {/* Hộp thông báo kênh gửi mã */}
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
                      <Smartphone size={18} color={Colors.cyan} />
                    )}
                  </View>
                  <View style={styles.channelTextWrap}>
                    <Text style={styles.channelHeading}>
                      {pendingDeviceOtp.deliveryChannel === 'EMAIL'
                        ? `Đã gửi mã OTP tới email: ${pendingDeviceOtp.maskedEmail}`
                        : `Mã OTP đang hiện trên ${pendingDeviceOtp.oldDeviceLabel}`}
                    </Text>
                    <Text style={styles.channelDesc}>
                      {pendingDeviceOtp.deliveryChannel === 'EMAIL'
                        ? 'Thiết bị cũ đang ngoại tuyến. Hãy kiểm tra hộp thư đến (hoặc mục Spam) để lấy mã 6 số.'
                        : 'Mở thiết bị cũ đang đăng nhập để xem mã OTP 6 số, hoặc chọn gửi qua Email bên dưới.'}
                    </Text>
                  </View>
                </View>
              ) : pendingEmailOtp ? (
                <View style={[styles.channelBanner, styles.channelBannerAmber]}>
                  <View style={[styles.channelIconWrap, styles.channelIconAmber]}>
                    <Mail size={18} color={Colors.amber} />
                  </View>
                  <View style={styles.channelTextWrap}>
                    <Text style={styles.channelHeading}>
                      Đã gửi mã OTP tới: {pendingEmailOtp.email}
                    </Text>
                    <Text style={styles.channelDesc}>
                      Kiểm tra hộp thư đến (hoặc mục Spam) để nhập mã kích hoạt 6 chữ số.
                    </Text>
                  </View>
                </View>
              ) : null}

              {/* Nhãn + đồng hồ đếm ngược */}
              <View style={styles.otpLabelRow}>
                <Text style={styles.label}>Nhập mã OTP 6 chữ số</Text>
                {pendingDeviceOtp ? (
                  <View style={styles.timerPill}>
                    <Clock size={12} color={remainingSeconds > 0 ? Colors.cyan : Colors.rose} />
                    <Text
                      style={[
                        styles.timerText,
                        remainingSeconds === 0 ? styles.timerExpired : null,
                      ]}
                    >
                      {remainingSeconds > 0 ? formatCountdown(remainingSeconds) : 'Hết hạn'}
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

              {otpInfoMessage ? (
                <View style={styles.infoBox}>
                  <Text style={styles.infoText}>{otpInfoMessage}</Text>
                </View>
              ) : null}

              {error ? (
                <View style={[styles.errorBox, styles.otpAlertGap]}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Pressable
                disabled={verifyingOtp || otpCode.length !== 6}
                onPress={() => void handleOtpSubmit()}
                style={({ pressed }) => [
                  styles.primaryButtonWrap,
                  styles.otpSubmitGap,
                  verifyingOtp || otpCode.length !== 6 ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                <LinearGradient
                  colors={['#2563EB', '#06B6D4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryButton}
                >
                  {verifyingOtp ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Text style={styles.primaryButtonText}>Xác nhận &amp; Đăng nhập</Text>
                  )}
                </LinearGradient>
              </Pressable>

              {/* Gửi qua Email dự phòng khi đang ở kênh thiết bị cũ */}
              {pendingDeviceOtp &&
              pendingDeviceOtp.deliveryChannel === 'DEVICE' &&
              pendingDeviceOtp.maskedEmail ? (
                <Pressable
                  disabled={resendingOtp}
                  onPress={() => void handleResendOtp(true)}
                  style={({ pressed }) => [
                    styles.emailFallbackBtn,
                    resendingOtp ? styles.disabled : null,
                    pressed ? styles.pressed : null,
                  ]}
                >
                  <Mail size={14} color={Colors.amber} />
                  <Text style={styles.emailFallbackText}>
                    Không thấy mã? Gửi qua Email ({pendingDeviceOtp.maskedEmail})
                  </Text>
                </Pressable>
              ) : null}

              {/* Gửi lại mã */}
              <View style={styles.resendRow}>
                <Text style={styles.resendMuted}>Chưa nhận được mã?</Text>
                <Pressable
                  disabled={resendingOtp || resendCooldown > 0}
                  onPress={() => void handleResendOtp(false)}
                  style={styles.resendAction}
                >
                  {resendingOtp ? (
                    <ActivityIndicator size="small" color={Colors.cyan} />
                  ) : (
                    <>
                      <RefreshCw
                        size={13}
                        color={resendCooldown > 0 ? Colors.textMuted : Colors.cyan}
                      />
                      <Text
                        style={[
                          styles.resendActionText,
                          resendCooldown > 0 ? styles.resendActionDisabled : null,
                        ]}
                      >
                        {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : 'Gửi lại mã'}
                      </Text>
                    </>
                  )}
                </Pressable>
              </View>

              {/* Quay lại đăng nhập */}
              <Pressable
                disabled={verifyingOtp}
                onPress={handleCancelOtp}
                style={({ pressed }) => [styles.backLoginBtn, pressed ? styles.pressed : null]}
              >
                <ArrowLeft size={14} color={Colors.textSecondary} />
                <Text style={styles.backLoginText}>Quay lại trang đăng nhập</Text>
              </Pressable>
            </FadeSlideIn>
          ) : (
            /* BƯỚC 1: FORM ĐĂNG NHẬP TÀI KHOẢN */
            <FadeSlideIn key="login-panel" delay={90} offsetY={22} scaleFrom={0.97} duration={460} style={styles.card}>
              <View style={styles.cardHeader}>
                <KeyRound size={18} color={Colors.cyan} />
                <Text style={styles.cardTitle}>Đăng nhập tài khoản</Text>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Tên đăng nhập hoặc Email</Text>
                <TextInput
                  value={identifier}
                  onChangeText={(v) => {
                    setIdentifier(v);
                    if (error) clearError();
                  }}
                  placeholder="Nhập username hoặc email..."
                  placeholderTextColor={Colors.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!busy}
                  style={styles.input}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Mật khẩu</Text>
                <View style={styles.passwordWrap}>
                  <TextInput
                    value={password}
                    onChangeText={(v) => {
                      setPassword(v);
                      if (error) clearError();
                    }}
                    placeholder="Nhập mật khẩu..."
                    placeholderTextColor={Colors.textMuted}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    editable={!busy}
                    style={styles.passwordInput}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={10}
                    style={styles.eyeButton}
                  >
                    {showPassword ? (
                      <EyeOff size={18} color={Colors.textSecondary} />
                    ) : (
                      <Eye size={18} color={Colors.textSecondary} />
                    )}
                  </Pressable>
                </View>
              </View>

              <Pressable onPress={() => setRememberMe((prev) => !prev)} style={styles.rememberRow}>
                <View style={[styles.checkbox, rememberMe ? styles.checkboxChecked : null]}>
                  {rememberMe ? <Check size={12} color={Colors.black} strokeWidth={3} /> : null}
                </View>
                <Text style={styles.rememberText}>Duy trì đăng nhập trên thiết bị này (30 ngày)</Text>
              </Pressable>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <Pressable
                disabled={busy || !identifier.trim() || !password}
                onPress={() => void handlePasswordSubmit()}
                style={({ pressed }) => [
                  styles.primaryButtonWrap,
                  busy || !identifier.trim() || !password ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                <LinearGradient
                  colors={['#2563EB', '#06B6D4']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryButton}
                >
                  {signingIn ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Text style={styles.primaryButtonText}>Đăng nhập an toàn</Text>
                  )}
                </LinearGradient>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>HOẶC</Text>
                <View style={styles.dividerLine} />
              </View>

              <Pressable
                disabled={busy}
                onPress={() => void loginWithGoogle(rememberMe)}
                style={({ pressed }) => [
                  styles.googleButton,
                  busy ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                {googleSigningIn ? (
                  <ActivityIndicator size="small" color="#18181B" />
                ) : (
                  <>
                    <GoogleGIcon />
                    <Text style={styles.googleButtonText}>Tiếp tục với Google</Text>
                  </>
                )}
              </Pressable>
            </FadeSlideIn>
          )}

          {/* Security Footer */}
          <FadeSlideIn delay={190} offsetY={12} scaleFrom={1} duration={440} style={styles.securityNote}>
            <ShieldCheck size={15} color={Colors.emerald} />
            <Text style={styles.securityNoteText}>
              Phiên đăng nhập được mã hóa trong {platformCapabilities.secureStorageLabel}.
            </Text>
          </FadeSlideIn>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingTop: 36,
    paddingBottom: Spacing.xxl,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  logoFrame: {
    width: 64,
    height: 64,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  logoImg: {
    width: 42,
    height: 42,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: Colors.cyan,
  },
  brandSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xl,
    ...platformCapabilities.cardShadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fieldGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: Spacing.md,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  passwordWrap: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.md,
    paddingRight: Spacing.sm,
  },
  passwordInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  eyeButton: {
    padding: 6,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    marginTop: 2,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: Colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: Colors.cyan,
    borderColor: Colors.cyan,
  },
  rememberText: {
    fontSize: 12,
    color: Colors.textSecondary,
    flex: 1,
  },
  errorBox: {
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errorText: {
    fontSize: 12,
    color: '#FDA4AF',
    lineHeight: 18,
  },
  infoBox: {
    backgroundColor: Colors.emeraldBg,
    borderWidth: 1,
    borderColor: Colors.emeraldBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
  },
  infoText: {
    fontSize: 12,
    color: '#6EE7B7',
    lineHeight: 18,
  },
  primaryButtonWrap: {
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  primaryButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: Spacing.lg,
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.8,
  },
  googleButton: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  googleButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#18181B',
  },
  // OTP UI styles
  otpHeaderCenter: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  otpIconBadge: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  otpTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  otpSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: 4,
  },
  channelBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
  },
  channelBannerAmber: {
    backgroundColor: Colors.amberBg,
    borderColor: Colors.amberBorder,
  },
  channelBannerCyan: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  channelIconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelIconAmber: {
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
  },
  channelIconCyan: {
    backgroundColor: 'rgba(34, 211, 238, 0.2)',
  },
  channelTextWrap: {
    flex: 1,
  },
  channelHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  channelDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginTop: 3,
  },
  otpLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  timerText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.cyan,
    fontVariant: ['tabular-nums'],
  },
  timerExpired: {
    color: Colors.rose,
  },
  otpAlertGap: {
    marginTop: Spacing.md,
    marginBottom: 0,
  },
  otpSubmitGap: {
    marginTop: Spacing.lg,
  },
  emailFallbackBtn: {
    marginTop: Spacing.md,
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emailFallbackText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.amber,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: Spacing.lg,
  },
  resendMuted: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  resendAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  resendActionText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.cyan,
  },
  resendActionDisabled: {
    color: Colors.textMuted,
  },
  backLoginBtn: {
    marginTop: Spacing.md,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backLoginText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.85,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.xl,
  },
  securityNoteText: {
    fontSize: 11,
    color: Colors.textMuted,
  },
});

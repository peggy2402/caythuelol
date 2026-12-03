import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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
import { Check, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react-native';
import Svg, { Path } from 'react-native-svg';

import { useAuthStore } from '@/stores/useAuthStore';
import { Colors, Radius, Spacing } from '@/theme/tokens';

function GoogleGIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </Svg>
  );
}

export default function LoginScreen() {
  const signingIn = useAuthStore((s) => s.signingIn);
  const googleSigningIn = useAuthStore((s) => s.googleSigningIn);
  const error = useAuthStore((s) => s.error);
  const loginWithPassword = useAuthStore((s) => s.loginWithPassword);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const clearError = useAuthStore((s) => s.clearError);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const busy = signingIn || googleSigningIn;

  const handlePasswordSubmit = async () => {
    if (!identifier.trim() || !password) return;
    await loginWithPassword(identifier, password, rememberMe);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Header */}
          <View style={styles.brandBlock}>
            <View style={styles.logoFrame}>
              <Image
                source={require('../../assets/logo.png')}
                style={styles.logoImg}
                contentFit="contain"
              />
            </View>
            <Text style={styles.brandTitle}>
              LEO<Text style={styles.brandAccent}>RANK</Text>
            </Text>
            <Text style={styles.brandSubtitle}>
              Ứng dụng đa tựa game cho Khách hàng & Booster
            </Text>
          </View>

          {/* Login Card */}
          <View style={styles.card}>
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

            {/* Remember me */}
            <Pressable
              onPress={() => setRememberMe((prev) => !prev)}
              style={styles.rememberRow}
            >
              <View style={[styles.checkbox, rememberMe ? styles.checkboxChecked : null]}>
                {rememberMe ? <Check size={12} color="#09090B" strokeWidth={3} /> : null}
              </View>
              <Text style={styles.rememberText}>Duy trì đăng nhập trên thiết bị này (30 ngày)</Text>
            </Pressable>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Primary Login Button */}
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
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>Đăng nhập an toàn</Text>
                )}
              </LinearGradient>
            </Pressable>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>HOẶC</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google PKCE Sign-In */}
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
          </View>

          {/* Security Footer */}
          <View style={styles.securityNote}>
            <ShieldCheck size={15} color={Colors.emerald} />
            <Text style={styles.securityNoteText}>
              Phiên đăng nhập được mã hóa trong iOS Keychain / Android Keystore.
            </Text>
          </View>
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
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: Spacing.xxl,
  },
  logoFrame: {
    width: 68,
    height: 68,
    borderRadius: Radius.xl,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  logoImg: {
    width: 44,
    height: 44,
  },
  brandTitle: {
    fontSize: 28,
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
    fontSize: 14,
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
    fontSize: 14,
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
    color: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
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

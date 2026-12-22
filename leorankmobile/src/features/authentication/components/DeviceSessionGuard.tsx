import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Clock, Globe, ShieldAlert, Smartphone, X, XCircle } from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { Colors, Radius, Spacing } from '@/design-system';
import {
  onDeviceOtpNotification,
  showLocalDeviceOtpNotification,
} from '@/features/notifications/services/push-notifications.service';
import {
  connectLeoRankSocket,
  getLeoRankSocket,
  onLeoRankSocketConnect,
  onLeoRankSocketEvent,
} from '@/infrastructure/realtime/socket.client';
import { authService } from '../services/auth.service';
import { useAuthStore } from '../stores/auth.store';
import type { IncomingDeviceOtpRequest, SessionRevokedPayload } from '../types/auth.types';

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export function DeviceSessionGuard() {
  const authenticated = useAuthStore((s) => s.authenticated);
  const userId = useAuthStore((s) => s.user?.id);
  const logout = useAuthStore((s) => s.logout);

  const [otpRequest, setOtpRequest] = useState<IncomingDeviceOtpRequest | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [denying, setDenying] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const lastNotifiedKeyRef = useRef<string>('');
  const revokingRef = useRef(false);

  const presentOtpRequest = useCallback(
    (payload: IncomingDeviceOtpRequest, triggerLocalBanner: boolean) => {
      if (!payload?.challengeToken || !/^\d{6}$/.test(String(payload?.otp || ''))) return;
      const expMs = new Date(payload.expiresAt).getTime();
      if (Number.isFinite(expMs) && expMs <= Date.now()) return;

      const dedupeKey = `${payload.challengeToken}:${payload.otp}`;
      setNowMs(Date.now());
      setActionError(null);
      setDenying(false);
      setOtpRequest(payload);

      if (lastNotifiedKeyRef.current !== dedupeKey) {
        lastNotifiedKeyRef.current = dedupeKey;
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
        if (triggerLocalBanner) {
          void showLocalDeviceOtpNotification(payload);
        }
      }
    },
    []
  );

  const syncPendingOtp = useCallback(async () => {
    if (!useAuthStore.getState().authenticated) return;
    try {
      const pending = await authService.getPendingDeviceOtp();
      if (pending) {
        presentOtpRequest(pending, true);
      }
    } catch {
      // Ignore transient network errors; socket or next foreground check will retry
    }
  }, [presentOtpRequest]);

  // Đồng bộ sự kiện realtime Socket.IO, Push notification & AppState foreground recovery
  useEffect(() => {
    if (!authenticated) {
      revokingRef.current = false;
      return;
    }

    if (userId) {
      void connectLeoRankSocket(userId);
    }

    const offOtp = onLeoRankSocketEvent<IncomingDeviceOtpRequest>('device_login_otp', (payload) => {
      presentOtpRequest(payload, true);
    });

    const offDismissed = onLeoRankSocketEvent<{ challengeToken?: string }>(
      'device_login_otp_dismissed',
      (payload) => {
        setOtpRequest((prev) => {
          if (!prev) return null;
          if (payload?.challengeToken && prev.challengeToken !== payload.challengeToken) {
            return prev;
          }
          return null;
        });
      }
    );

    const offRevoked = onLeoRankSocketEvent<SessionRevokedPayload>('session_revoked', (payload) => {
      if (revokingRef.current) return;
      revokingRef.current = true;
      setOtpRequest(null);
      const notice =
        payload?.message ||
        (payload?.newDeviceLabel
          ? `Tài khoản vừa được đăng nhập trên ${payload.newDeviceLabel}. Phiên trên thiết bị này đã kết thúc.`
          : 'Tài khoản của bạn đã được đăng nhập trên một thiết bị khác.');
      void logout(notice);
    });

    const offConnect = onLeoRankSocketConnect(() => {
      void syncPendingOtp();
    });

    const offPushOtp = onDeviceOtpNotification((payload) => {
      presentOtpRequest(payload, false);
    });

    // Kéo lại OTP đang chờ khi vừa mở app hoặc quay lại foreground từ nền / khóa màn hình
    const initialSyncTimer = setTimeout(() => {
      void syncPendingOtp();
    }, 0);

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const uid = useAuthStore.getState().user?.id;
        if (uid) {
          void connectLeoRankSocket(uid);
        }
        void syncPendingOtp();
      }
    });

    // Dự phòng nhẹ mỗi 12 giây CHỈ khi socket chưa kết nối được (VD: mạng chặn WebSocket)
    const fallbackPoll = setInterval(() => {
      if (AppState.currentState !== 'active') return;
      if (getLeoRankSocket()?.connected) return;
      void syncPendingOtp();
    }, 12_000);

    return () => {
      offOtp();
      offDismissed();
      offRevoked();
      offConnect();
      offPushOtp();
      clearTimeout(initialSyncTimer);
      appStateSub.remove();
      clearInterval(fallbackPoll);
    };
  }, [authenticated, userId, logout, presentOtpRequest, syncPendingOtp]);

  // Đếm ngược thời hạn OTP mỗi giây khi modal đang hiển thị
  useEffect(() => {
    if (!otpRequest) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const expMs = new Date(otpRequest.expiresAt).getTime();
      if (Number.isFinite(expMs) && expMs <= now) {
        setOtpRequest(null);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [otpRequest]);

  const handleDeny = async () => {
    if (!otpRequest?.challengeToken || denying) return;
    setDenying(true);
    setActionError(null);
    try {
      await authService.denyDeviceOtp(otpRequest.challengeToken);
      setOtpRequest(null);
    } catch (err) {
      setActionError(toErrorMessage(err, 'Không thể từ chối yêu cầu đăng nhập.'));
    } finally {
      setDenying(false);
    }
  };

  if (!authenticated || !otpRequest) return null;

  const secondsLeft = Math.max(
    0,
    Math.ceil((new Date(otpRequest.expiresAt).getTime() - nowMs) / 1000)
  );
  const digits = otpRequest.otp.padEnd(6, ' ').slice(0, 6).split('');
  const requestedTime = formatTime(otpRequest.requestedAt);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!denying) setOtpRequest(null);
      }}
    >
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.accentBar} />

          <View style={styles.content}>
            {/* Header */}
            <View style={styles.headerRow}>
              <View style={styles.headerLeft}>
                <View style={styles.iconBadge}>
                  <ShieldAlert size={22} color={Colors.amber} />
                </View>
                <View style={styles.headerTextWrap}>
                  <Text style={styles.title}>Yêu cầu đăng nhập thiết bị mới</Text>
                  <Text style={styles.subtitle}>Chỉ nhập mã này nếu chính bạn đang đăng nhập</Text>
                </View>
              </View>
              <Pressable
                disabled={denying}
                onPress={() => setOtpRequest(null)}
                hitSlop={10}
                style={styles.closeBtn}
              >
                <X size={18} color={Colors.textSecondary} />
              </Pressable>
            </View>

            {/* Requesting device metadata */}
            <View style={styles.metaBox}>
              <View style={styles.metaRow}>
                <View style={styles.metaLabelWrap}>
                  <Smartphone size={14} color={Colors.cyan} />
                  <Text style={styles.metaLabel}>Thiết bị yêu cầu:</Text>
                </View>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {otpRequest.deviceLabel}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <View style={styles.metaLabelWrap}>
                  <Globe size={14} color={Colors.cyan} />
                  <Text style={styles.metaLabel}>Địa chỉ IP:</Text>
                </View>
                <Text style={styles.metaValueMono}>{otpRequest.ip}</Text>
              </View>
              {requestedTime ? (
                <View style={styles.metaRow}>
                  <View style={styles.metaLabelWrap}>
                    <Clock size={14} color={Colors.cyan} />
                    <Text style={styles.metaLabel}>Thời gian:</Text>
                  </View>
                  <Text style={styles.metaValue}>{requestedTime}</Text>
                </View>
              ) : null}
            </View>

            {/* 6-digit OTP Display */}
            <View style={styles.otpSection}>
              <View style={styles.otpHeaderRow}>
                <Text style={styles.otpLabel}>Mã OTP xác thực thiết bị mới</Text>
                <View style={styles.timerBadge}>
                  <Clock size={12} color={Colors.amber} />
                  <Text style={styles.timerText}>{formatCountdown(secondsLeft)}</Text>
                </View>
              </View>

              <View style={styles.digitsRow}>
                {digits.map((d, idx) => (
                  <View key={idx} style={styles.digitCell}>
                    <Text style={styles.digitText} selectable>
                      {d}
                    </Text>
                  </View>
                ))}
              </View>
            </View>

            <Text style={styles.warningNote}>
              Khi thiết bị mới nhập đúng mã này, phiên đăng nhập trên điện thoại sẽ tự động đăng xuất
              để bảo vệ tài khoản.
            </Text>

            {actionError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{actionError}</Text>
              </View>
            ) : null}

            {/* Dual Action Buttons */}
            <View style={styles.actionsRow}>
              <Pressable
                disabled={denying}
                onPress={() => void handleDeny()}
                style={({ pressed }) => [
                  styles.denyBtn,
                  denying ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                {denying ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <>
                    <XCircle size={16} color={Colors.white} />
                    <Text style={styles.denyBtnText}>Không phải tôi</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                disabled={denying}
                onPress={() => setOtpRequest(null)}
                style={({ pressed }) => [
                  styles.dismissBtn,
                  denying ? styles.disabled : null,
                  pressed ? styles.pressed : null,
                ]}
              >
                <Text style={styles.dismissBtnText}>Đã hiểu, đóng lại</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.84)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
  },
  accentBar: {
    height: 4,
    width: '100%',
    backgroundColor: Colors.cyan,
  },
  content: {
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: Radius.lg,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
    lineHeight: 21,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceElevated,
  },
  metaBox: {
    backgroundColor: Colors.bg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  metaLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  metaValueMono: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  otpSection: {
    gap: 10,
  },
  otpHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  otpLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  timerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
  },
  timerText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.amber,
    fontVariant: ['tabular-nums'],
  },
  digitsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  digitCell: {
    flex: 1,
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1.5,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.cyan,
    fontVariant: ['tabular-nums'],
  },
  warningNote: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 16,
  },
  errorBox: {
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  errorText: {
    fontSize: 12,
    color: '#FDA4AF',
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  denyBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: '#E11D48',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  denyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  dismissBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dismissBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.85,
  },
});

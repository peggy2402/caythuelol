import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';

import { registerSessionResetListener } from '@/core/auth/session-reset';
import { logger } from '@/core/logger/logger';
import { notificationService } from './notification.service';

export interface PushNavigationRouter {
  push: (href: `/order/${string}`) => void;
}

export const COACHING_ALARM_CHANNEL_ID = 'coaching-alarm';
export const DEFAULT_NOTIFICATION_CHANNEL_ID = 'default';

let currentPushToken: string | null = null;
let handlerConfigured = false;
let sessionResetBound = false;

export function configureForegroundNotifications(): void {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(DEFAULT_NOTIFICATION_CHANNEL_ID, {
    name: 'Thông báo chung',
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#06B6D4',
    sound: 'default',
  });

  await Notifications.setNotificationChannelAsync(COACHING_ALARM_CHANNEL_ID, {
    name: 'Báo thức Coaching 1-1',
    description: 'Chuông và rung mạnh nhắc giờ học Coaching 1-1 & phòng Voice Discord',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 500, 250, 500, 250, 500],
    enableVibrate: true,
    lightColor: '#06B6D4',
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    bypassDnd: true,
    sound: 'default',
  });
}

export async function unregisterCurrentPushTokenAsync(): Promise<void> {
  const tokenToRemove = currentPushToken;
  currentPushToken = null;
  if (!tokenToRemove) return;

  try {
    await notificationService.unregisterPushToken(tokenToRemove);
  } catch (err) {
    logger.warn('PUSH', 'Không thể gỡ Push Token khi đăng xuất', {
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  configureForegroundNotifications();

  if (!sessionResetBound) {
    sessionResetBound = true;
    registerSessionResetListener(() => {
      void unregisterCurrentPushTokenAsync();
    });
  }

  try {
    await ensureAndroidNotificationChannels();

    if (!Device.isDevice) {
      logger.info('PUSH', 'Bỏ qua đăng ký Push Token trên máy ảo (Simulator/Emulator)');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
        },
      });
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      logger.warn('PUSH', 'Người dùng chưa cấp quyền thông báo đẩy');
      return null;
    }

    const easProjectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas
        ?.projectId ?? Constants.easConfig?.projectId;

    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      easProjectId ? { projectId: easProjectId } : undefined
    );
    const token = tokenResponse.data;
    if (!token) return null;

    currentPushToken = token;
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';
    const deviceName = Device.modelName ?? Device.deviceName ?? undefined;

    await notificationService.registerPushToken({
      token,
      platform,
      deviceName,
    });

    logger.info('PUSH', 'Đã đăng ký Expo Push Token thành công', { platform, deviceName });
    return token;
  } catch (err) {
    logger.warn('PUSH', 'Đăng ký Expo Push Token thất bại', {
      error: err instanceof Error ? err.message : String(err),
    });
    return null;
  }
}

export function handleNotificationTapData(
  rawData: Record<string, unknown> | undefined,
  router: PushNavigationRouter
): void {
  if (!rawData) return;

  const discordVoiceUrl =
    typeof rawData.discordVoiceUrl === 'string' ? rawData.discordVoiceUrl.trim() : '';
  if (discordVoiceUrl.startsWith('https://') || discordVoiceUrl.startsWith('discord://')) {
    void Linking.openURL(discordVoiceUrl).catch((err) => {
      logger.warn('PUSH', 'Không thể mở link phòng Voice Discord', {
        error: err instanceof Error ? err.message : String(err),
      });
    });
    return;
  }

  const orderId = typeof rawData.orderId === 'string' ? rawData.orderId.trim() : '';
  if (orderId) {
    router.push(`/order/${orderId}`);
    return;
  }

  const link = typeof rawData.link === 'string' ? rawData.link.trim() : '';
  const match = link.match(/^\/orders\/([a-zA-Z0-9_-]+)/);
  if (match?.[1]) {
    router.push(`/order/${match[1]}`);
  }
}

export function subscribeNotificationResponses(router: PushNavigationRouter): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data as
      | Record<string, unknown>
      | undefined;
    handleNotificationTapData(data, router);
  });

  // Xử lý trường hợp app mở từ trạng thái tắt hẳn (cold start) bằng cách bấm vào thông báo
  void Notifications.getLastNotificationResponseAsync()
    .then((lastResponse) => {
      if (!lastResponse) return;
      const data = lastResponse.notification.request.content.data as
        | Record<string, unknown>
        | undefined;
      handleNotificationTapData(data, router);
    })
    .catch(() => {});

  return () => {
    subscription.remove();
  };
}

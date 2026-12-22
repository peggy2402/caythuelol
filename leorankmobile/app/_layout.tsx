import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import * as SplashScreen from 'expo-splash-screen';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from '@/core/query/query-client';
import { Colors } from '@/design-system';
import { DeviceSessionGuard, useAuthStore } from '@/features/authentication';
import {
  configureForegroundNotifications,
  RealtimeSyncBridge,
  registerForPushNotificationsAsync,
  subscribeNotificationResponses,
} from '@/features/notifications';
import {
  BrandedSplashScreen,
  resolveRouteGuardRedirect,
  useOnboardingStore,
} from '@/features/onboarding';
import { ErrorBoundary } from '@/shared/components/feedback/ErrorBoundary';

configureForegroundNotifications();
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const authHydrated = useAuthStore((s) => s.hydrated);
  const authenticated = useAuthStore((s) => s.authenticated);
  const hydrate = useAuthStore((s) => s.hydrate);

  const onboardingHydrated = useOnboardingStore((s) => s.hydrated);
  const hasCompletedOnboarding = useOnboardingStore((s) => s.hasCompletedOnboarding);
  const hydrateOnboarding = useOnboardingStore((s) => s.hydrateOnboarding);
  const completeOnboarding = useOnboardingStore((s) => s.completeOnboarding);

  const segments = useSegments();
  const router = useRouter();
  const [splashVisible, setSplashVisible] = useState(true);

  const startupHydrated = authHydrated && onboardingHydrated;
  const pendingRedirect = startupHydrated
    ? resolveRouteGuardRedirect({
        authenticated,
        hasCompletedOnboarding,
        firstSegment: segments[0],
        secondSegment: segments[1],
      })
    : null;

  useEffect(() => {
    void Promise.all([hydrate(), hydrateOnboarding()]);
  }, [hydrate, hydrateOnboarding]);

  // Nếu người dùng đã đăng nhập từ phiên bản trước -> đánh dấu đã qua onboarding
  // để sau này khi đăng xuất sẽ đi thẳng Splash -> Login thay vì Onboarding lại.
  useEffect(() => {
    if (startupHydrated && authenticated && !hasCompletedOnboarding) {
      void completeOnboarding();
    }
  }, [startupHydrated, authenticated, hasCompletedOnboarding, completeOnboarding]);

  // Điều hướng chuẩn theo 3 kịch bản ngay khi hydrate xong (dưới lớp nền Splash mượt mà)
  useEffect(() => {
    if (pendingRedirect) {
      router.replace(pendingRedirect);
    }
  }, [pendingRedirect, router]);

  useEffect(() => {
    if (!startupHydrated || !authenticated) return;
    void registerForPushNotificationsAsync();
    return subscribeNotificationResponses(router);
  }, [startupHydrated, authenticated, router]);

  const handleSplashFirstLayout = useCallback(() => {
    void SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleSplashFinish = useCallback(() => {
    setSplashVisible(false);
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <StatusBar style="light" />
            <View style={styles.root}>
              {startupHydrated ? (
                <Stack
                  screenOptions={{
                    headerShown: false,
                    contentStyle: { backgroundColor: Colors.bg },
                    animation: 'slide_from_right',
                  }}
                >
                  <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
                  <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                  <Stack.Screen name="order/[id]" options={{ headerShown: false }} />
                  <Stack.Screen name="book" options={{ headerShown: false }} />
                  <Stack.Screen name="boosters" options={{ headerShown: false }} />
                  <Stack.Screen name="booster/studio" options={{ headerShown: false }} />
                  <Stack.Screen name="admin" options={{ headerShown: false }} />
                </Stack>
              ) : (
                <View style={styles.root} />
              )}

              {splashVisible ? (
                <BrandedSplashScreen
                  readyToExit={startupHydrated && pendingRedirect === null}
                  onFirstLayout={handleSplashFirstLayout}
                  onFinish={handleSplashFinish}
                />
              ) : null}
            </View>
            <DeviceSessionGuard />
            <RealtimeSyncBridge />
          </ErrorBoundary>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
});


import React, { useCallback, useEffect, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from '@/core/query/query-client';
import {
  BE_VIETNAM_PRO_FONTS,
  BE_VIETNAM_PRO_WEB_STACK,
  Colors,
  installGlobalBeVietnamProTypography,
} from '@/design-system';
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
installGlobalBeVietnamProTypography();
void SplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const fontId = 'leorank-mobile-google-fonts';
  let link = document.getElementById(fontId) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.id = fontId;
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  link.href =
    'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@300;400;500;600;700;800;900&display=swap';

  const styleId = 'leorank-mobile-web-polish';
  let style = document.getElementById(styleId) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = styleId;
    document.head.appendChild(style);
  }
  style.textContent = `
      html, body, #root {
        background-color: #09090B;
        color-scheme: dark;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        font-family: ${BE_VIETNAM_PRO_WEB_STACK} !important;
      }
      [dir="auto"], input, textarea, select, button {
        font-family: ${BE_VIETNAM_PRO_WEB_STACK} !important;
      }
      * {
        scrollbar-width: thin;
        scrollbar-color: rgba(255, 255, 255, 0.16) transparent;
      }
      *::-webkit-scrollbar {
        width: 5px;
        height: 5px;
      }
      *::-webkit-scrollbar-track {
        background: transparent;
      }
      *::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.16);
        border-radius: 999px;
      }
      *::-webkit-scrollbar-thumb:hover {
        background: rgba(34, 211, 238, 0.45);
      }
      input, textarea, select {
        outline: 0 none !important;
        outline-style: none !important;
        outline-width: 0 !important;
        box-shadow: none !important;
      }
      input:focus, textarea:focus, select:focus,
      input:focus-visible, textarea:focus-visible, select:focus-visible {
        outline: 0 none !important;
        outline-style: none !important;
        outline-width: 0 !important;
        box-shadow: none !important;
      }
      input::-ms-reveal, input::-ms-clear {
        display: none !important;
      }
      input:-webkit-autofill,
      input:-webkit-autofill:hover,
      input:-webkit-autofill:focus,
      input:-webkit-autofill:active {
        -webkit-text-fill-color: #FFFFFF !important;
        caret-color: #92EEFF !important;
        transition: background-color 99999s ease-in-out 0s !important;
      }
    `;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(BE_VIETNAM_PRO_FONTS);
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

  const fontsReady = Platform.OS === 'web' || fontsLoaded || Boolean(fontError);
  const startupHydrated = authHydrated && onboardingHydrated && fontsReady;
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


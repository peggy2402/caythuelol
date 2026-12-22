import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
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
import { ErrorBoundary } from '@/shared/components/feedback/ErrorBoundary';

configureForegroundNotifications();

export default function RootLayout() {
  const hydrated = useAuthStore((s) => s.hydrated);
  const authenticated = useAuthStore((s) => s.authenticated);
  const hydrate = useAuthStore((s) => s.hydrate);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (!hydrated) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!authenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (authenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [hydrated, authenticated, segments, router]);

  useEffect(() => {
    if (!hydrated || !authenticated) return;
    void registerForPushNotificationsAsync();
    return subscribeNotificationResponses(router);
  }, [hydrated, authenticated, router]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ErrorBoundary>
            <StatusBar style="light" />
            {!hydrated ? (
              <View style={styles.splashLoader}>
                <ActivityIndicator size="large" color={Colors.cyan} />
              </View>
            ) : (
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
            )}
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
  splashLoader: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

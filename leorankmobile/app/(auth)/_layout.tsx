import React from 'react';
import { Stack } from 'expo-router';

import { Colors } from '@/design-system';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.bg },
        animation: 'fade',
      }}
    >
      <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
      <Stack.Screen
        name="login"
        options={{ gestureEnabled: false, animation: 'slide_from_right' }}
      />
      <Stack.Screen
        name="register"
        options={{ animation: 'slide_from_right' }}
      />
    </Stack>
  );
}


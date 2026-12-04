import type { PlatformCapabilities } from './platform.types';

/**
 * Fallback platform adapter for TypeScript resolution & non-native environments.
 * Metro automatically resolves platform.ios.ts on iOS and platform.android.ts on Android.
 */
export const platformCapabilities: PlatformCapabilities = {
  os: 'web',
  secureStorageLabel: 'Keychain / Keystore',
  keyboardBehavior: undefined,
  keyboardVerticalOffset: 0,
  cardShadow: {},
  triggerLightHaptic: () => undefined,
};

import * as Haptics from 'expo-haptics';

import type { PlatformCapabilities } from './platform.types';

export const platformCapabilities: PlatformCapabilities = {
  os: 'ios',
  secureStorageLabel: 'iOS Keychain',
  keyboardBehavior: 'padding',
  keyboardVerticalOffset: 0,
  cardShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  triggerLightHaptic: () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
  },
};

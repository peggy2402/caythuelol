import * as Haptics from 'expo-haptics';

import type { PlatformCapabilities } from './platform.types';

export const platformCapabilities: PlatformCapabilities = {
  os: 'android',
  secureStorageLabel: 'Android Keystore',
  keyboardBehavior: undefined,
  keyboardVerticalOffset: 0,
  cardShadow: {
    elevation: 4,
  },
  triggerLightHaptic: () => {
    void Haptics.selectionAsync().catch(() => undefined);
  },
};

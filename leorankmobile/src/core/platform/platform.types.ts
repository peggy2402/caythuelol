import type { KeyboardAvoidingViewProps, ViewStyle } from 'react-native';

export interface PlatformCapabilities {
  readonly os: 'ios' | 'android' | 'web';
  readonly secureStorageLabel: string;
  readonly keyboardBehavior: KeyboardAvoidingViewProps['behavior'];
  readonly keyboardVerticalOffset: number;
  readonly cardShadow: ViewStyle;
  readonly triggerLightHaptic: () => void;
}

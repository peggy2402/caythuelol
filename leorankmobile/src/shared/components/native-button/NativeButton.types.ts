import type React from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

export type NativeButtonVariant = 'primary' | 'danger' | 'ghost';

export interface NativeButtonProps {
  label: string;
  onPress: () => void;
  variant?: NativeButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

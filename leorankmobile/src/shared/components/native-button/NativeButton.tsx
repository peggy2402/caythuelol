import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import type { NativeButtonProps } from './NativeButton.types';

/**
 * Fallback implementation for web & TypeScript resolution.
 * Metro picks NativeButton.ios.tsx on iOS and NativeButton.android.tsx on Android.
 */
export function NativeButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  leftIcon,
  style,
  textStyle,
}: NativeButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <AnimatedPressable
      disabled={isDisabled}
      onPress={onPress}
      haptic
      style={[
        styles.base,
        variant === 'danger' ? styles.danger : variant === 'ghost' ? styles.ghost : styles.primary,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'danger' ? Colors.rose : Colors.white} />
      ) : (
        <>
          {leftIcon ?? null}
          <Text
            style={[
              styles.label,
              variant === 'danger'
                ? styles.dangerText
                : variant === 'ghost'
                  ? styles.ghostText
                  : styles.primaryText,
              textStyle,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  primary: {
    backgroundColor: Colors.blue,
  },
  danger: {
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
  },
  ghost: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  label: {
    fontSize: 14,
    fontWeight: '800',
  },
  primaryText: {
    color: Colors.white,
  },
  dangerText: {
    color: Colors.rose,
  },
  ghostText: {
    color: Colors.textSecondary,
  },
});

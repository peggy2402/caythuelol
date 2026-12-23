import React from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { AnimatedPressable } from '@/shared/components/ui/AnimatedPressable';
import type { NativeButtonProps } from './NativeButton.types';

/**
 * Android implementation: clipped container with native Material ripple feedback.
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
  const rippleColor =
    variant === 'danger' ? 'rgba(244, 63, 94, 0.25)' : 'rgba(255, 255, 255, 0.22)';

  return (
    <AnimatedPressable
      disabled={isDisabled}
      onPress={onPress}
      android_ripple={{ color: rippleColor }}
      haptic
      style={[
        styles.wrapper,
        styles.pressable,
        variant === 'danger' ? styles.danger : variant === 'ghost' ? styles.ghost : styles.primary,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'danger' ? Colors.rose : Colors.white}
        />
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
  wrapper: {
    height: 48,
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  pressable: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
  },
  primary: {
    backgroundColor: Colors.blue,
    elevation: 2,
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
  disabled: {
    opacity: 0.55,
  },
});

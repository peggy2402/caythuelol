import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import type { NativeButtonProps } from './NativeButton.types';

/**
 * iOS implementation: tactile light haptic feedback + opacity press state.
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

  const handlePress = () => {
    platformCapabilities.triggerLightHaptic();
    onPress();
  };

  return (
    <Pressable
      disabled={isDisabled}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.base,
        variant === 'danger'
          ? styles.danger
          : variant === 'ghost'
            ? styles.ghost
            : styles.primary,
        isDisabled ? styles.disabled : null,
        pressed ? styles.pressed : null,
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
    </Pressable>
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
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.78,
  },
});

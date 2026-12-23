import React, { useCallback, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const AnimatedBasePressable = Animated.createAnimatedComponent(Pressable);

export interface AnimatedPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Hệ số thu nhỏ khi nhấn (mặc định 0.96 cho nút, 0.985 cho thẻ lớn) */
  scaleTo?: number;
  /** Bật rung nhẹ trên iOS/Android khi chạm */
  haptic?: boolean;
  children?: React.ReactNode;
}

/**
 * Nút / thẻ một node duy nhất có phản hồi đàn hồi vật lý (Spring Scale + Opacity + Haptic nhẹ).
 * Giữ nguyên 100% layout props (`flex: 1`, `position: 'absolute'`, `flexDirection: 'row'`, ...).
 */
export function AnimatedPressable({
  style,
  scaleTo = 0.96,
  haptic = false,
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  children,
  ...rest
}: AnimatedPressableProps) {
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [opacityAnim] = useState(() => new Animated.Value(1));

  const handlePressIn = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPressIn']>>[0]) => {
      if (!disabled) {
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: scaleTo,
            speed: 44,
            bounciness: 4,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(opacityAnim, {
            toValue: 0.88,
            duration: 85,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]).start();
      }
      onPressIn?.(e);
    },
    [disabled, onPressIn, opacityAnim, scaleAnim, scaleTo]
  );

  const handlePressOut = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPressOut']>>[0]) => {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          speed: 32,
          bounciness: 6,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 140,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
      onPressOut?.(e);
    },
    [onPressOut, opacityAnim, scaleAnim]
  );

  const handlePress = useCallback(
    (e: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
      if (!disabled && haptic && Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
      onPress?.(e);
    },
    [disabled, haptic, onPress]
  );

  return (
    <AnimatedBasePressable
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[
        style,
        {
          opacity: disabled ? 0.52 : opacityAnim,
          transform: [{ scale: scaleAnim }],
        },
      ]}
      {...rest}
    >
      {children}
    </AnimatedBasePressable>
  );
}

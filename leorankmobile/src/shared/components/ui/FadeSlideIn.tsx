import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const SILKY_EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

export interface FadeSlideInProps {
  delay?: number;
  offsetY?: number;
  offsetX?: number;
  scaleFrom?: number;
  duration?: number;
  /** Khi đổi sang true sẽ chạy lại hiệu ứng vào mượt mà (dùng cho slide onboarding / tab) */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Hiệu ứng xuất hiện mượt mà chuẩn 60–120fps (Fade + Slide X/Y + subtle Scale)
 * với đường cong giảm tốc mượt (exponential ease-out) cho chữ, thẻ và panel toàn app.
 */
export function FadeSlideIn({
  delay = 0,
  offsetY = 16,
  offsetX = 0,
  scaleFrom = 0.985,
  duration = 420,
  active = true,
  style,
  children,
}: FadeSlideInProps) {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) {
      anim.setValue(0);
      return;
    }
    anim.setValue(0);
    const run = Animated.timing(anim, {
      toValue: 1,
      duration,
      delay,
      easing: SILKY_EASE_OUT,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    run.start();
    return () => run.stop();
  }, [active, anim, delay, duration]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [offsetY, 0],
  });
  const translateX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [offsetX, 0],
  });
  const scale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [scaleFrom, 1],
  });

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [{ translateY }, { translateX }, { scale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

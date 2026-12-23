import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface FadeSlideInProps {
  delay?: number;
  offsetY?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Hiệu ứng xuất hiện nhẹ nhàng (Fade + Slide Up) khi chuyển tab hoặc mở khung nội dung mới.
 */
export function FadeSlideIn({
  delay = 0,
  offsetY = 10,
  duration = 230,
  style,
  children,
}: FadeSlideInProps) {
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    anim.setValue(0);
    const run = Animated.timing(anim, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    run.start();
    return () => run.stop();
  }, [anim, delay, duration]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [
            {
              translateY: anim.interpolate({
                inputRange: [0, 1],
                outputRange: [offsetY, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

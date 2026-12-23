import React, { memo, useEffect, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface PulseDotProps {
  color: string;
  size?: number;
  active?: boolean;
}

/**
 * Chấm trạng thái nhấp nháy tỏa sóng radar (tương đương `animate-ping` của Web LeoRank).
 * Chạy hoàn toàn bằng GPU `transform` + `opacity` (60–120fps trên iOS/Android & mượt trên Web).
 */
export const PulseDot = memo(function PulseDot({
  color,
  size = 7,
  active = true,
}: PulseDotProps) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!active) {
      progress.stopAnimation();
      progress.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 1350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.delay(250),
      ])
    );

    loop.start();
    return () => {
      loop.stop();
    };
  }, [active, progress]);

  const ringScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.5],
  });

  const ringOpacity = progress.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0.85, 0.55, 0],
  });

  const boxSize = Math.ceil(size * 2.2);

  return (
    <View style={[styles.wrap, { width: boxSize, height: boxSize }]}>
      {active ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      ) : null}
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
  },
});

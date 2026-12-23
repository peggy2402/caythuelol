import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { platformCapabilities } from '@/core/platform';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export interface AnimatedPanelProps {
  visible: boolean;
  /** 'dialog' = zoom-in spring giữa màn hình; 'sheet' = trượt mượt từ cạnh dưới lên */
  variant?: 'dialog' | 'sheet';
  /** Khóa đóng bằng ESC / chạm nền khi đang gửi API */
  locked?: boolean;
  onClose: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Khung Modal / Sheet chuẩn có hiệu ứng mở/đóng mượt (Backdrop Fade + Spring Zoom/Slide)
 * và tự động hỗ trợ phím ESC trên Web (macOS/Windows).
 */
export function AnimatedPanel({
  visible,
  variant = 'dialog',
  locked = false,
  onClose,
  contentStyle,
  children,
}: AnimatedPanelProps) {
  const [mounted, setMounted] = useState(visible);
  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [contentAnim] = useState(() => new Animated.Value(0));

  if (visible && !mounted) {
    setMounted(true);
  }

  useEffect(() => {
    if (visible) {
      backdropOpacity.setValue(0);
      contentAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 210,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(contentAnim, {
          toValue: 1,
          speed: variant === 'sheet' ? 22 : 26,
          bounciness: variant === 'sheet' ? 3 : 6,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
      return;
    }

    if (!mounted) return;
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.timing(contentAnim, {
        toValue: 0,
        duration: 160,
        easing: Easing.in(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setMounted(false);
      }
    });
  }, [visible, mounted, variant, backdropOpacity, contentAnim]);

  // Hỗ trợ đóng nhanh bằng phím ESC trên trình duyệt Web / Desktop
  useEffect(() => {
    if (!mounted || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !locked) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mounted, locked, onClose]);

  if (!mounted) return null;

  const isSheet = variant === 'sheet';
  const animatedContentStyle = isSheet
    ? {
        opacity: contentAnim.interpolate({
          inputRange: [0, 0.35, 1],
          outputRange: [0, 1, 1],
        }),
        transform: [
          {
            translateY: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [56, 0],
            }),
          },
        ],
      }
    : {
        opacity: contentAnim,
        transform: [
          {
            scale: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.92, 1],
            }),
          },
          {
            translateY: contentAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [14, 0],
            }),
          },
        ],
      };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => {
        if (!locked) onClose();
      }}
    >
      <KeyboardAvoidingView
        style={[styles.container, isSheet ? styles.containerSheet : styles.containerDialog]}
        behavior={platformCapabilities.keyboardBehavior}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.backdrop,
            { opacity: backdropOpacity },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => {
              if (!locked) onClose();
            }}
          />
        </Animated.View>

        <Animated.View style={[contentStyle, animatedContentStyle]}>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerDialog: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  containerSheet: {
    justifyContent: 'flex-end',
  },
  backdrop: {
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
  },
});

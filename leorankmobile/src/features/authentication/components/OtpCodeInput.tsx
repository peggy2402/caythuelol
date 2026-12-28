import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
} from 'react-native';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const NEON_CYAN = '#92EEFF';
const FONT_GAMING = Platform.select({
  ios: 'ChakraPetch_700Bold',
  android: 'ChakraPetch_700Bold',
  default: 'ChakraPetch_700Bold',
});

const WEB_INPUT_NO_OUTLINE: TextStyle | undefined =
  Platform.OS === 'web'
    ? ({
        outlineStyle: 'none',
        outlineWidth: 0,
        outlineColor: 'transparent',
      } as unknown as TextStyle)
    : undefined;

interface OtpCodeInputProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
}

const SLOTS = [0, 1, 2, 3, 4, 5] as const;

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  autoFocus = true,
}: OtpCodeInputProps) {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const [caretOpacity] = useState(() => new Animated.Value(1));
  const clean = value.replace(/\D/g, '').slice(0, 6);

  useEffect(() => {
    if (!focused || disabled || clean.length >= 6) {
      caretOpacity.setValue(0);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(caretOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(caretOpacity, {
          toValue: 0.15,
          duration: 460,
          easing: Easing.in(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [focused, disabled, clean.length, caretOpacity]);

  const handlePress = () => {
    if (disabled) return;
    inputRef.current?.focus();
  };

  return (
    <Pressable onPress={handlePress} style={styles.container} accessibilityRole="none">
      <View style={styles.slotsRow} pointerEvents="none">
        {SLOTS.map((index) => {
          const digit = clean[index] ?? '';
          const isActive =
            focused && (index === clean.length || (clean.length === 6 && index === 5));
          const isFilled = digit.length > 0;
          const showCaret = isActive && !isFilled && !disabled;

          return (
            <View
              key={index}
              style={[
                styles.slot,
                isFilled ? styles.slotFilled : null,
                isActive ? styles.slotActive : null,
                disabled ? styles.slotDisabled : null,
              ]}
            >
              {isFilled ? (
                <Text style={styles.digitText} maxFontSizeMultiplier={1.1}>
                  {digit}
                </Text>
              ) : showCaret ? (
                <Animated.View style={[styles.caretBar, { opacity: caretOpacity }]} />
              ) : (
                <View style={styles.emptyDot} />
              )}
            </View>
          );
        })}
      </View>

      <TextInput
        ref={inputRef}
        value={clean}
        onChangeText={(text) => {
          const next = text.replace(/\D/g, '').slice(0, 6);
          onChange(next);
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        autoFocus={autoFocus}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        maxLength={6}
        caretHidden
        accessibilityLabel="Nhập mã OTP 6 chữ số"
        style={[styles.hiddenInput, WEB_INPUT_NO_OUTLINE]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    width: '100%',
  },
  slotsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  slot: {
    flex: 1,
    height: 56,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.055)',
    borderWidth: 1.5,
    borderColor: 'rgba(148, 163, 200, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFilled: {
    borderColor: 'rgba(146, 238, 255, 0.48)',
    backgroundColor: 'rgba(146, 238, 255, 0.09)',
  },
  slotActive: {
    borderColor: NEON_CYAN,
    borderWidth: 1.75,
    backgroundColor: 'rgba(146, 238, 255, 0.14)',
    shadowColor: NEON_CYAN,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
    elevation: 4,
  },
  slotDisabled: {
    opacity: 0.55,
  },
  digitText: {
    fontFamily: FONT_GAMING,
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(146, 238, 255, 0.42)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
  },
  caretBar: {
    width: 2.2,
    height: 22,
    borderRadius: 2,
    backgroundColor: NEON_CYAN,
  },
  emptyDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(148, 163, 200, 0.24)',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.01,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: 16,
  },
});

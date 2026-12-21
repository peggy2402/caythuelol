import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, Radius } from '@/design-system';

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
  const clean = value.replace(/\D/g, '').slice(0, 6);

  const handlePress = () => {
    if (disabled) return;
    inputRef.current?.focus();
  };

  return (
    <Pressable onPress={handlePress} style={styles.container} accessibilityRole="none">
      <View style={styles.slotsRow} pointerEvents="none">
        {SLOTS.map((index) => {
          const digit = clean[index] ?? '';
          const isActive = focused && (index === clean.length || (clean.length === 6 && index === 5));
          const isFilled = digit.length > 0;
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
              <Text style={styles.digitText}>{digit}</Text>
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
        style={styles.hiddenInput}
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
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotFilled: {
    borderColor: Colors.cyanBorder,
    backgroundColor: Colors.surfaceElevated,
  },
  slotActive: {
    borderColor: Colors.cyan,
    backgroundColor: Colors.cyanBg,
  },
  slotDisabled: {
    opacity: 0.55,
  },
  digitText: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.01,
    color: 'transparent',
    fontSize: 16,
  },
});

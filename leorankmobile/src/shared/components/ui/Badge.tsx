import React from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { Colors, Radius } from '@/design-system';
import type { SemanticTone } from '@/shared/types/common.types';

interface BadgeProps {
  label: string;
  tone?: SemanticTone;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

const TONE_STYLES: Record<SemanticTone, { text: string; bg: string; border: string }> = {
  cyan: { text: Colors.cyan, bg: Colors.cyanBg, border: Colors.cyanBorder },
  emerald: { text: Colors.emerald, bg: Colors.emeraldBg, border: Colors.emeraldBorder },
  amber: { text: Colors.amber, bg: Colors.amberBg, border: Colors.amberBorder },
  rose: { text: Colors.rose, bg: Colors.roseBg, border: Colors.roseBorder },
  purple: { text: Colors.purple, bg: Colors.purpleBg, border: Colors.purpleBorder },
  blue: { text: Colors.blue, bg: Colors.blueBg, border: Colors.blueBorder },
  zinc: { text: Colors.textSecondary, bg: 'rgba(255,255,255,0.06)', border: Colors.border },
};

export function Badge({ label, tone = 'zinc', icon, style }: BadgeProps) {
  const palette = TONE_STYLES[tone];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      {icon ?? null}
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
  },
});

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/design-system';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  boxed?: boolean;
}

export function EmptyState({ icon, title, description, boxed = false }: EmptyStateProps) {
  return (
    <View style={[styles.container, boxed ? styles.boxed : styles.unboxed]}>
      {icon}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.desc}>{description}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  boxed: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.xxl,
  },
  unboxed: {
    paddingVertical: 56,
    paddingHorizontal: Spacing.xl,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  desc: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});

import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { AnimatedPanel } from './AnimatedPanel';
import { AnimatedPressable } from './AnimatedPressable';

export interface ConfirmModalProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({
  visible,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Hủy',
  tone = 'primary',
  loading = false,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const iconConfig =
    tone === 'danger'
      ? { color: Colors.rose, bg: Colors.roseBg, border: Colors.roseBorder }
      : tone === 'warning'
        ? { color: Colors.amber, bg: Colors.amberBg, border: Colors.amberBorder }
        : { color: Colors.cyan, bg: Colors.cyanBg, border: Colors.cyanBorder };

  const confirmBg =
    tone === 'danger' ? Colors.rose : tone === 'warning' ? Colors.amber : Colors.blue;

  return (
    <AnimatedPanel
      visible={visible}
      variant="dialog"
      locked={loading}
      onClose={onClose}
      contentStyle={styles.card}
    >
      <View
        style={[
          styles.iconBadge,
          { backgroundColor: iconConfig.bg, borderColor: iconConfig.border },
        ]}
      >
        {tone === 'danger' ? (
          <ShieldAlert size={24} color={iconConfig.color} />
        ) : tone === 'warning' ? (
          <AlertTriangle size={24} color={iconConfig.color} />
        ) : (
          <CheckCircle2 size={24} color={iconConfig.color} />
        )}
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>

      <View style={styles.actions}>
        <AnimatedPressable
          disabled={loading}
          onPress={onClose}
          haptic
          style={[styles.button, styles.cancelButton]}
        >
          <Text style={styles.cancelText}>{cancelLabel}</Text>
        </AnimatedPressable>

        <AnimatedPressable
          disabled={loading}
          onPress={onConfirm}
          haptic
          style={[styles.button, { backgroundColor: confirmBg }]}
        >
          {loading ? (
            <ActivityIndicator size="small" color={Colors.white} />
          ) : (
            <Text style={styles.confirmText}>{confirmLabel}</Text>
          )}
        </AnimatedPressable>
      </View>
    </AnimatedPanel>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: Spacing.xl,
    alignItems: 'center',
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.md,
    width: '100%',
  },
  button: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.white,
  },
});

import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { formatDateVi, formatVnd } from '@/shared/utils/formatters';
import type { WalletTransactionItem } from '../types/wallet.types';

interface TransactionRowProps {
  tx: WalletTransactionItem;
  showTopBorder: boolean;
}

export const TransactionRow = memo(function TransactionRow({
  tx,
  showTopBorder,
}: TransactionRowProps) {
  const isCredit =
    tx.type.includes('DEPOSIT') ||
    tx.type.includes('REFUND') ||
    tx.type.includes('EARNING') ||
    tx.amount > 0;

  return (
    <View style={[styles.txRow, showTopBorder ? styles.txRowBorder : null]}>
      <View style={[styles.txIcon, isCredit ? styles.txIconIn : styles.txIconOut]}>
        {isCredit ? (
          <ArrowDownLeft size={15} color={Colors.emerald} />
        ) : (
          <ArrowUpRight size={15} color={Colors.rose} />
        )}
      </View>
      <View style={styles.txBody}>
        <Text style={styles.txDesc} numberOfLines={1}>
          {tx.description}
        </Text>
        <Text style={styles.txDate}>{formatDateVi(tx.createdAt)}</Text>
      </View>
      <Text style={[styles.txAmount, isCredit ? styles.txAmountIn : styles.txAmountOut]}>
        {isCredit ? '+' : ''}
        {formatVnd(tx.amount)}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  txRowBorder: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  txIcon: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconIn: {
    backgroundColor: Colors.emeraldBg,
  },
  txIconOut: {
    backgroundColor: Colors.roseBg,
  },
  txBody: {
    flex: 1,
  },
  txDesc: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  txDate: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  txAmountIn: {
    color: Colors.emerald,
  },
  txAmountOut: {
    color: Colors.rose,
  },
});

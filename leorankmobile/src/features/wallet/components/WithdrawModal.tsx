import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ArrowUpRight, Landmark, X } from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { formatVnd } from '@/shared/utils/formatters';
import { walletService } from '../services/wallet.service';
import type { UserBankInfo } from '../types/wallet.types';

export interface WithdrawModalProps {
  visible: boolean;
  availableBalance: number;
  initialBankInfo: UserBankInfo | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function WithdrawModal({
  visible,
  availableBalance,
  initialBankInfo,
  onClose,
  onSuccess,
}: WithdrawModalProps) {
  const [amountText, setAmountText] = useState('');
  const [bankName, setBankName] = useState(initialBankInfo?.bankName || '');
  const [accountNumber, setAccountNumber] = useState(initialBankInfo?.accountNumber || '');
  const [accountHolder, setAccountHolder] = useState(initialBankInfo?.accountHolder || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    const amount = parseInt(amountText.replace(/\D/g, ''), 10);
    if (!amount || amount < 50000) {
      setError('Số tiền rút tối thiểu là 50.000 đ.');
      return;
    }
    if (amount > availableBalance) {
      setError(`Số dư khả dụng hiện tại chỉ còn ${formatVnd(availableBalance)}.`);
      return;
    }
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      setError('Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Tên chủ tài khoản.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const bankPayload: UserBankInfo = {
        bankName: bankName.trim(),
        accountNumber: accountNumber.trim(),
        accountHolder: accountHolder.trim().toUpperCase(),
      };
      void walletService.saveUserBankInfo(bankPayload).catch(() => {});
      const res = await walletService.requestWithdrawal(amount, bankPayload);
      setAmountText('');
      onSuccess(res.message);
      onClose();
    } catch (err) {
      setError(toErrorMessage(err, 'Không thể gửi yêu cầu rút tiền.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onClose();
      }}
    >
      <KeyboardAvoidingView style={styles.backdrop} behavior={platformCapabilities.keyboardBehavior}>
        <Pressable
          style={styles.overlay}
          onPress={() => {
            if (!loading) onClose();
          }}
        />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Landmark size={18} color={Colors.amber} />
              <Text style={styles.title}>Rút tiền về ngân hàng</Text>
            </View>
            <Pressable
              disabled={loading}
              onPress={onClose}
              hitSlop={10}
              style={styles.closeBtn}
            >
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            <View style={styles.balanceStrip}>
              <Text style={styles.balanceLabel}>Số dư khả dụng</Text>
              <Text style={styles.balanceVal}>{formatVnd(availableBalance)}</Text>
            </View>

            <Text style={styles.label}>Số tiền muốn rút (tối thiểu 50.000 đ)</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="number-pad"
              placeholder="VD: 200000"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Tên ngân hàng *</Text>
            <TextInput
              value={bankName}
              onChangeText={setBankName}
              placeholder="VD: MB Bank, Vietcombank, Techcombank..."
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Số tài khoản *</Text>
            <TextInput
              value={accountNumber}
              onChangeText={setAccountNumber}
              keyboardType="number-pad"
              placeholder="Nhập số tài khoản nhận tiền"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.label}>Tên chủ tài khoản (không dấu) *</Text>
            <TextInput
              value={accountHolder}
              onChangeText={setAccountHolder}
              autoCapitalize="characters"
              placeholder="NGUYEN VAN A"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            <Text style={styles.feeNote}>
              Phí giao dịch rút tiền chuẩn hệ thống (5.000 đ) sẽ được tự động khấu trừ khi chuyển khoản.
            </Text>

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              disabled={loading}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [styles.submitBtn, pressed ? styles.pressed : null]}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <>
                  <ArrowUpRight size={16} color={Colors.white} />
                  <Text style={styles.submitText}>Gửi yêu cầu rút tiền</Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.82)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  balanceStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  balanceLabel: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  balanceVal: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.emerald,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  feeNote: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rose,
  },
  submitBtn: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.amber,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
  },
  submitText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

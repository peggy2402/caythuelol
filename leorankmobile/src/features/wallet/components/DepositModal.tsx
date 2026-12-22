import React, { useEffect, useRef, useState } from 'react';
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
import { Image } from 'expo-image';
import {
  CheckCircle2,
  QrCode,
  RefreshCw,
  X,
  XCircle,
} from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { formatVnd } from '@/shared/utils/formatters';
import { buildSepayQrUrl } from '../services/wallet.mapper';
import { walletService } from '../services/wallet.service';
import type { AdminBankInfo, DepositOrderResult } from '../types/wallet.types';

const PRESET_AMOUNTS = [50000, 100000, 200000, 500000, 1000000];

export interface DepositModalProps {
  visible: boolean;
  username: string;
  currentBalance: number;
  bankInfo: AdminBankInfo | null;
  onClose: () => void;
  onSuccess: (newBalance: number) => void;
}

export function DepositModal({
  visible,
  username,
  currentBalance,
  bankInfo,
  onClose,
  onSuccess,
}: DepositModalProps) {
  const [amountText, setAmountText] = useState('100000');
  const [depositOrder, setDepositOrder] = useState<DepositOrderResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const baseBalanceRef = useRef(currentBalance);

  useEffect(() => {
    if (!visible) return;
    baseBalanceRef.current = currentBalance;
  }, [visible, currentBalance]);

  // Auto-sync SePay every 5 seconds while QR code is open
  useEffect(() => {
    if (!visible || !depositOrder || successMsg) return;
    let active = true;
    const interval = setInterval(() => {
      void walletService
        .syncSepay()
        .then((summary) => {
          if (!active) return;
          if (summary.balance > baseBalanceRef.current) {
            setSuccessMsg(`Nạp thành công! Số dư mới: ${formatVnd(summary.balance)}`);
            onSuccess(summary.balance);
          }
        })
        .catch(() => {});
    }, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [visible, depositOrder, successMsg, onSuccess]);

  const handleResetAndClose = () => {
    setDepositOrder(null);
    setError(null);
    setSuccessMsg(null);
    onClose();
  };

  const handleGenerateQr = async () => {
    const amount = parseInt(amountText.replace(/\D/g, ''), 10);
    if (!amount || amount < 10000) {
      setError('Số tiền nạp tối thiểu là 10.000 đ.');
      return;
    }
    if (!bankInfo?.accountNo) {
      setError('Hệ thống chưa cấu hình tài khoản ngân hàng nhận tiền. Vui lòng thử lại sau.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const created = await walletService.createDeposit(amount);
      const cleanUser = username.toUpperCase().replace(/[^A-Z0-9]/g, '');
      setDepositOrder({
        ...created,
        transferContent: created.transferContent || `ZT${cleanUser}`,
      });
    } catch (err) {
      setError(toErrorMessage(err, 'Không thể tạo lệnh nạp tiền.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    setError(null);
    try {
      const summary = await walletService.syncSepay();
      if (summary.balance > baseBalanceRef.current) {
        setSuccessMsg(`Tiền đã về ví! Số dư mới: ${formatVnd(summary.balance)}`);
        onSuccess(summary.balance);
      } else {
        setError('Chưa ghi nhận giao dịch chuyển khoản mới. Đợi 5–10 giây rồi bấm kiểm tra lại.');
      }
    } catch (err) {
      setError(toErrorMessage(err, 'Không thể kiểm tra giao dịch lúc này.'));
    } finally {
      setSyncing(false);
    }
  };

  const handleCancelDeposit = async () => {
    if (!depositOrder?.transactionId) {
      setDepositOrder(null);
      return;
    }
    setLoading(true);
    try {
      await walletService.cancelDeposit(depositOrder.transactionId);
      setDepositOrder(null);
      setError(null);
    } catch (err) {
      setError(toErrorMessage(err, 'Không thể hủy giao dịch.'));
    } finally {
      setLoading(false);
    }
  };

  const qrUrl =
    depositOrder && bankInfo
      ? buildSepayQrUrl({
          bankId: bankInfo.bankId,
          accountNo: bankInfo.accountNo,
          amount: depositOrder.amount,
          transferContent: depositOrder.transferContent,
        })
      : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleResetAndClose}
    >
      <KeyboardAvoidingView style={styles.backdrop} behavior={platformCapabilities.keyboardBehavior}>
        <Pressable style={styles.overlay} onPress={handleResetAndClose} />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <QrCode size={18} color={Colors.emerald} />
              <Text style={styles.title}>Nạp tiền tự động SePay QR</Text>
            </View>
            <Pressable onPress={handleResetAndClose} hitSlop={10} style={styles.closeBtn}>
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {successMsg ? (
              <View style={styles.successBox}>
                <CheckCircle2 size={42} color={Colors.emerald} />
                <Text style={styles.successTitle}>Nạp tiền thành công!</Text>
                <Text style={styles.successDesc}>{successMsg}</Text>
                <Pressable onPress={handleResetAndClose} style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Đóng</Text>
                </Pressable>
              </View>
            ) : !depositOrder ? (
              <>
                <Text style={styles.label}>Chọn nhanh mệnh giá</Text>
                <View style={styles.presetGrid}>
                  {PRESET_AMOUNTS.map((amt) => {
                    const active = parseInt(amountText.replace(/\D/g, ''), 10) === amt;
                    return (
                      <Pressable
                        key={amt}
                        onPress={() => setAmountText(String(amt))}
                        style={[styles.presetChip, active ? styles.presetChipActive : null]}
                      >
                        <Text
                          style={[
                            styles.presetText,
                            active ? styles.presetTextActive : null,
                          ]}
                        >
                          {formatVnd(amt)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.label}>Hoặc nhập số tiền muốn nạp (VNĐ)</Text>
                <TextInput
                  value={amountText}
                  onChangeText={setAmountText}
                  keyboardType="number-pad"
                  placeholder="Tối thiểu 10.000 đ"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <Pressable
                  disabled={loading}
                  onPress={() => void handleGenerateQr()}
                  style={({ pressed }) => [styles.emeraldBtn, pressed ? styles.pressed : null]}
                >
                  {loading ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <>
                      <QrCode size={16} color={Colors.white} />
                      <Text style={styles.primaryBtnText}>Tạo mã QR chuyển khoản</Text>
                    </>
                  )}
                </Pressable>
              </>
            ) : (
              <>
                {qrUrl ? (
                  <View style={styles.qrWrap}>
                    <Image
                      source={{ uri: qrUrl }}
                      style={styles.qrImage}
                      contentFit="contain"
                    />
                  </View>
                ) : null}

                <View style={styles.bankBox}>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvKey}>Ngân hàng</Text>
                    <Text style={styles.kvVal}>{bankInfo?.bankName}</Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvKey}>Số tài khoản</Text>
                    <Text style={styles.kvValHighlight}>{bankInfo?.accountNo}</Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvKey}>Chủ tài khoản</Text>
                    <Text style={styles.kvVal}>{bankInfo?.accountName}</Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvKey}>Số tiền</Text>
                    <Text style={styles.kvValEmerald}>{formatVnd(depositOrder.amount)}</Text>
                  </View>
                  <View style={styles.kvRow}>
                    <Text style={styles.kvKey}>Nội dung CK (bắt buộc)</Text>
                    <Text style={styles.kvValAmber}>{depositOrder.transferContent}</Text>
                  </View>
                </View>

                <Text style={styles.noteText}>
                  Hệ thống tự động kiểm tra giao dịch mỗi 5 giây. Vui lòng giữ nguyên chính xác nội dung chuyển khoản để cộng tiền tức thì.
                </Text>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                <Pressable
                  disabled={syncing}
                  onPress={() => void handleSyncNow()}
                  style={({ pressed }) => [styles.primaryBtn, pressed ? styles.pressed : null]}
                >
                  {syncing ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <>
                      <RefreshCw size={15} color={Colors.white} />
                      <Text style={styles.primaryBtnText}>Tôi đã chuyển khoản · Kiểm tra ngay</Text>
                    </>
                  )}
                </Pressable>

                <Pressable
                  disabled={loading}
                  onPress={() => void handleCancelDeposit()}
                  style={({ pressed }) => [styles.cancelBtn, pressed ? styles.pressed : null]}
                >
                  <XCircle size={14} color={Colors.rose} />
                  <Text style={styles.cancelBtnText}>Hủy lệnh nạp này</Text>
                </Pressable>
              </>
            )}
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
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 4,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetTextActive: {
    color: Colors.emerald,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  qrWrap: {
    backgroundColor: Colors.white,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrImage: {
    width: 220,
    height: 220,
  },
  bankBox: {
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: 8,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kvKey: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  kvVal: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  kvValHighlight: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.cyan,
  },
  kvValEmerald: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.emerald,
  },
  kvValAmber: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.amber,
  },
  noteText: {
    fontSize: 11,
    color: Colors.textMuted,
    lineHeight: 16,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rose,
  },
  emeraldBtn: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  primaryBtn: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  cancelBtn: {
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.rose,
  },
  successBox: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.lg,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.emerald,
  },
  successDesc: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.85,
  },
});

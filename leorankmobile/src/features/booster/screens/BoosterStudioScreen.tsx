import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AlertTriangle,
  ArrowLeft,
  Clock,
  Gamepad2,
  Power,
  Save,
  Sparkles,
  Tag,
  Trophy,
  Wand2,
} from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useOrdersStore } from '@/features/orders';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import {
  getGameMeta,
  SUPPORTED_GAMES,
  type GameCode,
} from '@/shared/constants/games';
import { boosterService } from '../services/booster.service';
import type {
  BoosterInactivityStatus,
  BoosterServiceSettingsState,
} from '../types/booster.types';

const SCHEDULE_PRESETS = [
  { label: 'Full-time 24/7', start: '00:00', end: '23:59', note: 'Làm Full-time 24/7 (Cả tuần)' },
  { label: 'Hành chính (08:00-17:30)', start: '08:00', end: '17:30', note: 'Nhận đơn giờ hành chính 08:00 - 17:30' },
  { label: 'Ca Tối (19:00-23:00)', start: '19:00', end: '23:00', note: 'Chuyên cày ca tối 19:00 - 23:00' },
  { label: 'Ca Đêm (23:00-04:00)', start: '23:00', end: '04:00', note: 'Cày đêm siêu tốc 23:00 - 04:00' },
];

export function BoosterStudioScreen() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const refreshMarketJobs = useOrdersStore((s) => s.refreshMarketJobs);

  const [isReady, setIsReady] = useState(true);
  const [togglingReady, setTogglingReady] = useState(false);
  const [inactivity, setInactivity] = useState<BoosterInactivityStatus | null>(null);
  const [settings, setSettings] = useState<BoosterServiceSettingsState | null>(null);
  const [activeGameTab, setActiveGameTab] = useState<GameCode>('LOL');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [svcSettings, inactStatus] = await Promise.all([
        boosterService.getServiceSettings(),
        boosterService.getInactivityStatus().catch(() => null),
      ]);
      setSettings(svcSettings);
      if (svcSettings.selectedGames.length > 0) {
        setActiveGameTab(svcSettings.selectedGames[0]);
      }
      setInactivity(inactStatus);
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Không thể tải cấu hình Booster Studio.'),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(t);
  }, [loadAll]);

  const handleToggleReady = async (next: boolean) => {
    setIsReady(next);
    setTogglingReady(true);
    setFeedback(null);
    try {
      const res = await boosterService.toggleAvailability(next);
      setIsReady(res.isReady);
      setFeedback({
        tone: 'success',
        text: res.isReady
          ? 'Đã bật trạng thái Sẵn sàng nhận đơn!'
          : 'Đã chuyển sang chế độ Tạm nghỉ nhận đơn.',
      });
      void refreshProfile();
    } catch (err) {
      setIsReady(!next);
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Không thể đổi trạng thái hoạt động.'),
      });
    } finally {
      setTogglingReady(false);
    }
  };

  const handleAckInactivity = async () => {
    setSaving(true);
    try {
      const res = await boosterService.acknowledgeInactivity(true);
      setIsReady(true);
      setInactivity(null);
      setFeedback({ tone: 'success', text: res.message });
    } catch (err) {
      setFeedback({ tone: 'error', text: toErrorMessage(err, 'Không thể xác nhận.') });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleGame = (code: GameCode) => {
    setSettings((prev) => {
      if (!prev) return prev;
      const exists = prev.selectedGames.includes(code);
      if (exists && prev.selectedGames.length === 1) {
        setFeedback({ tone: 'error', text: 'Bạn cần giữ tối thiểu 1 tựa game hoạt động.' });
        return prev;
      }
      const nextGames = exists
        ? prev.selectedGames.filter((g) => g !== code)
        : [...prev.selectedGames, code];
      if (!exists) setActiveGameTab(code);
      else if (activeGameTab === code) setActiveGameTab(nextGames[0]);
      return { ...prev, selectedGames: nextGames };
    });
  };

  const handleToggleService = (serviceId: string, nextVal: boolean) => {
    setSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        customServices: prev.customServices.map((s) =>
          s.id === serviceId ? { ...s, isActive: nextVal } : s
        ),
      };
    });
  };

  const handleChangeServicePrice = (serviceId: string, text: string) => {
    const val = parseInt(text.replace(/\D/g, ''), 10) || 0;
    setSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        customServices: prev.customServices.map((s) =>
          s.id === serviceId ? { ...s, unitPrice: val } : s
        ),
      };
    });
  };

  const handleGenerateCoupon = async () => {
    setGeneratingCode(true);
    try {
      const code = await boosterService.generateCouponCode();
      if (code) {
        setSettings((prev) =>
          prev ? { ...prev, coupon: { ...prev.coupon, code, enabled: true } } : prev
        );
      }
    } catch (err) {
      setFeedback({ tone: 'error', text: toErrorMessage(err, 'Không thể tạo mã tự động.') });
    } finally {
      setGeneratingCode(false);
    }
  };

  const handleSaveAll = async () => {
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await boosterService.saveServiceSettings(settings);
      if (settings.currentRank.trim() || settings.peakRank.trim()) {
        void boosterService
          .updateRankShowcase({
            currentRank: settings.currentRank,
            peakRank: settings.peakRank,
          })
          .catch(() => {});
      }
      setFeedback({ tone: 'success', text: res.message });
      void refreshMarketJobs();
    } catch (err) {
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Lưu cấu hình Booster thất bại.'),
      });
    } finally {
      setSaving(false);
    }
  };

  const servicesForActiveGame = useMemo(() => {
    if (!settings) return [];
    return settings.customServices.filter((s) => s.gameCode === activeGameTab);
  }, [settings, activeGameTab]);

  if (user?.role !== 'BOOSTER') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
            <ArrowLeft size={20} color={Colors.textPrimary} />
          </Pressable>
          <Text style={styles.topTitle}>Booster Studio</Text>
        </View>
        <View style={styles.centerBox}>
          <Text style={styles.mutedText}>Tính năng này chỉ dành cho tài khoản Booster.</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </Pressable>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>Booster Studio</Text>
          <Text style={styles.topSubtitle}>Quản lý nhận đơn, dịch vụ đa game &amp; lịch cày</Text>
        </View>
      </View>

      {loading || !settings ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Colors.cyan} />
        </View>
      ) : (
        <KeyboardAvoidingView style={styles.flex} behavior={platformCapabilities.keyboardBehavior}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={() => void loadAll()}
                tintColor={Colors.cyan}
              />
            }
          >
            {feedback ? (
              <Pressable
                onPress={() => setFeedback(null)}
                style={[
                  styles.banner,
                  feedback.tone === 'success' ? styles.bannerSuccess : styles.bannerError,
                ]}
              >
                <Text
                  style={[
                    styles.bannerText,
                    feedback.tone === 'success'
                      ? styles.bannerTextSuccess
                      : styles.bannerTextError,
                  ]}
                >
                  {feedback.text}
                </Text>
              </Pressable>
            ) : null}

            {/* Inactivity Warning */}
            {inactivity && (inactivity.hasWarning || inactivity.isSuspended) ? (
              <View style={styles.warningCard}>
                <View style={styles.cardTitleRow}>
                  <AlertTriangle size={16} color={Colors.amber} />
                  <Text style={styles.warningTitle}>Cảnh báo hoạt động Booster</Text>
                </View>
                <Text style={styles.warningDesc}>{inactivity.message}</Text>
                <Pressable
                  disabled={saving}
                  onPress={() => void handleAckInactivity()}
                  style={styles.amberBtn}
                >
                  <Text style={styles.btnText}>Xác nhận &amp; Bật lại Sẵn sàng</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Availability Toggle */}
            <View style={styles.card}>
              <View style={styles.readyRow}>
                <View style={styles.readyLeft}>
                  <View
                    style={[
                      styles.readyIcon,
                      isReady ? styles.readyIconOn : styles.readyIconOff,
                    ]}
                  >
                    <Power size={18} color={isReady ? Colors.emerald : Colors.textMuted} />
                  </View>
                  <View style={styles.readyTextWrap}>
                    <Text style={styles.cardTitle}>
                      {isReady ? 'Đang Sẵn sàng nhận đơn' : 'Đang Tạm nghỉ'}
                    </Text>
                    <Text style={styles.cardSub}>
                      {isReady
                        ? 'Hiển thị trực tuyến trên danh sách Booster & nhận thông báo đơn mới'
                        : 'Tạm ẩn khỏi bộ lọc sẵn sàng nhận đơn mới'}
                    </Text>
                  </View>
                </View>
                <Switch
                  disabled={togglingReady}
                  value={isReady}
                  onValueChange={(val) => void handleToggleReady(val)}
                  trackColor={{ false: Colors.borderStrong, true: Colors.emerald }}
                />
              </View>
            </View>

            {/* Supported Games Multi-Select */}
            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Gamepad2 size={15} color={Colors.cyan} />
                <Text style={styles.cardTitle}>
                  Tựa game bạn nhận cày ({settings.selectedGames.length})
                </Text>
              </View>
              <View style={styles.wrapRow}>
                {SUPPORTED_GAMES.map((g) => {
                  const selected = settings.selectedGames.includes(g.code);
                  return (
                    <Pressable
                      key={g.code}
                      onPress={() => handleToggleGame(g.code)}
                      style={[
                        styles.gameToggleChip,
                        selected
                          ? { backgroundColor: g.badgeBg, borderColor: g.accentColor }
                          : null,
                      ]}
                    >
                      <GameLogo gameCode={g.code} size={20} />
                      <Text
                        style={[
                          styles.gameToggleText,
                          selected ? { color: g.accentColor } : null,
                        ]}
                      >
                        {g.shortName}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Services Per Selected Game */}
            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Sparkles size={15} color={Colors.purple} />
                <Text style={styles.cardTitle}>
                  Dịch vụ theo tựa game ({getGameMeta(activeGameTab).shortName})
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.gameTabsRow}
              >
                {settings.selectedGames.map((code) => {
                  const meta = getGameMeta(code);
                  const active = code === activeGameTab;
                  return (
                    <Pressable
                      key={code}
                      onPress={() => setActiveGameTab(code)}
                      style={[styles.subTab, active ? styles.subTabActive : null]}
                    >
                      <GameLogo gameCode={code} size={18} />
                      <Text style={[styles.subTabText, active ? styles.subTabTextActive : null]}>
                        {meta.shortName}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {servicesForActiveGame.length === 0 ? (
                <Text style={styles.mutedText}>
                  Chưa có gói dịch vụ tùy chỉnh cho tựa game này (hệ thống đang dùng bảng giá mặc định).
                </Text>
              ) : (
                servicesForActiveGame.map((svc) => (
                  <View key={svc.id} style={styles.serviceItem}>
                    <View style={styles.serviceTop}>
                      <View style={styles.serviceInfo}>
                        <Text style={styles.serviceName}>{svc.name}</Text>
                        <Text style={styles.serviceSlug}>{svc.serviceType}</Text>
                      </View>
                      <Switch
                        value={svc.isActive}
                        onValueChange={(v) => handleToggleService(svc.id, v)}
                        trackColor={{ false: Colors.borderStrong, true: Colors.cyan }}
                      />
                    </View>
                    {svc.isActive ? (
                      <View style={styles.priceInputRow}>
                        <Text style={styles.priceInputLabel}>Đơn giá tham khảo (VNĐ)</Text>
                        <TextInput
                          value={String(svc.unitPrice || '')}
                          onChangeText={(txt) => handleChangeServicePrice(svc.id, txt)}
                          keyboardType="number-pad"
                          style={styles.smallInput}
                        />
                      </View>
                    ) : null}
                  </View>
                ))
              )}
            </View>

            {/* Working Schedule Presets */}
            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Clock size={15} color={Colors.amber} />
                <Text style={styles.cardTitle}>Khung giờ nhận cày</Text>
              </View>
              <View style={styles.wrapRow}>
                {SCHEDULE_PRESETS.map((preset) => {
                  const active =
                    settings.workingHours.start === preset.start &&
                    settings.workingHours.end === preset.end;
                  return (
                    <Pressable
                      key={preset.label}
                      onPress={() =>
                        setSettings((prev) =>
                          prev
                            ? {
                                ...prev,
                                workingHours: {
                                  start: preset.start,
                                  end: preset.end,
                                  note: preset.note,
                                },
                              }
                            : prev
                        )
                      }
                      style={[styles.presetChip, active ? styles.presetChipActive : null]}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          active ? styles.presetChipTextActive : null,
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={settings.workingHours.note}
                onChangeText={(note) =>
                  setSettings((prev) =>
                    prev ? { ...prev, workingHours: { ...prev.workingHours, note } } : prev
                  )
                }
                placeholder="Ghi chú lịch cày hiển thị công khai..."
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            {/* Personal Booster Coupon */}
            <View style={styles.card}>
              <View style={styles.serviceTop}>
                <View style={styles.cardTitleRow}>
                  <Tag size={15} color={Colors.emerald} />
                  <Text style={styles.cardTitle}>Mã giảm giá riêng của bạn</Text>
                </View>
                <Switch
                  value={settings.coupon.enabled}
                  onValueChange={(enabled) =>
                    setSettings((prev) =>
                      prev ? { ...prev, coupon: { ...prev.coupon, enabled } } : prev
                    )
                  }
                  trackColor={{ false: Colors.borderStrong, true: Colors.emerald }}
                />
              </View>
              <View style={styles.couponRow}>
                <TextInput
                  value={settings.coupon.code}
                  onChangeText={(code) =>
                    setSettings((prev) =>
                      prev ? { ...prev, coupon: { ...prev.coupon, code } } : prev
                    )
                  }
                  autoCapitalize="characters"
                  placeholder="VD: PROVIP10"
                  placeholderTextColor={Colors.textMuted}
                  style={[styles.input, styles.flex]}
                />
                <Pressable
                  disabled={generatingCode}
                  onPress={() => void handleGenerateCoupon()}
                  style={styles.genBtn}
                >
                  {generatingCode ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <>
                      <Wand2 size={14} color={Colors.white} />
                      <Text style={styles.genBtnText}>Tạo mã</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>

            {/* Public Rank Showcase */}
            <View style={styles.card}>
              <View style={styles.cardTitleRow}>
                <Trophy size={15} color={Colors.amber} />
                <Text style={styles.cardTitle}>Trình độ hiển thị hồ sơ công khai</Text>
              </View>
              <Text style={styles.fieldLabel}>Rank hiện tại</Text>
              <TextInput
                value={settings.currentRank}
                onChangeText={(currentRank) =>
                  setSettings((prev) => (prev ? { ...prev, currentRank } : prev))
                }
                placeholder="VD: Thách Đấu 500 LP / Radiant"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
              <Text style={styles.fieldLabel}>Rank cao nhất (Peak Rank)</Text>
              <TextInput
                value={settings.peakRank}
                onChangeText={(peakRank) =>
                  setSettings((prev) => (prev ? { ...prev, peakRank } : prev))
                }
                placeholder="VD: Thách Đấu 1200 LP / Radiant #50"
                placeholderTextColor={Colors.textMuted}
                style={styles.input}
              />
            </View>

            {/* Save Button */}
            <Pressable
              disabled={saving}
              onPress={() => void handleSaveAll()}
              style={({ pressed }) => [styles.saveBtn, pressed ? styles.pressed : null]}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.white} />
              ) : (
                <>
                  <Save size={16} color={Colors.white} />
                  <Text style={styles.saveBtnText}>Lưu toàn bộ cấu hình</Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleWrap: {
    flex: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  topSubtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  banner: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  bannerError: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  bannerText: {
    fontSize: 12,
    fontWeight: '700',
  },
  bannerTextSuccess: {
    color: '#6EE7B7',
  },
  bannerTextError: {
    color: '#FDA4AF',
  },
  warningCard: {
    backgroundColor: Colors.amberBg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.amber,
  },
  warningDesc: {
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  amberBtn: {
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  cardSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
    lineHeight: 15,
  },
  readyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  readyLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  readyIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  readyIconOn: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  readyIconOff: {
    backgroundColor: Colors.bg,
    borderColor: Colors.border,
  },
  readyTextWrap: {
    flex: 1,
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gameToggleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  gameToggleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  gameTabsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  subTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  subTabActive: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  subTabText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  subTabTextActive: {
    color: Colors.cyan,
  },
  serviceItem: {
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
    gap: 8,
  },
  serviceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  serviceInfo: {
    flex: 1,
  },
  serviceName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  serviceSlug: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  priceInputLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  smallInput: {
    width: 115,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: Colors.emerald,
    fontWeight: '800',
    fontSize: 14,
    textAlign: 'right',
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetChipActive: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  presetChipTextActive: {
    color: Colors.emerald,
  },
  couponRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  genBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 14,
    borderRadius: Radius.md,
    backgroundColor: Colors.purple,
  },
  genBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.white,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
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
  mutedText: {
    fontSize: 12,
    color: Colors.textMuted,
    lineHeight: 18,
  },
  saveBtn: {
    height: 50,
    borderRadius: Radius.lg,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

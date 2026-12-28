import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  KeyRound,
  Minus,
  Plus,
  ShoppingCart,
  Sparkles,
  Tag,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react-native';

import { toErrorMessage } from '@/core/errors';
import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { useOrdersStore } from '@/features/orders';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import {
  getGameMeta,
  SUPPORTED_GAMES,
  type GameCode,
} from '@/shared/constants/games';
import { formatVnd } from '@/shared/utils/formatters';
import {
  ADDON_RATES,
  BOOKING_SERVICES,
  GAME_ACCOUNT_PLATFORMS,
  GAME_SERVERS,
  getDefaultUnitPriceForService,
  getRankLadderForGame,
} from '../constants/booking-catalog';
import { bookingService } from '../services/booking.service';
import type { BookingServiceType } from '../types/booking.types';

export interface BookOrderScreenProps {
  /** Khi hiển thị trực tiếp trong tab "Thuê ngay", ẩn nút Back và bỏ bottom SafeArea trùng lặp */
  embeddedInTab?: boolean;
}

export function BookOrderScreen({ embeddedInTab = false }: BookOrderScreenProps = {}) {
  const router = useRouter();
  const params = useLocalSearchParams<{
    game?: string;
    boosterId?: string;
    boosterName?: string;
  }>();

  const user = useAuthStore((s) => s.user);
  const userRole = user?.role;
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const refreshOrders = useOrdersStore((s) => s.refreshOrders);

  const initialGame: GameCode =
    params.game && SUPPORTED_GAMES.some((g) => g.code === params.game)
      ? (params.game as GameCode)
      : 'LOL';

  const [gameCode, setGameCode] = useState<GameCode>(initialGame);
  const [serviceType, setServiceType] = useState<BookingServiceType>('RANK_BOOST');

  const ladder = useMemo(() => getRankLadderForGame(gameCode), [gameCode]);
  const [fromIdx, setFromIdx] = useState(4);
  const [toIdx, setToIdx] = useState(8);
  const [numGames, setNumGames] = useState(5);
  const [currentLevel, setCurrentLevel] = useState(10);
  const [targetLevel, setTargetLevel] = useState(30);
  const [currentLp, setCurrentLp] = useState('0');

  const [selectedBoosterId, setSelectedBoosterId] = useState<string | undefined>(
    params.boosterId || undefined
  );
  const [selectedBoosterName, setSelectedBoosterName] = useState<string | undefined>(
    params.boosterName || undefined
  );

  // Addons
  const [express, setExpress] = useState(false);
  const [duo, setDuo] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [specificChamps, setSpecificChamps] = useState(false);

  // Account & details
  const servers = GAME_SERVERS[gameCode];
  const [server, setServer] = useState<string>(servers[0]);
  const [ingameName, setIngameName] = useState('');
  const [accountUsername, setAccountUsername] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [note, setNote] = useState('');

  // Coupon
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  // Quote & Submit
  const [serverQuoteBase, setServerQuoteBase] = useState<number | null>(null);
  const [serverQuoteAddons, setServerQuoteAddons] = useState<number | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  );

  const safeFromIdx = Math.min(fromIdx, Math.max(0, ladder.length - 2));
  const safeToIdx = Math.max(safeFromIdx + 1, Math.min(toIdx, ladder.length - 1));
  const fromStep = ladder[safeFromIdx];
  const toStep = ladder[safeToIdx];
  const game = getGameMeta(gameCode);

  const handleSelectGame = useCallback((next: GameCode) => {
    setGameCode(next);
    const nextLadder = getRankLadderForGame(next);
    setFromIdx(Math.min(2, nextLadder.length - 2));
    setToIdx(Math.min(5, nextLadder.length - 1));
    setServer(GAME_SERVERS[next][0]);
    setAppliedCoupon(null);
  }, []);

  // Local fallback calculation for instant UI responsiveness, synchronized with backend /pricing/quote
  const computedBasePrice = useMemo(() => {
    if (serviceType === 'RANK_BOOST') {
      let sum = 0;
      for (let i = safeFromIdx; i < safeToIdx; i += 1) {
        sum += ladder[i]?.stepPrice ?? 30000;
      }
      return sum;
    }
    const unit = getDefaultUnitPriceForService(gameCode, serviceType);
    if (serviceType === 'LEVELING') {
      return Math.max(1, targetLevel - currentLevel) * unit;
    }
    return Math.max(1, numGames) * unit;
  }, [serviceType, safeFromIdx, safeToIdx, ladder, gameCode, targetLevel, currentLevel, numGames]);

  const activeAddonList = useMemo(() => {
    const list: {
      slug: string;
      name: string;
      pricingType: 'PERCENTAGE';
      price: number;
      calculationBase: 'BASE_PRICE';
      isEnabled: boolean;
    }[] = [];
    if (express) {
      list.push({
        slug: 'express',
        name: ADDON_RATES.express.label,
        pricingType: 'PERCENTAGE',
        price: ADDON_RATES.express.percent,
        calculationBase: 'BASE_PRICE',
        isEnabled: true,
      });
    }
    if (duo) {
      list.push({
        slug: 'duo',
        name: ADDON_RATES.duo.label,
        pricingType: 'PERCENTAGE',
        price: ADDON_RATES.duo.percent,
        calculationBase: 'BASE_PRICE',
        isEnabled: true,
      });
    }
    if (streaming) {
      list.push({
        slug: 'streaming',
        name: ADDON_RATES.streaming.label,
        pricingType: 'PERCENTAGE',
        price: ADDON_RATES.streaming.percent,
        calculationBase: 'BASE_PRICE',
        isEnabled: true,
      });
    }
    if (specificChamps) {
      list.push({
        slug: 'specific_champs',
        name: ADDON_RATES.specificChamps.label,
        pricingType: 'PERCENTAGE',
        price: ADDON_RATES.specificChamps.percent,
        calculationBase: 'BASE_PRICE',
        isEnabled: true,
      });
    }
    return list;
  }, [express, duo, streaming, specificChamps]);

  // Live backend quote sync for RANK_BOOST
  useEffect(() => {
    if (serviceType !== 'RANK_BOOST' || !fromStep || !toStep) {
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      setQuoting(true);
      void bookingService
        .requestRankBoostQuote({
          ladderSteps: ladder,
          fromId: fromStep.id,
          toId: toStep.id,
          selectedAddons: activeAddonList,
        })
        .then((q) => {
          if (!active) return;
          setServerQuoteBase(q.basePrice);
          setServerQuoteAddons(q.addonsCost);
        })
        .catch(() => {
          if (!active) return;
          setServerQuoteBase(null);
          setServerQuoteAddons(null);
        })
        .finally(() => {
          if (active) setQuoting(false);
        });
    }, 200);

    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [serviceType, ladder, fromStep, toStep, activeAddonList]);

  const basePrice =
    serviceType === 'RANK_BOOST' && serverQuoteBase !== null
      ? serverQuoteBase
      : computedBasePrice;
  const addonPercentSum = activeAddonList.reduce((acc, a) => acc + a.price, 0);
  const optionFees =
    serviceType === 'RANK_BOOST' && serverQuoteAddons !== null
      ? serverQuoteAddons
      : Math.round((basePrice * addonPercentSum) / 100);
  const subtotal = basePrice + optionFees;
  const discountAmount = Math.min(subtotal, appliedCoupon?.discountAmount ?? 0);
  const finalTotal = Math.max(0, subtotal - discountAmount);
  const walletBalance = user?.walletBalance ?? 0;
  const missingBalance = Math.max(0, finalTotal - walletBalance);

  const handleApplyCoupon = useCallback(async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponLoading(true);
    setFeedback(null);
    try {
      const res = await bookingService.validateCoupon({
        code,
        orderAmount: subtotal,
        boosterId: selectedBoosterId,
      });
      if (res.valid) {
        setAppliedCoupon({ code: res.code, discountAmount: res.discountAmount });
        setFeedback({ tone: 'success', text: res.message });
      } else {
        setAppliedCoupon(null);
        setFeedback({ tone: 'error', text: res.message });
      }
    } catch (err) {
      setAppliedCoupon(null);
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Mã giảm giá không hợp lệ hoặc đã hết hạn.'),
      });
    } finally {
      setCouponLoading(false);
    }
  }, [couponInput, subtotal, selectedBoosterId]);

  const handleValidateBeforeConfirm = useCallback(() => {
    setFeedback(null);
    if (!ingameName.trim()) {
      setFeedback({ tone: 'error', text: 'Vui lòng nhập Tên Ingame của bạn.' });
      return;
    }
    if (!duo && (!accountUsername.trim() || !accountPassword.trim())) {
      setFeedback({
        tone: 'error',
        text: 'Vui lòng nhập Tài khoản và Mật khẩu game (hoặc bật chế độ Duo).',
      });
      return;
    }
    if (missingBalance > 0) {
      setFeedback({
        tone: 'error',
        text: `Số dư ví còn thiếu ${formatVnd(missingBalance)}. Vui lòng nạp thêm tiền trước khi đặt đơn.`,
      });
      return;
    }
    setConfirmOpen(true);
  }, [ingameName, duo, accountUsername, accountPassword, missingBalance]);

  const handleConfirmCheckout = useCallback(async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await bookingService.checkoutOrder({
        serviceType,
        boosterId: selectedBoosterId,
        game: gameCode,
        details: {
          game: gameCode,
          current_rank: fromStep?.label,
          desired_rank: serviceType === 'RANK_BOOST' ? toStep?.label : undefined,
          current_rank_id: fromStep?.id,
          desired_rank_id: serviceType === 'RANK_BOOST' ? toStep?.id : undefined,
          current_lp: parseInt(currentLp.replace(/\D/g, ''), 10) || 0,
          num_games: serviceType !== 'RANK_BOOST' && serviceType !== 'LEVELING' ? numGames : undefined,
          match_count: serviceType === 'MATCHES' || serviceType === 'NET_WINS' ? numGames : undefined,
          placement_matches: serviceType === 'PLACEMENTS' ? numGames : undefined,
          current_level: serviceType === 'LEVELING' ? currentLevel : undefined,
          target_level: serviceType === 'LEVELING' ? targetLevel : undefined,
          server,
          ingame_name: ingameName.trim(),
          note: note.trim() || undefined,
          account_info: duo
            ? undefined
            : {
                platform: GAME_ACCOUNT_PLATFORMS[gameCode],
                username: accountUsername.trim(),
                password: accountPassword.trim(),
              },
        },
        options: {
          express,
          duo,
          streaming,
          specific_champs: specificChamps,
          schedule: false,
        },
        pricing: {
          basePrice,
          optionFees,
          discount_amount: discountAmount,
          total_amount: finalTotal,
          deposit_amount: finalTotal,
          deposit_percent: 100,
          coupon_code: appliedCoupon?.code,
        },
      });

      setConfirmOpen(false);
      await Promise.allSettled([refreshProfile(), refreshOrders(userRole)]);

      if (res.orderId) {
        router.replace({ pathname: '/order/[id]', params: { id: res.orderId } });
      } else {
        router.replace('/(tabs)/orders');
      }
    } catch (err) {
      setConfirmOpen(false);
      setFeedback({
        tone: 'error',
        text: toErrorMessage(err, 'Đặt đơn thất bại. Vui lòng thử lại.'),
      });
    } finally {
      setSubmitting(false);
    }
  }, [
    serviceType,
    selectedBoosterId,
    gameCode,
    fromStep,
    toStep,
    currentLp,
    numGames,
    currentLevel,
    targetLevel,
    server,
    ingameName,
    note,
    duo,
    accountUsername,
    accountPassword,
    express,
    streaming,
    specificChamps,
    basePrice,
    optionFees,
    discountAmount,
    finalTotal,
    appliedCoupon,
    refreshProfile,
    refreshOrders,
    userRole,
    router,
  ]);

  return (
    <SafeAreaView style={styles.safeArea} edges={embeddedInTab ? ['top'] : ['top', 'bottom']}>
      {/* Header */}
      <View style={styles.topBar}>
        {embeddedInTab ? (
          <View style={styles.tabHeaderBadge}>
            <Zap size={18} color={Colors.cyan} strokeWidth={2.2} />
          </View>
        ) : (
          <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
            <ArrowLeft size={20} color={Colors.textPrimary} />
          </Pressable>
        )}
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>Đặt dịch vụ cày thuê</Text>
          <Text style={styles.topSubtitle}>
            {game.displayName} · Thanh toán an toàn qua ví LeoRank
          </Text>
        </View>
        <GameLogo gameCode={gameCode} size={32} />
      </View>

      <KeyboardAvoidingView style={styles.flex} behavior={platformCapabilities.keyboardBehavior}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {feedback ? (
            <View
              style={[
                styles.feedbackBanner,
                feedback.tone === 'success' ? styles.feedbackSuccess : styles.feedbackError,
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  feedback.tone === 'success'
                    ? styles.feedbackTextSuccess
                    : styles.feedbackTextError,
                ]}
              >
                {feedback.text}
              </Text>
            </View>
          ) : null}

          {/* 1. Game Selector */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Gamepad2 size={15} color={Colors.cyan} />
              <Text style={styles.sectionTitle}>1. Chọn tựa game</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {SUPPORTED_GAMES.map((g) => {
                const active = g.code === gameCode;
                return (
                  <Pressable
                    key={g.code}
                    onPress={() => handleSelectGame(g.code)}
                    style={[
                      styles.gameChip,
                      active
                        ? { backgroundColor: g.badgeBg, borderColor: g.accentColor }
                        : null,
                    ]}
                  >
                    <GameLogo gameCode={g.code} size={22} />
                    <Text
                      style={[
                        styles.gameChipText,
                        active ? { color: g.accentColor } : null,
                      ]}
                    >
                      {g.shortName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* 2. Service Type */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>2. Chọn gói dịch vụ</Text>
            <View style={styles.serviceList}>
              {BOOKING_SERVICES.map((svc) => {
                const active = svc.type === serviceType;
                return (
                  <Pressable
                    key={svc.type}
                    onPress={() => setServiceType(svc.type)}
                    style={[styles.serviceRow, active ? styles.serviceRowActive : null]}
                  >
                    <View style={styles.serviceRowLeft}>
                      <Text
                        style={[
                          styles.serviceRowTitle,
                          active ? styles.serviceRowTitleActive : null,
                        ]}
                      >
                        {svc.label}
                      </Text>
                      <Text style={styles.serviceRowDesc}>{svc.shortDesc}</Text>
                    </View>
                    {active ? <CheckCircle2 size={18} color={Colors.cyan} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* 3. Target Configuration */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>3. Cấu hình mục tiêu ({game.shortName})</Text>

            {serviceType === 'RANK_BOOST' ? (
              <View style={styles.rankStepperWrap}>
                <View style={styles.stepperBox}>
                  <Text style={styles.stepperLabel}>Rank hiện tại</Text>
                  <View style={styles.stepperControl}>
                    <Pressable
                      onPress={() => setFromIdx((i) => Math.max(0, i - 1))}
                      style={styles.stepBtn}
                    >
                      <Minus size={16} color={Colors.textPrimary} />
                    </Pressable>
                    <Text style={styles.stepperValue} numberOfLines={1}>
                      {fromStep?.label}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setFromIdx((i) => Math.min(ladder.length - 2, i + 1))
                      }
                      style={styles.stepBtn}
                    >
                      <Plus size={16} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.arrowCenter}>
                  <ArrowRight size={18} color={Colors.cyan} />
                </View>

                <View style={styles.stepperBox}>
                  <Text style={styles.stepperLabel}>Rank mong muốn</Text>
                  <View style={styles.stepperControl}>
                    <Pressable
                      onPress={() =>
                        setToIdx((i) => Math.max(safeFromIdx + 1, i - 1))
                      }
                      style={styles.stepBtn}
                    >
                      <Minus size={16} color={Colors.textPrimary} />
                    </Pressable>
                    <Text style={[styles.stepperValue, styles.targetVal]} numberOfLines={1}>
                      {toStep?.label}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setToIdx((i) => Math.min(ladder.length - 1, i + 1))
                      }
                      style={styles.stepBtn}
                    >
                      <Plus size={16} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.lpRow}>
                  <Text style={styles.inputLabel}>Điểm {game.pointUnit} hiện có</Text>
                  <TextInput
                    value={currentLp}
                    onChangeText={setCurrentLp}
                    keyboardType="number-pad"
                    placeholder="0"
                    placeholderTextColor={Colors.textMuted}
                    style={[styles.input, styles.lpInput]}
                  />
                </View>
              </View>
            ) : serviceType === 'LEVELING' ? (
              <View style={styles.twoCol}>
                <View style={styles.col}>
                  <Text style={styles.inputLabel}>Cấp hiện tại</Text>
                  <View style={styles.stepperControl}>
                    <Pressable
                      onPress={() => setCurrentLevel((v) => Math.max(1, v - 1))}
                      style={styles.stepBtn}
                    >
                      <Minus size={15} color={Colors.textPrimary} />
                    </Pressable>
                    <Text style={styles.stepperValue}>{currentLevel}</Text>
                    <Pressable
                      onPress={() =>
                        setCurrentLevel((v) => Math.min(targetLevel - 1, v + 1))
                      }
                      style={styles.stepBtn}
                    >
                      <Plus size={15} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>
                <View style={styles.col}>
                  <Text style={styles.inputLabel}>Cấp mục tiêu</Text>
                  <View style={styles.stepperControl}>
                    <Pressable
                      onPress={() =>
                        setTargetLevel((v) => Math.max(currentLevel + 1, v - 1))
                      }
                      style={styles.stepBtn}
                    >
                      <Minus size={15} color={Colors.textPrimary} />
                    </Pressable>
                    <Text style={[styles.stepperValue, styles.targetVal]}>{targetLevel}</Text>
                    <Pressable
                      onPress={() => setTargetLevel((v) => Math.min(100, v + 1))}
                      style={styles.stepBtn}
                    >
                      <Plus size={15} color={Colors.textPrimary} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.stepperBox}>
                <Text style={styles.stepperLabel}>
                  Số lượng trận ({serviceType === 'PLACEMENTS' ? '1–5 trận' : '1–10 trận'})
                </Text>
                <View style={styles.stepperControl}>
                  <Pressable
                    onPress={() => setNumGames((v) => Math.max(1, v - 1))}
                    style={styles.stepBtn}
                  >
                    <Minus size={16} color={Colors.textPrimary} />
                  </Pressable>
                  <Text style={[styles.stepperValue, styles.targetVal]}>{numGames} trận</Text>
                  <Pressable
                    onPress={() =>
                      setNumGames((v) =>
                        Math.min(serviceType === 'PLACEMENTS' ? 5 : 10, v + 1)
                      )
                    }
                    style={styles.stepBtn}
                  >
                    <Plus size={16} color={Colors.textPrimary} />
                  </Pressable>
                </View>
              </View>
            )}
          </View>

          {/* 4. Optional Booster Picker */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Users size={15} color={Colors.purple} />
              <Text style={styles.sectionTitle}>4. Booster thực hiện</Text>
            </View>
            {selectedBoosterId ? (
              <View style={styles.selectedBoosterRow}>
                <Text style={styles.selectedBoosterName}>
                  Chỉ định: @{selectedBoosterName || 'Booster'}
                </Text>
                <Pressable
                  onPress={() => {
                    setSelectedBoosterId(undefined);
                    setSelectedBoosterName(undefined);
                  }}
                  hitSlop={8}
                >
                  <X size={16} color={Colors.rose} />
                </Pressable>
              </View>
            ) : (
              <Text style={styles.helperText}>
                Mặc định: Hệ thống tự động điều phối Booster sẵn sàng nhanh nhất.
              </Text>
            )}
            <Pressable
              onPress={() =>
                router.push({ pathname: '/boosters', params: { game: gameCode } })
              }
              style={styles.outlineBtn}
            >
              <Users size={14} color={Colors.cyan} />
              <Text style={styles.outlineBtnText}>
                {selectedBoosterId ? 'Đổi Booster khác' : 'Chọn Booster riêng (tùy chọn)'}
              </Text>
            </Pressable>
          </View>

          {/* 5. Addons */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Sparkles size={15} color={Colors.amber} />
              <Text style={styles.sectionTitle}>5. Tùy chọn mở rộng</Text>
            </View>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleTitle}>{ADDON_RATES.express.label}</Text>
                <Text style={styles.toggleSub}>+{ADDON_RATES.express.percent}% · Ưu tiên cày ngay</Text>
              </View>
              <Switch
                value={express}
                onValueChange={setExpress}
                trackColor={{ false: Colors.borderStrong, true: Colors.cyan }}
              />
            </View>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleTitle}>{ADDON_RATES.duo.label}</Text>
                <Text style={styles.toggleSub}>
                  +{ADDON_RATES.duo.percent}% · Không cần giao mật khẩu
                </Text>
              </View>
              <Switch
                value={duo}
                onValueChange={setDuo}
                trackColor={{ false: Colors.borderStrong, true: Colors.cyan }}
              />
            </View>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleTitle}>{ADDON_RATES.streaming.label}</Text>
                <Text style={styles.toggleSub}>+{ADDON_RATES.streaming.percent}% · Xem trực tiếp</Text>
              </View>
              <Switch
                value={streaming}
                onValueChange={setStreaming}
                trackColor={{ false: Colors.borderStrong, true: Colors.cyan }}
              />
            </View>
            <View style={styles.toggleRow}>
              <View style={styles.toggleText}>
                <Text style={styles.toggleTitle}>
                  Tùy chọn {game.characterTerm} sở trường
                </Text>
                <Text style={styles.toggleSub}>+{ADDON_RATES.specificChamps.percent}%</Text>
              </View>
              <Switch
                value={specificChamps}
                onValueChange={setSpecificChamps}
                trackColor={{ false: Colors.borderStrong, true: Colors.cyan }}
              />
            </View>
          </View>

          {/* 6. Account & Server */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <KeyRound size={15} color={Colors.cyan} />
              <Text style={styles.sectionTitle}>6. Thông tin tài khoản game</Text>
            </View>

            <Text style={styles.inputLabel}>Máy chủ</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsRow}
            >
              {servers.map((srv) => {
                const active = server === srv;
                return (
                  <Pressable
                    key={srv}
                    onPress={() => setServer(srv)}
                    style={[styles.serverChip, active ? styles.serverChipActive : null]}
                  >
                    <Text
                      style={[
                        styles.serverChipText,
                        active ? styles.serverChipTextActive : null,
                      ]}
                    >
                      {srv}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.inputLabel}>Tên Ingame *</Text>
            <TextInput
              value={ingameName}
              onChangeText={setIngameName}
              placeholder="VD: Faker#KR1"
              placeholderTextColor={Colors.textMuted}
              style={styles.input}
            />

            {!duo ? (
              <>
                <Text style={styles.inputLabel}>
                  Tài khoản đăng nhập ({GAME_ACCOUNT_PLATFORMS[gameCode]}) *
                </Text>
                <TextInput
                  value={accountUsername}
                  onChangeText={setAccountUsername}
                  autoCapitalize="none"
                  placeholder="Tên đăng nhập game"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />

                <Text style={styles.inputLabel}>Mật khẩu đăng nhập *</Text>
                <TextInput
                  value={accountPassword}
                  onChangeText={setAccountPassword}
                  autoCapitalize="none"
                  secureTextEntry
                  placeholder="Mật khẩu được mã hóa an toàn"
                  placeholderTextColor={Colors.textMuted}
                  style={styles.input}
                />
              </>
            ) : (
              <Text style={styles.duoNotice}>
                Chế độ Duo đang bật — bạn sẽ tự đăng nhập tài khoản của mình và lập tổ đội với Booster.
              </Text>
            )}

            <Text style={styles.inputLabel}>Ghi chú cho Booster (tùy chọn)</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={`VD: Khung giờ tránh đánh, ${game.characterTerm.toLowerCase()} mong muốn...`}
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={2}
              style={[styles.input, styles.textArea]}
            />
          </View>

          {/* 7. Coupon */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Tag size={15} color={Colors.emerald} />
              <Text style={styles.sectionTitle}>7. Mã giảm giá</Text>
            </View>
            <View style={styles.couponRow}>
              <TextInput
                value={couponInput}
                onChangeText={setCouponInput}
                autoCapitalize="characters"
                placeholder="Nhập mã ưu đãi (nếu có)"
                placeholderTextColor={Colors.textMuted}
                style={[styles.input, styles.couponInput]}
              />
              <Pressable
                disabled={couponLoading || !couponInput.trim()}
                onPress={() => void handleApplyCoupon()}
                style={styles.applyBtn}
              >
                {couponLoading ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.applyBtnText}>Áp dụng</Text>
                )}
              </Pressable>
            </View>
          </View>

          {/* 8. Price Summary & Wallet Check */}
          <View style={styles.summaryCard}>
            <View style={styles.kvRow}>
              <Text style={styles.kvKey}>Giá cơ bản</Text>
              <Text style={styles.kvVal}>
                {quoting ? 'Đang tính...' : formatVnd(basePrice)}
              </Text>
            </View>
            {optionFees > 0 ? (
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>Phụ phí mở rộng (+{addonPercentSum}%)</Text>
                <Text style={styles.kvVal}>{formatVnd(optionFees)}</Text>
              </View>
            ) : null}
            {discountAmount > 0 ? (
              <View style={styles.kvRow}>
                <Text style={styles.kvKey}>Giảm giá ({appliedCoupon?.code})</Text>
                <Text style={styles.discountVal}>-{formatVnd(discountAmount)}</Text>
              </View>
            ) : null}
            <View style={styles.totalDivider} />
            <View style={styles.kvRow}>
              <Text style={styles.totalLabel}>Tổng thanh toán</Text>
              <Text style={styles.totalValue}>{formatVnd(finalTotal)}</Text>
            </View>
            <View style={styles.walletStrip}>
              <Wallet size={14} color={missingBalance > 0 ? Colors.rose : Colors.emerald} />
              <Text style={styles.walletStripText}>
                Số dư ví hiện tại: {formatVnd(walletBalance)}
              </Text>
            </View>
            {missingBalance > 0 ? (
              <Pressable
                onPress={() => router.push('/(tabs)/account')}
                style={styles.topupAlertBtn}
              >
                <Text style={styles.topupAlertText}>
                  Thiếu {formatVnd(missingBalance)} · Bấm để nạp tiền QR ngay
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              disabled={submitting || quoting}
              onPress={handleValidateBeforeConfirm}
              style={({ pressed }) => [styles.checkoutBtn, pressed ? styles.pressed : null]}
            >
              <ShoppingCart size={17} color={Colors.white} />
              <Text style={styles.checkoutBtnText}>
                Đặt đơn ngay · {formatVnd(finalTotal)}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmModal
        visible={confirmOpen}
        title="Xác nhận đặt đơn & thanh toán?"
        description={`Hệ thống sẽ trích ${formatVnd(finalTotal)} từ ví LeoRank cho đơn ${game.shortName} (${serviceType === 'RANK_BOOST' ? `${fromStep?.label} -> ${toStep?.label}` : `${numGames} trận`}).`}
        confirmLabel="Xác nhận thanh toán"
        tone="primary"
        loading={submitting}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => void handleConfirmCheckout()}
      />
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
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  feedbackBanner: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  feedbackSuccess: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  feedbackError: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  feedbackText: {
    fontSize: 12,
    fontWeight: '700',
  },
  feedbackTextSuccess: {
    color: '#6EE7B7',
  },
  feedbackTextError: {
    color: '#FDA4AF',
  },
  sectionCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  chipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  gameChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  gameChipText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  serviceList: {
    gap: 8,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  serviceRowActive: {
    borderColor: Colors.cyanBorder,
    backgroundColor: Colors.cyanBg,
  },
  serviceRowLeft: {
    flex: 1,
    paddingRight: 8,
  },
  serviceRowTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  serviceRowTitleActive: {
    color: Colors.cyan,
  },
  serviceRowDesc: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  rankStepperWrap: {
    gap: Spacing.sm,
  },
  stepperBox: {
    gap: 6,
  },
  stepperLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  stepperControl: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    padding: 6,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '900',
    color: Colors.textPrimary,
    paddingHorizontal: 8,
  },
  targetVal: {
    color: Colors.cyan,
  },
  arrowCenter: {
    alignItems: 'center',
  },
  lpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: 4,
  },
  lpInput: {
    width: 110,
    textAlign: 'center',
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
    gap: 6,
  },
  selectedBoosterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.purpleBg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  selectedBoosterName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.purple,
  },
  helperText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  outlineBtn: {
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  outlineBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.cyan,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  toggleText: {
    flex: 1,
    paddingRight: 10,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  toggleSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  serverChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  serverChipActive: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  serverChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  serverChipTextActive: {
    color: Colors.cyan,
  },
  inputLabel: {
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
  textArea: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  duoNotice: {
    fontSize: 12,
    color: Colors.emerald,
    backgroundColor: Colors.emeraldBg,
    borderRadius: Radius.md,
    padding: Spacing.sm,
    lineHeight: 17,
  },
  couponRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  couponInput: {
    flex: 1,
  },
  applyBtn: {
    paddingHorizontal: 16,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  summaryCard: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kvKey: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  kvVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  discountVal: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.cyan,
  },
  totalDivider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.emerald,
  },
  walletStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bg,
    borderRadius: Radius.md,
    padding: Spacing.sm,
  },
  walletStripText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  topupAlertBtn: {
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.amberBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    alignItems: 'center',
  },
  topupAlertText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.amber,
  },
  checkoutBtn: {
    height: 50,
    borderRadius: Radius.lg,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  checkoutBtnText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
  tabHeaderBadge: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

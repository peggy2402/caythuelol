import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Briefcase,
  ClipboardList,
  PackageOpen,
  Plus,
  Shield,
  Sparkles,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { useAuthStore } from '@/features/authentication';
import { ConfirmModal } from '@/shared/components/ui/ConfirmModal';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { FadeSlideIn } from '@/shared/components/ui/FadeSlideIn';
import { GameLogo } from '@/shared/components/ui/GameLogo';
import { SUPPORTED_GAMES, type GameCode } from '@/shared/constants/games';
import { formatVnd } from '@/shared/utils/formatters';
import { OrderCard } from '../components/OrderCard';
import { useOrdersStore } from '../stores/order.store';
import type { MobileOrder } from '../types/order.types';

type GameFilter = 'ALL' | GameCode;
type BoosterTabMode = 'my-orders' | 'market';

export interface OrdersScreenProps {
  /** Chế độ mặc định cho Booster khi mở trực tiếp từ tab "Sàn việc" hoặc "Đơn cày" */
  defaultBoosterMode?: BoosterTabMode;
}

export function OrdersScreen({ defaultBoosterMode = 'my-orders' }: OrdersScreenProps = {}) {
  const router = useRouter();
  const params = useLocalSearchParams<{ game?: string; mode?: string }>();
  const user = useAuthStore((s) => s.user);
  const isBooster = user?.role === 'BOOSTER';
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'STAFF';

  const orders = useOrdersStore((s) => s.orders);
  const directRequests = useOrdersStore((s) => s.directRequests);
  const marketJobs = useOrdersStore((s) => s.marketJobs);
  const loadingOrders = useOrdersStore((s) => s.loadingOrders);
  const loadingMarket = useOrdersStore((s) => s.loadingMarket);
  const claimingJobId = useOrdersStore((s) => s.claimingJobId);
  const refreshOrders = useOrdersStore((s) => s.refreshOrders);
  const refreshMarketJobs = useOrdersStore((s) => s.refreshMarketJobs);
  const claimJob = useOrdersStore((s) => s.claimJob);
  const respondDirectRequest = useOrdersStore((s) => s.respondDirectRequest);

  const paramGame: GameFilter | null =
    params.game && SUPPORTED_GAMES.some((g) => g.code === params.game)
      ? (params.game as GameCode)
      : null;
  const paramMode: BoosterTabMode | null = params.mode === 'market' && isBooster ? 'market' : null;

  const [gameSelection, setGameSelection] = useState<{
    source: string | undefined;
    value: GameFilter;
  } | null>(null);
  const [modeSelection, setModeSelection] = useState<{
    source: string | undefined;
    value: BoosterTabMode;
  } | null>(null);

  const selectedGame: GameFilter =
    gameSelection && gameSelection.source === params.game
      ? gameSelection.value
      : (paramGame ?? 'ALL');

  const boosterMode: BoosterTabMode =
    modeSelection && modeSelection.source === params.mode
      ? modeSelection.value
      : (paramMode ?? defaultBoosterMode);

  const setSelectedGame = useCallback(
    (value: GameFilter) => setGameSelection({ source: params.game, value }),
    [params.game]
  );
  const setBoosterMode = useCallback(
    (value: BoosterTabMode) => setModeSelection({ source: params.mode, value }),
    [params.mode]
  );

  const [jobToClaim, setJobToClaim] = useState<MobileOrder | null>(null);
  const [directAction, setDirectAction] = useState<{
    order: MobileOrder;
    action: 'approve' | 'reject';
  } | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleRefresh = useCallback(async () => {
    if (isBooster && boosterMode === 'market') {
      await refreshMarketJobs();
    } else {
      await refreshOrders(user?.role);
    }
  }, [isBooster, boosterMode, refreshMarketJobs, refreshOrders, user?.role]);

  useEffect(() => {
    void handleRefresh();
  }, [handleRefresh]);

  const rawList = isBooster && boosterMode === 'market' ? marketJobs : orders;
  const filteredList = useMemo(() => {
    if (selectedGame === 'ALL') return rawList;
    return rawList.filter((o) => o.gameCode === selectedGame);
  }, [rawList, selectedGame]);

  const filteredDirectRequests = useMemo(() => {
    if (selectedGame === 'ALL') return directRequests;
    return directRequests.filter((o) => o.gameCode === selectedGame);
  }, [directRequests, selectedGame]);

  const handleCardPress = useCallback(
    (order: MobileOrder) => {
      if (isBooster && boosterMode === 'market') {
        setJobToClaim(order);
        return;
      }
      router.push({ pathname: '/order/[id]', params: { id: order.id } });
    },
    [isBooster, boosterMode, router]
  );

  const handleConfirmClaim = useCallback(async () => {
    if (!jobToClaim) return;
    const target = jobToClaim;
    const res = await claimJob(target.id);
    setJobToClaim(null);
    setFeedbackBanner({
      tone: res.ok ? 'success' : 'error',
      text: res.message,
    });
    if (res.ok) {
      setBoosterMode('my-orders');
    }
  }, [jobToClaim, claimJob, setBoosterMode]);

  const handleConfirmDirectAction = useCallback(async () => {
    if (!directAction) return;
    const { order, action } = directAction;
    const res = await respondDirectRequest(
      order.id,
      action,
      action === 'reject' ? 'Booster từ chối đơn trên ứng dụng di động' : undefined
    );
    setDirectAction(null);
    setFeedbackBanner({
      tone: res.ok ? 'success' : 'error',
      text: res.message,
    });
    if (res.ok && action === 'approve') {
      setBoosterMode('my-orders');
    }
  }, [directAction, respondDirectRequest, setBoosterMode]);

  const renderOrderItem = useCallback(
    ({ item }: { item: MobileOrder }) => (
      <OrderCard
        order={item}
        showBoosterPayout={isBooster}
        actionLabel={isBooster && boosterMode === 'market' ? 'Nhận đơn' : undefined}
        onPress={handleCardPress}
      />
    ),
    [isBooster, boosterMode, handleCardPress]
  );

  const refreshing = isBooster && boosterMode === 'market' ? loadingMarket : loadingOrders;
  const totalMarketCount = directRequests.length + marketJobs.length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Screen Header */}
      <FadeSlideIn delay={0} offsetY={12} scaleFrom={0.99} duration={400} style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>
              {isBooster
                ? 'Quản lý đơn & Chợ việc'
                : isAdmin
                  ? 'Đơn hàng toàn hệ thống'
                  : 'Đơn hàng của tôi'}
            </Text>
            <Text style={styles.subtitle}>Lọc theo tựa game và theo dõi tiến độ trực tiếp</Text>
          </View>

          {!isBooster && !isAdmin ? (
            <Pressable
              onPress={() => router.push('/book')}
              style={({ pressed }) => [styles.ctaBtn, pressed ? styles.pressed : null]}
            >
              <Plus size={14} color={Colors.white} />
              <Text style={styles.ctaBtnText}>Đặt đơn</Text>
            </Pressable>
          ) : null}

          {isAdmin ? (
            <Pressable
              onPress={() => router.push('/admin')}
              style={({ pressed }) => [styles.adminBtn, pressed ? styles.pressed : null]}
            >
              <Shield size={14} color={Colors.purple} />
              <Text style={styles.adminBtnText}>Admin</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Booster Mode Switcher */}
        {isBooster ? (
          <View style={styles.segmentWrap}>
            <Pressable
              onPress={() => setBoosterMode('my-orders')}
              style={[styles.segmentBtn, boosterMode === 'my-orders' ? styles.segmentActive : null]}
            >
              <ClipboardList
                size={14}
                color={boosterMode === 'my-orders' ? Colors.cyan : Colors.textMuted}
              />
              <Text
                style={[
                  styles.segmentText,
                  boosterMode === 'my-orders' ? styles.segmentTextActive : null,
                ]}
              >
                Đơn của tôi ({orders.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setBoosterMode('market')}
              style={[styles.segmentBtn, boosterMode === 'market' ? styles.segmentActive : null]}
            >
              <Briefcase
                size={14}
                color={boosterMode === 'market' ? Colors.amber : Colors.textMuted}
              />
              <Text
                style={[
                  styles.segmentText,
                  boosterMode === 'market' ? styles.segmentTextActive : null,
                ]}
              >
                Chợ nhận đơn ({totalMarketCount})
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Multi-Game Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => setSelectedGame('ALL')}
            style={[styles.filterChip, selectedGame === 'ALL' ? styles.filterChipActive : null]}
          >
            <Text
              style={[styles.filterText, selectedGame === 'ALL' ? styles.filterTextActive : null]}
            >
              Tất cả
            </Text>
          </Pressable>

          {SUPPORTED_GAMES.map((g) => {
            const active = selectedGame === g.code;
            return (
              <Pressable
                key={g.code}
                onPress={() => setSelectedGame(g.code)}
                style={[styles.filterChip, active ? styles.filterChipActive : null]}
              >
                <GameLogo gameCode={g.code} size={18} />
                <Text style={[styles.filterText, active ? styles.filterTextActive : null]}>
                  {g.shortName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {feedbackBanner ? (
          <Pressable
            onPress={() => setFeedbackBanner(null)}
            style={[
              styles.banner,
              feedbackBanner.tone === 'success' ? styles.bannerSuccess : styles.bannerError,
            ]}
          >
            <Text
              style={[
                styles.bannerText,
                feedbackBanner.tone === 'success'
                  ? styles.bannerTextSuccess
                  : styles.bannerTextError,
              ]}
            >
              {feedbackBanner.text}
            </Text>
          </Pressable>
        ) : null}
      </FadeSlideIn>

      {/* Virtualized FlashList */}
      <FadeSlideIn delay={95} offsetY={18} scaleFrom={0.99} duration={440} style={styles.listWrap}>
        <FlashList
          data={filteredList}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={Colors.cyan}
            />
          }
          ListHeaderComponent={
            isBooster && boosterMode === 'market' && filteredDirectRequests.length > 0 ? (
              <View style={styles.directWrap}>
                <View style={styles.directHeader}>
                  <Sparkles size={14} color={Colors.purple} />
                  <Text style={styles.directTitle}>
                    Đơn chỉ định riêng cho bạn ({filteredDirectRequests.length})
                  </Text>
                </View>
                {filteredDirectRequests.map((reqOrder) => (
                  <View key={reqOrder.id} style={styles.directCard}>
                    <OrderCard
                      order={reqOrder}
                      showBoosterPayout
                      onPress={(o) =>
                        router.push({ pathname: '/order/[id]', params: { id: o.id } })
                      }
                    />
                    <View style={styles.directBtns}>
                      <Pressable
                        onPress={() => setDirectAction({ order: reqOrder, action: 'approve' })}
                        style={styles.directAcceptBtn}
                      >
                        <Text style={styles.directBtnText}>Nhận đơn chỉ định</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => setDirectAction({ order: reqOrder, action: 'reject' })}
                        style={styles.directRejectBtn}
                      >
                        <Text style={styles.directRejectText}>Từ chối</Text>
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            ) : null
          }
          ListEmptyComponent={
            isBooster && boosterMode === 'market' && filteredDirectRequests.length > 0 ? null : (
              <EmptyState
                icon={<PackageOpen size={30} color={Colors.textMuted} />}
                title="Không có đơn hàng nào"
                description="Kéo xuống để làm mới hoặc chọn lại bộ lọc tựa game khác."
              />
            )
          }
        />
      </FadeSlideIn>

      {/* Custom Claim Confirmation Modal */}
      <ConfirmModal
        visible={Boolean(jobToClaim)}
        title={`Nhận đơn #${jobToClaim?.orderCode ?? ''}?`}
        description={
          jobToClaim
            ? `Xác nhận nhận đơn này với thù lao dự kiến ${formatVnd(
                jobToClaim.boosterPayout || jobToClaim.totalPrice
              )}. Sau khi nhận, bạn có thể nhắn tin trực tiếp với khách hàng.`
            : ''
        }
        confirmLabel="Xác nhận nhận đơn"
        tone="primary"
        loading={Boolean(claimingJobId)}
        onClose={() => setJobToClaim(null)}
        onConfirm={() => void handleConfirmClaim()}
      />

      {/* Custom Direct Order Respond Confirmation Modal */}
      <ConfirmModal
        visible={Boolean(directAction)}
        title={
          directAction?.action === 'approve'
            ? `Nhận đơn chỉ định #${directAction.order.orderCode}?`
            : `Từ chối đơn chỉ định #${directAction?.order.orderCode ?? ''}?`
        }
        description={
          directAction?.action === 'approve'
            ? 'Sau khi xác nhận, đơn sẽ chuyển vào danh sách Đơn của tôi để bạn bắt đầu cày ngay.'
            : 'Đơn hàng sẽ được trả về chợ chung hoặc hoàn tiền cho khách hàng.'
        }
        confirmLabel={directAction?.action === 'approve' ? 'Nhận đơn ngay' : 'Từ chối đơn'}
        tone={directAction?.action === 'approve' ? 'primary' : 'danger'}
        loading={Boolean(claimingJobId)}
        onClose={() => setDirectAction(null)}
        onConfirm={() => void handleConfirmDirectAction()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  headerLeft: {
    flex: 1,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.blue,
  },
  ctaBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.white,
  },
  adminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.purpleBg,
    borderWidth: 1,
    borderColor: Colors.purpleBorder,
  },
  adminBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.purple,
  },
  directWrap: {
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  directHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  directTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.purple,
  },
  directCard: {
    gap: 6,
  },
  directBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: -6,
    marginBottom: 8,
  },
  directAcceptBtn: {
    flex: 1,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.white,
  },
  directRejectBtn: {
    paddingHorizontal: 16,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  directRejectText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.rose,
  },
  pressed: {
    opacity: 0.85,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    marginTop: Spacing.md,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    height: 36,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentActive: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: Colors.textPrimary,
  },
  filterRow: {
    gap: 8,
    paddingTop: Spacing.md,
    paddingBottom: 4,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.cyan,
  },
  banner: {
    marginTop: Spacing.sm,
    padding: Spacing.sm,
    borderRadius: Radius.sm,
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
    fontWeight: '600',
  },
  bannerTextSuccess: {
    color: '#6EE7B7',
  },
  bannerTextError: {
    color: '#FDA4AF',
  },
  listWrap: {
    flex: 1,
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
});

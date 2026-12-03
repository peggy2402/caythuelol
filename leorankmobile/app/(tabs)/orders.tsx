import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Briefcase, ClipboardList, PackageOpen } from 'lucide-react-native';

import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { OrderCard } from '@/components/ui/OrderCard';
import { SUPPORTED_GAMES, type GameCode } from '@/constants/games';
import { useAppDataStore } from '@/stores/useAppDataStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { Colors, formatVnd, Radius, Spacing } from '@/theme/tokens';
import type { MobileOrder } from '@/types/models';

type GameFilter = 'ALL' | GameCode;
type BoosterTabMode = 'my-orders' | 'market';

export default function OrdersScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ game?: string; mode?: string }>();
  const user = useAuthStore((s) => s.user);
  const isBooster = user?.role === 'BOOSTER';

  const orders = useAppDataStore((s) => s.orders);
  const marketJobs = useAppDataStore((s) => s.marketJobs);
  const loadingOrders = useAppDataStore((s) => s.loadingOrders);
  const loadingMarket = useAppDataStore((s) => s.loadingMarket);
  const claimingJobId = useAppDataStore((s) => s.claimingJobId);
  const refreshOrders = useAppDataStore((s) => s.refreshOrders);
  const refreshMarketJobs = useAppDataStore((s) => s.refreshMarketJobs);
  const claimJob = useAppDataStore((s) => s.claimJob);

  const [selectedGame, setSelectedGame] = useState<GameFilter>('ALL');
  const [boosterMode, setBoosterMode] = useState<BoosterTabMode>('my-orders');
  const [jobToClaim, setJobToClaim] = useState<MobileOrder | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (params.game && SUPPORTED_GAMES.some((g) => g.code === params.game)) {
      setSelectedGame(params.game as GameCode);
    }
    if (params.mode === 'market' && isBooster) {
      setBoosterMode('market');
    }
  }, [params.game, params.mode, isBooster]);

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
  }, [jobToClaim, claimJob]);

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

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Screen Header */}
      <View style={styles.header}>
        <Text style={styles.title}>
          {isBooster ? 'Quản lý đơn & Chợ việc' : 'Đơn hàng của tôi'}
        </Text>
        <Text style={styles.subtitle}>
          Lọc theo tựa game và theo dõi tiến độ trực tiếp
        </Text>

        {/* Booster Mode Switcher */}
        {isBooster ? (
          <View style={styles.segmentWrap}>
            <Pressable
              onPress={() => setBoosterMode('my-orders')}
              style={[
                styles.segmentBtn,
                boosterMode === 'my-orders' ? styles.segmentActive : null,
              ]}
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
              style={[
                styles.segmentBtn,
                boosterMode === 'market' ? styles.segmentActive : null,
              ]}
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
                Chợ nhận đơn ({marketJobs.length})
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
            style={[
              styles.filterChip,
              selectedGame === 'ALL' ? styles.filterChipActive : null,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                selectedGame === 'ALL' ? styles.filterTextActive : null,
              ]}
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
                style={[
                  styles.filterChip,
                  active ? styles.filterChipActive : null,
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active ? styles.filterTextActive : null,
                  ]}
                >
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
              feedbackBanner.tone === 'success'
                ? styles.bannerSuccess
                : styles.bannerError,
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
      </View>

      {/* Virtualized FlashList */}
      <View style={styles.listWrap}>
        <FlashList
          data={filteredList}
          keyExtractor={(item) => item.id}
          renderItem={renderOrderItem}
          estimatedItemSize={150}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void handleRefresh()}
              tintColor={Colors.cyan}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <PackageOpen size={30} color={Colors.textMuted} />
              <Text style={styles.emptyTitle}>Không có đơn hàng nào</Text>
              <Text style={styles.emptyDesc}>
                Kéo xuống để làm mới hoặc chọn lại bộ lọc tựa game khác.
              </Text>
            </View>
          }
        />
      </View>

      {/* Custom Claim Confirmation Modal (Zero native Alert.alert) */}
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
    paddingHorizontal: 13,
    paddingVertical: 7,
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
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 56,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  emptyDesc: {
    fontSize: 12,
    color: Colors.textMuted,
    textAlign: 'center',
  },
});

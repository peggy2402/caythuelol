import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  CheckCircle2,
  Search,
  Star,
  Trophy,
  UserCircle2,
  Users,
} from 'lucide-react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { getGameMeta, SUPPORTED_GAMES, type GameCode } from '@/shared/constants/games';
import { bookingService } from '../services/booking.service';
import type { BoosterMarketplaceItem } from '../types/booking.types';

export function BoostersListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ game?: string }>();
  const initialGame: GameCode | 'ALL' =
    params.game && SUPPORTED_GAMES.some((g) => g.code === params.game)
      ? (params.game as GameCode)
      : 'ALL';

  const [selectedGame, setSelectedGame] = useState<GameCode | 'ALL'>(initialGame);
  const [search, setSearch] = useState('');
  const [boosters, setBoosters] = useState<BoosterMarketplaceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadBoosters = useCallback(async () => {
    setLoading(true);
    try {
      const list = await bookingService.listBoosters({
        game: selectedGame,
        search,
        limit: 40,
      });
      setBoosters(list);
    } catch {
      setBoosters([]);
    } finally {
      setLoading(false);
    }
  }, [selectedGame, search]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadBoosters();
    }, 150);
    return () => clearTimeout(t);
  }, [loadBoosters]);

  const handleHireBooster = useCallback(
    (booster: BoosterMarketplaceItem) => {
      const targetGame =
        selectedGame !== 'ALL' ? selectedGame : (booster.games[0] ?? 'LOL');
      router.push({
        pathname: '/book',
        params: {
          game: targetGame,
          boosterId: booster.id,
          boosterName: booster.username,
        },
      });
    },
    [router, selectedGame]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.backBtn}>
          <ArrowLeft size={20} color={Colors.textPrimary} />
        </Pressable>
        <View style={styles.topTitleWrap}>
          <Text style={styles.topTitle}>Đội ngũ Booster LeoRank</Text>
          <Text style={styles.topSubtitle}>Chọn cao thủ uy tín theo đúng tựa game bạn cần</Text>
        </View>
      </View>

      {/* Search & Multi-Game Filters */}
      <View style={styles.filterBlock}>
        <View style={styles.searchWrap}>
          <Search size={16} color={Colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Tìm theo tên Booster..."
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          <Pressable
            onPress={() => setSelectedGame('ALL')}
            style={[styles.chip, selectedGame === 'ALL' ? styles.chipActive : null]}
          >
            <Text style={[styles.chipText, selectedGame === 'ALL' ? styles.chipTextActive : null]}>
              Tất cả
            </Text>
          </Pressable>
          {SUPPORTED_GAMES.map((g) => {
            const active = selectedGame === g.code;
            return (
              <Pressable
                key={g.code}
                onPress={() => setSelectedGame(g.code)}
                style={[styles.chip, active ? styles.chipActive : null]}
              >
                <Text style={[styles.chipText, active ? styles.chipTextActive : null]}>
                  {g.shortName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading && boosters.length === 0 ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.cyan} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={() => void loadBoosters()}
              tintColor={Colors.cyan}
            />
          }
        >
          {boosters.length === 0 ? (
            <EmptyState
              boxed
              icon={<Users size={28} color={Colors.textMuted} />}
              title="Không tìm thấy Booster phù hợp"
              description="Thử đổi tựa game lọc hoặc xóa từ khóa tìm kiếm."
            />
          ) : (
            boosters.map((b) => (
              <View key={b.id} style={styles.card}>
                <View style={styles.cardTop}>
                  {b.avatarUrl ? (
                    <Image
                      source={{ uri: b.avatarUrl }}
                      style={styles.avatar}
                      contentFit="cover"
                    />
                  ) : (
                    <View style={styles.avatarFallback}>
                      <UserCircle2 size={28} color={Colors.cyan} />
                    </View>
                  )}

                  <View style={styles.cardInfo}>
                    <View style={styles.nameRow}>
                      <Text style={styles.name} numberOfLines={1}>
                        {b.username}
                      </Text>
                      <View
                        style={[
                          styles.statusDot,
                          { backgroundColor: b.isReady ? Colors.emerald : Colors.textMuted },
                        ]}
                      />
                    </View>

                    <View style={styles.statsRow}>
                      <View style={styles.statBadge}>
                        <Star size={12} color={Colors.amber} fill={Colors.amber} />
                        <Text style={styles.statText}>{b.rating.toFixed(1)}</Text>
                      </View>
                      <View style={styles.statBadge}>
                        <Trophy size={12} color={Colors.cyan} />
                        <Text style={styles.statText}>{b.completedOrders} đơn</Text>
                      </View>
                      {b.peakRank ? (
                        <Text style={styles.rankText} numberOfLines={1}>
                          Peak: {b.peakRank}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>

                <View style={styles.gamesRow}>
                  {b.games.map((gCode) => {
                    const meta = getGameMeta(gCode);
                    return (
                      <View
                        key={gCode}
                        style={[
                          styles.gamePill,
                          { backgroundColor: meta.badgeBg, borderColor: meta.badgeBorder },
                        ]}
                      >
                        <Text style={[styles.gamePillText, { color: meta.accentColor }]}>
                          {meta.shortName}
                        </Text>
                      </View>
                    );
                  })}
                </View>

                <Pressable
                  onPress={() => handleHireBooster(b)}
                  style={({ pressed }) => [styles.hireBtn, pressed ? styles.pressed : null]}
                >
                  <CheckCircle2 size={15} color={Colors.white} />
                  <Text style={styles.hireBtnText}>Thuê Booster này</Text>
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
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
  filterBlock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    gap: Spacing.sm,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.cyanBg,
    borderColor: Colors.cyanBorder,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.cyan,
  },
  loaderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
  },
  avatarFallback: {
    width: 48,
    height: 48,
    borderRadius: Radius.full,
    backgroundColor: Colors.cyanBg,
    borderWidth: 1,
    borderColor: Colors.cyanBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  rankText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: Colors.purple,
  },
  gamesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  gamePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  gamePillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  hireBtn: {
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
  },
  hireBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

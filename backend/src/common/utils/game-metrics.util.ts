import { Model } from 'mongoose';

const GAME_CODE_ALIASES: Record<string, string> = {
  LMHT: 'LOL',
  LEAGUE: 'LOL',
  LEAGUE_OF_LEGENDS: 'LOL',
  LIENQUAN: 'AOV',
  ARENA_OF_VALOR: 'AOV',
  DTCL: 'TFT',
  TEAMFIGHT_TACTICS: 'TFT',
  TOCCHIEN: 'WILDRIFT',
  WILD_RIFT: 'WILDRIFT',
  VAL: 'VALORANT',
  VALMOBILE: 'VALMOBILE',
  VALORANT_MOBILE: 'VALMOBILE',
  CSGO: 'CS2',
  COUNTER_STRIKE_2: 'CS2',
};

export function normalizeGameMetricCode(raw: unknown): string {
  const upper = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, '_');
  if (!upper) return '';
  return GAME_CODE_ALIASES[upper] || upper;
}

export interface ComputedGameMetric {
  totalOrders: number;
  recentOrders: number;
  totalReviews: number;
  averageRating: number;
  activeBoosters: number;
}

/**
 * Tính toán chỉ số thực tế theo từng tựa game từ Order (loại trừ đơn test),
 * BoosterProfile và User.booster_info.service_settings.selectedGames.
 */
export async function computeGameMetricsMap(
  orderModel: Model<any>,
  boosterProfileModel: Model<any>,
  userModel: Model<any>,
  orderNotTestFilter: Record<string, any>,
): Promise<Record<string, ComputedGameMetric>> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [orderAgg, boosterProfiles, boosterUsers] = await Promise.all([
    orderModel.aggregate([
      { $match: orderNotTestFilter },
      {
        $project: {
          gameCode: {
            $toUpper: {
              $ifNull: [
                '$snapshot.gameCode',
                { $ifNull: ['$details.game', { $ifNull: ['$details.gameCode', '$serviceType'] }] },
              ],
            },
          },
          rating: '$rating.stars',
          createdAt: 1,
        },
      },
      {
        $group: {
          _id: '$gameCode',
          totalOrders: { $sum: 1 },
          recentOrders: {
            $sum: {
              $cond: [{ $gte: ['$createdAt', thirtyDaysAgo] }, 1, 0],
            },
          },
          totalReviews: {
            $sum: {
              $cond: [{ $and: [{ $ne: ['$rating', null] }, { $gt: ['$rating', 0] }] }, 1, 0],
            },
          },
          ratingSum: {
            $sum: {
              $cond: [{ $and: [{ $ne: ['$rating', null] }, { $gt: ['$rating', 0] }] }, '$rating', 0],
            },
          },
        },
      },
    ]),
    boosterProfileModel
      .find({ is_active: true })
      .select('userId games.gameCode')
      .lean(),
    userModel
      .find({
        role: 'BOOSTER',
        isTestAccount: { $ne: true },
        'booster_info.isReady': { $ne: false },
      })
      .select('_id booster_info.main_games booster_info.service_settings.selectedGames')
      .lean(),
  ]);

  const result: Record<string, ComputedGameMetric & { _ratingSum?: number }> = {};

  const ensureEntry = (code: string) => {
    if (!result[code]) {
      result[code] = {
        totalOrders: 0,
        recentOrders: 0,
        totalReviews: 0,
        averageRating: 0,
        activeBoosters: 0,
        _ratingSum: 0,
      };
    }
    return result[code];
  };

  for (const item of orderAgg) {
    const code = normalizeGameMetricCode(item?._id);
    if (!code) continue;
    const entry = ensureEntry(code);
    entry.totalOrders += Number(item.totalOrders || 0);
    entry.recentOrders += Number(item.recentOrders || 0);
    entry.totalReviews += Number(item.totalReviews || 0);
    entry._ratingSum = (entry._ratingSum || 0) + Number(item.ratingSum || 0);
  }

  // Deduplicate active boosters per game by userId across BoosterProfile and User
  const boostersByGame = new Map<string, Set<string>>();
  const addBoosterForGame = (rawCode: unknown, uid: unknown) => {
    const code = normalizeGameMetricCode(rawCode);
    const idStr = String(uid || '').trim();
    if (!code || !idStr) return;
    if (!boostersByGame.has(code)) boostersByGame.set(code, new Set());
    boostersByGame.get(code)!.add(idStr);
  };

  for (const bp of boosterProfiles as any[]) {
    for (const g of bp?.games || []) {
      addBoosterForGame(g?.gameCode, bp.userId);
    }
  }
  for (const u of boosterUsers as any[]) {
    for (const g of u?.booster_info?.main_games || []) {
      addBoosterForGame(g, u._id);
    }
    for (const g of u?.booster_info?.service_settings?.selectedGames || []) {
      addBoosterForGame(g, u._id);
    }
  }

  for (const [code, uidSet] of boostersByGame.entries()) {
    const entry = ensureEntry(code);
    entry.activeBoosters = uidSet.size;
  }

  const finalMap: Record<string, ComputedGameMetric> = {};
  for (const [code, entry] of Object.entries(result)) {
    const sum = entry._ratingSum || 0;
    finalMap[code] = {
      totalOrders: entry.totalOrders,
      recentOrders: entry.recentOrders,
      totalReviews: entry.totalReviews,
      averageRating:
        entry.totalReviews > 0 ? Number((sum / entry.totalReviews).toFixed(1)) : 0,
      activeBoosters: entry.activeBoosters,
    };
  }

  return finalMap;
}

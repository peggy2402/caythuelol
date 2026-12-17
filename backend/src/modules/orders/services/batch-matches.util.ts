/**
 * Pure helper cho endpoint POST /api/orders/:orderId/matches/batch.
 * Chuẩn hóa ID trận đấu, loại trùng nội bộ payload và loại trùng với các trận đã lưu trong đơn.
 */

export type SkipReason = 'DUPLICATE_IN_ORDER' | 'DUPLICATE_IN_PAYLOAD';

export interface SkippedMatchItem {
  matchId: string;
  reason: SkipReason;
}

export interface PartitionBatchResult<T = any> {
  toInsert: Array<{ item: T; normalizedId: string; rawId: string }>;
  addedIds: string[];
  skipped: SkippedMatchItem[];
}

export function extractMatchRawId(m: any): string {
  const raw =
    m?.riotMatchId ||
    m?.matchId ||
    m?.detail?.metadata?.matchid ||
    m?.detail?.metadata?.matchId ||
    '';
  return String(raw).trim();
}

export function normalizeMatchId(id: string): string {
  return String(id || '').trim().toLowerCase();
}

export function collectExistingNormalizedIds(existingMatches: any[]): Set<string> {
  const set = new Set<string>();
  if (!Array.isArray(existingMatches)) return set;

  for (const m of existingMatches) {
    const candidates = [
      m?.riotMatchId,
      m?.matchId,
      m?.detail?.metadata?.matchid,
      m?.detail?.metadata?.matchId,
    ];
    for (const c of candidates) {
      const norm = normalizeMatchId(c);
      if (norm) set.add(norm);
    }
  }
  return set;
}

export function partitionBatchMatches<T = any>(
  existingMatches: any[],
  incomingMatches: T[],
): PartitionBatchResult<T> {
  const existingIds = collectExistingNormalizedIds(existingMatches);
  const seenPayloadIds = new Set<string>();

  const toInsert: Array<{ item: T; normalizedId: string; rawId: string }> = [];
  const addedIds: string[] = [];
  const skipped: SkippedMatchItem[] = [];

  for (const item of incomingMatches) {
    const rawId = extractMatchRawId(item);
    const normId = normalizeMatchId(rawId);

    if (normId) {
      if (existingIds.has(normId)) {
        skipped.push({ matchId: rawId, reason: 'DUPLICATE_IN_ORDER' });
        continue;
      }
      if (seenPayloadIds.has(normId)) {
        skipped.push({ matchId: rawId, reason: 'DUPLICATE_IN_PAYLOAD' });
        continue;
      }
      seenPayloadIds.add(normId);
    }

    toInsert.push({ item, normalizedId: normId, rawId });
    if (rawId) addedIds.push(rawId);
  }

  return { toInsert, addedIds, skipped };
}

import { NextRequest, NextResponse } from 'next/server';
import {
  TargetLanguage,
  VIETNAMESE_DIACRITIC_REGEX,
  translateInstant,
  protectTermsForTranslation,
  restoreProtectedTerms,
} from '@/lib/i18n/glossary';

export const runtime = 'nodejs';

const LANG_TO_GOOGLE_CODE: Record<TargetLanguage, string> = {
  en: 'en',
  kr: 'ko',
  jp: 'ja',
};

// Persistent in-memory server cache (shared across all requests in the Node process)
const MAX_CACHE_ENTRIES = 25000;
const serverCache = new Map<string, string>();

// Cooldown tracker: if Google rate-limits (429), immediately route to MyMemory for 5 minutes
let googleCooldownUntil = 0;

function setCache(key: string, value: string) {
  if (serverCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = serverCache.keys().next().value;
    if (firstKey) serverCache.delete(firstKey);
  }
  serverCache.set(key, value);
}

const CHUNK_DELIMITER = '\n⸻999⸻\n';
const CHUNK_SPLIT_REGEX = /\s*⸻\s*999\s*⸻\s*/;

async function callGoogleTranslateSingle(text: string, tl: string): Promise<string> {
  if (Date.now() < googleCooldownUntil) {
    throw new Error('GOOGLE_COOLDOWN');
  }

  const params = new URLSearchParams({
    client: 'gtx',
    sl: 'vi',
    tl,
    dt: 't',
    q: text,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch('https://translate.googleapis.com/translate_a/single', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent': 'Mozilla/5.0',
      },
      body: params.toString(),
      signal: controller.signal,
    });

    if (res.status === 429 || res.status === 403 || res.status === 503) {
      googleCooldownUntil = Date.now() + 5 * 60 * 1000;
      throw new Error(`GOOGLE_RATE_LIMIT_${res.status}`);
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) {
      throw new Error('Unexpected translation response');
    }

    return data[0]
      .map((part: any) => (Array.isArray(part) && typeof part[0] === 'string' ? part[0] : ''))
      .join('');
  } finally {
    clearTimeout(timeout);
  }
}

async function callMyMemorySingle(text: string, tl: string): Promise<string | null> {
  // MyMemory single query limit is ~500 chars; keep well below it
  if (!text || text.length > 480) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=vi|${tl}&de=contact@leorankgg.vn`;

    const res = await fetch(url, {
      headers: { 'User-Agent': 'LeoRank-I18n/1.0' },
      signal: controller.signal,
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data?.responseStatus !== 200) return null;

    const translated = data?.responseData?.translatedText;
    if (typeof translated !== 'string' || !translated.trim()) return null;
    if (/MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(translated)) return null;

    return translated.trim();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function isValidTranslation(original: string, candidate: string | null): candidate is string {
  if (!candidate) return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (trimmed === original.trim()) return false;
  // If original had Vietnamese diacritics and result STILL has Vietnamese diacritics, reject as untranslated
  if (
    VIETNAMESE_DIACRITIC_REGEX.test(original) &&
    VIETNAMESE_DIACRITIC_REGEX.test(trimmed) &&
    trimmed.toLowerCase() === original.trim().toLowerCase()
  ) {
    return false;
  }
  return true;
}

type PendingItem = {
  original: string;
  masked: string;
  tokens: Array<{ token: string; value: string }>;
};

async function translateIndividualFallback(
  items: PendingItem[],
  tl: string
): Promise<Array<string | null>> {
  const results: Array<string | null> = new Array(items.length).fill(null);
  const CONCURRENCY = 6;

  for (let i = 0; i < items.length; i += CONCURRENCY) {
    const slice = items.slice(i, i + CONCURRENCY);
    const out = await Promise.all(
      slice.map(async (item) => {
        // Try Google first only if not in cooldown
        if (Date.now() >= googleCooldownUntil) {
          try {
            const g = await callGoogleTranslateSingle(item.masked, tl);
            const restored = restoreProtectedTerms(g.trim(), item.tokens);
            if (isValidTranslation(item.original, restored)) return restored;
          } catch {
            // Fall through to MyMemory
          }
        }

        // Secondary provider: MyMemory
        const m = await callMyMemorySingle(item.masked, tl);
        if (m) {
          const restored = restoreProtectedTerms(m, item.tokens);
          if (isValidTranslation(item.original, restored)) return restored;
        }

        return null;
      })
    );

    out.forEach((val, idx) => {
      results[i + idx] = val;
    });
  }

  return results;
}

async function translateBatchChunk(
  items: PendingItem[],
  tl: string
): Promise<Array<string | null>> {
  if (items.length === 0) return [];

  // If Google is NOT rate-limited, try fast batched call first
  if (Date.now() >= googleCooldownUntil) {
    if (items.length === 1) {
      try {
        const translated = await callGoogleTranslateSingle(items[0].masked, tl);
        const restored = restoreProtectedTerms(translated.trim(), items[0].tokens);
        if (isValidTranslation(items[0].original, restored)) return [restored];
      } catch {
        // Fall through to MyMemory fallback
      }
    } else {
      try {
        const joined = items.map((i) => i.masked).join(CHUNK_DELIMITER);
        const translatedFull = await callGoogleTranslateSingle(joined, tl);
        const parts = translatedFull.split(CHUNK_SPLIT_REGEX);

        if (parts.length === items.length) {
          return parts.map((p, idx) => {
            const restored = restoreProtectedTerms(p.trim(), items[idx].tokens);
            return isValidTranslation(items[idx].original, restored) ? restored : null;
          });
        }
      } catch {
        // Fall through to individual multi-provider fallback
      }
    }
  }

  return translateIndividualFallback(items, tl);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const target = body?.target as TargetLanguage;
    const rawTexts = body?.texts;

    if (!target || !(target in LANG_TO_GOOGLE_CODE)) {
      return NextResponse.json({ error: 'Invalid target language' }, { status: 400 });
    }

    if (!Array.isArray(rawTexts) || rawTexts.length === 0) {
      return NextResponse.json({ translations: {} });
    }

    // Deduplicate and bound per request
    const uniqueTexts: string[] = [];
    const seen = new Set<string>();
    for (const item of rawTexts) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || trimmed.length > 2000 || seen.has(trimmed)) continue;
      seen.add(trimmed);
      uniqueTexts.push(trimmed);
      if (uniqueTexts.length >= 250) break;
    }

    const translations: Record<string, string> = {};
    const pending: PendingItem[] = [];

    for (const text of uniqueTexts) {
      // 1. Instant glossary / rank / schedule pattern hit
      const instant = translateInstant(text, target);
      if (instant) {
        translations[text] = instant;
        continue;
      }

      // 2. Server memory cache hit
      const cacheKey = `${target}::${text}`;
      const cached = serverCache.get(cacheKey);
      if (cached) {
        translations[text] = cached;
        continue;
      }

      // 3. Queue for batch translation with protected esports terms
      const { masked, tokens } = protectTermsForTranslation(text, target);
      pending.push({ original: text, masked, tokens });
    }

    if (pending.length > 0) {
      const googleCode = LANG_TO_GOOGLE_CODE[target];

      // Group pending items into chunks of max ~3400 chars or 32 items each
      const chunks: Array<PendingItem[]> = [];
      let currentChunk: PendingItem[] = [];
      let currentLen = 0;

      for (const item of pending) {
        if (
          currentChunk.length > 0 &&
          (currentLen + item.masked.length > 3400 || currentChunk.length >= 32)
        ) {
          chunks.push(currentChunk);
          currentChunk = [];
          currentLen = 0;
        }
        currentChunk.push(item);
        currentLen += item.masked.length + CHUNK_DELIMITER.length;
      }
      if (currentChunk.length > 0) chunks.push(currentChunk);

      const CONCURRENCY = 6;
      for (let i = 0; i < chunks.length; i += CONCURRENCY) {
        const slice = chunks.slice(i, i + CONCURRENCY);
        const results = await Promise.all(
          slice.map((chunk) => translateBatchChunk(chunk, googleCode))
        );

        slice.forEach((chunk, sliceIdx) => {
          const translatedList = results[sliceIdx];
          chunk.forEach((item, itemIdx) => {
            const finalText = translatedList[itemIdx];
            // Only emit and cache genuine translations (NEVER poison cache with raw Vietnamese!)
            if (isValidTranslation(item.original, finalText)) {
              translations[item.original] = finalText;
              setCache(`${target}::${item.original}`, finalText);
            }
          });
        });
      }
    }

    return NextResponse.json({ translations });
  } catch (error) {
    console.error('[i18n-translate] Error:', error);
    return NextResponse.json({ translations: {} }, { status: 200 });
  }
}

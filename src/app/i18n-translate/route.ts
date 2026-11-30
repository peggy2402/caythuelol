import { NextRequest, NextResponse } from 'next/server';
import {
  TargetLanguage,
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
  const params = new URLSearchParams({
    client: 'gtx',
    sl: 'vi',
    tl,
    dt: 't',
    q: text,
  });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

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

async function translateBatchChunk(
  items: Array<{ original: string; masked: string; tokens: Array<{ token: string; value: string }> }>,
  tl: string
): Promise<string[]> {
  if (items.length === 0) return [];
  if (items.length === 1) {
    try {
      const translated = await callGoogleTranslateSingle(items[0].masked, tl);
      return [restoreProtectedTerms(translated.trim(), items[0].tokens)];
    } catch {
      return [items[0].original];
    }
  }

  try {
    const joined = items.map((i) => i.masked).join(CHUNK_DELIMITER);
    const translatedFull = await callGoogleTranslateSingle(joined, tl);
    const parts = translatedFull.split(CHUNK_SPLIT_REGEX);

    if (parts.length === items.length) {
      return parts.map((p, idx) => restoreProtectedTerms(p.trim(), items[idx].tokens));
    }
  } catch {
    // Fall through to individual fallback below
  }

  // Safe fallback if delimiter count mismatched or batch failed: translate individually
  return Promise.all(
    items.map(async (item) => {
      try {
        const t = await callGoogleTranslateSingle(item.masked, tl);
        return restoreProtectedTerms(t.trim(), item.tokens);
      } catch {
        return item.original;
      }
    })
  );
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
    const pending: Array<{
      original: string;
      masked: string;
      tokens: Array<{ token: string; value: string }>;
    }> = [];

    for (const text of uniqueTexts) {
      // 1. Instant glossary / rank pattern hit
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
      const chunks: Array<typeof pending> = [];
      let currentChunk: typeof pending = [];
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

      // Process chunks with bounded concurrency (max 6 parallel requests)
      const CONCURRENCY = 6;
      for (let i = 0; i < chunks.length; i += CONCURRENCY) {
        const slice = chunks.slice(i, i + CONCURRENCY);
        const results = await Promise.all(
          slice.map((chunk) => translateBatchChunk(chunk, googleCode))
        );

        slice.forEach((chunk, sliceIdx) => {
          const translatedList = results[sliceIdx];
          chunk.forEach((item, itemIdx) => {
            const finalText = translatedList[itemIdx] || item.original;
            translations[item.original] = finalText;
            if (finalText !== item.original) {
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

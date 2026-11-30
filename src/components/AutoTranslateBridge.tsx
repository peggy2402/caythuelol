'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/lib/i18n';
import {
  TargetLanguage,
  needsTranslation,
  translateInstant,
} from '@/lib/i18n/glossary';

const CACHE_PREFIX = 'leorank_i18n_v3_';
const LEGACY_CACHE_PREFIXES = ['leorank_i18n_v1_', 'leorank_i18n_v2_'];
const MAX_LOCAL_CACHE_ENTRIES = 2500;
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

const EXCLUDED_TEXT_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'NOSCRIPT',
  'SVG',
  'CODE',
  'PRE',
  'TEXTAREA',
  'IFRAME',
]);

// Global WeakMaps survive re-renders & language switches without leaking memory
const originalTextMap = new WeakMap<Text, string>();
const writtenTextMap = new WeakMap<Text, string>();
const trackedTextNodes = new Set<Text>();

const originalAttrMap = new WeakMap<Element, Map<string, string>>();
const writtenAttrMap = new WeakMap<Element, Map<string, string>>();
const trackedAttrElements = new Set<Element>();

// Per-language in-memory cache mirrored to localStorage
const memCache: Record<TargetLanguage, Map<string, string>> = {
  en: new Map(),
  kr: new Map(),
  jp: new Map(),
};
const loadedFromStorage: Record<TargetLanguage, boolean> = {
  en: false,
  kr: false,
  jp: false,
};
const saveTimers: Partial<Record<TargetLanguage, ReturnType<typeof setTimeout>>> = {};

let originalDocTitle: string | null = null;
let writtenDocTitle: string | null = null;

function ensureCacheLoaded(lang: TargetLanguage) {
  if (loadedFromStorage[lang] || typeof window === 'undefined') return;
  loadedFromStorage[lang] = true;
  try {
    // Purge legacy caches so old untranslated entries cannot linger
    for (const prefix of LEGACY_CACHE_PREFIXES) {
      localStorage.removeItem(`${prefix}${lang}`);
    }
    const raw = localStorage.getItem(`${CACHE_PREFIX}${lang}`);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' && v.trim() && v.trim() !== k.trim()) {
          memCache[lang].set(k, v);
        }
      }
    }
  } catch {
    // Ignore corrupt localStorage entries
  }
}

function persistCache(lang: TargetLanguage) {
  if (typeof window === 'undefined') return;
  if (saveTimers[lang]) clearTimeout(saveTimers[lang]);
  saveTimers[lang] = setTimeout(() => {
    try {
      const map = memCache[lang];
      // Trim oldest entries if over limit
      while (map.size > MAX_LOCAL_CACHE_ENTRIES) {
        const firstKey = map.keys().next().value;
        if (!firstKey) break;
        map.delete(firstKey);
      }
      const obj: Record<string, string> = {};
      map.forEach((v, k) => {
        obj[k] = v;
      });
      localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(obj));
    } catch {
      // Ignore quota errors
    }
  }, 400);
}

function isExcludedTextNode(node: Text): boolean {
  let el: Element | null = node.parentElement;
  while (el) {
    if (EXCLUDED_TEXT_TAGS.has(el.tagName)) return true;
    if (el.getAttribute('data-no-translate') === 'true') return true;
    if (el.getAttribute('contenteditable') === 'true') return true;
    el = el.parentElement;
  }
  return false;
}

function isExcludedAttrElement(el: Element): boolean {
  let cur: Element | null = el;
  while (cur) {
    if (cur.tagName === 'SCRIPT' || cur.tagName === 'STYLE' || cur.tagName === 'NOSCRIPT') {
      return true;
    }
    if (cur.getAttribute('data-no-translate') === 'true') return true;
    cur = cur.parentElement;
  }
  return false;
}

function preserveWhitespace(originalRaw: string, translatedTrimmed: string): string {
  const lead = originalRaw.match(/^\s*/)?.[0] || '';
  const trail = originalRaw.match(/\s*$/)?.[0] || '';
  return `${lead}${translatedTrimmed.trim()}${trail}`;
}

function lookupSync(raw: string, lang: TargetLanguage): string | null {
  const instant = translateInstant(raw, lang);
  if (instant !== null) return instant;

  const trimmed = raw.trim();
  const cached = memCache[lang].get(trimmed);
  if (cached) {
    return preserveWhitespace(raw, cached);
  }
  return null;
}

function restoreAllToOriginal() {
  trackedTextNodes.forEach((node) => {
    if (!node.isConnected) {
      trackedTextNodes.delete(node);
      return;
    }
    const orig = originalTextMap.get(node);
    const written = writtenTextMap.get(node);
    if (orig !== undefined && written !== undefined && node.nodeValue === written) {
      node.nodeValue = orig;
    }
    writtenTextMap.delete(node);
  });

  trackedAttrElements.forEach((el) => {
    if (!el.isConnected) {
      trackedAttrElements.delete(el);
      return;
    }
    const origMap = originalAttrMap.get(el);
    const writMap = writtenAttrMap.get(el);
    if (origMap && writMap) {
      writMap.forEach((writtenVal, attr) => {
        const origVal = origMap.get(attr);
        if (origVal !== undefined && el.getAttribute(attr) === writtenVal) {
          el.setAttribute(attr, origVal);
        }
      });
      writMap.clear();
    }
  });

  if (originalDocTitle && writtenDocTitle && document.title === writtenDocTitle) {
    document.title = originalDocTitle;
    writtenDocTitle = null;
  }
}

export default function AutoTranslateBridge() {
  const { language } = useLanguage();
  const pathname = usePathname();
  const generationRef = useRef(0);
  const inFlightSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const gen = ++generationRef.current;
    inFlightSetRef.current.clear();

    // Update <html lang="...">
    const htmlLang = language === 'kr' ? 'ko' : language === 'jp' ? 'ja' : language;
    document.documentElement.lang = htmlLang;

    if (language === 'vi') {
      restoreAllToOriginal();
      return;
    }

    const targetLang: TargetLanguage = language;
    ensureCacheLoaded(targetLang);

    // Pending DOM targets waiting on batch API translation: trimmedVi -> list of callbacks
    const pendingTargets = new Map<string, Array<(translated: string) => void>>();
    const inFlightCallbacks = new Map<string, Array<(translated: string) => void>>();
    let flushTimer: ReturnType<typeof setTimeout> | null = null;
    let scanTimer: ReturnType<typeof setTimeout> | null = null;

    const queueForServer = (trimmedVi: string, applyFn: (translated: string) => void) => {
      // If already in-flight, attach callback directly so every duplicate node updates when resolved
      const activeCbs = inFlightCallbacks.get(trimmedVi);
      if (activeCbs) {
        activeCbs.push(applyFn);
        return;
      }

      const existing = pendingTargets.get(trimmedVi);
      if (existing) {
        existing.push(applyFn);
      } else {
        pendingTargets.set(trimmedVi, [applyFn]);
      }

      if (!flushTimer) {
        flushTimer = setTimeout(() => {
          flushTimer = null;
          flushPending();
        }, 25);
      }
    };

    const flushPending = async () => {
      if (gen !== generationRef.current || pendingTargets.size === 0) return;

      // Take snapshot of queued entries not already in flight
      const batchTexts: string[] = [];

      for (const [text, cbs] of pendingTargets.entries()) {
        // Re-check cache in case another batch populated it
        const cached = memCache[targetLang].get(text);
        if (cached) {
          cbs.forEach((fn) => fn(cached));
          pendingTargets.delete(text);
          continue;
        }
        const activeCbs = inFlightCallbacks.get(text);
        if (activeCbs) {
          activeCbs.push(...cbs);
          pendingTargets.delete(text);
          continue;
        }
        batchTexts.push(text);
        inFlightCallbacks.set(text, [...cbs]);
        pendingTargets.delete(text);
        if (batchTexts.length >= 250) break;
      }

      // If more remain, schedule another flush
      if (pendingTargets.size > 0 && !flushTimer) {
        flushTimer = setTimeout(() => {
          flushTimer = null;
          flushPending();
        }, 40);
      }

      if (batchTexts.length === 0) return;

      batchTexts.forEach((t) => inFlightSetRef.current.add(t));

      try {
        const res = await fetch('/i18n-translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target: targetLang,
            texts: batchTexts,
          }),
        });

        if (gen !== generationRef.current) return;

        if (res.ok) {
          const data = await res.json();
          const map: Record<string, string> = data?.translations || {};
          let addedCount = 0;

          for (const originalText of batchTexts) {
            const translated = map[originalText];
            if (
              typeof translated === 'string' &&
              translated.trim() &&
              translated.trim() !== originalText.trim()
            ) {
              memCache[targetLang].set(originalText, translated.trim());
              addedCount++;
              const cbs = inFlightCallbacks.get(originalText);
              if (cbs) {
                cbs.forEach((fn) => fn(translated.trim()));
              }
            }
          }

          if (addedCount > 0) {
            persistCache(targetLang);
          }
        }
      } catch {
        // Silent fail — UI stays usable with original text
      } finally {
        batchTexts.forEach((t) => {
          inFlightSetRef.current.delete(t);
          inFlightCallbacks.delete(t);
        });
      }
    };

    const processTextNode = (node: Text) => {
      if (!node.isConnected || isExcludedTextNode(node)) return;

      const current = node.nodeValue ?? '';
      if (!current.trim()) return;

      const lastWritten = writtenTextMap.get(node);
      let sourceText: string;

      if (lastWritten !== undefined && current === lastWritten) {
        // Node still holds our previous translation (e.g. switching kr -> jp)
        const storedOrig = originalTextMap.get(node);
        if (!storedOrig) return;
        sourceText = storedOrig;
      } else {
        // First visit OR React updated the text node natively
        if (!needsTranslation(current)) {
          // React natively rendered a non-Vietnamese string (e.g. via t('key')) -> leave untouched!
          originalTextMap.delete(node);
          writtenTextMap.delete(node);
          trackedTextNodes.delete(node);
          return;
        }
        sourceText = current;
        originalTextMap.set(node, sourceText);
        writtenTextMap.delete(node);
        trackedTextNodes.add(node);
      }

      if (!needsTranslation(sourceText)) return;

      const apply = (translatedTrimmed: string) => {
        if (gen !== generationRef.current || !node.isConnected) return;
        // Verify React hasn't changed the node away from sourceText or lastWritten
        const live = node.nodeValue ?? '';
        const expectedPrev = writtenTextMap.get(node) ?? sourceText;
        if (live !== expectedPrev && live !== sourceText) return;

        const formatted = preserveWhitespace(sourceText, translatedTrimmed);
        if (node.nodeValue !== formatted) {
          writtenTextMap.set(node, formatted);
          node.nodeValue = formatted;
        }
      };

      const syncHit = lookupSync(sourceText, targetLang);
      if (syncHit !== null) {
        if (node.nodeValue !== syncHit) {
          writtenTextMap.set(node, syncHit);
          node.nodeValue = syncHit;
        }
        return;
      }

      queueForServer(sourceText.trim(), apply);
    };

    const processElementAttrs = (el: Element) => {
      if (!el.isConnected || isExcludedAttrElement(el)) return;

      for (const attr of TRANSLATABLE_ATTRS) {
        const current = el.getAttribute(attr);
        if (!current || !current.trim()) continue;

        let origMap = originalAttrMap.get(el);
        let writMap = writtenAttrMap.get(el);
        const lastWritten = writMap?.get(attr);

        let sourceVal: string;
        if (lastWritten !== undefined && current === lastWritten) {
          const storedOrig = origMap?.get(attr);
          if (!storedOrig) continue;
          sourceVal = storedOrig;
        } else {
          if (!needsTranslation(current)) {
            origMap?.delete(attr);
            writMap?.delete(attr);
            continue;
          }
          sourceVal = current;
          if (!origMap) {
            origMap = new Map();
            originalAttrMap.set(el, origMap);
          }
          if (!writMap) {
            writMap = new Map();
            writtenAttrMap.set(el, writMap);
          }
          origMap.set(attr, sourceVal);
          writMap.delete(attr);
          trackedAttrElements.add(el);
        }

        if (!needsTranslation(sourceVal)) continue;

        const applyAttr = (translatedTrimmed: string) => {
          if (gen !== generationRef.current || !el.isConnected) return;
          const live = el.getAttribute(attr);
          const expectedPrev = writtenAttrMap.get(el)?.get(attr) ?? sourceVal;
          if (live !== expectedPrev && live !== sourceVal) return;

          const formatted = preserveWhitespace(sourceVal, translatedTrimmed);
          if (live !== formatted) {
            let wm = writtenAttrMap.get(el);
            if (!wm) {
              wm = new Map();
              writtenAttrMap.set(el, wm);
            }
            wm.set(attr, formatted);
            el.setAttribute(attr, formatted);
          }
        };

        const syncHit = lookupSync(sourceVal, targetLang);
        if (syncHit !== null) {
          if (current !== syncHit) {
            let wm = writtenAttrMap.get(el);
            if (!wm) {
              wm = new Map();
              writtenAttrMap.set(el, wm);
            }
            wm.set(attr, syncHit);
            el.setAttribute(attr, syncHit);
          }
        } else {
          queueForServer(sourceVal.trim(), applyAttr);
        }
      }
    };

    const processDocumentTitle = () => {
      const current = document.title;
      if (!current) return;
      let sourceTitle: string;
      if (writtenDocTitle !== null && current === writtenDocTitle) {
        if (!originalDocTitle) return;
        sourceTitle = originalDocTitle;
      } else {
        if (!needsTranslation(current)) return;
        sourceTitle = current;
        originalDocTitle = current;
        writtenDocTitle = null;
      }

      const syncHit = lookupSync(sourceTitle, targetLang);
      if (syncHit !== null) {
        writtenDocTitle = syncHit;
        document.title = syncHit;
      } else {
        queueForServer(sourceTitle.trim(), (translated) => {
          if (gen !== generationRef.current) return;
          writtenDocTitle = translated;
          document.title = translated;
        });
      }
    };

    const scanRoot = (root: Node) => {
      if (root.nodeType === Node.TEXT_NODE) {
        processTextNode(root as Text);
        return;
      }
      if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) {
        return;
      }

      if (root.nodeType === Node.ELEMENT_NODE) {
        const el = root as Element;
        if (isExcludedAttrElement(el)) return;
        processElementAttrs(el);
      }

      const textWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let currentNode: Node | null = textWalker.nextNode();
      while (currentNode) {
        processTextNode(currentNode as Text);
        currentNode = textWalker.nextNode();
      }

      if (root.nodeType === Node.ELEMENT_NODE) {
        const attrEls = (root as Element).querySelectorAll(
          '[placeholder], [title], [aria-label]'
        );
        attrEls.forEach((el) => processElementAttrs(el));
      }
    };

    const runFullScan = () => {
      if (gen !== generationRef.current || !document.body) return;
      processDocumentTitle();
      scanRoot(document.body);
    };

    const dirtyNodes = new Set<Node>();
    const scheduleDirtyScan = () => {
      if (scanTimer) return;
      scanTimer = setTimeout(() => {
        scanTimer = null;
        if (gen !== generationRef.current) return;
        const nodes = Array.from(dirtyNodes);
        dirtyNodes.clear();
        for (const n of nodes) {
          if (n.isConnected) scanRoot(n);
        }
        processDocumentTitle();
      }, 30);
    };

    // Initial full sweep right away + follow-up sweep after async hydration/API data mounts
    runFullScan();
    const followUp1 = setTimeout(runFullScan, 250);
    const followUp2 = setTimeout(runFullScan, 900);

    const observer = new MutationObserver((mutations) => {
      if (gen !== generationRef.current) return;
      for (const m of mutations) {
        if (m.type === 'characterData') {
          const textNode = m.target as Text;
          if (textNode.nodeValue !== writtenTextMap.get(textNode)) {
            dirtyNodes.add(textNode);
          }
        } else if (m.type === 'attributes' && m.attributeName) {
          const el = m.target as Element;
          const val = el.getAttribute(m.attributeName);
          if (val !== writtenAttrMap.get(el)?.get(m.attributeName)) {
            dirtyNodes.add(el);
          }
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((added) => {
            dirtyNodes.add(added);
          });
        }
      }
      if (dirtyNodes.size > 0) {
        scheduleDirtyScan();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...TRANSLATABLE_ATTRS],
    });

    return () => {
      observer.disconnect();
      if (flushTimer) clearTimeout(flushTimer);
      if (scanTimer) clearTimeout(scanTimer);
      clearTimeout(followUp1);
      clearTimeout(followUp2);
    };
  }, [language, pathname]);

  return null;
}

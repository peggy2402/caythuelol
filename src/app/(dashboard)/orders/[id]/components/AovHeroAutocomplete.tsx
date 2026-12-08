'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import aovHeroesFallback from '@/lib/aov_heroes.json';

export interface AovHeroItem {
  id: string;
  name: string;
  imageUrl?: string;
}

let cachedAovHeroes: AovHeroItem[] | null = null;
let inflightAovHeroesPromise: Promise<AovHeroItem[]> | null = null;

function mapRawHeroList(raw: any[]): AovHeroItem[] {
  return raw
    .filter((h) => h && h.name)
    .map((h) => ({
      id: String(h.id || h.key || h.name),
      name: String(h.name),
      imageUrl: h.imageUrl || h.avatar || h.icon || undefined,
    }));
}

const INITIAL_HEROES: AovHeroItem[] = Array.isArray(aovHeroesFallback)
  ? mapRawHeroList(aovHeroesFallback as any[])
  : [];

async function fetchAovHeroesList(): Promise<AovHeroItem[]> {
  if (cachedAovHeroes) return cachedAovHeroes;
  if (!inflightAovHeroesPromise) {
    inflightAovHeroesPromise = fetch('/api/champions?game=AOV')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          cachedAovHeroes = mapRawHeroList(data);
          return cachedAovHeroes;
        }
        cachedAovHeroes = INITIAL_HEROES;
        return cachedAovHeroes;
      })
      .catch(() => {
        cachedAovHeroes = INITIAL_HEROES;
        return cachedAovHeroes;
      });
  }
  return inflightAovHeroesPromise;
}

function normalizeSearchText(str: string): string {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

function renderHighlightedName(name: string, query: string) {
  const cleanQuery = query.trim();
  if (!cleanQuery) return <span>{name}</span>;

  const normName = normalizeSearchText(name);
  const normQuery = normalizeSearchText(cleanQuery);
  const idx = normName.indexOf(normQuery);
  if (idx === -1) return <span>{name}</span>;

  // Map normalized index back to original string positions safely
  const before = name.slice(0, idx);
  const match = name.slice(idx, idx + cleanQuery.length);
  const after = name.slice(idx + cleanQuery.length);

  return (
    <>
      <span>{before}</span>
      <mark className="bg-amber-500/30 text-amber-300 rounded px-0.5 font-extrabold">
        {match}
      </mark>
      <span>{after}</span>
    </>
  );
}

interface AovHeroAutocompleteProps {
  value: string;
  onChange: (nextName: string) => void;
  placeholder?: string;
  compact?: boolean;
}

export default function AovHeroAutocomplete({
  value,
  onChange,
  placeholder = 'Gõ tên tướng + Tab (VD: Nakroth...)',
  compact = false,
}: AovHeroAutocompleteProps) {
  const [heroes, setHeroes] = useState<AovHeroItem[]>(cachedAovHeroes || INITIAL_HEROES);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;
    fetchAovHeroesList().then((list) => {
      if (mounted && list.length > 0) setHeroes(list);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const matchedHero = useMemo(() => {
    const normVal = normalizeSearchText(value);
    if (!normVal) return null;
    return heroes.find((h) => normalizeSearchText(h.name) === normVal) || null;
  }, [heroes, value]);

  const suggestions = useMemo(() => {
    const normQuery = normalizeSearchText(value);
    if (!normQuery) return heroes.slice(0, 8);

    const startsWith: AovHeroItem[] = [];
    const contains: AovHeroItem[] = [];
    for (const hero of heroes) {
      const normName = normalizeSearchText(hero.name);
      if (normName.startsWith(normQuery)) {
        startsWith.push(hero);
      } else if (normName.includes(normQuery)) {
        contains.push(hero);
      }
    }
    return [...startsWith, ...contains].slice(0, 8);
  }, [heroes, value]);

  useEffect(() => {
    setActiveIndex(0);
  }, [value]);

  const selectHero = (hero: AovHeroItem) => {
    onChange(hero.name);
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (suggestions.length > 0) {
        setActiveIndex((prev) => (prev - 1 + suggestions.length) % suggestions.length);
      }
    } else if (e.key === 'Tab') {
      // Nếu đang gõ dở keyword và có gợi ý khớp -> tự động điền tướng đang highlight rồi cho Tab đi tiếp tự nhiên
      if (isOpen && value.trim() && suggestions.length > 0 && !matchedHero) {
        const picked = suggestions[activeIndex] || suggestions[0];
        if (picked) {
          onChange(picked.name);
        }
      }
      setIsOpen(false);
    } else if (e.key === 'Enter') {
      if (isOpen && suggestions.length > 0) {
        e.preventDefault();
        const picked = suggestions[activeIndex] || suggestions[0];
        if (picked) selectHero(picked);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={`flex items-center gap-2 w-full bg-zinc-950 border rounded-lg transition-colors ${
          isOpen ? 'border-blue-500 ring-1 ring-blue-500/30' : 'border-zinc-700 hover:border-zinc-600'
        } ${compact ? 'px-2 py-1.5' : 'px-2.5 py-2'}`}
      >
        {matchedHero?.imageUrl ? (
          <img
            src={matchedHero.imageUrl}
            alt={matchedHero.name}
            className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} rounded-full object-cover shrink-0 ring-1 ring-amber-400/50`}
          />
        ) : (
          <span
            className={`${compact ? 'w-5 h-5' : 'w-6 h-6'} rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 shrink-0`}
          >
            <Sparkles className="w-3 h-3" />
          </span>
        )}

        <input
          ref={inputRef}
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full min-w-0 bg-transparent text-white placeholder:text-zinc-500 outline-none ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        />

        {value && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              onChange('');
              setIsOpen(true);
              inputRef.current?.focus();
            }}
            className="p-0.5 rounded-md text-zinc-500 hover:text-white hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
            title="Xóa tướng"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown gợi ý tướng có ảnh + highlight keyword + gợi ý phím Tab */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-zinc-900 border border-zinc-700/90 rounded-xl shadow-2xl overflow-hidden">
          <div className="max-h-52 overflow-y-auto py-1">
            {suggestions.map((hero, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={hero.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectHero(hero);
                  }}
                  className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                    isActive ? 'bg-blue-600/25 text-white' : 'text-zinc-300 hover:bg-zinc-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {hero.imageUrl ? (
                      <img
                        src={hero.imageUrl}
                        alt={hero.name}
                        className="w-6 h-6 rounded-full object-cover shrink-0 border border-white/10 bg-zinc-950"
                      />
                    ) : (
                      <div className="w-6 h-6 rounded-full bg-zinc-800 shrink-0" />
                    )}
                    <span className="text-xs font-semibold truncate">
                      {renderHighlightedName(hero.name, value)}
                    </span>
                  </div>

                  {isActive && value.trim() && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-950/90 border border-zinc-700 text-zinc-400 shrink-0 hidden sm:inline">
                      Tab ↵
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

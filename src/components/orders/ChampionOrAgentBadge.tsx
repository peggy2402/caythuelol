'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import aovHeroesData from '@/lib/aov_heroes.json';

// Map O(1) ảnh tướng Liên Quân Mobile (AOV) từ dữ liệu nội bộ aov_heroes.json
const AOV_HERO_IMAGE_MAP: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  const list = Array.isArray(aovHeroesData) ? aovHeroesData : [];
  const normalizeStrip = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

  for (const hero of list as any[]) {
    const url = hero?.imageUrl || hero?.avatar || hero?.icon;
    if (!url) continue;
    for (const candidate of [hero.name, hero.id, hero.key]) {
      if (!candidate) continue;
      const lower = String(candidate).toLowerCase().trim();
      map[lower] = url;
      map[normalizeStrip(lower)] = url;
    }
  }
  return map;
})();

export function resolveAovHeroImage(rawName: string): string | null {
  const lower = (rawName || '').toLowerCase().trim();
  if (!lower) return null;
  if (AOV_HERO_IMAGE_MAP[lower]) return AOV_HERO_IMAGE_MAP[lower];
  const stripped = lower
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]/g, '');
  return AOV_HERO_IMAGE_MAP[stripped] || null;
}

// Map các tên tướng LOL có ID Data Dragon khác với tên hiển thị
const LOL_CHAMPION_ID_MAP: Record<string, string> = {
  wukong: 'MonkeyKing',
  monkeyking: 'MonkeyKing',
  nunu: 'Nunu',
  'nunu&willump': 'Nunu',
  renataglasc: 'Renata',
  renata: 'Renata',
  kaisa: 'Kaisa',
  khazix: 'Khazix',
  chogath: 'Chogath',
  velkoz: 'Velkoz',
  belveth: 'Belveth',
  reksai: 'RekSai',
  kogmaw: 'KogMaw',
  ksante: 'KSante',
  leblanc: 'Leblanc',
  drmundo: 'DrMundo',
  jarvaniv: 'JarvanIV',
  leesin: 'LeeSin',
  masteryi: 'MasterYi',
  missfortune: 'MissFortune',
  tahmkench: 'TahmKench',
  twistedfate: 'TwistedFate',
  xinzhao: 'XinZhao',
  aurelionsol: 'AurelionSol',
  fiddlesticks: 'Fiddlesticks',
};

export function resolveLolChampionId(rawName: string): string {
  const trimmed = (rawName || '').trim();
  const key = trimmed.toLowerCase().replace(/[^a-z0-9&]/g, '');
  if (LOL_CHAMPION_ID_MAP[key]) return LOL_CHAMPION_ID_MAP[key];

  // Chuẩn hóa PascalCase cho các tên còn lại (VD: "aatrox" -> "Aatrox", "Lee Sin" -> "LeeSin")
  const cleaned = trimmed
    .replace(/['’.]/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return cleaned || trimmed;
}

// Cache module-level cho Valorant Agents để chỉ gọi API đúng 1 lần duy nhất
let cachedValorantAgentsMap: Record<string, string> | null = null;
let valorantAgentsPromise: Promise<Record<string, string>> | null = null;

export async function loadValorantAgentsMap(): Promise<Record<string, string>> {
  if (cachedValorantAgentsMap) return cachedValorantAgentsMap;
  if (!valorantAgentsPromise) {
    valorantAgentsPromise = fetch(
      'https://valorant-api.com/v1/agents?isPlayableCharacter=true',
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const map: Record<string, string> = {};
        const list = Array.isArray(json?.data) ? json.data : [];
        for (const agent of list) {
          if (agent?.displayName && agent?.displayIcon) {
            const norm = String(agent.displayName).toLowerCase().trim();
            map[norm] = agent.displayIcon;
            map[norm.replace(/[^a-z0-9]/g, '')] = agent.displayIcon;
          }
        }
        cachedValorantAgentsMap = map;
        return map;
      })
      .catch(() => ({}));
  }
  return valorantAgentsPromise;
}

interface ChampionOrAgentBadgeProps {
  name: string;
  gameCode?: string;
  size?: 'sm' | 'md';
}

export default function ChampionOrAgentBadge({
  name,
  gameCode = 'LOL',
  size = 'md',
}: ChampionOrAgentBadgeProps) {
  const upperGame = (gameCode || 'LOL').toUpperCase();
  const isValorant = upperGame.includes('VAL');
  const isAov =
    upperGame === 'AOV' ||
    upperGame.includes('LIENQUAN') ||
    upperGame.includes('LQM') ||
    upperGame.includes('ARENA_OF_VALOR');
  const isLol = upperGame === 'LOL' || upperGame === 'LMHT' || upperGame.includes('LEAGUE');

  const [ddragonVersion, setDdragonVersion] = useState('16.5.1');
  const [valIconUrl, setValIconUrl] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('ddragon_version');
      if (cached) setDdragonVersion(cached);
    }
  }, []);

  useEffect(() => {
    if (!isValorant) return;
    let active = true;
    loadValorantAgentsMap().then((map) => {
      if (!active) return;
      const lower = (name || '').toLowerCase().trim();
      const stripped = lower.replace(/[^a-z0-9]/g, '');
      const icon = map[lower] || map[stripped] || null;
      setValIconUrl(icon);
    });
    return () => {
      active = false;
    };
  }, [isValorant, name]);

  const iconUrl = isValorant
    ? valIconUrl
    : isAov
      ? resolveAovHeroImage(name)
      : isLol
        ? `https://ddragon.leagueoflegends.com/cdn/${ddragonVersion}/img/champion/${resolveLolChampionId(name)}.png`
        : null;

  const isSmall = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold shadow-sm transition-all ${
        isValorant
          ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
      } ${isSmall ? 'pl-1 pr-2.5 py-0.5 text-[11px]' : 'pl-1 pr-3 py-1 text-xs'}`}
    >
      {iconUrl && !imgError ? (
        <img
          src={iconUrl}
          alt={name}
          onError={() => setImgError(true)}
          loading="lazy"
          className={`${
            isSmall ? 'w-5 h-5' : 'w-6 h-6'
          } rounded-full object-cover shrink-0 ring-1 ${
            isValorant ? 'ring-rose-400/50 bg-zinc-900' : 'ring-amber-400/50 bg-zinc-900'
          }`}
        />
      ) : (
        <span
          className={`${
            isSmall ? 'w-5 h-5' : 'w-6 h-6'
          } rounded-full flex items-center justify-center shrink-0 ${
            isValorant ? 'bg-rose-500/20 text-rose-400' : 'bg-amber-500/20 text-amber-400'
          }`}
        >
          <Sparkles className="w-3 h-3" />
        </span>
      )}
      <span className="leading-none">{name}</span>
    </span>
  );
}

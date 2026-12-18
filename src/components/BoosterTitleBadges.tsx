'use client';

import React from 'react';
import {
  Award,
  Crown,
  Flame,
  Moon,
  ShieldCheck,
  Sparkles,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  getEquippedTags,
  resolveBoosterTitleLabel,
  type BoosterCosmeticsState,
} from '@/lib/booster-cosmetics';

function renderCosmeticIcon(name: string, size = 12) {
  const props = { size, className: 'shrink-0' };
  switch (name) {
    case 'crown':
      return <Crown {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'zap':
      return <Zap {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'sparkles':
      return <Sparkles {...props} />;
    case 'award':
      return <Award {...props} />;
    case 'swords':
      return <Swords {...props} />;
    case 'trophy':
      return <Trophy {...props} />;
    case 'moon':
      return <Moon {...props} />;
    case 'target':
      return <Target {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

interface BoosterTitleBadgesProps {
  cosmetics?: BoosterCosmeticsState;
  mainGames?: string[];
  selectedGames?: string[];
  compact?: boolean;
}

export default function BoosterTitleBadges({
  cosmetics,
  mainGames,
  selectedGames,
  compact = false,
}: BoosterTitleBadgesProps) {
  const titleDef = resolveBoosterTitleLabel({
    equippedTitle: cosmetics?.equippedTitle,
    mainGames,
    selectedGames,
  });
  const tags = getEquippedTags(cosmetics?.equippedTags);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1 rounded-full border font-bold whitespace-nowrap shrink-0 ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[10.5px] sm:text-[11px]'
        } ${titleDef.badgeClass}`}
      >
        {renderCosmeticIcon(titleDef.iconName, compact ? 10 : 12)}
        <span>{titleDef.label}</span>
      </span>

      {tags.map((tag) => (
        <span
          key={tag.id}
          className={`inline-flex items-center gap-1 rounded-full border font-semibold whitespace-nowrap shrink-0 ${
            compact ? 'px-2 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[10px] sm:text-[11px]'
          } ${tag.badgeClass}`}
        >
          {renderCosmeticIcon(tag.iconName, compact ? 10 : 11)}
          <span>{tag.label}</span>
        </span>
      ))}
    </div>
  );
}

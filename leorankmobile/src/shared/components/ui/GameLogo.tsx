import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { normalizeGameCode, type GameCode } from '@/shared/constants/games';

interface GameLogoVisualSpec {
  source: number;
  bg: string;
  border: string;
  fit: 'contain' | 'cover';
}

/**
 * Nguồn chuẩn duy nhất (đồng bộ 1:1 với `/public/images/game-logos/` & `src/components/GameLogo.tsx` trên Web)
 * cho toàn bộ 18 tựa game của LeoRank.
 */
const GAME_LOGO_SPECS: Record<GameCode, GameLogoVisualSpec> = {
  LOL: {
    source: require('../../../../assets/games/lol.png'),
    bg: '#0A1428',
    border: 'rgba(200, 155, 60, 0.45)',
    fit: 'contain',
  },
  TFT: {
    source: require('../../../../assets/games/tft.png'),
    bg: '#09090B',
    border: 'rgba(251, 191, 36, 0.35)',
    fit: 'cover',
  },
  VALORANT: {
    source: require('../../../../assets/games/valorant.png'),
    bg: '#111827',
    border: 'rgba(255, 70, 85, 0.45)',
    fit: 'contain',
  },
  VALMOBILE: {
    source: require('../../../../assets/games/valmobile.png'),
    bg: '#09090B',
    border: 'rgba(255, 70, 85, 0.45)',
    fit: 'cover',
  },
  AOV: {
    source: require('../../../../assets/games/aov.png'),
    bg: '#09090B',
    border: 'rgba(245, 158, 11, 0.35)',
    fit: 'cover',
  },
  WILDRIFT: {
    source: require('../../../../assets/games/wildrift.png'),
    bg: '#09090B',
    border: 'rgba(56, 189, 248, 0.35)',
    fit: 'cover',
  },
  CS2: {
    source: require('../../../../assets/games/cs2.png'),
    bg: '#09090B',
    border: 'rgba(251, 146, 60, 0.40)',
    fit: 'cover',
  },
  DOTA2: {
    source: require('../../../../assets/games/dota2.png'),
    bg: '#0F0F12',
    border: 'rgba(228, 67, 45, 0.45)',
    fit: 'cover',
  },
  OVERWATCH2: {
    source: require('../../../../assets/games/overwatch2.png'),
    bg: '#FFFFFF',
    border: 'rgba(249, 158, 26, 0.45)',
    fit: 'contain',
  },
  PUBGMOBILE: {
    source: require('../../../../assets/games/pubgmobile.png'),
    bg: '#09090B',
    border: 'rgba(245, 158, 11, 0.35)',
    fit: 'cover',
  },
  PUBG: {
    source: require('../../../../assets/games/pubg.png'),
    bg: '#09090B',
    border: 'rgba(245, 158, 11, 0.35)',
    fit: 'cover',
  },
  FREEFIRE: {
    source: require('../../../../assets/games/freefire.png'),
    bg: '#09090B',
    border: 'rgba(249, 115, 22, 0.35)',
    fit: 'cover',
  },
  CODM: {
    source: require('../../../../assets/games/codm.png'),
    bg: '#09090B',
    border: 'rgba(234, 179, 8, 0.35)',
    fit: 'cover',
  },
  DELTAFORCE: {
    source: require('../../../../assets/games/deltaforce.png'),
    bg: '#09090B',
    border: 'rgba(16, 185, 129, 0.35)',
    fit: 'cover',
  },
  MARVELRIVALS: {
    source: require('../../../../assets/games/marvelrivals.png'),
    bg: '#FFFFFF',
    border: 'rgba(244, 63, 94, 0.35)',
    fit: 'contain',
  },
  POE2: {
    source: require('../../../../assets/games/poe2.png'),
    bg: '#09090B',
    border: 'rgba(217, 119, 6, 0.35)',
    fit: 'cover',
  },
  NARAKA: {
    source: require('../../../../assets/games/naraka.png'),
    bg: '#09090B',
    border: 'rgba(239, 68, 68, 0.40)',
    fit: 'cover',
  },
  TRUYKICH2: {
    source: require('../../../../assets/games/truykich2.png'),
    bg: '#09090B',
    border: 'rgba(6, 182, 212, 0.35)',
    fit: 'cover',
  },
};

export interface GameLogoProps {
  gameCode?: string | null;
  size?: number;
  /** Hiển thị khung nền & viền chuẩn theo đúng thiết kế Web */
  framed?: boolean;
}

export const GameLogo = memo(function GameLogo({
  gameCode,
  size = 24,
  framed = true,
}: GameLogoProps) {
  const code = normalizeGameCode(gameCode);
  const spec = GAME_LOGO_SPECS[code];
  const radius = Math.max(4, Math.round(size * 0.25));
  const isContain = spec.fit === 'contain';
  const innerSize = isContain ? Math.max(10, Math.round(size * 0.78)) : size;

  if (!framed) {
    return (
      <View
        style={[
          styles.unframed,
          {
            width: size,
            height: size,
            borderRadius: isContain ? 0 : radius,
          },
        ]}
      >
        <Image
          source={spec.source}
          contentFit={spec.fit}
          style={{ width: size, height: size }}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: spec.bg,
          borderColor: spec.border,
        },
      ]}
    >
      <Image
        source={spec.source}
        contentFit={spec.fit}
        style={{ width: innerSize, height: innerSize }}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  frame: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  unframed: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});

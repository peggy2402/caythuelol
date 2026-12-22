import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { getGameMeta, normalizeGameCode, type GameCode } from '@/shared/constants/games';

const GAME_LOGO_ASSETS: Record<GameCode, number> = {
  LOL: require('../../../../assets/games/lol.png'),
  VALORANT: require('../../../../assets/games/valorant.png'),
  TFT: require('../../../../assets/games/tft.png'),
  WILDRIFT: require('../../../../assets/games/wildrift.png'),
  AOV: require('../../../../assets/games/aov.png'),
};

const EMBLEM_GAMES: ReadonlySet<GameCode> = new Set(['LOL', 'VALORANT']);

export interface GameLogoProps {
  gameCode?: string | null;
  size?: number;
  /** Hiển thị viền tròn/bo góc theo tông màu của từng tựa game */
  framed?: boolean;
}

/**
 * Logo chính thức theo từng tựa game (All-to-All Multi-Game).
 * Dùng asset cục bộ đóng gói sẵn nên hiển thị 0ms trên iOS, Android và Expo Web.
 */
export const GameLogo = memo(function GameLogo({
  gameCode,
  size = 24,
  framed = true,
}: GameLogoProps) {
  const code = normalizeGameCode(gameCode);
  const meta = getGameMeta(code);
  const isEmblem = EMBLEM_GAMES.has(code);
  const radius = Math.round(size * 0.28);
  const innerSize = isEmblem ? Math.round(size * 0.72) : size;

  if (!framed) {
    return (
      <View
        style={[
          styles.unframed,
          {
            width: size,
            height: size,
            borderRadius: isEmblem ? 0 : radius,
          },
        ]}
      >
        <Image
          source={GAME_LOGO_ASSETS[code]}
          contentFit={isEmblem ? 'contain' : 'cover'}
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
          backgroundColor: isEmblem ? meta.badgeBg : '#09090B',
          borderColor: meta.badgeBorder,
        },
      ]}
    >
      <Image
        source={GAME_LOGO_ASSETS[code]}
        contentFit={isEmblem ? 'contain' : 'cover'}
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

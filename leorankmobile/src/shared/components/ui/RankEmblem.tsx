import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { normalizeGameCode } from '@/shared/constants/games';

const LOL_RANK_ASSETS: Record<string, number> = {
  iron: require('../../../../assets/ranks/lol/iron.png'),
  bronze: require('../../../../assets/ranks/lol/bronze.png'),
  silver: require('../../../../assets/ranks/lol/silver.png'),
  gold: require('../../../../assets/ranks/lol/gold.png'),
  platinum: require('../../../../assets/ranks/lol/platinum.png'),
  emerald: require('../../../../assets/ranks/lol/emerald.png'),
  diamond: require('../../../../assets/ranks/lol/diamond.png'),
  master: require('../../../../assets/ranks/lol/master.png'),
  grandmaster: require('../../../../assets/ranks/lol/grandmaster.png'),
  challenger: require('../../../../assets/ranks/lol/challenger.png'),
};

const AOV_RANK_ASSETS: Record<string, number> = {
  bronze: require('../../../../assets/ranks/aov/bronze.png'),
  silver: require('../../../../assets/ranks/aov/silver.png'),
  gold: require('../../../../assets/ranks/aov/gold.png'),
  platinum: require('../../../../assets/ranks/aov/platinum.png'),
  diamond: require('../../../../assets/ranks/aov/diamond.png'),
  veteran: require('../../../../assets/ranks/aov/veteran.png'),
  master: require('../../../../assets/ranks/aov/master.png'),
  conqueror: require('../../../../assets/ranks/aov/conqueror.png'),
  legend: require('../../../../assets/ranks/aov/legend.png'),
};

const VAL_RANK_ASSETS: Record<string, number> = {
  iron: require('../../../../assets/ranks/val/iron.png'),
  bronze: require('../../../../assets/ranks/val/bronze.png'),
  silver: require('../../../../assets/ranks/val/silver.png'),
  gold: require('../../../../assets/ranks/val/gold.png'),
  platinum: require('../../../../assets/ranks/val/platinum.png'),
  diamond: require('../../../../assets/ranks/val/diamond.png'),
  ascendant: require('../../../../assets/ranks/val/ascendant.png'),
  immortal: require('../../../../assets/ranks/val/immortal.png'),
  radiant: require('../../../../assets/ranks/val/radiant.png'),
};

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

export function resolveRankTierKey(rankName?: string | null, gameCode?: string | null): string {
  const norm = stripDiacritics(String(rankName || '').trim());
  const code = normalizeGameCode(gameCode);

  if (code === 'AOV') {
    if (norm.includes('thach dau') || norm.includes('legend')) return 'legend';
    if (norm.includes('chien tuong') || norm.includes('conqueror')) return 'conqueror';
    if (norm.includes('cao thu') || norm.includes('master')) return 'master';
    if (norm.includes('tinh anh') || norm.includes('veteran')) return 'veteran';
    if (norm.includes('kim cuong') || norm.includes('diamond')) return 'diamond';
    if (norm.includes('bach kim') || norm.includes('platin')) return 'platinum';
    if (norm.includes('vang') || norm.includes('gold')) return 'gold';
    if (norm.includes('bac') || norm.includes('silver')) return 'silver';
    return 'bronze';
  }

  if (code === 'VALORANT' || code === 'VALMOBILE') {
    if (norm.includes('radiant')) return 'radiant';
    if (norm.includes('immortal')) return 'immortal';
    if (norm.includes('ascendant')) return 'ascendant';
    if (norm.includes('diamond') || norm.includes('kim cuong')) return 'diamond';
    if (norm.includes('platin') || norm.includes('bach kim')) return 'platinum';
    if (norm.includes('gold') || norm.includes('vang')) return 'gold';
    if (norm.includes('silver') || norm.includes('bac')) return 'silver';
    if (norm.includes('bronze') || norm.includes('dong')) return 'bronze';
    return 'iron';
  }

  if (norm.includes('thach dau') || norm.includes('challenger')) return 'challenger';
  if (norm.includes('dai cao thu') || norm.includes('grandmaster')) return 'grandmaster';
  if (norm.includes('cao thu') || norm.includes('master')) return 'master';
  if (norm.includes('kim cuong') || norm.includes('diamond')) return 'diamond';
  if (norm.includes('luc bao') || norm.includes('emerald')) return 'emerald';
  if (norm.includes('bach kim') || norm.includes('platin')) return 'platinum';
  if (norm.includes('vang') || norm.includes('gold')) return 'gold';
  if (norm.includes('bac') || norm.includes('silver')) return 'silver';
  if (norm.includes('dong') || norm.includes('bronze')) return 'bronze';
  return 'iron';
}

export interface RankEmblemProps {
  rankName?: string | null;
  gameCode?: string | null;
  size?: number;
}

export const RankEmblem = memo(function RankEmblem({
  rankName,
  gameCode,
  size = 64,
}: RankEmblemProps) {
  const code = normalizeGameCode(gameCode);
  const key = resolveRankTierKey(rankName, code);

  const asset =
    code === 'AOV'
      ? (AOV_RANK_ASSETS[key] ?? AOV_RANK_ASSETS.gold)
      : code === 'VALORANT' || code === 'VALMOBILE'
        ? (VAL_RANK_ASSETS[key] ?? VAL_RANK_ASSETS.iron)
        : (LOL_RANK_ASSETS[key] ?? LOL_RANK_ASSETS.iron);

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <Image source={asset} contentFit="contain" style={{ width: size, height: size }} />
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

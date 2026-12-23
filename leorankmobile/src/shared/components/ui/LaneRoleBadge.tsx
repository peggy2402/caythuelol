import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { Colors, Radius } from '@/design-system';
import { normalizeGameCode } from '@/shared/constants/games';

interface LaneVisual {
  label: string;
  asset: number | null;
  textColor: string;
  bgColor: string;
  borderColor: string;
}

const LOL_LANES: Record<string, { label: string; asset: number }> = {
  top: { label: 'Đường Trên (Top)', asset: require('../../../../assets/lanes/lol/top.png') },
  jungle: { label: 'Đi Rừng (Jungle)', asset: require('../../../../assets/lanes/lol/jungle.png') },
  mid: { label: 'Đường Giữa (Mid)', asset: require('../../../../assets/lanes/lol/mid.png') },
  adc: { label: 'Xạ Thủ (AD)', asset: require('../../../../assets/lanes/lol/adc.png') },
  sp: { label: 'Hỗ Trợ (SP)', asset: require('../../../../assets/lanes/lol/sp.png') },
};

const AOV_LANES: Record<string, { label: string; asset: number }> = {
  top: { label: 'Đường Caesar', asset: require('../../../../assets/lanes/aov/top.png') },
  jungle: { label: 'Đi Rừng', asset: require('../../../../assets/lanes/aov/jungle.png') },
  mid: { label: 'Đường Giữa', asset: require('../../../../assets/lanes/aov/mid.png') },
  adc: { label: 'Đường Rồng', asset: require('../../../../assets/lanes/aov/adc.png') },
  sp: { label: 'Trợ Thủ', asset: require('../../../../assets/lanes/aov/sp.png') },
  random: { label: 'Đường Bất Kỳ', asset: require('../../../../assets/lanes/aov/random.png') },
};

const VAL_ROLES: Record<string, LaneVisual> = {
  duelist: {
    label: 'Đối đầu (Duelist)',
    asset: require('../../../../assets/lanes/val/duelist.png'),
    textColor: Colors.emerald,
    bgColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  initiator: {
    label: 'Khởi tranh (Initiator)',
    asset: require('../../../../assets/lanes/val/initiator.png'),
    textColor: Colors.blue,
    bgColor: Colors.blueBg,
    borderColor: Colors.blueBorder,
  },
  controller: {
    label: 'Kiểm soát (Controller)',
    asset: require('../../../../assets/lanes/val/controller.png'),
    textColor: Colors.purple,
    bgColor: Colors.purpleBg,
    borderColor: Colors.purpleBorder,
  },
  sentinel: {
    label: 'Hộ vệ (Sentinel)',
    asset: require('../../../../assets/lanes/val/sentinel.png'),
    textColor: Colors.amber,
    bgColor: Colors.amberBg,
    borderColor: Colors.amberBorder,
  },
};

function resolveLaneKey(raw: string): string {
  const k = raw.trim().toLowerCase();
  if (k.includes('duelist') || k.includes('đối đầu')) return 'duelist';
  if (k.includes('initiator') || k.includes('khởi tranh')) return 'initiator';
  if (k.includes('controller') || k.includes('kiểm soát')) return 'controller';
  if (k.includes('sentinel') || k.includes('hộ vệ')) return 'sentinel';
  if (k.includes('jung') || k.includes('rừng') || k === 'jg') return 'jungle';
  if (k.includes('top') || k.includes('trên') || k.includes('caesar')) return 'top';
  if (k.includes('mid') || k.includes('giữa')) return 'mid';
  if (k.includes('adc') || k.includes('bot') || k.includes('xạ thủ') || k.includes('rồng') || k === 'ad') return 'adc';
  if (k.includes('sup') || k.includes('sp') || k.includes('hỗ trợ') || k.includes('trợ thủ')) return 'sp';
  if (k.includes('random') || k.includes('bất kỳ')) return 'random';
  return k;
}

export interface LaneRoleBadgeProps {
  role: string;
  gameCode?: string | null;
}

export const LaneRoleBadge = memo(function LaneRoleBadge({
  role,
  gameCode,
}: LaneRoleBadgeProps) {
  const code = normalizeGameCode(gameCode);
  const key = resolveLaneKey(role);

  let visual: LaneVisual;
  if (code === 'VALORANT' || code === 'VALMOBILE') {
    visual = VAL_ROLES[key] ?? {
      label: role,
      asset: null,
      textColor: Colors.blue,
      bgColor: Colors.blueBg,
      borderColor: Colors.blueBorder,
    };
  } else if (code === 'AOV') {
    const aov = AOV_LANES[key];
    visual = {
      label: aov?.label ?? role,
      asset: aov?.asset ?? null,
      textColor: Colors.cyan,
      bgColor: Colors.cyanBg,
      borderColor: Colors.cyanBorder,
    };
  } else {
    const lol = LOL_LANES[key];
    visual = {
      label: lol?.label ?? role,
      asset: lol?.asset ?? null,
      textColor: '#93C5FD',
      bgColor: 'rgba(59, 130, 246, 0.12)',
      borderColor: 'rgba(59, 130, 246, 0.30)',
    };
  }

  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: visual.bgColor, borderColor: visual.borderColor },
      ]}
    >
      {visual.asset ? (
        <Image source={visual.asset} contentFit="contain" style={styles.icon} />
      ) : null}
      <Text style={[styles.text, { color: visual.textColor }]} numberOfLines={1}>
        {visual.label}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  icon: {
    width: 15,
    height: 15,
  },
  text: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});

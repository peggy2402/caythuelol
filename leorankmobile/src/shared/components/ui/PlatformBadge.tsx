import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Shield } from 'lucide-react-native';

import { Colors, Radius } from '@/design-system';

const PLATFORM_ASSETS: Record<string, number> = {
  riot: require('../../../../assets/platforms/riot.png'),
  garena: require('../../../../assets/platforms/garena.png'),
  facebook: require('../../../../assets/platforms/facebook.png'),
  google: require('../../../../assets/platforms/google.png'),
  apple: require('../../../../assets/platforms/apple.png'),
};

const PLATFORM_LABELS: Record<string, string> = {
  riot: 'Riot Games',
  garena: 'Garena',
  facebook: 'Facebook',
  google: 'Google',
  apple: 'Apple ID',
  steam: 'Steam',
  battlenet: 'Battle.net',
  xbox: 'Xbox',
  playstation: 'PlayStation',
};

export function resolveAccountPlatform(raw?: string | null): {
  key: string;
  label: string;
  asset: number | null;
} {
  const trimmed = String(raw || '').trim();
  const low = trimmed.toLowerCase();
  if (!low || low.includes('riot')) {
    return { key: 'riot', label: 'Riot Games', asset: PLATFORM_ASSETS.riot };
  }
  if (low.includes('garena')) {
    return { key: 'garena', label: 'Garena', asset: PLATFORM_ASSETS.garena };
  }
  if (low.includes('facebook') || low === 'fb') {
    return { key: 'facebook', label: 'Facebook', asset: PLATFORM_ASSETS.facebook };
  }
  if (low.includes('google') || low === 'gg') {
    return { key: 'google', label: 'Google', asset: PLATFORM_ASSETS.google };
  }
  if (low.includes('apple')) {
    return { key: 'apple', label: 'Apple ID', asset: PLATFORM_ASSETS.apple };
  }
  const normalizedKey = low.replace(/[^a-z0-9]/g, '');
  return {
    key: normalizedKey,
    label: PLATFORM_LABELS[normalizedKey] || trimmed,
    asset: null,
  };
}

export interface PlatformBadgeProps {
  platform?: string | null;
}

export const PlatformBadge = memo(function PlatformBadge({ platform }: PlatformBadgeProps) {
  const info = resolveAccountPlatform(platform);

  return (
    <View style={styles.row}>
      <View style={styles.iconBox}>
        {info.asset ? (
          <Image source={info.asset} contentFit="contain" style={styles.logo} />
        ) : (
          <Shield size={14} color={Colors.cyan} />
        )}
      </View>
      <Text style={styles.label} numberOfLines={1}>
        {info.label}
      </Text>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 26,
    height: 26,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  logo: {
    width: 18,
    height: 18,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
});

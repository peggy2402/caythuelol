import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Globe } from 'lucide-react-native';

import { Colors, Radius } from '@/design-system';

const FLAG_ASSETS: Record<string, number> = {
  VN: require('../../../../assets/flags/vn.png'),
  SEA: require('../../../../assets/flags/sea.png'),
  SG: require('../../../../assets/flags/sea.png'),
  AP: require('../../../../assets/flags/sea.png'),
  NA: require('../../../../assets/flags/na.png'),
  EU: require('../../../../assets/flags/eu.png'),
  EUW: require('../../../../assets/flags/eu.png'),
  EUNE: require('../../../../assets/flags/eu.png'),
  KR: require('../../../../assets/flags/kr.png'),
  JP: require('../../../../assets/flags/jp.png'),
  TW: require('../../../../assets/flags/tw.png'),
  OCE: require('../../../../assets/flags/oce.png'),
  BR: require('../../../../assets/flags/br.png'),
  LAN: require('../../../../assets/flags/lan.png'),
  LAS: require('../../../../assets/flags/las.png'),
  LATAM: require('../../../../assets/flags/lan.png'),
  TR: require('../../../../assets/flags/tr.png'),
  RU: require('../../../../assets/flags/ru.png'),
  ME: require('../../../../assets/flags/me.png'),
  PBE: require('../../../../assets/flags/pbe.png'),
};

const SERVER_META: Record<string, { name: string; code: string }> = {
  VN: { name: 'Vietnam', code: 'VN' },
  VN2: { name: 'Vietnam', code: 'VN' },
  VIETNAM: { name: 'Vietnam', code: 'VN' },
  SEA: { name: 'Southeast Asia', code: 'SEA' },
  SG: { name: 'Southeast Asia', code: 'SEA' },
  AP: { name: 'Asia-Pacific', code: 'AP' },
  NA: { name: 'North America', code: 'NA' },
  EUW: { name: 'Europe West', code: 'EUW' },
  EUNE: { name: 'Europe Nordic', code: 'EUNE' },
  EU: { name: 'Europe', code: 'EU' },
  KR: { name: 'Korea', code: 'KR' },
  JP: { name: 'Japan', code: 'JP' },
  TW: { name: 'Taiwan', code: 'TW' },
  OCE: { name: 'Oceania', code: 'OCE' },
  BR: { name: 'Brazil', code: 'BR' },
  LAN: { name: 'Latin America N', code: 'LAN' },
  LAS: { name: 'Latin America S', code: 'LAS' },
  LATAM: { name: 'Latin America', code: 'LATAM' },
  TR: { name: 'Türkiye', code: 'TR' },
  RU: { name: 'Russia', code: 'RU' },
  ME: { name: 'Middle East', code: 'ME' },
  PBE: { name: 'PBE', code: 'PBE' },
};

export function resolveServerMeta(raw?: string | null): {
  name: string;
  code: string;
  flagAsset: number | null;
} {
  const cleaned = String(raw || '').trim();
  if (!cleaned) {
    return { name: 'Vietnam', code: 'VN', flagAsset: FLAG_ASSETS.VN };
  }
  const upper = cleaned.toUpperCase();
  // Lấy token đầu tiên nếu dạng "VN (Mặt Trời)" hoặc "AP (VN/SG)"
  const firstToken = upper.split(/[\s(/,-]+/)[0] || upper;
  const matched = SERVER_META[upper] || SERVER_META[firstToken];
  if (matched) {
    return {
      name: matched.name,
      code: matched.code,
      flagAsset: FLAG_ASSETS[matched.code] ?? null,
    };
  }
  return {
    name: cleaned,
    code: firstToken.slice(0, 6),
    flagAsset: FLAG_ASSETS[firstToken] ?? null,
  };
}

export interface ServerFlagBadgeProps {
  server?: string | null;
  compact?: boolean;
}

export const ServerFlagBadge = memo(function ServerFlagBadge({
  server,
  compact = false,
}: ServerFlagBadgeProps) {
  const info = resolveServerMeta(server);

  if (compact) {
    return (
      <View style={styles.compactRow}>
        {info.flagAsset ? (
          <Image
            source={info.flagAsset}
            contentFit="cover"
            style={styles.flagSmall}
          />
        ) : (
          <Globe size={12} color={Colors.textMuted} />
        )}
        <Text style={styles.compactCode}>{info.code}</Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      {info.flagAsset ? (
        <Image
          source={info.flagAsset}
          contentFit="cover"
          style={styles.flag}
        />
      ) : (
        <Globe size={15} color={Colors.textSecondary} />
      )}
      <Text style={styles.name} numberOfLines={1}>
        {info.name}
      </Text>
      <View style={styles.codePill}>
        <Text style={styles.codeText}>{info.code}</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flexWrap: 'nowrap',
  },
  flag: {
    width: 22,
    height: 15,
    borderRadius: 3,
  },
  name: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  codePill: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.sm,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  codeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  flagSmall: {
    width: 17,
    height: 12,
    borderRadius: 2,
  },
  compactCode: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
});

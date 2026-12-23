import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { Colors } from '@/design-system';
import { resolveAvatarUrl } from '@/shared/utils/media-url';

const DEFAULT_AVATAR_ASSET = require('../../../../assets/default-avatar.png');

export interface UserAvatarProps {
  uri?: string | null;
  size?: number;
  borderColor?: string;
  borderRadius?: number;
}

/**
 * Hiển thị Avatar đồng bộ với Web LeoRank:
 * - Nếu người dùng có avatar hợp lệ (Cloudinary, Google, Discord, hoặc đường dẫn `/media/...`) -> tải ảnh thật + fallback tự động nếu ảnh lỗi.
 * - Nếu chưa đổi avatar hoặc dùng `/default-avatar.png` -> hiển thị linh vật LeoRank chính thức được đóng gói sẵn (0ms latency, không bao giờ mất ảnh).
 */
export function UserAvatar({
  uri,
  size = 52,
  borderColor = Colors.cyanBorder,
  borderRadius,
}: UserAvatarProps) {
  const resolvedUri = resolveAvatarUrl(uri);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const showRemote = Boolean(resolvedUri && failedUri !== resolvedUri);
  const resolvedRadius = borderRadius ?? size / 2;

  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: resolvedRadius,
          borderColor,
        },
      ]}
    >
      <Image
        source={showRemote && resolvedUri ? { uri: resolvedUri } : DEFAULT_AVATAR_ASSET}
        placeholder={showRemote ? DEFAULT_AVATAR_ASSET : undefined}
        placeholderContentFit="cover"
        contentFit="cover"
        transition={showRemote ? 150 : 0}
        onError={() => {
          if (resolvedUri) {
            setFailedUri(resolvedUri);
          }
        }}
        style={[StyleSheet.absoluteFill, { width: size, height: size }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    borderWidth: 1.5,
    backgroundColor: Colors.surfaceElevated,
  },
});

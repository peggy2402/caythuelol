import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Radius, Spacing } from '@/design-system';
import { formatTimeVi } from '@/shared/utils/formatters';
import type { ChatMessageItem } from '../types/chat.types';

interface MessageBubbleProps {
  item: ChatMessageItem;
  isMine: boolean;
}

export const MessageBubble = memo(function MessageBubble({
  item,
  isMine,
}: MessageBubbleProps) {
  if (item.type === 'SYSTEM') {
    return (
      <View style={styles.systemBubble}>
        <Text style={styles.systemText}>{item.content}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.msgRow, isMine ? styles.msgRowMine : styles.msgRowOther]}>
      <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleOther]}>
        {!isMine ? <Text style={styles.senderName}>{item.senderName}</Text> : null}
        <Text style={styles.msgContent}>{item.content}</Text>
        <Text style={styles.msgTime}>{formatTimeVi(item.createdAt)}</Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  systemBubble: {
    alignSelf: 'center',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginVertical: 6,
  },
  systemText: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  msgRow: {
    marginBottom: Spacing.sm,
    flexDirection: 'row',
  },
  msgRowMine: {
    justifyContent: 'flex-end',
  },
  msgRowOther: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: Radius.lg,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  bubbleMine: {
    backgroundColor: '#1D4ED8',
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderBottomLeftRadius: 4,
  },
  senderName: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.cyan,
    marginBottom: 3,
  },
  msgContent: {
    fontSize: 13.5,
    lineHeight: 19,
    color: Colors.white,
  },
  msgTime: {
    fontSize: 9.5,
    color: 'rgba(255, 255, 255, 0.62)',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
});

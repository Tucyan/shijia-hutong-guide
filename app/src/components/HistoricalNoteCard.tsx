import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADII, SERIF_FONT } from '../theme/tokens';

interface HistoricalNoteCardProps {
  note: string;
  resetKey?: string | number | boolean;
  testID?: string;
}

/**
 * 默认折叠的「史料小辨析」卡片
 * - 用于收置辟谣、孤证隔离与证据边界说明，保持主阅读区干净克制
 */
export function HistoricalNoteCard({
  note,
  resetKey,
  testID = 'historical-note-card',
}: HistoricalNoteCardProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [resetKey]);

  const trimmed = note.trim();
  if (!trimmed) {
    return null;
  }

  return (
    <View testID={testID} style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="史料小辨析"
        accessibilityState={{ expanded }}
        testID={`${testID}-toggle`}
        onPress={() => setExpanded(prev => !prev)}
        style={({ pressed }) => [styles.header, pressed && styles.pressed]}>
        <View style={styles.titleRow}>
          <View style={styles.dot} />
          <Text style={styles.title}>史料小辨析</Text>
        </View>
        <Text style={styles.toggleLabel}>{expanded ? '收起' : '展开'}</Text>
      </Pressable>

      {expanded ? (
        <Text testID={`${testID}-body`} style={styles.body}>
          {trimmed}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FAF9F6',
    borderRadius: RADII.card,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 44,
  },
  pressed: {
    backgroundColor: '#F3EFE6',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: COLORS.slateRoof,
  },
  title: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
    fontFamily: SERIF_FONT,
  },
  toggleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  body: {
    paddingHorizontal: 14,
    paddingBottom: 13,
    paddingTop: 2,
    fontSize: 12.8,
    lineHeight: 20,
    color: '#6E655A',
  },
});

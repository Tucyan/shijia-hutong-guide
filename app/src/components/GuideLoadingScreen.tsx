import React from 'react';
import {
  ActivityIndicator,
  Image,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { SPLASH_HUTONG_ART } from '../assets/images/poiArt';
import { COLORS as C } from '../theme/tokens';

export function GuideLoadingScreen(): React.ReactElement {
  const { width, height } = useWindowDimensions();
  const artWidth = Math.min(
    Math.max(width - 48, 200),
    300,
    Math.max(200, height * 0.44),
  );
  const artHeight = Math.round(artWidth * (807 / 780));

  return (
    <View style={styles.root}>
      <Image
        source={SPLASH_HUTONG_ART}
        resizeMode="contain"
        accessibilityRole="image"
        accessibilityLabel="史家胡同门楼与银杏插画"
        accessibilityIgnoresInvertColors
        style={{ width: artWidth, height: artHeight }}
      />
      <Text style={styles.title}>史家胡同 · 漫游志</Text>
      <View style={styles.statusRow}>
        <ActivityIndicator size="small" color={C.vermilion} />
        <Text style={styles.statusText}>正在加载本地离线资料…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: C.paper,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  title: {
    marginTop: 12,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 2,
    color: C.brick,
    textAlign: 'center',
  },
  statusRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    marginLeft: 8,
    fontSize: 13,
    color: C.muted,
    letterSpacing: 0.4,
  },
});

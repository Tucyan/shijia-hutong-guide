import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { COLORS as C } from '../theme/tokens';

const GINKGO_CLUSTERS = [
  'M206 108c-8-14-2-26 10-28 9-12 28-10 34 4 12 4 14 20 4 28-8 10-22 10-32 4-8 2-14-2-16-8Z',
  'M194 94c-10-4-16 6-12 14 4 8 16 10 24 2 4-8-2-16-12-16Z',
  'M224 72c-8-10-22-8-26 4-4 8 4 16 14 16 12-2 18-12 12-20Z',
];

export function GuideLoadingScreen(): React.ReactElement {
  const { width, height } = useWindowDimensions();
  const artWidth = Math.min(Math.max(width - 48, 180), 280, Math.max(180, height * 0.42));
  const artHeight = Math.round(artWidth * (216 / 280));

  return (
    <View style={styles.root}>
      <Svg width={artWidth} height={artHeight} viewBox="0 0 280 216" accessibilityRole="image" accessibilityLabel="史家胡同门楼与银杏插画">
        <Defs>
          <LinearGradient id="sunGlow" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={C.ginkgoGold} stopOpacity="0.45" />
            <Stop offset="1" stopColor={C.highlightSand} stopOpacity="0.08" />
          </LinearGradient>
          <LinearGradient id="doorShade" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={C.vermilion} />
            <Stop offset="1" stopColor={C.vermilionDeep} />
          </LinearGradient>
        </Defs>
        <Circle cx="86" cy="64" r="38" fill="url(#sunGlow)" />
        <Circle cx="86" cy="64" r="24" fill={C.highlightSand} opacity="0.92" />
        <Circle cx="86" cy="64" r="18" fill={C.ginkgoGold} opacity="0.72" />
        <Path d="M18 148L56 126L92 140L128 122L166 138L206 118L262 144V186H18Z" fill={C.paperEdge} opacity="0.65" />
        <Path d="M24 144Q56 132 76 120Q96 132 118 136L114 140H28Z" fill={C.roadOutline} opacity="0.28" />
        <Path d="M168 138Q194 128 216 114Q238 128 264 138L258 142H172Z" fill={C.roadOutline} opacity="0.24" />
        <Ellipse cx="140" cy="189" rx="108" ry="10" fill={C.paperEdge} opacity="0.78" />
        <Rect x="44" y="138" width="192" height="46" rx="2" fill={C.paperWarm} stroke={C.line} strokeWidth="1.2" />
        <Line x1="44" y1="154" x2="236" y2="154" stroke={C.paperEdge} strokeWidth="1" />
        <Line x1="44" y1="170" x2="236" y2="170" stroke={C.paperEdge} strokeWidth="1" />
        <Rect x="36" y="182" width="208" height="7" rx="3" fill={C.line} />
        <Rect x="40" y="184" width="200" height="3" fill={C.paperEdge} />
        <Path d="M214 184C212 152 216 128 220 104C222 92 218 82 212 74" stroke={C.woodDeep} strokeWidth="6" strokeLinecap="round" fill="none" />
        <Path d="M218 126C206 118 198 112 190 108M220 110C230 102 238 96 248 94" stroke={C.woodDeep} strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <G>
          <Path d={GINKGO_CLUSTERS[0]} fill={C.gold} opacity="0.92" />
          <Path d={GINKGO_CLUSTERS[1]} fill={C.ginkgoGold} opacity="0.95" />
          <Path d={GINKGO_CLUSTERS[2]} fill={C.highlightSand} opacity="0.9" />
          <Circle cx="238" cy="86" r="10" fill={C.ginkgoGold} opacity="0.88" />
          <Circle cx="204" cy="84" r="9" fill={C.gold} opacity="0.85" />
        </G>
        <Path d="M76 110H204V184H76Z" fill={C.cream} stroke={C.walnut} strokeWidth="1.4" />
        <Path d="M64 112Q140 94 216 112L206 120H74Z" fill={C.slateRoof} stroke={C.brick} strokeWidth="1.2" />
        <Path d="M58 110Q96 98 118 84H162Q184 98 222 110Q192 106 140 106Q88 106 58 110Z" fill={C.slateRoof} stroke={C.brick} strokeWidth="1.4" strokeLinejoin="round" />
        <Path d="M112 84H168L172 90H108Z" fill={C.slateDeep} />
        <Path d="M98 104V90M118 103V86M140 103V84M162 103V86M182 104V90" stroke={C.brick} strokeWidth="1.2" opacity="0.65" />
        <Rect x="108" y="114" width="64" height="14" rx="2" fill={C.brick} stroke={C.woodLight} strokeWidth="1.2" />
        <Line x1="116" y1="121" x2="164" y2="121" stroke={C.woodLight} strokeWidth="1.6" strokeDasharray="5 4" opacity="0.85" />
        <Rect x="104" y="131" width="72" height="53" rx="1.5" fill={C.walnut} />
        <Rect x="107" y="134" width="32" height="50" fill="url(#doorShade)" />
        <Rect x="141" y="134" width="32" height="50" fill="url(#doorShade)" />
        <Line x1="140" y1="134" x2="140" y2="184" stroke={C.walnut} strokeWidth="1.6" />
        <Circle cx="132" cy="160" r="2.6" fill="none" stroke={C.ginkgoGold} strokeWidth="1.4" />
        <Circle cx="148" cy="160" r="2.6" fill="none" stroke={C.ginkgoGold} strokeWidth="1.4" />
        <Circle cx="117" cy="144" r="1.4" fill={C.gold} /><Circle cx="127" cy="144" r="1.4" fill={C.gold} />
        <Circle cx="153" cy="144" r="1.4" fill={C.gold} /><Circle cx="163" cy="144" r="1.4" fill={C.gold} />
        <Rect x="94" y="170" width="10" height="14" rx="3" fill={C.line} stroke={C.roadOutline} strokeWidth="1" />
        <Rect x="176" y="170" width="10" height="14" rx="3" fill={C.line} stroke={C.roadOutline} strokeWidth="1" />
        <Path d="M180 124c4-4 8-2 6 3-3 3-7 2-6-3ZM74 148c3-3 7-1 5 3-3 2-6 1-5-3ZM194 188c4-3 8-1 6 2-3 2-7 2-6-2Z" fill={C.ginkgoGold} opacity="0.85" />
      </Svg>
      <Text style={styles.title}>史家胡同 · 漫游志</Text>
      <View style={styles.statusRow}>
        <ActivityIndicator size="small" color={C.vermilion} />
        <Text style={styles.statusText}>正在加载本地离线资料…</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 20 },
  title: { marginTop: 18, fontSize: 22, fontWeight: '700', letterSpacing: 2, color: C.brick, textAlign: 'center' },
  statusRow: { marginTop: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  statusText: { marginLeft: 8, fontSize: 13, color: C.muted, letterSpacing: 0.4 },
});

import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Polygon, Text as SvgText } from 'react-native-svg';
import { COLORS } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

/**
 * 方向罗盘（严格对齐正式首页草图：上东 · 下西 · 左北 · 右南）
 */
export function HutongCompass({ size = 68 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <Circle
          cx={40}
          cy={40}
          r={22}
          fill="rgba(255, 249, 238, 0.88)"
          stroke="rgba(51, 40, 32, 0.25)"
          strokeWidth={1.2}
        />
        <Line x1={40} y1={22} x2={40} y2={58} stroke="#6E6256" strokeWidth={1} opacity={0.5} />
        <Line x1={22} y1={40} x2={58} y2={40} stroke="#6E6256" strokeWidth={1} opacity={0.5} />
        {/* 指针菱形（东向朱红） */}
        <Polygon points="40,22 44.5,40 40,40 35.5,40" fill={COLORS.vermilion} />
        <Polygon points="40,58 44.5,40 40,40 35.5,40" fill="#5C5046" />
        <Polygon points="22,40 40,35.5 40,40 40,44.5" fill="#8C7E70" />
        <Polygon points="58,40 40,35.5 40,40 40,44.5" fill="#B6A895" />
        <Circle cx={40} cy={40} r={3} fill={COLORS.cream} stroke={COLORS.walnut} strokeWidth={1.2} />
        <G
          fill={COLORS.walnut}
          fontFamily={SERIF_FONT}
          fontSize={12.5}
          fontWeight="700"
          textAnchor="middle">
          <SvgText x={40} y={14}>
            东
          </SvgText>
          <SvgText x={40} y={76}>
            西
          </SvgText>
          <SvgText x={10} y={44.5}>
            北
          </SvgText>
          <SvgText x={70} y={44.5}>
            南
          </SvgText>
        </G>
      </Svg>
    </View>
  );
}

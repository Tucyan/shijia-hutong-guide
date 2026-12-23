import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { COLORS } from '../theme/tokens';

export interface VoxelFallback2DProps {
  spotId: string;
  progress?: number;
  reason?: string | null;
  onSelectSpot?: (spotId: string) => void;
}

interface IsometricPin {
  id: string;
  label: string;
  x: number;
  y: number;
  roofColor: string;
  wallColor: string;
  accent?: boolean;
}

/**
 * 13 个 verified 点位在 2.5D 等距示意沙盘中的相对排列（以体素模型西 → 东为准，非测绘坐标）
 * 无汽车、秋景金黄银杏为主、少量绿色
 */
const ISOMETRIC_PINS: IsometricPin[] = [
  { id: 'H01-P001', label: '59 小学', x: 52, y: 186, roofColor: '#466868', wallColor: '#DFD5C4' },
  { id: 'H01-P002', label: '55 院', x: 84, y: 168, roofColor: '#3B5B5B', wallColor: '#DCD3C3' },
  { id: 'H01-P003', label: '53 好园', x: 118, y: 150, roofColor: '#3B5B5B', wallColor: '#E5DCC9' },
  { id: 'H01-P004', label: '51 红门', x: 152, y: 132, roofColor: '#355252', wallColor: '#D8CEBC' },
  { id: 'H01-P006', label: '47 院', x: 184, y: 114, roofColor: '#445C5D', wallColor: '#DED5C6' },
  { id: 'H01-P007', label: '45 垂花', x: 218, y: 98, roofColor: '#3B5B5B', wallColor: '#E0D7C5' },
  { id: 'H01-P011', label: '24 博物馆', x: 244, y: 158, roofColor: '#2E4E52', wallColor: '#EAE0CA', accent: true },
  { id: 'H01-P016', label: '33 院', x: 256, y: 88, roofColor: '#435862', wallColor: '#D7D4CE' },
  { id: 'H01-P012', label: '22 文创', x: 276, y: 140, roofColor: '#475D5C', wallColor: '#E3D7C2' },
  { id: 'H01-P013', label: '20 人艺', x: 308, y: 122, roofColor: '#3B5B5B', wallColor: '#DED4C2' },
  { id: 'H01-P017', label: '27 寓所', x: 296, y: 82, roofColor: '#56473D', wallColor: '#DCCFC0' },
  { id: 'H01-P014', label: '11 小楼', x: 326, y: 84, roofColor: '#584B43', wallColor: '#D8C7B6' },
  { id: 'H01-P018', label: '13 细活里', x: 346, y: 74, roofColor: '#355A52', wallColor: '#DCE4DF' },
];

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

export function VoxelFallback2D({
  spotId,
  progress,
  reason,
  onSelectSpot,
}: VoxelFallback2DProps) {
  const clampedP =
    typeof progress === 'number' && Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : null;
  const walkerX = clampedP != null ? 44 + (342 - 44) * clampedP : null;
  const walkerY = clampedP != null ? 205 + (82 - 205) * clampedP : null;
  return (
    <View style={styles.wrap}>
      <Svg width="100%" height="100%" viewBox="0 0 380 280">
        <Rect width="380" height="280" fill="#F4ECDC" />
        <Circle cx="76" cy="46" r="70" fill="#FCE6B1" fillOpacity={0.38} />

        {/* 抬升体素底盘 */}
        <Polygon
          points="16,194 198,64 364,142 182,256"
          fill="#E5DCC9"
          stroke="#A89A84"
          strokeWidth={1.3}
        />
        <Polygon
          points="16,194 182,256 182,268 16,206"
          fill="#9A836B"
        />
        <Polygon
          points="364,142 182,256 182,268 364,154"
          fill="#7D6955"
        />

        {/* 主巷石板路（无汽车） */}
        <Polygon
          points="34,198 332,76 352,88 54,212"
          fill="#C9C3B8"
          stroke="#9F978A"
          strokeWidth={0.8}
        />
        <Line
          x1="44"
          y1="205"
          x2="342"
          y2="82"
          stroke="#EFE8D9"
          strokeWidth={1}
          strokeDasharray="6 6"
        />

        {walkerX != null && walkerY != null ? (
          <G>
            <Line
              x1="44"
              y1="205"
              x2={walkerX}
              y2={walkerY}
              stroke={COLORS.vermilion}
              strokeWidth={2.6}
              strokeLinecap="round"
            />
            <Circle cx={walkerX} cy={walkerY} r={8.5} fill={COLORS.vermilion} fillOpacity={0.22} />
            <Circle cx={walkerX} cy={walkerY} r={5} fill={COLORS.vermilion} stroke={COLORS.cream} strokeWidth={1.6} />
          </G>
        ) : null}

        {/* 秋景银杏黄冠为主 + 少量绿色 */}
        <G>
          <Circle cx="70" cy="146" r="10" fill="#EBB24A" stroke="#9B6E18" strokeWidth={0.8} />
          <Circle cx="136" cy="112" r="9" fill="#F3C968" />
          <Circle cx="176" cy="176" r="11" fill="#EBB24A" stroke="#9B6E18" strokeWidth={0.8} />
          <Circle cx="212" cy="184" r="9" fill="#8EAD87" stroke="#4D6C4A" strokeWidth={0.8} />
          <Circle cx="288" cy="100" r="10" fill="#E5A63B" stroke="#9B6E18" strokeWidth={0.8} />
          <Circle cx="318" cy="158" r="9" fill="#F5CB69" />
          <Ellipse cx="122" cy="178" rx="3" ry="1.4" fill="#EBB24A" />
          <Ellipse cx="242" cy="196" rx="2.8" ry="1.3" fill="#D99E3A" />
        </G>

        {/* 10 个已核验点位体素建筑块 */}
        {ISOMETRIC_PINS.map(pin => {
          const active = pin.id === spotId;
          const roof = active ? COLORS.vermilion : pin.roofColor;
          const wall = active ? '#FFF1DC' : pin.wallColor;
          const s = pin.accent ? 1.15 : 1;
          const w = 17 * s;
          const d = 10 * s;
          const h = 11 * s;
          return (
            <G
              key={pin.id}
              onPress={() => onSelectSpot?.(pin.id)}>
              {/* 墙体 */}
              <Polygon
                points={`${pin.x - w},${pin.y} ${pin.x},${pin.y + d} ${pin.x},${pin.y + d + h} ${pin.x - w},${pin.y + h}`}
                fill={wall}
                stroke={COLORS.walnut}
                strokeWidth={active ? 1.4 : 0.9}
              />
              <Polygon
                points={`${pin.x},${pin.y + d} ${pin.x + w},${pin.y} ${pin.x + w},${pin.y + h} ${pin.x},${pin.y + d + h}`}
                fill={active ? '#F2DFC4' : '#C5B8A5'}
                stroke={COLORS.walnut}
                strokeWidth={active ? 1.4 : 0.9}
              />
              {/* 屋顶 */}
              <Polygon
                points={`${pin.x - w - 2},${pin.y - 2} ${pin.x},${pin.y - d - 4} ${pin.x + w + 2},${pin.y - 2} ${pin.x},${pin.y + d - 1}`}
                fill={roof}
                stroke={COLORS.walnut}
                strokeWidth={active ? 1.4 : 0.9}
              />
              {/* 标签 */}
              <Rect
                x={pin.x - 26}
                y={pin.y - 31}
                width={52}
                height={15}
                rx={7.5}
                fill={active ? COLORS.vermilion : COLORS.cream}
                stroke={active ? COLORS.vermilionDeep : '#CBBFA6'}
                strokeWidth={1}
              />
              <SvgText
                x={pin.x}
                y={pin.y - 20}
                fontSize={8.5}
                fontWeight="700"
                fill={active ? COLORS.cream : COLORS.brick}
                textAnchor="middle">
                {pin.label}
              </SvgText>
            </G>
          );
        })}

        {/* 东西向方位注记 */}
        <SvgText x={38} y={232} fontSize={10} fontWeight="700" fill="#6F6152">
          西口
        </SvgText>
        <SvgText x={338} y={64} fontSize={10} fontWeight="700" fill="#6F6152" textAnchor="end">
          东口
        </SvgText>
      </Svg>

      <View style={styles.captionBar}>
        <Text style={styles.captionText}>
          {reason
            ? `2.5D 等距矢量降级视图（${reason}）`
            : '2.5D 等距矢量降级视图 · 点选建筑可切换院落'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#F4ECDC',
    position: 'relative',
  },
  captionBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
    backgroundColor: 'rgba(255, 249, 238, 0.92)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  captionText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    textAlign: 'center',
  },
});

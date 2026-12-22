import React, { useEffect, useMemo, useRef } from 'react';
import {
  GestureResponderEvent,
  PanResponder,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import {
  HUTONG_SPOTS,
  MAP_WORLD,
  metersToWorldY,
} from '../data/hutongPreviewData';
import { COLORS } from '../theme/tokens';

const SANS_FONT =
  Platform.OS === 'web'
    ? 'PingFang SC, Microsoft YaHei UI, Microsoft YaHei, Noto Sans CJK SC, sans-serif'
    : 'sans-serif';

interface HutongVectorMapProps {
  selectedSpotId: string | null;
  onSelectSpot: (spotId: string) => void;
  playerX: number;
  playerY: number;
  scale: number;
  camX: number;
  camY: number;
  /** 单指/鼠标直接拖动画布（世界坐标增量） */
  onPanBy: (dxWorld: number, dyWorld: number) => void;
  /** 双指缩放或桌面滚轮缩放（目标倍率 + 视口内锚点坐标） */
  onZoomAt: (nextScale: number, anchorX: number, anchorY: number) => void;
}

const LANE_LEFT = MAP_WORLD.laneX - MAP_WORLD.laneWidth / 2;
const LANE_RIGHT = MAP_WORLD.laneX + MAP_WORLD.laneWidth / 2;

const Y_SCHOOL = metersToWorldY(76.14); // ~1680
const Y_55 = metersToWorldY(121.28); // ~1574
const Y_53 = metersToWorldY(150.03); // ~1506
const Y_51 = metersToWorldY(171.49); // ~1455
const Y_T_JUNCTION = 1405;
const Y_42 = metersToWorldY(302.03); // ~1147
const Y_24 = metersToWorldY(409.43); // ~894
const Y_22 = metersToWorldY(421.99); // ~864
const Y_20 = metersToWorldY(456.76); // ~782

/**
 * 细长比例全街 2.5D 建筑矢量地图（540 × 1960 世界坐标）
 * 方向：上东（东口·朝阳门南小街）· 下西（西口·东四南大街）· 左北 · 右南
 * 平移通过 GPU translateX / translateY，缩放通过显式宽高（无 transformOrigin 平台差异）
 */
const MapWorldSvg = React.memo(function MapWorldSvg({
  selectedSpotId,
  onSelectSpot,
  renderW,
  renderH,
}: {
  selectedSpotId: string | null;
  onSelectSpot: (spotId: string) => void;
  renderW: number;
  renderH: number;
}) {
  const isSel = (id: string) => selectedSpotId === id;

  return (
    <Svg
      width={renderW}
      height={renderH}
      viewBox={`0 0 ${MAP_WORLD.width} ${MAP_WORLD.height}`}>
      {/* 宣纸米白底色 */}
      <Rect
        width={MAP_WORLD.width}
        height={MAP_WORLD.height}
        fill={COLORS.mapGround}
      />

      {/* 极淡网格纹理 */}
      <G stroke="#E8E1CF" strokeWidth={0.7} opacity={0.55}>
        {[240, 480, 720, 960, 1200, 1440, 1680].map(y => (
          <Line key={`hy-${y}`} x1={0} y1={y} x2={MAP_WORLD.width} y2={y} />
        ))}
        {[120, 270, 420].map(x => (
          <Line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={MAP_WORLD.height} />
        ))}
      </G>

      {/* === 次级胡同与丁字支路 === */}
      {/* 西口横街（东四南大街） */}
      <Rect
        x={0}
        y={MAP_WORLD.westY + 12}
        width={MAP_WORLD.width}
        height={42}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.2}
      />
      {/* 东口横街（朝阳门南小街） */}
      <Rect
        x={0}
        y={MAP_WORLD.eastY - 52}
        width={MAP_WORLD.width}
        height={44}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.2}
      />

      {/* 路北（左侧）支巷分隔 */}
      {[290, 560, 820, 1080, 1340, 1595, 1790].map(y => (
        <Rect key={`nl-${y}`} x={0} y={y} width={LANE_LEFT} height={11} fill="#FFFFFF" opacity={0.78} />
      ))}

      {/* 路南（右侧）丁字路口（国赫宫东侧） */}
      <Rect
        x={LANE_RIGHT - 2}
        y={Y_T_JUNCTION}
        width={MAP_WORLD.width - LANE_RIGHT + 2}
        height={24}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.2}
      />
      {/* 其他路南次级巷道 */}
      {[420, 680, 1000, 1245, 1790].map(y => (
        <Rect
          key={`sl-${y}`}
          x={LANE_RIGHT}
          y={y}
          width={MAP_WORLD.width - LANE_RIGHT}
          height={12}
          fill="#FFFFFF"
          opacity={0.78}
        />
      ))}

      {/* === 史家胡同主巷（纵贯全街 746 米） === */}
      <Rect
        x={LANE_LEFT}
        y={MAP_WORLD.eastY - 12}
        width={MAP_WORLD.laneWidth}
        height={MAP_WORLD.westY - MAP_WORLD.eastY + 26}
        fill="#F9FBFA"
        stroke={COLORS.roadOutline}
        strokeWidth={1.5}
      />
      {/* 衔接西口、东口与丁字路口 */}
      <Rect x={LANE_LEFT + 1} y={MAP_WORLD.westY + 8} width={MAP_WORLD.laneWidth - 2} height={10} fill="#F9FBFA" />
      <Rect x={LANE_LEFT + 1} y={MAP_WORLD.eastY - 14} width={MAP_WORLD.laneWidth - 2} height={10} fill="#F9FBFA" />
      <Rect x={LANE_RIGHT - 2} y={Y_T_JUNCTION + 1.2} width={6} height={21.6} fill="#F9FBFA" />

      {/* 路中竖排地名（沿全街分散出现两次，避免滑到东段丢失方向感） */}
      {[640, 1495].map(baseY => (
        <G
          key={`road-label-${baseY}`}
          fill="#637275"
          fontFamily={SANS_FONT}
          fontSize={12}
          fontWeight="600">
          {['史', '家', '胡', '同'].map((ch, idx) => (
            <SvgText
              key={ch}
              x={MAP_WORLD.laneX}
              y={baseY + idx * 18}
              textAnchor="middle">
              {ch}
            </SvgText>
          ))}
        </G>
      ))}

      {/* === 东口与西口街道名 === */}
      <SvgText
        x={MAP_WORLD.laneX}
        y={MAP_WORLD.eastY - 26}
        textAnchor="middle"
        fill={COLORS.muted}
        fontFamily={SANS_FONT}
        fontSize={13}
        fontWeight="700">
        东口 · 朝阳门南小街
      </SvgText>
      <SvgText
        x={MAP_WORLD.laneX}
        y={MAP_WORLD.westY + 37}
        textAnchor="middle"
        fill={COLORS.muted}
        fontFamily={SANS_FONT}
        fontSize={13}
        fontWeight="700">
        西口 · 东四南大街
      </SvgText>

      {/* === 背景通用四合院肌理（路北 & 路南） === */}
      <G opacity={0.9}>
        {/* 东段路北肌理 */}
        <Rect x={82} y={145} width={142} height={95} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        <Rect x={100} y={168} width={104} height={48} fill="#EBE4D5" />
        <Rect x={110} y={345} width={120} height={88} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={136} y={366} width={68} height={46} fill="#EFE9DB" />
        <Rect x={62} y={456} width={166} height={74} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        <Rect x={92} y={608} width={136} height={96} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={118} y={632} width={84} height={48} fill="#EFE9DB" />
        <Rect x={68} y={722} width={160} height={74} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        {/* 中段路北肌理 */}
        <Rect x={96} y={868} width={136} height={92} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={122} y={890} width={82} height={48} fill="#EFE9DB" />
        <Rect x={58} y={978} width={174} height={78} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        <Rect x={92} y={1118} width={140} height={106} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={118} y={1142} width={88} height={58} fill="#EFE9DB" />
        <Rect x={64} y={1246} width={166} height={72} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        {/* 西口路北沿街 */}
        <Rect x={98} y={1808} width={134} height={36} rx={3} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />

        {/* 东段路南肌理 */}
        <Rect x={312} y={142} width={162} height={98} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        <Rect x={338} y={168} width={110} height={48} fill="#EBE4D5" />
        <Rect x={312} y={266} width={132} height={116} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={312} y={456} width={164} height={92} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        <Rect x={312} y={566} width={136} height={86} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        {/* 中段路南肌理（44号楼附近长条住宅与院落） */}
        <Rect x={312} y={1026} width={154} height={46} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={312} y={1268} width={142} height={110} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={464} y={1268} width={52} height={118} rx={4} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
        <Rect x={312} y={1446} width={136} height={58} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={312} y={1516} width={166} height={46} rx={4} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
        <Rect x={312} y={1808} width={142} height={36} rx={3} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
      </G>

      {/* === 1. 史家小学（59号，双篮球场） === */}
      <G onPress={() => onSelectSpot('H01-P001')}>
        <Rect x={58} y={Y_SCHOOL - 72} width={168} height={152} rx={5} fill="#E6DFCF" />
        <Rect
          x={52}
          y={Y_SCHOOL - 76}
          width={168}
          height={152}
          rx={5}
          fill="#EFECE3"
          stroke="#9BA09B"
          strokeWidth={1.3}
        />
        <Rect x={62} y={Y_SCHOOL - 66} width={148} height={20} fill="#F9F6EE" stroke="#969A94" strokeWidth={1} />
        <Rect x={62} y={Y_SCHOOL + 46} width={148} height={20} fill="#F9F6EE" stroke="#969A94" strokeWidth={1} />
        <Rect x={44} y={Y_SCHOOL - 36} width={22} height={74} fill="#F9F6EE" stroke="#969A94" strokeWidth={1} />
        <Rect x={194} y={Y_SCHOOL - 32} width={20} height={68} fill="#F9F6EE" stroke="#969A94" strokeWidth={1} />
        {/* 南北双篮球场 */}
        <Rect x={86} y={Y_SCHOOL - 42} width={96} height={36} fill={COLORS.courtGreen} stroke="#FFFFFF" strokeWidth={1.2} />
        <Line x1={134} y1={Y_SCHOOL - 42} x2={134} y2={Y_SCHOOL - 6} stroke="#FFFFFF" strokeWidth={1} />
        <Circle cx={134} cy={Y_SCHOOL - 24} r={6} fill="none" stroke="#FFFFFF" strokeWidth={1} />
        <Rect x={86} y={Y_SCHOOL + 14} width={96} height={36} fill={COLORS.courtGreen} stroke="#FFFFFF" strokeWidth={1.2} />
        <Line x1={134} y1={Y_SCHOOL + 14} x2={134} y2={Y_SCHOOL + 50} stroke="#FFFFFF" strokeWidth={1} />
        <Circle cx={134} cy={Y_SCHOOL + 32} r={6} fill="none" stroke="#FFFFFF" strokeWidth={1} />
        {isSel('H01-P001') ? (
          <Rect
            x={48}
            y={Y_SCHOOL - 80}
            width={176}
            height={160}
            rx={8}
            fill="none"
            stroke={COLORS.vermilion}
            strokeWidth={3}
          />
        ) : null}
        <SvgText
          x={134}
          y={Y_SCHOOL + 8}
          textAnchor="middle"
          fill={COLORS.walnut}
          fontFamily={SANS_FONT}
          fontSize={13.5}
          fontWeight="700">
          史家小学
        </SvgText>
      </G>

      {/* === 路南西段参照：国赫宫（U 形建筑） === */}
      <G>
        <Path
          d={`M316 ${Y_SCHOOL - 58} H462 V${Y_SCHOOL + 58} H316 V${Y_SCHOOL + 26} H348 V${Y_SCHOOL + 34} H432 V${Y_SCHOOL - 34} H348 V${Y_SCHOOL - 26} H316 Z`}
          fill="#E6DFCF"
        />
        <Path
          d={`M312 ${Y_SCHOOL - 62} H458 V${Y_SCHOOL + 54} H312 V${Y_SCHOOL + 22} H344 V${Y_SCHOOL + 30} H428 V${Y_SCHOOL - 38} H344 V${Y_SCHOOL - 30} H312 Z`}
          fill="#F9F6EE"
          stroke="#989D98"
          strokeWidth={1.1}
        />
        <SvgText
          x={386}
          y={Y_SCHOOL}
          textAnchor="middle"
          fill={COLORS.walnut}
          fontFamily={SANS_FONT}
          fontSize={14}
          fontWeight="700">
          国赫宫
        </SvgText>
      </G>

      {/* === 2. 55 号院 === */}
      <G onPress={() => onSelectSpot('H01-P002')}>
        <Rect x={118} y={Y_55 - 24} width={118} height={54} rx={4} fill="#E6DFCF" />
        <Rect x={114} y={Y_55 - 28} width={118} height={54} rx={4} fill="#F9F6EE" stroke="#989D98" strokeWidth={1.1} />
        <Rect x={140} y={Y_55 - 15} width={66} height={28} fill="#EFE9DB" stroke="#B8B2A3" strokeWidth={0.8} />
        <Circle cx={173} cy={Y_55 - 4} r={6} fill={COLORS.vermilion} stroke="#FFFFFF" strokeWidth={1.6} />
        <SvgText x={173} y={Y_55 + 14} textAnchor="middle" fill={COLORS.walnut} fontFamily={SANS_FONT} fontSize={11} fontWeight="700">
          55
        </SvgText>
        {isSel('H01-P002') ? (
          <Rect x={110} y={Y_55 - 32} width={126} height={62} rx={7} fill="none" stroke={COLORS.vermilion} strokeWidth={3} />
        ) : null}
      </G>

      {/* === 3. 好园宾馆（53 号，暖沙高亮） === */}
      <G onPress={() => onSelectSpot('H01-P003')}>
        <Rect
          x={46}
          y={Y_53 - 68}
          width={94}
          height={98}
          rx={5}
          fill={COLORS.highlightSand}
          stroke="#C7A56B"
          strokeWidth={1.3}
        />
        <Rect x={64} y={Y_53 - 60} width={58} height={16} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
        <Rect x={64} y={Y_53 + 6} width={58} height={16} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
        <Rect x={53} y={Y_53 - 38} width={13} height={38} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
        <Rect x={120} y={Y_53 - 38} width={13} height={38} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
        {isSel('H01-P003') ? (
          <Rect x={42} y={Y_53 - 72} width={102} height={106} rx={8} fill="none" stroke={COLORS.vermilion} strokeWidth={3} />
        ) : null}
        <SvgText
          x={93}
          y={Y_53 - 14}
          textAnchor="middle"
          fill={COLORS.walnut}
          fontFamily={SANS_FONT}
          fontSize={14}
          fontWeight="700">
          好园
        </SvgText>
      </G>

      {/* === 4. 51 号院 === */}
      <G onPress={() => onSelectSpot('H01-P004')}>
        <Rect x={156} y={Y_51 - 36} width={80} height={74} rx={4} fill="#E6DFCF" />
        <Rect x={152} y={Y_51 - 40} width={80} height={74} rx={4} fill="#F9F6EE" stroke="#989D98" strokeWidth={1.1} />
        <Rect x={168} y={Y_51 - 24} width={48} height={42} fill="#EFE9DB" stroke="#B8B2A3" strokeWidth={0.8} />
        <Circle cx={192} cy={Y_51 - 8} r={6.5} fill={COLORS.vermilion} stroke="#FFFFFF" strokeWidth={1.7} />
        <SvgText x={192} y={Y_51 + 12} textAnchor="middle" fill={COLORS.walnut} fontFamily={SANS_FONT} fontSize={11.5} fontWeight="700">
          51
        </SvgText>
        {isSel('H01-P004') ? (
          <Rect x={148} y={Y_51 - 44} width={88} height={82} rx={7} fill="none" stroke={COLORS.vermilion} strokeWidth={3} />
        ) : null}
      </G>

      {/* === 5. 42 号（基督徒会堂旧址 / 幼儿园） === */}
      <G onPress={() => onSelectSpot('H01-P009')}>
        <Rect x={316} y={Y_42 - 36} width={118} height={74} rx={4} fill="#E6DFCF" />
        <Rect x={312} y={Y_42 - 40} width={118} height={74} rx={4} fill="#F9F6EE" stroke="#989D98" strokeWidth={1.1} />
        <Rect x={334} y={Y_42 - 24} width={74} height={42} fill="#F2EAD9" stroke="#C6B597" strokeWidth={0.8} />
        <Circle cx={371} cy={Y_42 - 8} r={6} fill={COLORS.ochre} stroke="#FFFFFF" strokeWidth={1.6} />
        <SvgText x={371} y={Y_42 + 12} textAnchor="middle" fill={COLORS.walnut} fontFamily={SANS_FONT} fontSize={11.5} fontWeight="700">
          42号
        </SvgText>
        {isSel('H01-P009') ? (
          <Rect x={308} y={Y_42 - 44} width={126} height={82} rx={7} fill="none" stroke={COLORS.vermilion} strokeWidth={3} />
        ) : null}
      </G>

      {/* === 6. 24 号 · 史家胡同博物馆 === */}
      <G onPress={() => onSelectSpot('H01-P011')}>
        <Rect x={316} y={Y_24 - 16} width={128} height={78} rx={4} fill="#E5DDCC" />
        <Rect x={312} y={Y_24 - 20} width={128} height={78} rx={4} fill="#FAF4E6" stroke="#969A94" strokeWidth={1.2} />
        <Rect x={334} y={Y_24 - 4} width={84} height={46} fill="#EFE5CF" stroke="#C3B08E" strokeWidth={0.9} />
        <Circle cx={376} cy={Y_24 + 12} r={7.5} fill={COLORS.vermilion} stroke="#FFFFFF" strokeWidth={2} />
        <SvgText x={376} y={Y_24 + 34} textAnchor="middle" fill={COLORS.walnut} fontFamily={SANS_FONT} fontSize={11.5} fontWeight="700">
          24 博物馆
        </SvgText>
        {isSel('H01-P011') ? (
          <Circle
            cx={376}
            cy={Y_24 + 19}
            r={66}
            fill="rgba(235, 178, 74, 0.14)"
            stroke={COLORS.ginkgoGold}
            strokeWidth={3}
          />
        ) : null}
      </G>

      {/* === 7. 22 号 · 文创社 === */}
      <G onPress={() => onSelectSpot('H01-P012')}>
        <Rect x={316} y={Y_22 - 44} width={78} height={46} rx={4} fill="#E6DFCF" />
        <Rect x={312} y={Y_22 - 48} width={78} height={46} rx={4} fill="#FDF1EB" stroke="#B67E71" strokeWidth={1} />
        <Circle cx={351} cy={Y_22 - 30} r={5.5} fill={COLORS.vermilion} stroke="#FFFFFF" strokeWidth={1.5} />
        <SvgText x={351} y={Y_22 - 12} textAnchor="middle" fill={COLORS.walnut} fontFamily={SANS_FONT} fontSize={10.5} fontWeight="700">
          22 文创
        </SvgText>
        {isSel('H01-P012') ? (
          <Rect x={308} y={Y_22 - 52} width={86} height={54} rx={7} fill="none" stroke={COLORS.vermilion} strokeWidth={3} />
        ) : null}
      </G>

      {/* === 8. 20 号 · 北京人艺发祥地大院 === */}
      <G onPress={() => onSelectSpot('H01-P013')}>
        <Rect x={316} y={Y_20 - 52} width={148} height={96} rx={4} fill="#E5DDCC" />
        <Rect x={312} y={Y_20 - 56} width={148} height={96} rx={4} fill="#F2F4EE" stroke="#8F9D8E" strokeWidth={1.2} />
        <Rect x={338} y={Y_20 - 38} width={96} height={60} fill="#E5ECE2" stroke="#A6B6A3" strokeWidth={0.9} />
        <Circle cx={386} cy={Y_20 - 16} r={7} fill={COLORS.pine} stroke="#FFFFFF" strokeWidth={1.8} />
        <SvgText x={386} y={Y_20 + 6} textAnchor="middle" fill={COLORS.walnut} fontFamily={SANS_FONT} fontSize={11.5} fontWeight="700">
          20 人艺大院
        </SvgText>
        {isSel('H01-P013') ? (
          <Rect x={308} y={Y_20 - 60} width={156} height={104} rx={8} fill="none" stroke={COLORS.vermilion} strokeWidth={3} />
        ) : null}
      </G>

      {/* === 稀疏树冠点缀 === */}
      <G opacity={0.82}>
        {[
          [242, 224, '#9DB69B'],
          [298, 412, '#E6BD6A'],
          [238, 650, '#E6BD6A'],
          [298, 760, '#9DB69B'],
          [242, 920, '#9DB69B'],
          [298, 1180, '#E6BD6A'],
          [148, 1408, '#9DB69B'],
          [242, 1580, '#9DB69B'],
          [300, 1730, '#E6BD6A'],
          [234, 1748, '#9DB69B'],
        ].map(([cx, cy, color], idx) => (
          <Circle
            key={`tree-${idx}`}
            cx={cx as number}
            cy={cy as number}
            r={idx % 3 === 0 ? 8 : 6.5}
            fill={color as string}
          />
        ))}
      </G>
    </Svg>
  );
});

function getTouchDistance(evt: GestureResponderEvent): number {
  const touches = evt.nativeEvent.touches;
  if (!touches || touches.length < 2) {
    return 0;
  }
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

function getTouchMidpoint(evt: GestureResponderEvent): { x: number; y: number } {
  const touches = evt.nativeEvent.touches;
  if (!touches || touches.length < 2) {
    return { x: 0, y: 0 };
  }
  return {
    x: (touches[0].locationX + touches[1].locationX) / 2,
    y: (touches[0].locationY + touches[1].locationY) / 2,
  };
}

export function HutongVectorMap({
  selectedSpotId,
  onSelectSpot,
  playerX,
  playerY,
  scale,
  camX,
  camY,
  onPanBy,
  onZoomAt,
}: HutongVectorMapProps) {
  const renderW = Math.round(MAP_WORLD.width * scale);
  const renderH = Math.round(MAP_WORLD.height * scale);

  const viewportDomRef = useRef<View | null>(null);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const onPanByRef = useRef(onPanBy);
  onPanByRef.current = onPanBy;
  const onZoomAtRef = useRef(onZoomAt);
  onZoomAtRef.current = onZoomAt;

  // 记录单指拖动上一帧位移与双指初始间距/倍率，避免切手势瞬跳
  const gestureRef = useRef({
    lastDx: 0,
    lastDy: 0,
    wasPinching: false,
    pinchStartDist: 0,
    pinchStartScale: 1,
  });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: evt =>
          (evt.nativeEvent.touches?.length ?? 0) >= 2,
        onMoveShouldSetPanResponder: (evt, gesture) =>
          (evt.nativeEvent.touches?.length ?? 0) >= 2 ||
          Math.hypot(gesture.dx, gesture.dy) > 5,
        onPanResponderGrant: (evt, gesture) => {
          const touchCount = evt.nativeEvent.touches?.length ?? 1;
          gestureRef.current.lastDx = gesture.dx;
          gestureRef.current.lastDy = gesture.dy;
          if (touchCount >= 2) {
            gestureRef.current.wasPinching = true;
            gestureRef.current.pinchStartDist = getTouchDistance(evt);
            gestureRef.current.pinchStartScale = scaleRef.current;
          } else {
            gestureRef.current.wasPinching = false;
          }
        },
        onPanResponderMove: (evt, gesture) => {
          const touches = evt.nativeEvent.touches;
          if (touches && touches.length >= 2) {
            const dist = getTouchDistance(evt);
            if (!gestureRef.current.wasPinching || gestureRef.current.pinchStartDist <= 10) {
              gestureRef.current.wasPinching = true;
              gestureRef.current.pinchStartDist = dist;
              gestureRef.current.pinchStartScale = scaleRef.current;
              return;
            }
            const mid = getTouchMidpoint(evt);
            const targetScale =
              gestureRef.current.pinchStartScale *
              (dist / gestureRef.current.pinchStartDist);
            onZoomAtRef.current(targetScale, mid.x, mid.y);
            gestureRef.current.lastDx = gesture.dx;
            gestureRef.current.lastDy = gesture.dy;
            return;
          }

          // 若刚从双指抬起一指，先重置基准，防止画面跳变
          if (gestureRef.current.wasPinching) {
            gestureRef.current.wasPinching = false;
            gestureRef.current.lastDx = gesture.dx;
            gestureRef.current.lastDy = gesture.dy;
            return;
          }

          const stepX = gesture.dx - gestureRef.current.lastDx;
          const stepY = gesture.dy - gestureRef.current.lastDy;
          gestureRef.current.lastDx = gesture.dx;
          gestureRef.current.lastDy = gesture.dy;
          if (stepX !== 0 || stepY !== 0) {
            const s = scaleRef.current || 1;
            onPanByRef.current(-stepX / s, -stepY / s);
          }
        },
        onPanResponderRelease: () => {
          gestureRef.current.wasPinching = false;
          gestureRef.current.pinchStartDist = 0;
        },
        onPanResponderTerminate: () => {
          gestureRef.current.wasPinching = false;
          gestureRef.current.pinchStartDist = 0;
        },
      }),
    [],
  );

  // 桌面浏览器预览附加滚轮/触控板缩放（仅 Web 生效，不影响 Android）
  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }
    type WebWheelEvt = {
      preventDefault: () => void;
      clientX: number;
      clientY: number;
      deltaY: number;
    };
    type WebEl = {
      getBoundingClientRect: () => { left: number; top: number };
      addEventListener: (
        type: string,
        fn: (e: WebWheelEvt) => void,
        opts?: { passive: boolean },
      ) => void;
      removeEventListener: (type: string, fn: (e: WebWheelEvt) => void) => void;
    };
    const el = viewportDomRef.current as unknown as WebEl | null;
    if (!el || typeof el.addEventListener !== 'function') {
      return;
    }
    const handleWheel = (e: WebWheelEvt) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const anchorX = e.clientX - rect.left;
      const anchorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      onZoomAtRef.current(scaleRef.current * factor, anchorX, anchorY);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <View
      ref={viewportDomRef}
      {...panResponder.panHandlers}
      style={styles.viewport}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: renderW,
          height: renderH,
          transform: [
            { translateX: -Math.round(camX * scale) },
            { translateY: -Math.round(camY * scale) },
          ],
        }}>
        <MapWorldSvg
          selectedSpotId={selectedSpotId}
          onSelectSpot={onSelectSpot}
          renderW={renderW}
          renderH={renderH}
        />
        {/* 自己当前所在位置（固定在道路正中，圆点占位） */}
        <View
          pointerEvents="none"
          accessibilityLabel="我在这里"
          style={[
            styles.playerHalo,
            {
              left: playerX * scale - 16,
              top: playerY * scale - 16,
            },
          ]}>
          <View style={styles.playerDot} />
        </View>
      </View>
    </View>
  );
}

/** 供小地图读取有真实坐标的 8 处锚点 */
export const ANCHORED_MAP_SPOTS = HUTONG_SPOTS.filter(s => s.mapNode != null);

const styles = StyleSheet.create({
  viewport: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: COLORS.mapGround,
    overflow: 'hidden',
  },
  playerHalo: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(46, 111, 163, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2E6FA3',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    shadowColor: '#1B3A54',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.28,
    shadowRadius: 4,
    elevation: 5,
  },
});

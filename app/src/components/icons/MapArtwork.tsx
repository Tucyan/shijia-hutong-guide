import React from 'react';
import { Platform } from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
  Text,
} from 'react-native-svg';
import { FRONTAGE_RANGES, MAP_WORLD } from '../../data/hutongPreviewData';
import type { HutongSpot } from '../../types/models';
import { COLORS } from '../../theme/tokens';

const ink = '#47392E';
const jade = '#517873';
const gold = '#F1B955';
const red = '#C9553C';
const indigo = '#335575';
const pine = '#38664E';
const paper = '#FFF8E5';
const blossom = '#E89B93';

export interface MapNodePlacement {
  x: number;
  y: number;
  side: 'north' | 'south';
  width: number;
  height: number;
}

export interface SpotMapPlacement {
  node: MapNodePlacement;
  /** true 表示无 OSM 坐标，仅按门牌顺序相对示意，非测绘坐标 */
  isSchematic: boolean;
}

function makeNorthSchematicNode(
  y: number,
  width: number,
  height: number,
): MapNodePlacement {
  const offset = MAP_WORLD.laneWidth / 2 + 9 + width / 2;
  return {
    side: 'north',
    x: MAP_WORLD.laneX - offset,
    y,
    width,
    height,
  };
}

/**
 * 缺坐标但属 verified 十二点的「相对门牌顺序示意」地图槽位（绝不写回 POI 坐标源）
 * - 47号（H01-P006）、45号（H01-P007）：复用 FRONTAGE_RANGES 既有示意沿街槽位
 * - 33号（H01-P016）：北侧单号段，24 号对面偏东、22 号以西附近相对示意
 * - 27号（H01-P017）：北侧单号段，20 号向东、11 号以西相对示意
 * - 11号（H01-P014）：北侧单号段，位于 27 号以东、东口以西的东段示意位置
 */
export const SCHEMATIC_DISPLAY_NODES: Record<string, MapNodePlacement> = {
  'H01-P006': (() => {
    const r = FRONTAGE_RANGES.find(f => f.id === 'H01-P006');
    return r
      ? { side: r.side, x: r.x, y: r.y, width: r.width + 6, height: r.height + 2 }
      : makeNorthSchematicNode(1335, 128, 58);
  })(),
  'H01-P007': (() => {
    const r = FRONTAGE_RANGES.find(f => f.id === 'H01-P007');
    return r
      ? { side: r.side, x: r.x, y: r.y, width: r.width + 6, height: r.height + 2 }
      : makeNorthSchematicNode(1253, 128, 58);
  })(),
  'H01-P016': makeNorthSchematicNode(896, 128, 56),
  'H01-P017': makeNorthSchematicNode(672, 128, 56),
  'H01-P014': makeNorthSchematicNode(492, 134, 66),
  'H01-P018': makeNorthSchematicNode(412, 128, 56),
};

export function getMapPlacementForSpot(spot: HutongSpot): SpotMapPlacement | null {
  if (spot.mapNode) {
    return { node: spot.mapNode, isSchematic: false };
  }
  const schematic = SCHEMATIC_DISPLAY_NODES[spot.id];
  if (schematic) {
    return { node: schematic, isSchematic: true };
  }
  return null;
}

// Pictograms identify places, not the floor plan or present condition of a building.
function Emblem({
  motif,
  spotId,
}: {
  motif: HutongSpot['motif'];
  spotId?: string;
}) {
  // 47号（荣毅仁故居 · 戒欺室匾额与六角窗）
  if (spotId === 'H01-P006' || motif === 'residence') {
    return (
      <>
        <Path d="M-20 2L-13 -8H13L20 2Z" fill={jade} />
        <Rect x={-16} y={2} width={32} height={14} rx={1} fill={paper} />
        {/* “戒欺室”匾额 */}
        <Rect x={-10} y={-12} width={20} height={8} rx={1.5} fill="#FFFDF7" stroke={indigo} strokeWidth={1.9} />
        <Line x1={-6} y1={-8} x2={6} y2={-8} stroke={indigo} strokeWidth={1.8} strokeLinecap="round" />
        {/* 对称六角窗 */}
        <Polygon points="-11,6 -8,7.8 -8,11.2 -11,13 -14,11.2 -14,7.8" fill="#C9DAEA" stroke={ink} strokeWidth={1.2} />
        <Polygon points="11,6 14,7.8 14,11.2 11,13 8,11.2 8,7.8" fill="#C9DAEA" stroke={ink} strokeWidth={1.2} />
        {/* 靛青门扉 */}
        <Rect x={-5} y={5} width={10} height={11} fill={indigo} />
        <Line x1={-18} y1={16} x2={18} y2={16} stroke={ink} />
      </>
    );
  }

  // 45号（社区微更新试点 · 复建垂花门与双垂莲吊柱 + 嫩芽）
  if (spotId === 'H01-P007' || motif === 'arch') {
    return (
      <>
        <Path d="M-20 -2Q0 -18 20 -2L16 2H-16Z" fill={jade} />
        <Rect x={-14} y={2} width={28} height={4.5} fill={pine} />
        {/* 两侧垂莲吊柱 */}
        <Line x1={-11} y1={6.5} x2={-11} y2={11} stroke={ink} strokeWidth={2.2} />
        <Circle cx={-11} cy={12} r={2.8} fill={gold} stroke={ink} strokeWidth={1.2} />
        <Line x1={11} y1={6.5} x2={11} y2={11} stroke={ink} strokeWidth={2.2} />
        <Circle cx={11} cy={12} r={2.8} fill={gold} stroke={ink} strokeWidth={1.2} />
        {/* 门框与新绿嫩芽 */}
        <Rect x={-6.5} y={6.5} width={13} height={11} fill={pine} />
        <Line x1={0} y1={6.5} x2={0} y2={17.5} stroke={paper} strokeWidth={1.1} />
        <Path
          d="M15 -9Q21 -15 22 -8Q17 -6 15 -9Z"
          fill="#8AC186"
          stroke={pine}
          strokeWidth={1.2}
        />
      </>
    );
  }

  // 11号（北京市第一批历史建筑 · 西式二层山花楼房 + 中式倒座房）
  if (spotId === 'H01-P014' || motif === 'villa') {
    return (
      <>
        {/* 西式二层山花楼 */}
        <Polygon points="-19,-2 -6,-15 7,-2" fill={indigo} stroke={ink} strokeWidth={1.8} strokeLinejoin="round" />
        <Rect x={-17} y={-2} width={22} height={18} fill={paper} />
        <Path d="M-13 6V2A2.6 2.6 0 0 1 -7.8 2V6Z" fill={indigo} stroke={ink} strokeWidth={1} />
        <Path d="M-4.2 6V2A2.6 2.6 0 0 1 1 2V6Z" fill={indigo} stroke={ink} strokeWidth={1} />
        <Line x1={-17} y1={8.5} x2={5} y2={8.5} stroke={ink} strokeWidth={1.2} />
        <Rect x={-9} y={10} width={6} height={6} fill={red} stroke={ink} strokeWidth={1} />
        {/* 毗邻低矮中式倒座房 */}
        <Polygon points="5,4 16,0 20,5 5,5" fill={jade} stroke={ink} strokeWidth={1.6} strokeLinejoin="round" />
        <Rect x={5} y={5} width={13} height={11} fill="#EDE1CA" />
        <Rect x={9} y={8} width={5} height={4.5} fill="#88A4AC" stroke={ink} strokeWidth={1} />
        <Line x1={-20} y1={16} x2={20} y2={16} stroke={ink} />
      </>
    );
  }

  // 13号（细活里 · 外翻绿门、红门并置与菱格亮窗，避免与 22 号文创铅笔撞样）
  if (spotId === 'H01-P018') {
    return (
      <>
        <Polygon points="-19,-3 -11,-12 11,-12 19,-3" fill={jade} stroke={ink} strokeWidth={1.7} strokeLinejoin="round" />
        <Rect x={-17} y={-3} width={34} height={19} fill={paper} />
        {/* 菱格亮窗 */}
        <Rect x={-14} y={1} width={9} height={9} rx={1} fill="#D5E4E0" stroke={ink} strokeWidth={1.1} />
        <Path d="M-9.5 1L-5 5.5L-9.5 10L-14 5.5Z" fill={paper} stroke={ink} strokeWidth={0.9} />
        {/* 外翻绿门 */}
        <Rect x={-2} y={0} width={8.5} height={16} fill="#5E8A7F" stroke={ink} strokeWidth={1.2} />
        <Rect x={-0.3} y={2} width={5.1} height={5} fill="#E6EFEA" stroke={ink} strokeWidth={0.8} />
        {/* 并置红门 */}
        <Rect x={8} y={0} width={7} height={16} fill={red} stroke={ink} strokeWidth={1.2} />
        <Circle cx={10.2} cy={8.5} r={0.9} fill={gold} stroke="none" />
        <Line x1={-20} y1={16} x2={20} y2={16} stroke={ink} />
      </>
    );
  }

  switch (motif) {
    case 'school':
      return (
        <>
          <Path d="M-19 14V-7H19V14Z" fill={paper} />
          <Path d="M-21 -8H21V-1H-21ZM-6 14V4H6V14" fill={gold} />
          <Path
            d="M-14 -5H14M-13 5V9M13 5V9M0 -9V-19L11 -16L0 -13"
            fill={red}
          />
        </>
      );
    case 'theater':
      return (
        <>
          <Path
            d="M-18 -13Q0 -6 18 -13L15 4Q12 15 0 19Q-12 15 -15 4Z"
            fill={paper}
          />
          <Path
            d="M-17 -12Q-9 -10 0 -10V17Q-14 12 -15 2Z"
            fill={red}
            stroke="none"
          />
          <Path
            d="M-11 -3L-4 0Q-9 4 -11 -3M11 -3L4 0Q9 4 11 -3M-5 7Q0 12 5 7"
            fill={ink}
          />
          <Circle cx={15} cy={-13} r={3} fill={blossom} stroke={ink} strokeWidth={1.1} />
        </>
      );
    case 'craft':
      return (
        <>
          <Path d="M-17 14L-12 2L9 -18L18 -9L-3 11Z" fill={gold} />
          <Path d="M-12 2L-3 11L-17 14Z" fill={paper} />
          <Path d="M4 -13L13 -4L18 -9L9 -18Z" fill={red} />
          <Path d="M4 14H16" stroke={jade} />
        </>
      );
    case 'mansion':
      return (
        <>
          <Rect x={-17} y={-15} width={34} height={30} rx={2} fill={jade} />
          <Rect x={-9} y={-7} width={18} height={14} fill={paper} />
          <Path d="M-5 15V8H5V15" fill={gold} />
        </>
      );
    default:
      return (
        <>
          <Path d="M-16 -4V14H16V-4" fill={motif === 'garden' ? red : paper} />
          <Path
            d="M-19 -5L-12 -15H12L19 -5L22 -7L19 -2H-19L-22 -7Z"
            fill={jade}
          />
          <Path d="M-8 14V1H8V14M0 1V14" fill={red} />
          <Path d="M-20 15H20" />
          {motif === 'museum' && (
            <Rect x={-9} y={-10} width={18} height={7} rx={1} fill={gold} />
          )}
          {motif === 'garden' && (
            <G fill={paper}>
              <Circle cx={-18} cy={10} r={4} />
              <Circle cx={18} cy={10} r={4} />
            </G>
          )}
        </>
      );
  }
}

const fills: Partial<Record<HutongSpot['motif'], string>> = {
  school: '#FFF3D2',
  mansion: '#EAF7E9',
  garden: '#FFEDE3',
  redgate: '#FFFDF8',
  residence: '#ECF2F8',
  arch: '#EBF6EC',
  villa: '#EDF0F8',
  theater: '#EAF7EE',
  craft: '#FFF1E9',
  museum: '#FFF5DB',
};

export function PaperHintGlyph({
  variant = 'tip',
  size = 15,
  color = COLORS.slateRoof,
}: {
  variant?: 'tip' | 'notice' | 'privacy' | 'east';
  size?: number;
  color?: string;
}) {
  if (variant === 'east') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <Circle cx={3} cy={8} r={1.6} fill={color} fillOpacity={0.22} stroke={color} strokeWidth={1.2} />
        <Line x1={4.8} y1={8} x2={13} y2={8} stroke={color} strokeWidth={1.35} strokeLinecap="round" />
        <Path
          d="M10.1 5.1L13.1 8L10.1 10.9"
          stroke={color}
          strokeWidth={1.35}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (variant === 'privacy') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <Path
          d="M8 1.9L12.8 3.6V7.5C12.8 10.6 10.8 12.9 8 14.1C5.2 12.9 3.2 10.6 3.2 7.5V3.6L8 1.9Z"
          fill={color}
          fillOpacity={0.08}
          stroke={color}
          strokeWidth={1.25}
          strokeLinejoin="round"
        />
        <Path
          d="M5.7 8.1L7.3 9.7L10.4 6.4"
          stroke={color}
          strokeWidth={1.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (variant === 'notice') {
    return (
      <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
        <Circle
          cx={8}
          cy={8}
          r={6.1}
          fill={color}
          fillOpacity={0.08}
          stroke={color}
          strokeWidth={1.25}
        />
        <Path
          d="M10.5 5.5L8.9 8.9L5.5 10.5L7.1 7.1L10.5 5.5Z"
          fill={color}
          fillOpacity={0.28}
          stroke={color}
          strokeWidth={1.05}
          strokeLinejoin="round"
        />
        <Circle cx={8} cy={8} r={0.8} fill={color} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" fill="none">
      <Circle
        cx={8}
        cy={8}
        r={6.1}
        fill={color}
        fillOpacity={0.08}
        stroke={color}
        strokeWidth={1.25}
      />
      <Circle cx={8} cy={5.1} r={0.95} fill={color} />
      <Line
        x1={8}
        y1={7.4}
        x2={8}
        y2={11.1}
        stroke={color}
        strokeWidth={1.45}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function Landmark({
  spot,
  nodeOverride,
  isSchematic = false,
  selected,
  stamped = false,
  onSelect,
  font,
}: {
  spot: HutongSpot;
  nodeOverride?: MapNodePlacement;
  isSchematic?: boolean;
  selected: boolean;
  stamped?: boolean;
  onSelect: (id: string) => void;
  font: string;
}) {
  const { motif, shortLabel, houseNumber } = spot;
  const node = nodeOverride ?? spot.mapNode;
  if (!node) return null;
  const { width: w, height: h } = node;
  const fill = fills[motif] ?? paper;
  const compact = h < 60;
  const number = houseNumber.replace('号', '');
  const name =
    motif === 'school'
      ? '史家小学'
      : motif === 'theater'
      ? '人艺大院'
      : spot.id === 'H01-P006'
      ? '戒欺室'
      : spot.id === 'H01-P007'
      ? '垂花门'
      : spot.id === 'H01-P014'
      ? '历史建筑'
      : shortLabel;
  const label = name.startsWith(number) ? name : `${number} ${name}`;
  const borderColor = selected ? red : stamped ? pine : '#B6C5BB';
  const a11yLabel = `${houseNumber} ${spot.name}${stamped ? '，已打卡' : ''}`;
  // Web 端 react-native-web 会把 role/accessibilityRole="button" 的 SVG <g> 替换成 HTML <button>，导致 SVG 子节点不可见
  const a11yProps: Record<string, string> =
    Platform.OS === 'web'
      ? { 'aria-label': a11yLabel }
      : { accessibilityRole: 'button', accessibilityLabel: a11yLabel };
  const webInteractiveStyle =
    Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : undefined;

  return (
    <G
      transform={`translate(${node.x - w / 2} ${node.y - h / 2})`}
      {...a11yProps}
      style={webInteractiveStyle}
      onPress={() => onSelect(spot.id)}
    >
      <Rect x={1} y={2.5} width={w} height={h} rx={8} fill="#DCE2DA" />
      <Rect
        width={w}
        height={h}
        rx={8}
        fill={fill}
        stroke={borderColor}
        strokeWidth={selected ? 3 : 1.1}
      />
      <G
        transform={`translate(${compact ? 25 : w / 2} ${
          compact ? h / 2 + 1 : h / 2 - 11
        }) scale(${compact ? 0.78 : motif === 'school' ? 1.2 : 0.96})`}
        stroke={ink}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Emblem motif={motif} spotId={spot.id} />
      </G>
      <Text
        x={compact ? w / 2 + 20 : w / 2}
        y={compact ? h / 2 + 6 : h / 2 + 24}
        fontFamily={font}
        fontWeight="700"
        fontSize={compact ? 13.5 : 14.5}
        textAnchor="middle"
        fill={ink}
      >
        {label}
      </Text>
      {/* 已打卡小印角标（统一右上角，不向用户区分坐标来源） */}
      {stamped ? (
        <G transform={`translate(${w - 16} 4)`}>
          <Circle cx={6} cy={6} r={6} fill={red} stroke={paper} strokeWidth={1.2} />
          <Path
            d="M3.4 6.2L5.2 8L8.8 4.4"
            fill="none"
            stroke={paper}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </G>
      ) : null}
    </G>
  );
}

export function Tree({
  x,
  y,
  size,
  amber,
}: {
  x: number;
  y: number;
  size: number;
  amber: boolean;
}) {
  return (
    <G transform={`translate(${x} ${y}) scale(${size / 16})`}>
      <Circle cx={3} cy={5} r={15} fill="#E1E8DC" />
      <Path
        d="M-15 1Q-18 -10 -8 -11Q0 -21 9 -12Q18 -10 15 0Q19 11 7 13Q-2 20 -10 12Q-19 10 -15 1Z"
        fill={amber ? '#EBC16C' : '#A4CF98'}
        stroke={amber ? '#CA984B' : '#86AF85'}
        strokeWidth={1.5}
      />
      <Path
        d="M-10 -2Q-9 -8 -4 -8M3 7L7 4"
        stroke={amber ? '#FFE8A3' : '#CDDFB1'}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </G>
  );
}

export function Traveler({ step }: { step: number }) {
  return (
    <Svg width={48} height={58} viewBox="0 0 48 58">
      <Ellipse cx={24} cy={51} rx={16} ry={5} fill="#614D35" opacity={0.2} />
      <G stroke={COLORS.walnut} strokeWidth={2} strokeLinejoin="round">
        <Rect x={15} y={41 + step} width={7} height={10} rx={3} fill={ink} />
        <Rect x={26} y={41 - step} width={7} height={10} rx={3} fill={ink} />
        <Rect x={9} y={24} width={30} height={20} rx={9} fill="#43847E" />
        <Rect x={14} y={26} width={20} height={19} rx={5} fill="#C27743" />
        <Rect x={17} y={36} width={14} height={7} rx={2} fill="#F1B860" />
        <Path d="M19 30Q24 26 29 30" fill="none" />
        <Rect x={11} y={13} width={26} height={15} rx={7} fill={ink} />
        <Ellipse cx={24} cy={18} rx={21} ry={8} fill={gold} />
        <Path
          d="M10 16L13 7Q15 3 24 3Q33 3 35 7L38 16Q24 22 10 16Z"
          fill="#FFDA85"
        />
        <Path
          d="M11 12Q24 17 37 12L38 16Q24 22 10 16Z"
          fill={red}
          strokeWidth={1.3}
        />
        <Path
          d="M33 10Q36 2 43 3Q42 10 33 10Z"
          fill="#77A182"
          strokeWidth={1.5}
        />
      </G>
    </Svg>
  );
}

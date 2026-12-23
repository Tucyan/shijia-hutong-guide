import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Path,
  Polygon,
  Rect,
} from 'react-native-svg';
import type { HutongSpot, StampColor, StickerId } from '../../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../../theme/tokens';

export function BackArrowIcon({
  size = 20,
  color = COLORS.walnut,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M15 5l-7 7 7 7"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SearchIcon({
  size = 16,
  color = COLORS.slateRoof,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx="11" cy="11" r="6.5" stroke={color} strokeWidth={2.1} />
      <Path
        d="M16 16l4.2 4.2"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function StarIcon({
  size = 18,
  filled = false,
}: {
  size?: number;
  filled?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3.2l2.6 5.4 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z"
        fill={filled ? COLORS.ginkgoGold : 'transparent'}
        stroke={filled ? '#B87B16' : COLORS.muted}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SpeakerIcon({
  size = 16,
  color = COLORS.slateRoof,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 9.5h4l5-4v13l-5-4H4z"
        fill={color}
        fillOpacity={0.2}
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <Path
        d="M16.5 9c1.2 1.2 1.2 4.8 0 6M19.2 6.8c2.4 2.4 2.4 8 0 10.4"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CameraIcon({
  size = 18,
  color = COLORS.cream,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5a2 2 0 012-2h2.2l1.4-2h4.8l1.4 2H18a2 2 0 012 2v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx="12" cy="12.5" r="3.2" stroke={color} strokeWidth={2} />
    </Svg>
  );
}

/** 图鉴未解锁占位剪影（原创简化门楼 + 印章轮廓） */
export function LockedGateSilhouette({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Path
        d="M6 19L24 9l18 10v3H6v-3z"
        fill="#DDD3C0"
      />
      <Rect x="10" y="22" width="28" height="18" rx="1.5" fill="#E3DAC8" />
      <Rect x="19" y="26" width="10" height="14" rx="1" fill="#C9BEA8" />
      <Circle cx="24" cy="24.5" r="2.6" fill="#B5A992" />
      <Rect x="20.5" y="24.5" width="7" height="5.5" rx="1.2" fill="#B5A992" />
    </Svg>
  );
}

/**
 * 图鉴 10 点位独立精致矢量印章徽章（未亮状态亦保留各自独有建筑/风物轮廓，一眼可区分）
 * - 支持传入 spotId（优先精确匹配 10 处 verified 点位）或 motif（兼容旧调用）
 * - lit = false 时使用柔和石青/宣纸灰调与虚线外环，仍清晰区分每一处图案
 */
export function SpotEmblemIcon({
  spotId,
  motif,
  color,
  size = 56,
  lit = true,
}: {
  spotId?: string;
  motif: HutongSpot['motif'];
  color: StampColor;
  size?: number;
  lit?: boolean;
}) {
  // 未点亮采用高辨识度「木刻墨稿」低饱和对比色，保留建筑轮廓与特征符号
  const accent = lit ? STAMP_COLOR_MAP[color] : '#6F665A';
  const strokeMain = lit ? COLORS.walnut : '#4E463E';
  const roof = lit ? COLORS.slateRoof : '#7A7268';
  const roofLight = lit ? '#5A7E7D' : '#9E968A';
  const wall = lit ? '#EFE4CE' : '#F4EFE4';
  const wallShade = lit ? '#DFD1B5' : '#E2DACB';
  const door = lit ? accent : '#8A7E70';
  const gold = lit ? COLORS.ginkgoGold : '#C9BC9E';
  const green = lit ? COLORS.courtGreen : '#B5B8AD';
  const greenDark = lit ? COLORS.pine : '#6B6E65';
  const verm = lit ? COLORS.vermilion : '#8C7A6C';
  const indigo = lit ? COLORS.indigo : '#6D7175';
  const bg = lit ? `${accent}1A` : '#F2ECE0';
  const ringOpacity = lit ? 0.56 : 0.44;
  const blossom = lit ? '#E89B93' : '#BFB3A8';

  const resolvedKey =
    spotId ??
    (motif === 'school'
      ? 'H01-P001'
      : motif === 'mansion'
      ? 'H01-P002'
      : motif === 'garden'
      ? 'H01-P003'
      : motif === 'redgate'
      ? 'H01-P004'
      : motif === 'arch'
      ? 'H01-P007'
      : motif === 'museum'
      ? 'H01-P011'
      : motif === 'craft'
      ? 'H01-P012'
      : motif === 'theater'
      ? 'H01-P013'
      : motif === 'villa'
      ? 'H01-P014'
      : 'H01-P006');

  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* 徽章底托立体阴影圈 */}
      <Circle cx="32" cy="34" r="28" fill={lit ? '#2B2118' : '#7D7262'} fillOpacity={lit ? 0.1 : 0.08} />
      <Circle
        cx="32"
        cy="31.5"
        r="28.5"
        fill={bg}
        stroke={accent}
        strokeWidth={lit ? 2.4 : 1.8}
        strokeDasharray={lit ? undefined : '4.5 2.5'}
      />
      <Circle
        cx="32"
        cy="31.5"
        r="24.5"
        fill={lit ? '#FFFDF7' : '#FAF6ED'}
        fillOpacity={lit ? 0.48 : 0.45}
        stroke={accent}
        strokeWidth={0.95}
        strokeOpacity={ringOpacity}
      />

      {/* H01-P001 · 59号 史家胡同小学：校门钟楼与摊开书卷 */}
      {resolvedKey === 'H01-P001' && (
        <G>
          <Line x1="32" y1="10" x2="32" y2="17" stroke={strokeMain} strokeWidth={1.6} strokeLinecap="round" />
          <Polygon points="32,10 40,12.8 32,15.5" fill={verm} stroke={strokeMain} strokeWidth={1} strokeLinejoin="round" />
          <Path d="M13 28L32 16L51 28H13Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="16" y="28" width="32" height="16" rx="1" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="19" y="31" width="5" height="6" rx="0.8" fill={roofLight} stroke={strokeMain} strokeWidth={0.9} />
          <Rect x="40" y="31" width="5" height="6" rx="0.8" fill={roofLight} stroke={strokeMain} strokeWidth={0.9} />
          <Rect x="27" y="31" width="10" height="13" fill={indigo} stroke={strokeMain} strokeWidth={1.2} />
          <Circle cx="32" cy="23.5" r="3" fill={gold} stroke={strokeMain} strokeWidth={1} />
          <Path d="M21 48Q27 45.5 32 48Q37 45.5 43 48V51.5Q37 49 32 51.5Q27 49 21 51.5Z" fill={lit ? '#FFF9EE' : '#F0EAE0'} stroke={strokeMain} strokeWidth={1.1} strokeLinejoin="round" />
          <Line x1="32" y1="48" x2="32" y2="51.5" stroke={strokeMain} strokeWidth={1} />
        </G>
      )}

      {/* H01-P002 · 55号 广亮大门三进院：退入式廊门与双门墩 */}
      {resolvedKey === 'H01-P002' && (
        <G>
          <Path d="M11 26L18 18H46L53 26Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Line x1="18" y1="18" x2="46" y2="18" stroke={strokeMain} strokeWidth={2.2} strokeLinecap="round" />
          <Circle cx="18" cy="18" r="1.5" fill={gold} />
          <Circle cx="46" cy="18" r="1.5" fill={gold} />
          <Rect x="15" y="26" width="34" height="20" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="21" y="28" width="22" height="18" fill={wallShade} stroke={strokeMain} strokeWidth={1.1} />
          <Rect x="25" y="31" width="14" height="15" fill={verm} stroke={strokeMain} strokeWidth={1.2} />
          <Line x1="32" y1="31" x2="32" y2="46" stroke={strokeMain} strokeWidth={1} />
          <Rect x="18" y="40" width="5" height="6" rx="1" fill={lit ? '#C8BFAF' : '#CFC7B8'} stroke={strokeMain} strokeWidth={1} />
          <Rect x="41" y="40" width="5" height="6" rx="1" fill={lit ? '#C8BFAF' : '#CFC7B8'} stroke={strokeMain} strokeWidth={1} />
          <Path d="M12 46H52L54 50H10Z" fill={lit ? '#D8CDB9' : '#D5CEC0'} stroke={strokeMain} strokeWidth={1.1} strokeLinejoin="round" />
        </G>
      )}

      {/* H01-P003 · 53号 好园宾馆：松竹花木与门楼题匾 */}
      {resolvedKey === 'H01-P003' && (
        <G>
          <Circle cx="18" cy="25" r="7.5" fill={green} stroke={greenDark} strokeWidth={1.2} />
          <Circle cx="46" cy="23" r="6.5" fill={blossom} stroke={lit ? verm : '#8F8476'} strokeWidth={1.2} />
          <Circle cx="49" cy="29" r="3.5" fill={blossom} fillOpacity={0.85} />
          <Path d="M15 31L32 20L49 31H15Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="19" y="31" width="26" height="17" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="24" y="32.5" width="16" height="5" rx="1" fill={greenDark} stroke={strokeMain} strokeWidth={1} />
          <Line x1="27" y1="35" x2="37" y2="35" stroke={gold} strokeWidth={1.2} strokeLinecap="round" />
          <Rect x="27" y="39" width="10" height="9" fill={verm} stroke={strokeMain} strokeWidth={1.1} />
          <Rect x="12" y="39" width="5.5" height="9" rx="1.2" fill={lit ? '#D8CDB9' : '#D2CABC'} stroke={strokeMain} strokeWidth={1} />
        </G>
      )}

      {/* H01-P004 · 51号 厚重大红门：特写双扇门钉与铜铺首 */}
      {resolvedKey === 'H01-P004' && (
        <G>
          <Path d="M15 48V24Q15 12 32 12Q49 12 49 24V48" fill={wallShade} stroke={strokeMain} strokeWidth={1.5} />
          <Rect x="20" y="21" width="24" height="27" rx="1" fill={verm} stroke={strokeMain} strokeWidth={1.4} />
          <Line x1="32" y1="21" x2="32" y2="48" stroke={strokeMain} strokeWidth={1.4} />
          <Circle cx="24" cy="26" r="1.1" fill={gold} />
          <Circle cx="28" cy="26" r="1.1" fill={gold} />
          <Circle cx="36" cy="26" r="1.1" fill={gold} />
          <Circle cx="40" cy="26" r="1.1" fill={gold} />
          <Circle cx="27.5" cy="35" r="2.6" fill="none" stroke={gold} strokeWidth={1.4} />
          <Circle cx="36.5" cy="35" r="2.6" fill="none" stroke={gold} strokeWidth={1.4} />
          <Rect x="13" y="48" width="38" height="3.5" rx="1" fill={lit ? '#CFC4B0' : '#CBC2B2'} stroke={strokeMain} strokeWidth={1} />
          <Path d="M46 15Q52 14 51 20Q46 20 46 15Z" fill={gold} stroke={strokeMain} strokeWidth={1} />
        </G>
      )}

      {/* H01-P006 · 47号 戒欺书室：宽幅匾额与对称六角窗 */}
      {resolvedKey === 'H01-P006' && (
        <G>
          <Path d="M10 29L20 20H44L54 29H10Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="13" y="29" width="38" height="19" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="22" y="16.5" width="20" height="8" rx="1.2" fill={lit ? '#FFF9EE' : '#ECE6DA'} stroke={indigo} strokeWidth={1.4} />
          <Line x1="26" y1="20.5" x2="38" y2="20.5" stroke={indigo} strokeWidth={1.5} strokeLinecap="round" />
          <Polygon points="19,34 22,36 22,40 19,42 16,40 16,36" fill={indigo} fillOpacity={0.22} stroke={strokeMain} strokeWidth={1} />
          <Polygon points="45,34 48,36 48,40 45,42 42,40 42,36" fill={indigo} fillOpacity={0.22} stroke={strokeMain} strokeWidth={1} />
          <Rect x="27" y="34" width="10" height="14" fill={indigo} stroke={strokeMain} strokeWidth={1.2} />
          <Line x1="11" y1="48" x2="53" y2="48" stroke={strokeMain} strokeWidth={1.8} strokeLinecap="round" />
        </G>
      )}

      {/* H01-P007 · 45号 微更新垂花门：双垂莲吊柱与嫩芽新叶 */}
      {resolvedKey === 'H01-P007' && (
        <G>
          <Path d="M12 24Q32 10 52 24L49 28H15Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="18" y="28" width="28" height="4" fill={greenDark} stroke={strokeMain} strokeWidth={1} />
          {/* 两侧垂莲柱吊头 */}
          <Line x1="21" y1="32" x2="21" y2="37" stroke={strokeMain} strokeWidth={2} />
          <Circle cx="21" cy="38.5" r="2.6" fill={gold} stroke={strokeMain} strokeWidth={1.1} />
          <Line x1="43" y1="32" x2="43" y2="37" stroke={strokeMain} strokeWidth={2} />
          <Circle cx="43" cy="38.5" r="2.6" fill={gold} stroke={strokeMain} strokeWidth={1.1} />
          {/* 倒挂楣子与门框 */}
          <Rect x="25" y="32" width="14" height="16" fill={wall} stroke={strokeMain} strokeWidth={1.2} />
          <Rect x="27" y="35" width="10" height="13" fill={greenDark} stroke={strokeMain} strokeWidth={1.1} />
          <Line x1="14" y1="48" x2="50" y2="48" stroke={strokeMain} strokeWidth={1.6} strokeLinecap="round" />
          <Path d="M32 51Q28 48 28 44Q32 45 32 51M32 51Q36 48 36 44Q32 45 32 51" fill={green} stroke={greenDark} strokeWidth={1} strokeLinejoin="round" />
        </G>
      )}

      {/* H01-P011 · 24号 史家胡同博物馆：声景弧波与四合院沙盘 */}
      {resolvedKey === 'H01-P011' && (
        <G>
          <Path d="M12 22Q8 28 12 34" stroke={verm} strokeWidth={1.6} strokeLinecap="round" fill="none" />
          <Path d="M52 22Q56 28 52 34" stroke={verm} strokeWidth={1.6} strokeLinecap="round" fill="none" />
          <Path d="M16 27L32 16L48 27H16Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="19" y="27" width="26" height="15" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="27" y="30" width="10" height="12" fill={indigo} stroke={strokeMain} strokeWidth={1.1} />
          <Line x1="32" y1="30" x2="32" y2="42" stroke={wall} strokeWidth={1.1} />
          {/* 底部微缩沙盘格 */}
          <Polygon points="15,49 22,44 42,44 49,49" fill={gold} fillOpacity={lit ? 0.45 : 0.7} stroke={strokeMain} strokeWidth={1.1} strokeLinejoin="round" />
          <Line x1="25" y1="46.5" x2="39" y2="46.5" stroke={strokeMain} strokeWidth={0.9} />
          <Line x1="32" y1="44" x2="32" y2="49" stroke={strokeMain} strokeWidth={0.9} />
        </G>
      )}

      {/* H01-P012 · 22号 文创社：手作灯笼、毛笔与印泥角 */}
      {resolvedKey === 'H01-P012' && (
        <G>
          <Rect x="16" y="18" width="32" height="30" rx="4" fill={lit ? '#FFF4E0' : '#ECE6DA'} stroke={strokeMain} strokeWidth={1.4} />
          <Ellipse cx="27" cy="31" rx="7" ry="9" fill={verm} stroke={strokeMain} strokeWidth={1.3} />
          <Line x1="20" y1="31" x2="34" y2="31" stroke={gold} strokeWidth={1} strokeOpacity={0.7} />
          <Rect x="24.5" y="20" width="5" height="2.8" fill={gold} stroke={strokeMain} strokeWidth={0.9} />
          <Rect x="24.5" y="39.5" width="5" height="2.4" fill={gold} stroke={strokeMain} strokeWidth={0.9} />
          <Line x1="27" y1="42" x2="27" y2="46" stroke={gold} strokeWidth={1.5} strokeLinecap="round" />
          <Path d="M43 21L35 41" stroke={strokeMain} strokeWidth={2.5} strokeLinecap="round" />
          <Path d="M35 41L33 45L37.5 42.5Z" fill={strokeMain} />
          <Rect x="39" y="14" width="6" height="6" rx="1" fill={verm} stroke={strokeMain} strokeWidth={0.9} />
        </G>
      )}

      {/* H01-P016 · 33号 王炳南旧居：青砖双灯笼门楼与邻墙彩绘画幅 */}
      {resolvedKey === 'H01-P016' && (
        <G>
          <Path d="M12 27L21 19H43L52 27H12Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="15" y="27" width="34" height="20" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="19" y="30" width="12" height="17" fill={indigo} stroke={strokeMain} strokeWidth={1.2} />
          <Line x1="25" y1="30" x2="25" y2="47" stroke={gold} strokeWidth={0.9} />
          <Ellipse cx="18" cy="29" rx="2.4" ry="3.2" fill={verm} stroke={strokeMain} strokeWidth={0.9} />
          <Ellipse cx="32" cy="29" rx="2.4" ry="3.2" fill={verm} stroke={strokeMain} strokeWidth={0.9} />
          <Rect x="35" y="32" width="11" height="12" rx="1" fill={lit ? '#B8CADC' : '#D5D8DC'} stroke={strokeMain} strokeWidth={1.1} />
          <Path d="M36 42L39.5 37L42.5 40L44.5 38L45.5 42Z" fill={green} stroke={greenDark} strokeWidth={0.8} strokeLinejoin="round" />
          <Line x1="12" y1="47" x2="52" y2="47" stroke={strokeMain} strokeWidth={1.6} strokeLinecap="round" />
        </G>
      )}

      {/* H01-P017 · 27号 艾青寓所：彩绘门楼与诗笺光芒 */}
      {resolvedKey === 'H01-P017' && (
        <G>
          <Path d="M13 28L23 19H41L51 28H13Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="17" y="28" width="30" height="18" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Rect x="21" y="28" width="22" height="4" fill={green} stroke={strokeMain} strokeWidth={0.9} />
          <Rect x="26" y="32" width="12" height="14" fill={verm} stroke={strokeMain} strokeWidth={1.2} />
          <Line x1="32" y1="32" x2="32" y2="46" stroke={gold} strokeWidth={0.9} />
          <Path d="M40 16L45 11M42 19L49 17M37 14L38 8" stroke={gold} strokeWidth={1.5} strokeLinecap="round" />
          <Polygon points="14,45 24,41 28,48 18,52" fill={lit ? '#FFF9EE' : '#EFEAE0'} stroke={strokeMain} strokeWidth={1} strokeLinejoin="round" />
          <Line x1="17" y1="46" x2="23" y2="44" stroke={indigo} strokeWidth={0.9} strokeLinecap="round" />
        </G>
      )}

      {/* H01-P018 · 13号 细活里：外翻绿门与红门并置、菱格亮窗 */}
      {resolvedKey === 'H01-P018' && (
        <G>
          <Path d="M10 27L19 19H45L54 27H10Z" fill={roof} stroke={strokeMain} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="14" y="27" width="36" height="20" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          {/* 左侧菱格亮窗 */}
          <Rect x="17" y="30" width="9" height="8" rx="1" fill={lit ? '#D6E4EC' : '#E2E4E6'} stroke={strokeMain} strokeWidth={1} />
          <Path d="M17 34L21.5 30L26 34L21.5 38Z" fill="none" stroke={indigo} strokeWidth={0.8} />
          {/* 中部外翻绿门与木牌 */}
          <Rect x="27" y="29" width="9" height="18" fill={green} stroke={greenDark} strokeWidth={1.2} />
          <Rect x="29" y="35" width="5" height="2.6" rx="0.6" fill={gold} stroke={strokeMain} strokeWidth={0.6} />
          {/* 右侧朱漆红门 */}
          <Rect x="38" y="29" width="9" height="18" fill={verm} stroke={strokeMain} strokeWidth={1.2} />
          <Circle cx="41" cy="39" r="1.1" fill={gold} />
          <Circle cx="44" cy="39" r="1.1" fill={gold} />
          <Line x1="11" y1="47" x2="53" y2="47" stroke={strokeMain} strokeWidth={1.6} strokeLinecap="round" />
        </G>
      )}

      {/* H01-P013 · 20号 北京人艺发祥地：舞台红幕与海棠花 */}
      {resolvedKey === 'H01-P013' && (
        <G>
          <Rect x="14" y="18" width="36" height="27" rx="2.5" fill={lit ? '#42201C' : '#857B6E'} stroke={strokeMain} strokeWidth={1.4} />
          <Path d="M14 18C18 30 23 36 32 36C41 36 46 30 50 18Z" fill={verm} stroke={strokeMain} strokeWidth={1.2} strokeLinejoin="round" />
          <Circle cx="32" cy="27" r="4.5" fill={gold} stroke={strokeMain} strokeWidth={1.1} />
          <Rect x="16" y="42" width="32" height="6" rx="1" fill={lit ? '#B57B4C' : '#B5AB9B'} stroke={strokeMain} strokeWidth={1.2} />
          {/* 五瓣海棠花徽记 */}
          <G transform="translate(46 21)">
            <Circle cx="0" cy="-3.2" r="2.2" fill={blossom} stroke={strokeMain} strokeWidth={0.7} />
            <Circle cx="3" cy="-1" r="2.2" fill={blossom} stroke={strokeMain} strokeWidth={0.7} />
            <Circle cx="1.9" cy="2.6" r="2.2" fill={blossom} stroke={strokeMain} strokeWidth={0.7} />
            <Circle cx="-1.9" cy="2.6" r="2.2" fill={blossom} stroke={strokeMain} strokeWidth={0.7} />
            <Circle cx="-3" cy="-1" r="2.2" fill={blossom} stroke={strokeMain} strokeWidth={0.7} />
            <Circle cx="0" cy="0" r="1.4" fill={gold} />
          </G>
        </G>
      )}

      {/* H01-P014 · 11号 历史建筑：西洋式山花楼房与中式倒座房 */}
      {resolvedKey === 'H01-P014' && (
        <G>
          {/* 二层西式楼房 */}
          <Polygon points="14,26 28,15 42,26" fill={indigo} stroke={strokeMain} strokeWidth={1.3} strokeLinejoin="round" />
          <Rect x="16" y="26" width="24" height="22" fill={wall} stroke={strokeMain} strokeWidth={1.3} />
          <Path d="M20 35V31A3 3 0 0 1 26 31V35Z" fill={indigo} fillOpacity={lit ? 0.85 : 0.6} stroke={strokeMain} strokeWidth={0.9} />
          <Path d="M30 35V31A3 3 0 0 1 36 31V35Z" fill={indigo} fillOpacity={lit ? 0.85 : 0.6} stroke={strokeMain} strokeWidth={0.9} />
          <Rect x="25" y="40" width="6" height="8" fill={door} stroke={strokeMain} strokeWidth={1} />
          <Line x1="16" y1="37.5" x2="40" y2="37.5" stroke={strokeMain} strokeWidth={1.1} />
          {/* 毗邻低矮中式倒座房 */}
          <Polygon points="40,35 50,31 53,36 40,36" fill={roof} stroke={strokeMain} strokeWidth={1.2} strokeLinejoin="round" />
          <Rect x="40" y="36" width="11" height="12" fill={wallShade} stroke={strokeMain} strokeWidth={1.2} />
          <Rect x="43" y="40" width="4.5" height="4.5" fill={roofLight} stroke={strokeMain} strokeWidth={0.8} />
          <Line x1="12" y1="48" x2="53" y2="48" stroke={strokeMain} strokeWidth={1.6} strokeLinecap="round" />
        </G>
      )}
    </Svg>
  );
}

/** 故事卡与手记导出页共用的秋日胡同门楼插画（原创 SVG · 非实拍照片） */
export function HutongGateIllustration({
  accent = COLORS.vermilion,
  height = 178,
}: {
  accent?: string;
  height?: number;
}) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 360 190"
      preserveAspectRatio="xMidYMid slice">
      {/* 暖秋天空 */}
      <Rect width="360" height="190" fill="#F2EAD6" />
      <Circle cx="300" cy="40" r="34" fill="#F9DF9F" fillOpacity={0.55} />
      {/* 远景银杏黄冠 */}
      <Circle cx="72" cy="70" r="56" fill="#EBB24A" fillOpacity={0.7} />
      <Circle cx="110" cy="52" r="38" fill="#F3CA71" fillOpacity={0.8} />
      <Circle cx="306" cy="84" r="48" fill="#E5A63B" fillOpacity={0.62} />
      <Circle cx="268" cy="64" r="32" fill="#A7BEA8" fillOpacity={0.65} />
      {/* 胡同灰砖墙 */}
      <Rect x="0" y="96" width="360" height="72" fill="#CDC6B8" />
      <Line x1="0" y1="112" x2="360" y2="112" stroke="#B6AEA0" strokeWidth={1} />
      <Line x1="0" y1="128" x2="360" y2="128" stroke="#B6AEA0" strokeWidth={1} />
      <Line x1="0" y1="144" x2="360" y2="144" stroke="#B6AEA0" strokeWidth={1} />
      {/* 墙顶青瓦 */}
      <Rect x="0" y="90" width="360" height="10" fill={COLORS.slateRoof} />
      {/* 门楼屋顶 */}
      <Path
        d="M96 86 Q180 42 264 86 L252 94 L108 94 Z"
        fill={COLORS.slateRoof}
        stroke={COLORS.walnut}
        strokeWidth={2}
      />
      <Path
        d="M112 80 Q180 50 248 80"
        fill="none"
        stroke="#628080"
        strokeWidth={2}
      />
      {/* 门楼柱与额枋 */}
      <Rect x="122" y="94" width="116" height="76" fill="#DFD7C8" stroke={COLORS.walnut} strokeWidth={2} />
      <Rect x="128" y="94" width="104" height="14" fill="#2D5A52" stroke={COLORS.walnut} strokeWidth={1.2} />
      {/* 朱漆大门 */}
      <Rect x="148" y="108" width="64" height="62" fill={accent} stroke={COLORS.walnut} strokeWidth={2} />
      <Line x1="180" y1="108" x2="180" y2="170" stroke={COLORS.walnut} strokeWidth={1.6} />
      <Circle cx="171" cy="138" r="3.4" fill={COLORS.ginkgoGold} stroke={COLORS.walnut} strokeWidth={1} />
      <Circle cx="189" cy="138" r="3.4" fill={COLORS.ginkgoGold} stroke={COLORS.walnut} strokeWidth={1} />
      {/* 门墩与灯笼 */}
      <Rect x="134" y="150" width="14" height="20" rx="2" fill="#B9B09F" stroke={COLORS.walnut} strokeWidth={1.3} />
      <Rect x="212" y="150" width="14" height="20" rx="2" fill="#B9B09F" stroke={COLORS.walnut} strokeWidth={1.3} />
      <Ellipse cx="139" cy="116" rx="7" ry="9" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1.2} />
      <Ellipse cx="221" cy="116" rx="7" ry="9" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1.2} />
      {/* 石阶与地面 */}
      <Rect x="0" y="168" width="360" height="22" fill="#E3DAC6" />
      <Polygon points="142,168 218,168 228,179 132,179" fill="#CFC6B4" stroke={COLORS.walnut} strokeWidth={1.2} />
      {/* 落叶 */}
      <Ellipse cx="88" cy="178" rx="6" ry="2.6" fill={COLORS.ginkgoGold} />
      <Ellipse cx="258" cy="176" rx="5" ry="2.4" fill={COLORS.ginkgoGold} />
      <Ellipse cx="290" cy="182" rx="4" ry="2" fill="#D99E3A" />
    </Svg>
  );
}

/** 贴纸图标（手记导出页使用） */
export function StickerSvg({
  id,
  size = 34,
}: {
  id: StickerId;
  size?: number;
}) {
  if (id === 'ginkgo') {
    return (
      <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <Path
          d="M20 34v-9M20 25C10 24 6 15 11 10c4-4 8 0 9 3 1-3 5-7 9-3 5 5 1 14-9 15z"
          fill={COLORS.ginkgoGold}
          stroke={COLORS.walnut}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </Svg>
    );
  }
  if (id === 'persimmon') {
    return (
      <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <Ellipse cx="20" cy="23" rx="12" ry="10" fill="#DE6B35" stroke={COLORS.walnut} strokeWidth={1.8} />
        <Path d="M14 14l6 3 6-3-3-3h-6z" fill={COLORS.pine} stroke={COLORS.walnut} strokeWidth={1.2} />
        <Line x1="20" y1="7" x2="20" y2="12" stroke={COLORS.walnut} strokeWidth={2} strokeLinecap="round" />
      </Svg>
    );
  }
  if (id === 'gate') {
    return (
      <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <Path d="M6 17l14-9 14 9z" fill={COLORS.slateRoof} stroke={COLORS.walnut} strokeWidth={1.6} />
        <Rect x="9" y="17" width="22" height="16" fill="#E8DCC5" stroke={COLORS.walnut} strokeWidth={1.6} />
        <Rect x="15" y="21" width="10" height="12" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1.3} />
      </Svg>
    );
  }
  if (id === 'cat') {
    return (
      <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        <Ellipse cx="21" cy="25" rx="12" ry="8" fill="#FFF7E8" stroke={COLORS.walnut} strokeWidth={1.7} />
        <Circle cx="15" cy="19" r="6" fill="#FFF7E8" stroke={COLORS.walnut} strokeWidth={1.7} />
        <Path d="M11 14l1-4 3 3M17 13l3-3 1 5" fill="#EBB24A" stroke={COLORS.walnut} strokeWidth={1.3} />
        <Circle cx="13.5" cy="19" r="1" fill={COLORS.walnut} />
        <Circle cx="17" cy="19" r="1" fill={COLORS.walnut} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Rect x="6" y="6" width="28" height="28" rx="4" fill="#FFF9EE" stroke={COLORS.sealRed} strokeWidth={2.2} />
      <Rect x="10" y="10" width="20" height="20" rx="2" stroke={COLORS.sealRed} strokeWidth={1.2} />
      <Path d="M15 16h10M20 14v12M15 24h10" stroke={COLORS.sealRed} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

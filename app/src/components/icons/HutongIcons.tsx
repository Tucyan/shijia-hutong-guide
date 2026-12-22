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

/** 图鉴点亮后的原创矢量风物印章徽章 */
export function SpotEmblemIcon({
  motif,
  color,
  size = 50,
}: {
  motif: HutongSpot['motif'];
  color: StampColor;
  size?: number;
}) {
  const accent = STAMP_COLOR_MAP[color];
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60" fill="none">
      <Circle cx="30" cy="30" r="27" fill={`${accent}14`} stroke={accent} strokeWidth={2.2} />
      <Circle cx="30" cy="30" r="23" stroke={accent} strokeWidth={0.8} strokeOpacity={0.5} />
      {motif === 'school' && (
        <G>
          <Path d="M14 27l16-10 16 10" fill={COLORS.slateRoof} stroke={COLORS.walnut} strokeWidth={1.5} strokeLinejoin="round" />
          <Rect x="17" y="27" width="26" height="17" fill="#E8DCC5" stroke={COLORS.walnut} strokeWidth={1.4} />
          <Rect x="25" y="31" width="10" height="13" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1.2} />
          <Circle cx="30" cy="23" r="3" fill={COLORS.ginkgoGold} stroke={COLORS.walnut} strokeWidth={1.2} />
        </G>
      )}
      {motif === 'garden' && (
        <G>
          <Rect x="14" y="31" width="32" height="12" rx="1" fill="#E8DCC5" stroke={COLORS.walnut} strokeWidth={1.3} />
          <Path d="M12 31l18-12 18 12" fill={COLORS.slateRoof} stroke={COLORS.walnut} strokeWidth={1.4} strokeLinejoin="round" />
          <Circle cx="20" cy="24" r="6" fill={COLORS.courtGreen} stroke={COLORS.pine} strokeWidth={1.2} />
          <Circle cx="41" cy="22" r="5.5" fill="#F2B8B0" stroke={COLORS.vermilion} strokeWidth={1.2} />
          <Rect x="26" y="34" width="8" height="9" fill={COLORS.vermilion} />
        </G>
      )}
      {motif === 'museum' && (
        <G>
          <Path d="M11 26l19-11 19 11z" fill={COLORS.slateRoof} stroke={COLORS.walnut} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="15" y="26" width="30" height="18" fill="#EFE4CE" stroke={COLORS.walnut} strokeWidth={1.4} />
          <Path d="M18 30h24" stroke={COLORS.slateRoof} strokeWidth={2} />
          <Rect x="24" y="32" width="12" height="12" fill={COLORS.indigo} stroke={COLORS.walnut} strokeWidth={1.2} />
          <Path d="M30 32v12" stroke="#EFE4CE" strokeWidth={1.2} />
          <Circle cx="45" cy="40" r="6" fill={COLORS.ginkgoGold} stroke={COLORS.walnut} strokeWidth={1.2} />
          <Path d="M43 40h4M45 38v4" stroke={COLORS.walnut} strokeWidth={1.2} strokeLinecap="round" />
        </G>
      )}
      {motif === 'craft' && (
        <G>
          <Rect x="17" y="18" width="26" height="25" rx="3" fill="#FFF3DF" stroke={COLORS.walnut} strokeWidth={1.4} />
          <Ellipse cx="26" cy="29" rx="6" ry="8" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1.3} />
          <Rect x="24" y="19" width="4" height="3" fill={COLORS.ginkgoGold} />
          <Line x1="26" y1="37" x2="26" y2="41" stroke={COLORS.ginkgoGold} strokeWidth={1.5} />
          <Path d="M39 20L32 39" stroke={COLORS.walnut} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M32 39l-2 4 4-2z" fill={COLORS.walnut} />
        </G>
      )}
      {motif === 'theater' && (
        <G>
          <Rect x="14" y="18" width="32" height="24" rx="2" fill="#4A1F1A" stroke={COLORS.walnut} strokeWidth={1.4} />
          <Path d="M14 18c4 10 8 15 16 15s12-5 16-15" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1.2} />
          <Circle cx="30" cy="26" r="4.2" fill={COLORS.ginkgoGold} stroke={COLORS.walnut} strokeWidth={1.2} />
          <Rect x="17" y="37" width="26" height="5" fill="#B57B4C" />
        </G>
      )}
      {!['school', 'garden', 'museum', 'craft', 'theater'].includes(motif) && (
        <G>
          <Path d="M13 28l17-12 17 12z" fill={COLORS.slateRoof} stroke={COLORS.walnut} strokeWidth={1.4} strokeLinejoin="round" />
          <Rect x="17" y="28" width="26" height="16" fill="#EFE4CE" stroke={COLORS.walnut} strokeWidth={1.4} />
          <Rect x="25" y="31" width="10" height="13" fill={accent} stroke={COLORS.walnut} strokeWidth={1.2} />
          <Circle cx="28" cy="37.5" r="1" fill={COLORS.ginkgoGold} />
          <Circle cx="32" cy="37.5" r="1" fill={COLORS.ginkgoGold} />
          <Circle cx="18" cy="21" r="4" fill={COLORS.ginkgoGold} fillOpacity={0.85} />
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

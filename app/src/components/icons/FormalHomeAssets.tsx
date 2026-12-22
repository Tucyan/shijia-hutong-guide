import React from 'react';
import { Platform } from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const SANS_FONT =
  Platform.OS === 'web'
    ? 'PingFang SC, Microsoft YaHei UI, Microsoft YaHei, Noto Sans CJK SC, sans-serif'
    : 'sans-serif';

interface IconProps {
  size?: number;
}

/**
 * 图鉴（彩绘标准版）— 对应 src/assets/svg/icon-tujian.svg
 */
export function TujianColorIcon({ size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Rect
        x={6}
        y={13}
        width={52}
        height={39}
        rx={6}
        fill="#3B5B5B"
        stroke="#332820"
        strokeWidth={2.6}
      />
      <Path
        d="M10 17C10 14.8 11.8 13 14 13H32V48H14C11.8 48 10 46.2 10 44V17Z"
        fill="#FFF9EE"
        stroke="#332820"
        strokeWidth={2.2}
      />
      <Path
        d="M54 17C54 14.8 52.2 13 50 13H32V48H50C52.2 48 54 46.2 54 44V17Z"
        fill="#FBF2DF"
        stroke="#332820"
        strokeWidth={2.2}
      />
      <Line x1={32} y1={13} x2={32} y2={50} stroke="#332820" strokeWidth={2.2} />
      <Rect
        x={15}
        y={21}
        width={12}
        height={12}
        rx={2.5}
        fill="#F8E2DC"
        stroke="#C74532"
        strokeWidth={2}
      />
      <Circle cx={21} cy={27} r={2.8} fill="#C74532" />
      <Line
        x1={15}
        y1={39}
        x2={27}
        y2={39}
        stroke="#C6B9A0"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <Line
        x1={37}
        y1={22}
        x2={48}
        y2={22}
        stroke="#C6B9A0"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <Path
        d="M43 29L44.7 32.8L48.8 33.2L45.7 35.9L46.6 40L43 37.8L39.4 40L40.3 35.9L37.2 33.2L41.3 32.8L43 29Z"
        fill="#EBB24A"
        stroke="#332820"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <Path
        d="M29 47H35V57L32 54.4L29 57V47Z"
        fill="#C74532"
        stroke="#332820"
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * 手记（彩绘标准版）— 对应 src/assets/svg/icon-shouji.svg
 */
export function ShoujiColorIcon({ size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Rect
        x={13}
        y={8}
        width={36}
        height={48}
        rx={6}
        fill="#3B5B5B"
        stroke="#332820"
        strokeWidth={2.6}
      />
      <Rect x={13} y={8} width={33} height={45} rx={5} fill="#2F4A4A" />
      <Rect
        x={18}
        y={13}
        width={10}
        height={22}
        rx={2}
        fill="#FFF9EE"
        stroke="#332820"
        strokeWidth={1.8}
      />
      <Line
        x1={23}
        y1={17}
        x2={23}
        y2={31}
        stroke="#C74532"
        strokeWidth={2}
        strokeLinecap="round"
      />
      <Line x1={40} y1={8} x2={40} y2={56} stroke="#1E3030" strokeWidth={2} />
      <Path
        d="M40 16H49M40 27H49M40 38H49M40 48H49"
        stroke="#E8DFCC"
        strokeWidth={2.2}
        strokeLinecap="round"
      />
      <Circle cx={40} cy={16} r={1.8} fill="#EBB24A" />
      <Circle cx={40} cy={27} r={1.8} fill="#EBB24A" />
      <Circle cx={40} cy={38} r={1.8} fill="#EBB24A" />
      <Circle cx={40} cy={48} r={1.8} fill="#EBB24A" />
      <G rotation={-38} origin="44, 36">
        <Rect
          x={41}
          y={18}
          width={7}
          height={26}
          rx={2.5}
          fill="#EBB24A"
          stroke="#332820"
          strokeWidth={2}
        />
        <Path
          d="M41 44L44.5 51L48 44H41Z"
          fill="#FFF9EE"
          stroke="#332820"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <Rect
          x={41}
          y={17}
          width={7}
          height={5}
          rx={1.5}
          fill="#C74532"
          stroke="#332820"
          strokeWidth={1.8}
        />
      </G>
    </Svg>
  );
}

interface SealProps extends IconProps {
  /** zhuwen = 朱文印（默认白底红框）；baiwen = 白文印（红底白字） */
  variant?: 'zhuwen' | 'baiwen';
}

/**
 * 北京记忆方印 — 对应 seal-beijing-jiyi-zhuwen.svg / seal-beijing-jiyi-baiwen.svg
 */
export function BeijingJiyiSeal({ size = 50, variant = 'zhuwen' }: SealProps) {
  if (variant === 'baiwen') {
    return (
      <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
        <Rect x={5} y={5} width={70} height={70} rx={11} fill="#B63928" />
        <Rect
          x={11}
          y={11}
          width={58}
          height={58}
          rx={6.5}
          stroke="#FFF9EE"
          strokeWidth={1.8}
          opacity={0.72}
        />
        <Circle cx={9} cy={24} r={1.4} fill="#FFF9EE" opacity={0.55} />
        <Circle cx={71} cy={54} r={1.2} fill="#FFF9EE" opacity={0.5} />
        <G
          fill="#FFF9EE"
          fontFamily={SERIF_FONT}
          fontSize={22}
          fontWeight="700"
          textAnchor="middle">
          <SvgText x={27.5} y={35.5}>
            北
          </SvgText>
          <SvgText x={52.5} y={35.5}>
            京
          </SvgText>
          <SvgText x={27.5} y={60.5}>
            记
          </SvgText>
          <SvgText x={52.5} y={60.5}>
            忆
          </SvgText>
        </G>
      </Svg>
    );
  }

  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <Rect
        x={5}
        y={5}
        width={70}
        height={70}
        rx={11}
        fill="#FFF9EE"
        fillOpacity={0.94}
        stroke="#B63928"
        strokeWidth={4.2}
      />
      <Rect
        x={11}
        y={11}
        width={58}
        height={58}
        rx={6.5}
        stroke="#B63928"
        strokeWidth={1.3}
        opacity={0.55}
      />
      <Path
        d="M18 5H21M59 75H63M5 36V39M75 48V52"
        stroke="#FFF9EE"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <G
        fill="#B63928"
        fontFamily={SERIF_FONT}
        fontSize={22}
        fontWeight="700"
        textAnchor="middle">
        <SvgText x={27.5} y={35.5}>
          北
        </SvgText>
        <SvgText x={52.5} y={35.5}>
          京
        </SvgText>
        <SvgText x={27.5} y={60.5}>
          记
        </SvgText>
        <SvgText x={52.5} y={60.5}>
          忆
        </SvgText>
      </G>
    </Svg>
  );
}

interface EnterRoamGraphicProps {
  width?: number;
  pressed?: boolean;
}

/**
 * 进入漫游立体主按钮 — 对应 cta-enter-roam-default.svg / cta-enter-roam-pressed.svg
 */
export function EnterRoamButtonGraphic({
  width = 204,
  pressed = false,
}: EnterRoamGraphicProps) {
  const height = (width * 68) / 240;

  if (pressed) {
    return (
      <Svg width={width} height={height} viewBox="0 0 240 68" fill="none">
        <Rect
          x={6}
          y={11}
          width={228}
          height={51}
          rx={25.5}
          fill="#B13A29"
          stroke="#7D2418"
          strokeWidth={2}
        />
        <G x={26} y={19}>
          <Path d="M2 16L18 6L34 16H2Z" fill="#FFF9EE" opacity={0.92} />
          <Rect
            x={6}
            y={16}
            width={24}
            height={17}
            rx={2}
            fill="#FFF9EE"
            opacity={0.88}
          />
          <Path
            d="M13 33V24C13 21.2 15.2 19 18 19C20.8 19 23 21.2 23 24V33H13Z"
            fill="#B13A29"
          />
          <Path
            d="M17 33C17 29.2 18.8 27 20.5 25.5"
            stroke="#F2C96B"
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </G>
        <SvgText
          x={126}
          y={45}
          textAnchor="middle"
          fill="#FFF9EE"
          fontFamily={SANS_FONT}
          fontSize={22}
          fontWeight="700"
          letterSpacing={2}>
          进入漫游
        </SvgText>
        <Path
          d="M193 30L202 37L193 44"
          stroke="#FFF9EE"
          strokeWidth={3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={width} height={height} viewBox="0 0 240 68" fill="none">
      <Rect x={6} y={10} width={228} height={52} rx={26} fill="#922D1E" />
      <Rect
        x={6}
        y={5}
        width={228}
        height={51}
        rx={25.5}
        fill="#C74532"
        stroke="#7D2418"
        strokeWidth={2}
      />
      <Rect
        x={20}
        y={9}
        width={200}
        height={8}
        rx={4}
        fill="#FFF9EE"
        opacity={0.2}
      />
      <G x={26} y={13}>
        <Path d="M2 16L18 6L34 16H2Z" fill="#FFF9EE" opacity={0.96} />
        <Rect
          x={6}
          y={16}
          width={24}
          height={17}
          rx={2}
          fill="#FFF9EE"
          opacity={0.92}
        />
        <Path
          d="M13 33V24C13 21.2 15.2 19 18 19C20.8 19 23 21.2 23 24V33H13Z"
          fill="#C74532"
        />
        <Path
          d="M17 33C17 29.2 18.8 27 20.5 25.5"
          stroke="#F2C96B"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
      </G>
      <SvgText
        x={126}
        y={39}
        textAnchor="middle"
        fill="#FFF9EE"
        fontFamily={SANS_FONT}
        fontSize={22}
        fontWeight="700"
        letterSpacing={2}>
        进入漫游
      </SvgText>
      <Path
        d="M193 24L202 31L193 38"
        stroke="#FFF9EE"
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

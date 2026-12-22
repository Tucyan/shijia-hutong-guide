import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { COLORS } from '../theme/tokens';

const SANS_FONT =
  Platform.OS === 'web'
    ? 'PingFang SC, Microsoft YaHei UI, Microsoft YaHei, Noto Sans CJK SC, sans-serif'
    : 'sans-serif';

interface HutongVectorMapProps {
  selectedSpotId: string | null;
  onSelectSpot: (spotId: string) => void;
}

/**
 * 极简 2.5D 建筑矢量地图（严格对齐 formal-home-hifi-map.jpg）
 * 方向：上东 · 下西 · 左北 · 右南
 * 使用 react-native-svg 绘制，Android 与 Web 完全共用
 */
export function HutongVectorMap({
  selectedSpotId,
  onSelectSpot,
}: HutongVectorMapProps) {
  return (
    <View style={styles.wrap}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 820"
        preserveAspectRatio="xMidYMid slice">
        {/* 宣纸米白底色 */}
        <Rect width={390} height={820} fill={COLORS.mapGround} />

        {/* === 路北（左侧）次级巷道与街坊地块 === */}
        <Rect x={0} y={138} width={182} height={10} fill="#FFFFFF" opacity={0.8} />
        <Rect x={0} y={292} width={182} height={9} fill="#FFFFFF" opacity={0.8} />
        <Rect x={0} y={634} width={182} height={10} fill="#FFFFFF" opacity={0.8} />

        {/* === 路南（右侧）丁字路口与支路 === */}
        <Rect
          x={208}
          y={334}
          width={182}
          height={22}
          fill="#FFFFFF"
          stroke={COLORS.roadOutline}
          strokeWidth={1.1}
        />
        <Rect
          x={262}
          y={584}
          width={128}
          height={14}
          fill="#FFFFFF"
          opacity={0.85}
        />

        {/* === 史家胡同主巷（纵向：下西→上东） === */}
        <Rect
          x={182}
          y={0}
          width={28}
          height={820}
          fill="#F9FBFA"
          stroke={COLORS.roadOutline}
          strokeWidth={1.4}
        />
        {/* 擦除丁字路口衔接线 */}
        <Rect x={206} y={335.2} width={8} height={19.6} fill="#F9FBFA" />

        {/* 路中竖排地名 */}
        <G fill="#606E71" fontFamily={SANS_FONT} fontSize={11} fontWeight="600">
          <SvgText x={196} y={386} textAnchor="middle">
            史
          </SvgText>
          <SvgText x={196} y={403} textAnchor="middle">
            家
          </SvgText>
          <SvgText x={196} y={420} textAnchor="middle">
            胡
          </SvgText>
          <SvgText x={196} y={437} textAnchor="middle">
            同
          </SvgText>
        </G>

        {/* === 左下：史家小学（双篮球场，真实朝向） === */}
        <G onPress={() => onSelectSpot('H01-P001')}>
          {/* 校区围合阴影与外框 */}
          <Rect
            x={26}
            y={484}
            width={142}
            height={140}
            rx={4}
            fill="#E7E0D0"
          />
          <Rect
            x={22}
            y={480}
            width={142}
            height={140}
            rx={4}
            fill="#EFECE3"
            stroke="#9BA09B"
            strokeWidth={1.2}
          />
          {/* 教学楼条块 */}
          <Rect
            x={30}
            y={488}
            width={126}
            height={19}
            fill="#F9F6EE"
            stroke="#969A94"
            strokeWidth={1}
          />
          <Rect
            x={30}
            y={594}
            width={126}
            height={18}
            fill="#F9F6EE"
            stroke="#969A94"
            strokeWidth={1}
          />
          <Rect
            x={14}
            y={518}
            width={22}
            height={66}
            fill="#F9F6EE"
            stroke="#969A94"
            strokeWidth={1}
          />
          <Rect
            x={138}
            y={522}
            width={18}
            height={62}
            fill="#F9F6EE"
            stroke="#969A94"
            strokeWidth={1}
          />
          {/* 南北两块篮球场（留出清晰间距放标题） */}
          <G>
            <Rect
              x={46}
              y={506}
              width={84}
              height={32}
              fill={COLORS.courtGreen}
              stroke="#FFFFFF"
              strokeWidth={1.2}
            />
            <Line x1={88} y1={506} x2={88} y2={538} stroke="#FFFFFF" strokeWidth={1} />
            <Circle cx={88} cy={522} r={5.5} fill="none" stroke="#FFFFFF" strokeWidth={1} />
            <Rect
              x={46}
              y={562}
              width={84}
              height={32}
              fill={COLORS.courtGreen}
              stroke="#FFFFFF"
              strokeWidth={1.2}
            />
            <Line x1={88} y1={562} x2={88} y2={594} stroke="#FFFFFF" strokeWidth={1} />
            <Circle cx={88} cy={578} r={5.5} fill="none" stroke="#FFFFFF" strokeWidth={1} />
          </G>
          {selectedSpotId === 'H01-P001' ? (
            <Rect
              x={20}
              y={478}
              width={146}
              height={144}
              rx={6}
              fill="none"
              stroke={COLORS.vermilion}
              strokeWidth={2.5}
            />
          ) : null}
          <SvgText
            x={88}
            y={555}
            textAnchor="middle"
            fill={COLORS.walnut}
            fontFamily={SANS_FONT}
            fontSize={12}
            fontWeight="700">
            史家小学
          </SvgText>
        </G>

        {/* === 左中：好园宾馆（暖沙高亮） === */}
        <G onPress={() => onSelectSpot('H01-P003')}>
          <Rect
            x={18}
            y={308}
            width={74}
            height={102}
            rx={4}
            fill={COLORS.highlightSand}
            stroke="#C7A56B"
            strokeWidth={1.2}
          />
          <Rect x={34} y={316} width={42} height={16} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
          <Rect x={34} y={386} width={42} height={16} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
          <Rect x={24} y={338} width={11} height={42} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
          <Rect x={75} y={338} width={11} height={42} fill="#E0CAA0" stroke="#B6945A" strokeWidth={0.9} />
          {selectedSpotId === 'H01-P003' ? (
            <Rect
              x={16}
              y={306}
              width={78}
              height={106}
              rx={6}
              fill="none"
              stroke={COLORS.vermilion}
              strokeWidth={2.5}
            />
          ) : null}
          <SvgText
            x={55}
            y={364}
            textAnchor="middle"
            fill={COLORS.walnut}
            fontFamily={SANS_FONT}
            fontSize={12.5}
            fontWeight="700">
            好园
          </SvgText>
        </G>

        {/* === 左中东侧：51 号院（配朱红定位点） === */}
        <G onPress={() => onSelectSpot('H01-P004')}>
          <Rect x={106} y={328} width={68} height={74} rx={3} fill="#E6DFCF" />
          <Rect
            x={102}
            y={324}
            width={68}
            height={74}
            rx={3}
            fill="#F9F6EE"
            stroke="#989D98"
            strokeWidth={1}
          />
          <Rect x={116} y={338} width={40} height={46} fill="#EFE9DB" stroke="#B8B2A3" strokeWidth={0.8} />
          <Circle cx={136} cy={354} r={6} fill={COLORS.vermilion} stroke="#FFFFFF" strokeWidth={1.6} />
          <SvgText
            x={136}
            y={374}
            textAnchor="middle"
            fill={COLORS.walnut}
            fontFamily={SANS_FONT}
            fontSize={10.5}
            fontWeight="700">
            51
          </SvgText>
          {selectedSpotId === 'H01-P004' ? (
            <Rect
              x={100}
              y={322}
              width={72}
              height={78}
              rx={5}
              fill="none"
              stroke={COLORS.vermilion}
              strokeWidth={2.5}
            />
          ) : null}
        </G>

        {/* === 左中南侧：55 号院示意块 === */}
        <G onPress={() => onSelectSpot('H01-P002')}>
          <Rect x={82} y={412} width={88} height={54} rx={3} fill="#E6DFCF" />
          <Rect
            x={78}
            y={408}
            width={88}
            height={54}
            rx={3}
            fill="#F9F6EE"
            stroke="#989D98"
            strokeWidth={1}
          />
          <Rect x={96} y={420} width={52} height={30} fill="#EFE9DB" stroke="#B8B2A3" strokeWidth={0.8} />
          {selectedSpotId === 'H01-P002' ? (
            <Rect
              x={76}
              y={406}
              width={92}
              height={58}
              rx={5}
              fill="none"
              stroke={COLORS.vermilion}
              strokeWidth={2.5}
            />
          ) : null}
        </G>

        {/* === 左上：一般四合院肌理 === */}
        <G opacity={0.9}>
          <Rect x={76} y={208} width={88} height={68} rx={3} fill="#E6DFCF" />
          <Rect x={72} y={204} width={88} height={68} rx={3} fill="#F9F6EE" stroke="#9EA29D" strokeWidth={1} />
          <Rect x={92} y={219} width={48} height={38} fill="#EFE9DB" stroke="#C0B9A8" strokeWidth={0.8} />
          <Rect x={26} y={148} width={118} height={38} rx={3} fill="#F4EFE4" stroke="#B8B2A3" strokeWidth={0.9} />
        </G>

        {/* === 右下：国赫宫（U 形建筑轮廓，中庭浅宣纸底） === */}
        <G>
          <Path
            d="M228 492 H348 V592 H228 V564 H256 V572 H324 V512 H256 V520 H228 Z"
            fill="#E6DFCF"
          />
          <Path
            d="M224 488 H344 V588 H224 V560 H252 V568 H320 V508 H252 V516 H224 Z"
            fill="#F9F6EE"
            stroke="#989D98"
            strokeWidth={1.1}
          />
          <SvgText
            x={286}
            y={542}
            textAnchor="middle"
            fill={COLORS.walnut}
            fontFamily={SANS_FONT}
            fontSize={12.5}
            fontWeight="700">
            国赫宫
          </SvgText>
        </G>

        {/* === 右侧中部：24 号 · 史家胡同博物馆（可点选高亮院落） === */}
        <G onPress={() => onSelectSpot('H01-P011')}>
          <Rect x={228} y={240} width={96} height={74} rx={4} fill="#E5DDCC" />
          <Rect
            x={224}
            y={236}
            width={96}
            height={74}
            rx={4}
            fill="#FAF4E6"
            stroke="#969A94"
            strokeWidth={1.1}
          />
          <Rect x={242} y={252} width={60} height={42} fill="#EFE5CF" stroke="#C3B08E" strokeWidth={0.8} />
          <Circle cx={272} cy={272} r={6.5} fill={COLORS.vermilion} stroke="#FFFFFF" strokeWidth={1.8} />
          <SvgText
            x={272}
            y={292}
            textAnchor="middle"
            fill={COLORS.walnut}
            fontFamily={SANS_FONT}
            fontSize={10}
            fontWeight="700">
            24
          </SvgText>
          {selectedSpotId === 'H01-P011' ? (
            <Circle
              cx={272}
              cy={273}
              r={54}
              fill="rgba(235, 178, 74, 0.14)"
              stroke={COLORS.ginkgoGold}
              strokeWidth={2.6}
            />
          ) : null}
        </G>

        {/* === 右上与右中：住宅楼群与街坊体量 === */}
        <G opacity={0.92}>
          <Rect x={228} y={166} width={98} height={54} rx={3} fill="#E6DFCF" />
          <Rect x={224} y={162} width={98} height={54} rx={3} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
          <Rect x={224} y={376} width={86} height={46} rx={3} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
          <Rect x={224} y={434} width={118} height={38} rx={3} fill="#F9F6EE" stroke="#A6AAA5" strokeWidth={0.9} />
          <Rect x={334} y={162} width={44} height={148} rx={3} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
          <Rect x={334} y={376} width={46} height={96} rx={3} fill="#F4EFE4" stroke="#BDB7A7" strokeWidth={0.9} />
          <Rect x={228} y={626} width={116} height={58} rx={3} fill="#F4EFE4" stroke="#C0B9A8" strokeWidth={0.9} />
        </G>

        {/* === 稀疏树冠点缀 === */}
        <G opacity={0.82}>
          <Circle cx={96} cy={312} r={8} fill="#9DB69B" />
          <Circle cx={166} cy={468} r={6.5} fill="#9DB69B" />
          <Circle cx={170} cy={222} r={6} fill="#9DB69B" />
          <Circle cx={216} cy={210} r={6} fill="#E6BD6A" />
          <Circle cx={306} cy={398} r={6.5} fill="#9DB69B" />
          <Circle cx={230} cy={612} r={7} fill="#9DB69B" />
        </G>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.mapGround,
  },
});

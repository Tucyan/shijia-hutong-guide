import React, { useContext } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polygon,
  Text as SvgText,
} from 'react-native-svg';
import { COLORS, SERIF_FONT } from '../theme/tokens';

const ZERO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

/** 暖纸细金棕描边公共配色（统一体素全屏悬浮小游戏控件视觉） */
const FLOAT_PALETTE = {
  paper: 'rgba(255, 249, 238, 0.92)',
  paperPressed: 'rgba(243, 233, 212, 0.97)',
  paperMode3D: 'rgba(255, 246, 232, 0.95)',
  goldBorder: '#C9A86C',
  goldLip: '#AF894D',
  goldInner: '#DFC79A',
  shadow: '#382716',
  haloBg: 'rgba(255, 249, 238, 0.56)',
  disclaimerText: 'rgba(48, 38, 28, 0.74)',
} as const;

export interface VoxelFloatingControlsProps {
  /** 必要诚实免责声明（如：示意沙盘 · 非测绘复原） */
  disclaimerText: string;
  /** 当前是否处于 2.5D 等距降级视图（仅在加载/渲染失败自动降级时为 true） */
  useFallback: boolean;
  /** 实时镜头相对正东的偏转角（度）：0=朝东，-90=朝南（东在左），+90=朝北（东在右），±180=朝西 */
  headingDeg?: number;
  /** 当前是否为横屏 */
  isLandscape?: boolean;
  /** 可选：切换横屏 / 竖屏体验 */
  onToggleOrientation?: () => void;
  onClose: () => void;
  onAlignEast: () => void;
}

/** 精致矢量返回箭头（带轻柔收笔与微衬高光） */
function FloatingReturnGlyph({ size = 20 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M14.2 6.2L8.4 12L14.2 17.8"
        stroke={COLORS.brick}
        strokeWidth={2.35}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M9.6 12H16.8"
        stroke={COLORS.brick}
        strokeWidth={2.05}
        strokeLinecap="round"
        strokeOpacity={0.82}
      />
      <Circle cx={17.2} cy={12} r={1.15} fill={FLOAT_PALETTE.goldLip} />
    </Svg>
  );
}

const COMPASS_DIRECTIONS = ['东', '东南', '南', '西南', '西', '西北', '北', '东北'] as const;

function getHeadingLabel(headingDeg: number): string {
  // headingDeg = 0 朝东；-90 朝南；+90 朝北；±180 朝西
  const bearingFromEast = ((-headingDeg % 360) + 360) % 360;
  return COMPASS_DIRECTIONS[Math.round(bearingFromEast / 45) % 8];
}

/**
 * 悬浮迷你罗盘（实时指示镜头方向，点击回正朝东）
 * - 朱红指针实时指向正东所在方位，顶部文字显示当前面朝方位
 */
function FloatingCompassGlyph({
  size = 38,
  headingDeg = 0,
}: {
  size?: number;
  headingDeg?: number;
}) {
  const safeDeg = Number.isFinite(headingDeg) ? headingDeg : 0;
  const label = getHeadingLabel(safeDeg);
  return (
    <Svg width={size} height={size} viewBox="0 0 42 42" fill="none">
      {/* 精致内圈刻度环 */}
      <Circle
        cx={21}
        cy={24.2}
        r={10.8}
        fill="rgba(250, 243, 228, 0.72)"
        stroke={FLOAT_PALETTE.goldInner}
        strokeWidth={1.05}
      />
      {/* 四向微刻度 */}
      <Line
        x1={10.6}
        y1={24.2}
        x2={12.8}
        y2={24.2}
        stroke="#A49074"
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <Line
        x1={29.2}
        y1={24.2}
        x2={31.4}
        y2={24.2}
        stroke="#A49074"
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      <Line
        x1={21}
        y1={32.8}
        x2={21}
        y2={34.7}
        stroke="#A49074"
        strokeWidth={1.1}
        strokeLinecap="round"
      />
      {/* 实时旋转指针：朱红端恒指向正东，暖灰端指向正西 */}
      <G rotation={safeDeg} origin="21, 24.2">
        <Polygon points="21,15.3 24,24.2 21,24.2" fill={COLORS.vermilion} />
        <Polygon points="21,15.3 18,24.2 21,24.2" fill="#DC5D48" />
        <Polygon points="21,32.2 23.8,24.2 21,24.2" fill="#6F6253" />
        <Polygon points="21,32.2 18.2,24.2 21,24.2" fill="#9A8B7A" />
      </G>
      {/* 中心铜钉轴心 */}
      <Circle
        cx={21}
        cy={24.2}
        r={2.1}
        fill={COLORS.cream}
        stroke={FLOAT_PALETTE.goldLip}
        strokeWidth={1.15}
      />
      {/* 顶部当前朝向小字 */}
      <SvgText
        x={21}
        y={10.8}
        fill={label === '东' ? COLORS.vermilion : COLORS.walnut}
        fontFamily={SERIF_FONT}
        fontSize={label.length > 1 ? 7.0 : 8.4}
        fontWeight="700"
        textAnchor="middle">
        {label}
      </SvgText>
    </Svg>
  );
}

/** 旋转屏幕图标（横/竖屏体验切换） */
function RotateScreenGlyph({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.5 11.5V14.5C3.5 15.6 4.4 16.5 5.5 16.5H13.5C14.6 16.5 15.5 15.6 15.5 14.5V9.5C15.5 8.4 14.6 7.5 13.5 7.5H9.5"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M5.5 3.5H12.5C13.6 3.5 14.5 4.4 14.5 5.5V6"
        stroke={color}
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeOpacity={0.55}
      />
      <Path
        d="M4.5 6.8L6.8 9.1M4.5 6.8L7.2 6.8M4.5 6.8L4.5 9.5"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/**
 * 全屏沉浸式体素悬浮控件（Android / Web 共用）
 * - 无横贯顶栏底栏背景，天空完全通透铺满
 * - pointerEvents="box-none"，仅按钮本身接收触控，绝不阻挡 3D 旋转/漫游手势
 * - 左上：独立圆形暖纸返回按钮
 * - 顶中：低干扰小字免责声明（无厚重卡片框）
 * - 右上：实时方向罗盘（点击回正朝东）+ 横/竖屏体验切换；已移除 2.5D 手动切换入口
 */
export function VoxelFloatingControls({
  disclaimerText,
  useFallback,
  headingDeg = 0,
  isLandscape = false,
  onToggleOrientation,
  onClose,
  onAlignEast,
}: VoxelFloatingControlsProps) {
  // 兼容未包裹 SafeAreaProvider 的独立单元测试环境
  const insets = useContext(SafeAreaInsetsContext) ?? ZERO_INSETS;
  const topInset = Math.max(insets.top, 8) + 6;
  const leftInset = Math.max(insets.left, 12);
  const rightInset = Math.max(insets.right, 12);

  const webCursor =
    Platform.OS === 'web' ? ({ cursor: 'pointer' } as object) : undefined;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.overlayRoot,
        {
          paddingTop: topInset,
          paddingLeft: leftInset,
          paddingRight: rightInset,
        },
      ]}>
      <View pointerEvents="box-none" style={styles.topRow}>
        {/* 左上独立圆形返回 */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="关闭体素沙盘"
          hitSlop={6}
          onPress={onClose}
          style={({ pressed }) => [
            styles.circleBtn,
            pressed && styles.btnPressed,
            webCursor,
          ]}>
          <View pointerEvents="none" style={styles.innerHighlightRing} />
          <FloatingReturnGlyph size={21} />
        </Pressable>

        {/* 低干扰免责声明（不挡手势、无厚重底栏） */}
        <View pointerEvents="none" style={styles.disclaimerWrap}>
          <Text numberOfLines={1} style={styles.disclaimerText}>
            {disclaimerText}
          </Text>
        </View>

        {/* 右上独立悬浮：实时方向罗盘（点击回正朝东）+ 横/竖屏切换 */}
        <View pointerEvents="box-none" style={styles.rightCluster}>
          {!useFallback ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`当前朝向${getHeadingLabel(headingDeg)}，点击朝向正东`}
              hitSlop={6}
              onPress={onAlignEast}
              style={({ pressed }) => [
                styles.circleBtn,
                styles.compassBtn,
                pressed && styles.btnPressed,
                webCursor,
              ]}>
              <View pointerEvents="none" style={styles.innerHighlightRing} />
              <FloatingCompassGlyph size={38} headingDeg={headingDeg} />
            </Pressable>
          ) : null}
          {!useFallback && onToggleOrientation ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isLandscape ? '切换竖屏' : '切换横屏'}
              hitSlop={6}
              onPress={onToggleOrientation}
              style={({ pressed }) => [
                styles.modeBtn,
                isLandscape && styles.modeBtnTo3D,
                pressed && styles.btnPressed,
                webCursor,
              ]}>
              <View pointerEvents="none" style={styles.innerHighlightPill} />
              <RotateScreenGlyph
                color={isLandscape ? COLORS.vermilion : COLORS.slateRoof}
              />
              <Text
                numberOfLines={1}
                style={[
                  styles.modeLabel,
                  isLandscape ? styles.modeLabelTo3D : styles.modeLabelTo2D,
                ]}>
                {isLandscape ? '竖屏' : '横屏'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: FLOAT_PALETTE.paper,
    borderWidth: 1.25,
    borderColor: FLOAT_PALETTE.goldBorder,
    borderBottomWidth: 2.6,
    borderBottomColor: FLOAT_PALETTE.goldLip,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: FLOAT_PALETTE.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
    elevation: 4,
  },
  compassBtn: {
    paddingTop: 0,
  },
  modeBtn: {
    minWidth: 46,
    height: 42,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 21,
    backgroundColor: FLOAT_PALETTE.paper,
    borderWidth: 1.25,
    borderColor: FLOAT_PALETTE.goldBorder,
    borderBottomWidth: 2.6,
    borderBottomColor: FLOAT_PALETTE.goldLip,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0.5,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: FLOAT_PALETTE.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
    elevation: 4,
  },
  modeBtnTo3D: {
    backgroundColor: FLOAT_PALETTE.paperMode3D,
    borderColor: '#C98F6A',
    borderBottomColor: '#A96B48',
  },
  btnPressed: {
    backgroundColor: FLOAT_PALETTE.paperPressed,
    borderBottomWidth: 1.2,
    transform: [{ scale: 0.91 }, { translateY: 1.4 }],
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  innerHighlightRing: {
    position: 'absolute',
    top: 2,
    left: 6,
    right: 6,
    height: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
  },
  innerHighlightPill: {
    position: 'absolute',
    top: 2,
    left: 8,
    right: 8,
    height: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  modeLabel: {
    fontSize: 8.5,
    lineHeight: 10,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  modeLabelTo2D: {
    color: COLORS.slateRoof,
  },
  modeLabelTo3D: {
    color: COLORS.vermilion,
  },
  disclaimerWrap: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  disclaimerText: {
    fontSize: 9.5,
    lineHeight: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
    color: FLOAT_PALETTE.disclaimerText,
    backgroundColor: FLOAT_PALETTE.haloBg,
    borderRadius: 9,
    paddingHorizontal: 7,
    paddingVertical: 2,
    overflow: 'hidden',
    textAlign: 'center',
    textShadowColor: 'rgba(255, 249, 238, 0.92)',
    textShadowOffset: { width: 0, height: 0.5 },
    textShadowRadius: 2,
  },
  rightCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});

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
  /** 当前是否处于 2.5D 等距降级视图 */
  useFallback: boolean;
  /** 是否显示 3D / 2.5D 切换按钮（无原生 WebView 时可隐藏） */
  showModeToggle: boolean;
  onClose: () => void;
  onAlignEast: () => void;
  onToggleMode: () => void;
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

/**
 * 悬浮迷你罗盘（朝向正东回正）
 * - 上指朱红指针标注「东」，与体素世界西→东前进朝向及首页罗盘方向体系一致
 */
function FloatingCompassGlyph({ size = 38 }: { size?: number }) {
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
      {/* 东向主针（朱红）与西向尾针（暖灰棕） */}
      <Polygon points="21,15.3 24,24.2 21,24.2" fill={COLORS.vermilion} />
      <Polygon points="21,15.3 18,24.2 21,24.2" fill="#DC5D48" />
      <Polygon points="21,32.2 23.8,24.2 21,24.2" fill="#6F6253" />
      <Polygon points="21,32.2 18.2,24.2 21,24.2" fill="#9A8B7A" />
      {/* 中心铜钉轴心 */}
      <Circle
        cx={21}
        cy={24.2}
        r={2.1}
        fill={COLORS.cream}
        stroke={FLOAT_PALETTE.goldLip}
        strokeWidth={1.15}
      />
      {/* 顶部「东」方位小字（留出顶部内弧呼吸感） */}
      <SvgText
        x={21}
        y={10.8}
        fill={COLORS.vermilion}
        fontFamily={SERIF_FONT}
        fontSize={8.4}
        fontWeight="700"
        textAnchor="middle">
        东
      </SvgText>
    </Svg>
  );
}

/** 2.5D 等距叠层矢量图标 */
function IsometricLayersGlyph({ color }: { color: string }) {
  return (
    <Svg width={18} height={15} viewBox="0 0 22 18" fill="none">
      <Polygon
        points="11,1.6 19.6,5.8 11,10 2.4,5.8"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={1.55}
        strokeLinejoin="round"
      />
      <Path
        d="M3.2 9.4L11 13.2L18.8 9.4"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M3.2 12.8L11 16.6L18.8 12.8"
        stroke={color}
        strokeWidth={1.35}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity={0.72}
      />
    </Svg>
  );
}

/** 3D 立方沙盘矢量图标 */
function VoxelCubeGlyph({ color }: { color: string }) {
  return (
    <Svg width={17} height={16} viewBox="0 0 20 19" fill="none">
      <Polygon
        points="10,1.6 17.6,5.6 10,9.6 2.4,5.6"
        fill={color}
        fillOpacity={0.26}
        stroke={color}
        strokeWidth={1.45}
        strokeLinejoin="round"
      />
      <G stroke={color} strokeWidth={1.45} strokeLinejoin="round">
        <Polygon
          points="2.4,5.6 10,9.6 10,17.2 2.4,13.2"
          fill={color}
          fillOpacity={0.12}
        />
        <Polygon
          points="17.6,5.6 10,9.6 10,17.2 17.6,13.2"
          fill={color}
          fillOpacity={0.04}
        />
      </G>
    </Svg>
  );
}

/**
 * 全屏沉浸式体素悬浮控件（Android / Web 共用）
 * - 无横贯顶栏底栏背景，天空完全通透铺满
 * - pointerEvents="box-none"，仅按钮本身接收触控，绝不阻挡 3D 旋转/漫游手势
 * - 左上：独立圆形暖纸返回按钮
 * - 顶中：低干扰小字免责声明（无厚重卡片框）
 * - 右上：方向罗盘（朝向正东）+ 3D/2.5D 降级切换独立悬浮
 * - 避开右中区域（预留给上层漫游页右中工具栏与附近交互卡片）
 */
export function VoxelFloatingControls({
  disclaimerText,
  useFallback,
  showModeToggle,
  onClose,
  onAlignEast,
  onToggleMode,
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

        {/* 右上独立悬浮：方向罗盘 + 降级切换 */}
        <View pointerEvents="box-none" style={styles.rightCluster}>
          {!useFallback ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="朝向正东"
              hitSlop={6}
              onPress={onAlignEast}
              style={({ pressed }) => [
                styles.circleBtn,
                styles.compassBtn,
                pressed && styles.btnPressed,
                webCursor,
              ]}>
              <View pointerEvents="none" style={styles.innerHighlightRing} />
              <FloatingCompassGlyph size={38} />
            </Pressable>
          ) : null}

          {showModeToggle ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="切换 3D 与 2.5D 视图"
              hitSlop={6}
              onPress={onToggleMode}
              style={({ pressed }) => [
                styles.modeBtn,
                useFallback && styles.modeBtnTo3D,
                pressed && styles.btnPressed,
                webCursor,
              ]}>
              <View pointerEvents="none" style={styles.innerHighlightPill} />
              {useFallback ? (
                <VoxelCubeGlyph color={COLORS.vermilion} />
              ) : (
                <IsometricLayersGlyph color={COLORS.slateRoof} />
              )}
              <Text
                numberOfLines={1}
                style={[
                  styles.modeLabel,
                  useFallback ? styles.modeLabelTo3D : styles.modeLabelTo2D,
                ]}>
                {useFallback ? '3D' : '2.5D'}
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

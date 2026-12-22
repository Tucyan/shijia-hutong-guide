import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useAppData, type AppDataContextValue } from '../integration';
import { COLORS, RADII, SERIF_FONT, SHADOWS } from '../theme/tokens';

/**
 * 安全读取 AppDataProvider 上下文：
 * - 在真实 App（包裹 AppDataProvider）内返回 SQLite 驱动的完整上下文
 * - 在独立组件单元测试（无 Provider）内安全回退为 null，便于使用 DISPLAY_SPOTS 静态兜底
 * 注：同一组件生命周期内 Provider 存在性恒定，不会改变 Hook 调用顺序。
 */
export function useOptionalAppData(): AppDataContextValue | null {
  try {
    return useAppData();
  } catch {
    return null;
  }
}

/**
 * 宣纸纤维与柔和边角纹理层（纯 SVG，无外部资源，Android/Web 一致）
 */
export function PaperTextureOverlay({
  tint = '#CFC0A3',
  opacity = 0.28,
}: {
  tint?: string;
  opacity?: number;
}) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 360 640"
        preserveAspectRatio="none">
        {/* 细密宣纸短纤维 */}
        <Line x1="22" y1="48" x2="54" y2="44" stroke={tint} strokeWidth={1.1} />
        <Line x1="286" y1="74" x2="328" y2="79" stroke={tint} strokeWidth={0.9} />
        <Line x1="40" y1="186" x2="72" y2="189" stroke={tint} strokeWidth={0.85} />
        <Line x1="242" y1="228" x2="274" y2="224" stroke={tint} strokeWidth={1.0} />
        <Line x1="112" y1="312" x2="146" y2="309" stroke={tint} strokeWidth={0.9} />
        <Line x1="290" y1="378" x2="334" y2="375" stroke={tint} strokeWidth={0.9} />
        <Line x1="26" y1="448" x2="62" y2="452" stroke={tint} strokeWidth={1.0} />
        <Line x1="192" y1="518" x2="228" y2="515" stroke={tint} strokeWidth={0.85} />
        <Line x1="78" y1="590" x2="116" y2="594" stroke={tint} strokeWidth={0.9} />
        <Circle cx="84" cy="112" r="1.4" fill={tint} />
        <Circle cx="312" cy="156" r="1.2" fill={tint} />
        <Circle cx="164" cy="264" r="1.3" fill={tint} />
        <Circle cx="52" cy="368" r="1.2" fill={tint} />
        <Circle cx="268" cy="482" r="1.4" fill={tint} />
        <Circle cx="136" cy="542" r="1.1" fill={tint} />
        {/* 淡雅木框四角回纹 */}
        <Path
          d="M10 26V10H26M334 10H350V26M10 614V630H26M334 630H350V614"
          stroke={tint}
          strokeWidth={1.5}
          fill="none"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/**
 * 木质纹路细条装饰（置于面板顶/底营造木盒质感）
 */
export function WoodGrainStrip({
  height = 8,
  style,
}: {
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          height,
          overflow: 'hidden',
          borderRadius: height / 2,
          backgroundColor: COLORS.woodLight,
        },
        style,
      ]}>
      <Svg
        width="100%"
        height={height}
        viewBox="0 0 320 12"
        preserveAspectRatio="none">
        <Rect width="320" height="12" fill={COLORS.woodLight} />
        <Path
          d="M0 4 Q80 1 160 4 T320 3"
          stroke={COLORS.wood}
          strokeWidth={1.4}
          fill="none"
          opacity={0.7}
        />
        <Path
          d="M0 9 Q90 6 180 9 T320 8"
          stroke={COLORS.woodDeep}
          strokeWidth={1}
          fill="none"
          opacity={0.45}
        />
      </Svg>
    </View>
  );
}

export type GameButtonVariant =
  | 'vermilion'
  | 'pine'
  | 'slate'
  | 'paper'
  | 'gold';

const BTN_PALETTE: Record<
  GameButtonVariant,
  {
    bg: string;
    lip: string;
    border: string;
    text: string;
    highlight: string;
  }
> = {
  vermilion: {
    bg: COLORS.vermilion,
    lip: COLORS.vermilionDeep,
    border: COLORS.vermilionDeep,
    text: COLORS.cream,
    highlight: 'rgba(255, 240, 224, 0.28)',
  },
  pine: {
    bg: COLORS.pine,
    lip: COLORS.pineDeep,
    border: COLORS.pineDeep,
    text: COLORS.cream,
    highlight: 'rgba(220, 244, 232, 0.22)',
  },
  slate: {
    bg: COLORS.slateRoof,
    lip: COLORS.slateDeep,
    border: COLORS.slateDeep,
    text: COLORS.cream,
    highlight: 'rgba(232, 246, 246, 0.2)',
  },
  gold: {
    bg: COLORS.ginkgoGold,
    lip: COLORS.goldDeep,
    border: COLORS.goldDeep,
    text: COLORS.walnut,
    highlight: 'rgba(255, 252, 238, 0.5)',
  },
  paper: {
    bg: COLORS.cream,
    lip: '#C8B89A',
    border: '#CDBFA3',
    text: COLORS.brick,
    highlight: 'rgba(255, 255, 255, 0.65)',
  },
};

/**
 * 立体按压质感小游戏按钮：
 * - 带顶部高光、底沿厚唇、按压弹性缩放与下沉反馈
 */
export function GameButton({
  label,
  onPress,
  variant = 'vermilion',
  icon,
  disabled = false,
  compact = false,
  accessibilityLabel,
  testID,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: GameButtonVariant;
  icon?: React.ReactNode;
  disabled?: boolean;
  compact?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const isWeb = Platform.OS === 'web';
  const [webPressed, setWebPressed] = React.useState(false);
  const pressAnim = useRef(new Animated.Value(0)).current;
  const p = BTN_PALETTE[variant];

  const animateTo = (val: number) => {
    if (isWeb) {
      setWebPressed(val === 1);
      return;
    }
    Animated.spring(pressAnim, {
      toValue: val,
      speed: 42,
      bounciness: val === 0 ? 8 : 2,
      useNativeDriver: false,
    }).start();
  };

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });
  const scale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.97],
  });

  const innerContent = (
    <>
      <View
        pointerEvents="none"
        style={[styles.gameBtnHighlight, { backgroundColor: p.highlight }]}
      />
      <View style={styles.gameBtnContent}>
        {icon}
        <Text
          numberOfLines={1}
          style={[
            styles.gameBtnText,
            compact && styles.gameBtnTextCompact,
            { color: p.text },
          ]}>
          {label}
        </Text>
      </View>
    </>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animateTo(1)}
      onPressOut={() => animateTo(0)}
      style={[{ opacity: disabled ? 0.58 : 1 }, style]}>
      {isWeb ? (
        <View
          style={[
            styles.gameBtn,
            compact && styles.gameBtnCompact,
            {
              backgroundColor: p.bg,
              borderColor: p.border,
              borderBottomColor: p.lip,
              borderBottomWidth: webPressed ? (compact ? 1.5 : 2) : compact ? 3 : 4,
              transform: [
                { translateY: webPressed ? 1.5 : 0 },
                { scale: webPressed ? 0.97 : 1 },
              ],
            },
          ]}>
          {innerContent}
        </View>
      ) : (
        <Animated.View
          style={[
            styles.gameBtn,
            compact && styles.gameBtnCompact,
            {
              backgroundColor: p.bg,
              borderColor: p.border,
              borderBottomColor: p.lip,
              borderBottomWidth: compact ? 3 : 4,
              transform: [{ translateY }, { scale }],
            },
          ]}>
          {innerContent}
        </Animated.View>
      )}
    </Pressable>
  );
}

/**
 * 小游戏任务进度条（木槽 + 鎏金/松绿渐变条 + 柔和高光 + 动态动画）
 */
export function QuestProgressBar({
  current,
  total,
  fillColor = COLORS.ginkgoGold,
  trackColor = 'rgba(51, 40, 32, 0.16)',
  height = 10,
  showNodes = false,
  accessibilityLabel,
}: {
  current: number;
  total: number;
  fillColor?: string;
  trackColor?: string;
  height?: number;
  showNodes?: boolean;
  accessibilityLabel?: string;
}) {
  const isWeb = Platform.OS === 'web';
  const safeTotal = Math.max(0, total);
  const clampedCurrent = Math.max(0, Math.min(current, safeTotal));
  const ratio = safeTotal > 0 ? clampedCurrent / safeTotal : 0;

  const animRatio = useRef(new Animated.Value(ratio)).current;
  useEffect(() => {
    if (isWeb) {
      return undefined;
    }
    const anim = Animated.timing(animRatio, {
      toValue: ratio,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [animRatio, isWeb, ratio]);

  const widthInterpolated = animRatio.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View
      accessibilityLabel={
        accessibilityLabel ?? `进度 ${clampedCurrent}/${safeTotal}`
      }
      style={[
        styles.progressTrack,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: trackColor,
        },
      ]}>
      {isWeb ? (
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.round(ratio * 100)}%`,
              backgroundColor: fillColor,
              borderRadius: height / 2,
            },
          ]}>
          <View style={styles.progressGloss} />
        </View>
      ) : (
        <Animated.View
          style={[
            styles.progressFill,
            {
              width: widthInterpolated,
              backgroundColor: fillColor,
              borderRadius: height / 2,
            },
          ]}>
          <View style={styles.progressGloss} />
        </Animated.View>
      )}
      {showNodes && safeTotal > 1 && safeTotal <= 12 ? (
        <View pointerEvents="none" style={styles.progressTicks}>
          {Array.from({ length: safeTotal - 1 }).map((_, idx) => (
            <View key={idx} style={styles.progressTick} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * 纸木牌匾式子页面顶栏（统一图鉴 / 漫游 / 手记 / 导出页的小游戏顶栏）
 */
export function WoodPlaqueHeader({
  title,
  left,
  right,
  subtitle,
}: {
  title: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
  subtitle?: string;
}) {
  return (
    <View style={styles.headerWrap}>
      <View style={styles.headerSide}>{left}</View>
      <View style={styles.headerPlaque}>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.headerSub} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      <View style={[styles.headerSide, styles.headerSideRight]}>{right}</View>
    </View>
  );
}

/**
 * 立体方形图标按钮（返回 / 搜索 / 切换视图）
 */
export function TactileIconBtn({
  onPress,
  accessibilityLabel,
  children,
  style,
}: {
  onPress: () => void;
  accessibilityLabel: string;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        pressed && styles.iconBtnPressed,
        style,
      ]}>
      {children}
    </Pressable>
  );
}

/**
 * 手账和纸胶带装饰条
 */
export function WashiTapeStrip({
  color = COLORS.washiSage,
  width = 62,
  rotate = '-6deg',
  style,
}: {
  color?: string;
  width?: number;
  rotate?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        {
          width,
          height: 14,
          backgroundColor: color,
          borderRadius: 2,
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.45)',
          transform: [{ rotate }],
        },
        style,
      ]}
    />
  );
}

/**
 * 轻量进入动画包装器（用于弹窗内容与原地展开的故事区）
 */
export function SoftPopIn({
  children,
  style,
  delay = 0,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  delay?: number;
}) {
  const isWeb = Platform.OS === 'web';
  const opacity = useRef(new Animated.Value(isWeb ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(isWeb ? 0 : 8)).current;

  useEffect(() => {
    if (isWeb) {
      return undefined;
    }
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        delay,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        delay,
        speed: 22,
        bounciness: 6,
        useNativeDriver: false,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [delay, isWeb, opacity, translateY]);

  if (isWeb) {
    return <View style={style}>{children}</View>;
  }

  return (
    <Animated.View
      style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  gameBtn: {
    borderRadius: RADII.button,
    borderWidth: 1.2,
    paddingHorizontal: 14,
    paddingVertical: 10,
    overflow: 'hidden',
    position: 'relative',
    ...SHADOWS.plaque,
  },
  gameBtnCompact: {
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  gameBtnHighlight: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 4,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
  },
  gameBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  gameBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  gameBtnTextCompact: {
    fontSize: 12,
  },
  progressTrack: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(51, 40, 32, 0.2)',
  },
  progressFill: {
    height: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  progressGloss: {
    position: 'absolute',
    top: 1,
    left: 2,
    right: 2,
    height: 2.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  progressTicks: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'stretch',
  },
  progressTick: {
    width: 1,
    backgroundColor: 'rgba(255, 249, 238, 0.42)',
  },
  headerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  headerSide: {
    minWidth: 44,
    alignItems: 'flex-start',
  },
  headerSideRight: {
    alignItems: 'flex-end',
  },
  headerPlaque: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: COLORS.cream,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.wood,
    paddingVertical: 5,
    paddingHorizontal: 12,
    ...SHADOWS.card,
  },
  headerTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    letterSpacing: 1,
  },
  headerSub: {
    fontSize: 10,
    color: COLORS.muted,
    marginTop: 1,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.cream,
    borderWidth: 1.4,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.wood,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  iconBtnPressed: {
    transform: [{ translateY: 1.5 }, { scale: 0.96 }],
    borderBottomWidth: 1.5,
  },
});

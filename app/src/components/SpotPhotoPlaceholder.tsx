import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { POI_ILLUSTRATION_MAP } from '../assets/images/poiArt';
import { PHOTO_PLACEHOLDER_HINT } from '../data/hutongPreviewData';
import { COLORS, RADII } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

interface SpotPhotoPlaceholderProps {
  color: string;
  spotTitle: string;
  /** 可选地点 ID：命中已生成的 AI 水彩建筑插画时替换占位框中央通用剪影 */
  spotId?: string;
  /** 内联画框高度 */
  height?: number;
  /** 是否在画框外部下方显示轻量说明（画框内部始终无字） */
  showCaption?: boolean;
  /** 画框圆角 */
  borderRadius?: number;
  testID?: string;
}

const ZOOM_LEVELS = [1, 1.5, 2] as const;

/**
 * 原创胡同画册空相框矢量插画（严格无 <Text>，避免假冒实拍）
 * - 以地点专属主题色做低饱和柔雾 tint，搭配青瓦檐脊、院门剪影、取景角标与银杏落叶
 */
function HutongFrameArtwork({
  color,
  height,
  borderRadius,
  gradId,
  rasterArt,
}: {
  color: string;
  height: number;
  borderRadius: number;
  gradId: string;
  rasterArt?: ImageSourcePropType;
}) {
  return (
    <View style={[styles.artFrame, { height, borderRadius }]}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 320 140"
        preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#FAF6EE" />
            <Stop offset="55%" stopColor="#F2ECE0" />
            <Stop offset="100%" stopColor={color} stopOpacity="0.22" />
          </LinearGradient>
        </Defs>

        {/* 柔和暖纸底渐变 */}
        <Rect width="320" height="140" fill={`url(#${gradId})`} />

        {/* 暖日光晕与远景柔云 */}
        <Circle cx="246" cy="40" r="28" fill="#F2D79B" fillOpacity="0.34" />
        <Circle cx="246" cy="40" r="18" fill="#F7E4B6" fillOpacity="0.42" />
        <Ellipse cx="78" cy="36" rx="44" ry="12" fill="#FFFFFF" fillOpacity="0.5" />
        <Ellipse cx="104" cy="31" rx="26" ry="9" fill="#FFFFFF" fillOpacity="0.45" />

        {/* 地点色淡彩山墙与院墙层次 */}
        <Path
          d="M0 108 L42 108 L52 94 L106 94 L116 108 L208 108 L218 96 L272 96 L282 108 L320 108 L320 140 L0 140 Z"
          fill={color}
          fillOpacity={rasterArt ? '0.09' : '0.14'}
        />
        <Line
          x1="0"
          y1="108"
          x2="320"
          y2="108"
          stroke={color}
          strokeOpacity={rasterArt ? '0.16' : '0.26'}
          strokeWidth="1"
        />

        {rasterArt ? null : (
          <G>
          {/* 居中原创青瓦胡同门楼剪影（低对比克制线条） */}
          {/* 砖墙底段 */}
          <Rect
            x="92"
            y="84"
            width="136"
            height="42"
            rx="1"
            fill="#FAF7F1"
            fillOpacity="0.72"
            stroke={color}
            strokeOpacity="0.38"
            strokeWidth="1.2"
          />
          {/* 砖缝细纹 */}
          <Line x1="92" y1="98" x2="228" y2="98" stroke={color} strokeOpacity="0.14" strokeWidth="0.9" />
          <Line x1="92" y1="112" x2="228" y2="112" stroke={color} strokeOpacity="0.14" strokeWidth="0.9" />
          {/* 墙顶灰瓦檐线 */}
          <Path
            d="M84 84 L236 84 L230 78 L90 78 Z"
            fill={color}
            fillOpacity="0.36"
          />

          {/* 居中院门楼 */}
          <Rect
            x="132"
            y="66"
            width="56"
            height="60"
            fill="#FDFBF7"
            fillOpacity="0.9"
            stroke={color}
            strokeOpacity="0.52"
            strokeWidth="1.4"
          />
          {/* 屋顶飞檐 */}
          <Path
            d="M120 68 Q160 48 200 68 L194 72 L126 72 Z"
            fill={color}
            fillOpacity="0.62"
          />
          <Line
            x1="126"
            y1="66"
            x2="194"
            y2="66"
            stroke="#FFFFFF"
            strokeOpacity="0.32"
            strokeWidth="1"
          />
          {/* 双扇院门与铜环 */}
          <Rect
            x="143"
            y="82"
            width="34"
            height="44"
            rx="1"
            fill={color}
            fillOpacity="0.28"
            stroke={color}
            strokeOpacity="0.56"
            strokeWidth="1.1"
          />
          <Line
            x1="160"
            y1="82"
            x2="160"
            y2="126"
            stroke={color}
            strokeOpacity="0.56"
            strokeWidth="1.1"
          />
          <Circle cx="155" cy="105" r="2.2" fill="#CFA45B" fillOpacity="0.9" />
          <Circle cx="165" cy="105" r="2.2" fill="#CFA45B" fillOpacity="0.9" />
          {/* 门前一对小石墩与台阶 */}
          <Rect x="135" y="114" width="6" height="12" rx="2" fill={color} fillOpacity="0.22" stroke={color} strokeOpacity="0.42" strokeWidth="0.9" />
          <Rect x="179" y="114" width="6" height="12" rx="2" fill={color} fillOpacity="0.22" stroke={color} strokeOpacity="0.42" strokeWidth="0.9" />
          <Rect x="128" y="126" width="64" height="4" rx="1" fill={color} fillOpacity="0.18" />
        </G>
        )}

        {/* 左枝与两三片轻秋银杏叶 */}
        <Path
          d="M28 118 Q36 86 58 68"
          stroke={color}
          strokeOpacity="0.24"
          strokeWidth="1.2"
          fill="none"
        />
        <Ellipse cx="52" cy="70" rx="5" ry="3.2" fill="#E3B962" fillOpacity="0.72" transform="rotate(-24 52 70)" />
        <Ellipse cx="68" cy="58" rx="4.2" ry="2.6" fill="#E3B962" fillOpacity="0.58" transform="rotate(18 68 58)" />
        <Ellipse cx="114" cy="131" rx="3.8" ry="1.8" fill="#D8AC52" fillOpacity="0.55" />
        <Ellipse cx="212" cy="132" rx="3.4" ry="1.6" fill="#D8AC52" fillOpacity="0.48" />

        {/* 内缩虚线相框与四角取景角标 */}
        <Rect
          x="10"
          y="10"
          width="300"
          height="120"
          rx="8"
          fill="none"
          stroke={color}
          strokeOpacity="0.24"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <G stroke={color} strokeOpacity="0.48" strokeWidth="1.6" strokeLinecap="round" fill="none">
          <Path d="M18 28 L18 18 L28 18" />
          <Path d="M302 28 L302 18 L292 18" />
          <Path d="M18 112 L18 122 L28 122" />
          <Path d="M302 112 L302 122 L292 122" />
        </G>
      </Svg>
      {rasterArt ? (
        <View pointerEvents="none" style={styles.rasterOverlay}>
          <Image
            source={rasterArt}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
            style={styles.rasterImg}
          />
        </View>
      ) : null}
    </View>
  );
}

/**
 * 图鉴空相册插画占位框（内部严格无字，点击可放大 1× / 1.5× / 2× 查看）
 */
export function SpotPhotoPlaceholder({
  color,
  spotTitle,
  spotId,
  height = 56,
  showCaption = false,
  borderRadius = 12,
  testID,
}: SpotPhotoPlaceholderProps) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomIdx, setZoomIdx] = useState(0);
  const zoomScale = ZOOM_LEVELS[zoomIdx];
  const safeId = color.replace(/[^a-zA-Z0-9]/g, '') || 'spot';
  const rasterArt = spotId ? POI_ILLUSTRATION_MAP[spotId] : undefined;

  const handleOpen = () => {
    setZoomIdx(0);
    setZoomOpen(true);
  };

  const handleCycleZoom = () => {
    setZoomIdx(i => (i + 1) % ZOOM_LEVELS.length);
  };

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`放大查看${spotTitle}实拍图占位`}
        onPress={handleOpen}
        testID={testID}
        style={({ pressed }) => [pressed && styles.pressed]}>
        <View
          accessibilityLabel={`${spotTitle}纯色占位图`}
          style={[
            styles.rect,
            {
              height,
              borderRadius,
            },
          ]}>
          <HutongFrameArtwork
            color={color}
            height={height}
            borderRadius={borderRadius}
            gradId={`ph-grad-${safeId}`}
            rasterArt={rasterArt}
          />
        </View>
      </Pressable>

      {showCaption ? (
        <Text style={styles.caption}>{PHOTO_PLACEHOLDER_HINT}</Text>
      ) : null}

      <Modal
        visible={zoomOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setZoomOpen(false)}>
        <Pressable
          style={styles.backdrop}
          onPress={() => setZoomOpen(false)}>
          <Pressable style={styles.zoomCard} onPress={() => {}}>
            <View style={styles.zoomHeader}>
              <Text style={styles.zoomTitle} numberOfLines={1}>
                {spotTitle}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="关闭放大预览"
                hitSlop={10}
                onPress={() => setZoomOpen(false)}>
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            <View style={styles.zoomStage}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="切换放大倍率"
                onPress={handleCycleZoom}
                style={styles.zoomPressArea}>
                <View
                  testID={
                    testID ? `${testID}-zoomed` : 'photo-placeholder-zoomed'
                  }
                  style={[
                    styles.zoomedRect,
                    {
                      transform: [{ scale: zoomScale }],
                    },
                  ]}>
                  <HutongFrameArtwork
                    color={color}
                    height={168}
                    borderRadius={12}
                    gradId={`ph-zoom-${safeId}`}
                    rasterArt={rasterArt}
                  />
                </View>
              </Pressable>
            </View>

            <View style={styles.zoomControls}>
              <View style={styles.scaleChips}>
                {ZOOM_LEVELS.map((lvl, idx) => {
                  const active = idx === zoomIdx;
                  return (
                    <Pressable
                      key={lvl}
                      accessibilityRole="button"
                      accessibilityLabel={`缩放至${lvl}倍`}
                      onPress={() => setZoomIdx(idx)}
                      style={[
                        styles.scaleChip,
                        active && styles.scaleChipActive,
                      ]}>
                      <Text
                        style={[
                          styles.scaleChipText,
                          active && styles.scaleChipTextActive,
                        ]}>
                        {lvl}×
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => setZoomOpen(false)}
                style={styles.doneBtn}>
                <Text style={styles.doneBtnText}>收起</Text>
              </Pressable>
            </View>

            <Text style={styles.zoomNote}>
              原创画册占位插画 · 非实拍（添加首张照片即可替换）
            </Text>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: 5,
  },
  pressed: {
    opacity: 0.9,
  },
  rect: {
    width: '100%',
    overflow: 'hidden',
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderBottomWidth: 2,
    borderBottomColor: '#DCD2C1',
    backgroundColor: '#FAF6EE',
  },
  artFrame: {
    width: '100%',
    overflow: 'hidden',
    position: 'relative',
  },
  rasterOverlay: {
    position: 'absolute',
    top: 8,
    bottom: 8,
    left: 20,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rasterImg: {
    width: '100%',
    height: '100%',
  },
  caption: {
    fontSize: 10.5,
    color: COLORS.muted,
    textAlign: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 24, 20, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  zoomCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.panel,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    padding: 14,
    gap: 12,
  },
  zoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  zoomTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  closeText: {
    fontSize: 24,
    lineHeight: 24,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  zoomStage: {
    width: '100%',
    height: 240,
    borderRadius: 12,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#ECE5D8',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomPressArea: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomedRect: {
    width: '86%',
    height: 168,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  scaleChips: {
    flexDirection: 'row',
    gap: 6,
  },
  scaleChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  scaleChipActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  scaleChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  scaleChipTextActive: {
    color: '#FFFFFF',
  },
  doneBtn: {
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: COLORS.vermilion,
  },
  doneBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  zoomNote: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
  },
});

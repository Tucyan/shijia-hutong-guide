import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { PHOTO_PLACEHOLDER_HINT } from '../data/hutongPreviewData';
import { COLORS } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

interface SpotPhotoPlaceholderProps {
  color: string;
  spotTitle: string;
  /** 内联矩形高度 */
  height?: number;
  /** 是否在矩形外部下方显示轻量说明（矩形内部始终无字） */
  showCaption?: boolean;
  /** 矩形圆角 */
  borderRadius?: number;
  testID?: string;
}

const ZOOM_LEVELS = [1, 1.5, 2] as const;

/**
 * 图鉴实拍图纯色占位块（严格无字纯色矩形，可点击打开放大预览弹窗）
 * - 矩形内部绝不渲染任何文字、图标或徽章
 * - 点击后以大尺寸无字纯色矩形展示，并支持 1× / 1.5× / 2× 缩放查看
 */
export function SpotPhotoPlaceholder({
  color,
  spotTitle,
  height = 56,
  showCaption = false,
  borderRadius = 10,
  testID,
}: SpotPhotoPlaceholderProps) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [zoomIdx, setZoomIdx] = useState(0);
  const zoomScale = ZOOM_LEVELS[zoomIdx];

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
              backgroundColor: color,
              height,
              borderRadius,
            },
          ]}
        />
      </Pressable>

      {showCaption ? (
        <Text style={styles.caption}>{PHOTO_PLACEHOLDER_HINT}</Text>
      ) : null}

      <Modal
        visible={zoomOpen}
        transparent
        animationType="fade"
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
                  testID={testID ? `${testID}-zoomed` : 'photo-placeholder-zoomed'}
                  style={[
                    styles.zoomedRect,
                    {
                      backgroundColor: color,
                      transform: [{ scale: zoomScale }],
                    },
                  ]}
                />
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
              实拍图纯色占位（后续替换为核验授权实拍素材）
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
    opacity: 0.88,
  },
  rect: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: 'rgba(51, 40, 32, 0.14)',
    borderBottomWidth: 2.5,
    borderBottomColor: 'rgba(51, 40, 32, 0.22)',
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
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.line,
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
    backgroundColor: '#EFE8D8',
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
    width: '78%',
    height: '78%',
    borderRadius: 10,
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
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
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
    color: COLORS.cream,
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
    color: COLORS.cream,
  },
  zoomNote: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
  },
});

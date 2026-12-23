import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GameButton } from './GamePrimitives';
import {
  BackArrowIcon,
  HutongGateIllustration,
  StarIcon,
} from './icons/HutongIcons';
import { PaperHintGlyph } from './icons/MapArtwork';
import {
  DISCLAIMER_TEXT,
  PHOTO_PRIVACY_TIP,
} from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const SWIPE_ACTIVATE_DX = 12;
const SWIPE_AXIS_RATIO = 1.2;
const SWIPE_MIN_DISTANCE = 44;
const SWIPE_MAX_DISTANCE = 68;
const SWIPE_DISTANCE_RATIO = 0.18;
const SWIPE_FALLBACK_DISTANCE = 48;
const SWIPE_VELOCITY_THRESHOLD = 0.45;
const SWIPE_FLICK_MIN_DX = 20;
const EDGE_RESISTANCE = 0.25;
const EDGE_MAX_OFFSET = 40;
const PRE_LAYOUT_DRAG_FACTOR = 0.45;
const PRE_LAYOUT_MAX_OFFSET = 56;

interface SpotStoryModalProps {
  visible: boolean;
  spot: HutongSpot | null;
  isFavorite: boolean;
  isStamped: boolean;
  /** 仅体素内附近有模型建筑详情启用：显示预留「播放讲解」按钮（绝不播放或 TTS） */
  showAudioPlaceholder?: boolean;
  /** 体素内打开时点击「播放讲解」的回调（只提示「录音待提供」） */
  onPlayGuidePlaceholder?: () => void;
  /** 体素内打开时打卡不可绕过拍照验证 */
  requireVoxelPhoto?: boolean;
  /** 可选：从故事弹层便捷直达对应图鉴详情 */
  onOpenAtlas?: (spot: HutongSpot) => void;
  onClose: () => void;
  onToggleFavorite: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
}

/**
 * 院落故事绘本弹窗（主页 / 图鉴 / 漫游中共用）
 * - 展示核准介绍文案、参观提示与隐私礼仪提醒
 * - 普通地图不展示音频按钮；体素内可按需显示预留「播放讲解」（只提示「录音待提供」，绝不播放或 TTS）
 */
export function SpotStoryModal({
  visible,
  spot,
  isFavorite,
  isStamped,
  showAudioPlaceholder = false,
  onPlayGuidePlaceholder,
  requireVoxelPhoto = false,
  onOpenAtlas,
  onClose,
  onToggleFavorite,
  onRequestCheckin,
}: SpotStoryModalProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [stageWidth, setStageWidth] = useState(0);

  const storyPages = spot?.storyPages ?? [];
  const totalPages = storyPages.length;
  const maxPageIdx = Math.max(0, totalPages - 1);
  const safePageIdx = Math.max(0, Math.min(pageIdx, maxPageIdx));

  const trackX = useRef(new Animated.Value(0)).current;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const pageIdxRef = useRef(safePageIdx);
  const totalPagesRef = useRef(totalPages);
  const stageWidthRef = useRef(stageWidth);

  pageIdxRef.current = safePageIdx;
  totalPagesRef.current = totalPages;
  stageWidthRef.current = stageWidth;

  const stopActiveAnimation = useCallback(() => {
    activeAnimRef.current?.stop();
    activeAnimRef.current = null;
  }, []);

  const animateTrackTo = useCallback(
    (toValue: number) => {
      stopActiveAnimation();
      const anim = Animated.spring(trackX, {
        toValue,
        tension: 90,
        friction: 13,
        useNativeDriver: false,
      });
      activeAnimRef.current = anim;
      anim.start(() => {
        if (activeAnimRef.current === anim) {
          activeAnimRef.current = null;
        }
      });
    },
    [stopActiveAnimation, trackX],
  );

  const goToPage = useCallback(
    (targetIdx: number, animated = true) => {
      const maxIdx = Math.max(0, totalPagesRef.current - 1);
      const clamped = Math.max(0, Math.min(maxIdx, targetIdx));
      pageIdxRef.current = clamped;
      setPageIdx(clamped);

      const width = stageWidthRef.current;
      const targetX = width > 0 ? -clamped * width : 0;
      if (animated) {
        animateTrackTo(targetX);
      } else {
        stopActiveAnimation();
        trackX.setValue(targetX);
      }
    },
    [animateTrackTo, stopActiveAnimation, trackX],
  );

  const handleStageLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextWidth = Math.round(event.nativeEvent.layout.width);
      if (nextWidth <= 0 || nextWidth === stageWidthRef.current) {
        return;
      }
      stageWidthRef.current = nextWidth;
      setStageWidth(nextWidth);
      stopActiveAnimation();
      trackX.setValue(-pageIdxRef.current * nextWidth);
    },
    [stopActiveAnimation, trackX],
  );

  const panResponder = useMemo(() => {
    const shouldClaimHorizontal = (dx: number, dy: number) =>
      totalPagesRef.current > 1 &&
      Math.abs(dx) > SWIPE_ACTIVATE_DX &&
      Math.abs(dx) > Math.abs(dy) * SWIPE_AXIS_RATIO;

    return PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: (_evt, gesture) =>
        shouldClaimHorizontal(gesture.dx, gesture.dy),
      onMoveShouldSetPanResponder: (_evt, gesture) =>
        shouldClaimHorizontal(gesture.dx, gesture.dy),
      onPanResponderGrant: () => {
        stopActiveAnimation();
      },
      onPanResponderMove: (_evt, gesture) => {
        const idx = pageIdxRef.current;
        const maxIdx = Math.max(0, totalPagesRef.current - 1);
        const width = stageWidthRef.current;

        if (width > 0) {
          const base = -idx * width;
          const clampedDx = Math.max(-width, Math.min(width, gesture.dx));
          const raw = base + clampedDx;
          const minX = -maxIdx * width;
          const maxX = 0;

          if (raw > maxX) {
            const over = raw - maxX;
            trackX.setValue(
              maxX + Math.min(EDGE_MAX_OFFSET, over * EDGE_RESISTANCE),
            );
          } else if (raw < minX) {
            const under = minX - raw;
            trackX.setValue(
              minX - Math.min(EDGE_MAX_OFFSET, under * EDGE_RESISTANCE),
            );
          } else {
            trackX.setValue(raw);
          }
          return;
        }

        const atBoundary =
          (idx === 0 && gesture.dx > 0) || (idx >= maxIdx && gesture.dx < 0);
        const factor = atBoundary ? EDGE_RESISTANCE : PRE_LAYOUT_DRAG_FACTOR;
        const maxOffset = atBoundary ? EDGE_MAX_OFFSET : PRE_LAYOUT_MAX_OFFSET;
        const offset =
          Math.sign(gesture.dx) *
          Math.min(maxOffset, Math.abs(gesture.dx) * factor);
        trackX.setValue(offset);
      },
      onPanResponderRelease: (_evt, gesture) => {
        const idx = pageIdxRef.current;
        const maxIdx = Math.max(0, totalPagesRef.current - 1);
        const width = stageWidthRef.current;
        const distanceThreshold =
          width > 0
            ? Math.max(
                SWIPE_MIN_DISTANCE,
                Math.min(SWIPE_MAX_DISTANCE, width * SWIPE_DISTANCE_RATIO),
              )
            : SWIPE_FALLBACK_DISTANCE;
        const absDx = Math.abs(gesture.dx);
        const absDy = Math.abs(gesture.dy);
        const passedThreshold =
          absDx >= distanceThreshold ||
          (Math.abs(gesture.vx) >= SWIPE_VELOCITY_THRESHOLD &&
            absDx >= SWIPE_FLICK_MIN_DX);

        if (passedThreshold && absDx >= absDy) {
          if (gesture.dx < 0 && idx < maxIdx) {
            goToPage(idx + 1, true);
            return;
          }
          if (gesture.dx > 0 && idx > 0) {
            goToPage(idx - 1, true);
            return;
          }
        }
        goToPage(idx, true);
      },
      onPanResponderTerminationRequest: (_evt, gesture) =>
        !(
          Math.abs(gesture.dx) > SWIPE_ACTIVATE_DX &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy)
        ),
      onPanResponderTerminate: () => {
        goToPage(pageIdxRef.current, true);
      },
      onShouldBlockNativeResponder: () => true,
    });
  }, [goToPage, stopActiveAnimation, trackX]);

  useEffect(() => {
    stopActiveAnimation();
    pageIdxRef.current = 0;
    setPageIdx(0);
    trackX.setValue(0);
  }, [spot?.id, visible, stopActiveAnimation, trackX]);

  useEffect(() => {
    return () => {
      stopActiveAnimation();
    };
  }, [stopActiveAnimation]);

  if (!spot) {
    return null;
  }

  const accent = STAMP_COLOR_MAP[spot.stampColor];
  const lastPage = totalPages <= 1 || safePageIdx >= totalPages - 1;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          {/* 顶部秋日门楼原创 SVG 插画 */}
          <View style={styles.heroWrap}>
            <HutongGateIllustration accent={accent} height={172} />
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="关闭故事卡"
              style={styles.heroBackBtn}>
              <BackArrowIcon size={18} />
            </Pressable>
            <View style={styles.heroRightActions}>
              <Pressable
                onPress={() => onToggleFavorite(spot)}
                accessibilityRole="button"
                accessibilityLabel={isFavorite ? '取消收藏' : '收藏院落'}
                style={styles.heroCircleBtn}>
                <StarIcon size={18} filled={isFavorite} />
              </Pressable>
              {onOpenAtlas && (!isStamped || requireVoxelPhoto) ? (
                <Pressable
                  onPress={() => onOpenAtlas(spot)}
                  accessibilityRole="button"
                  accessibilityLabel={`查看${spot.houseNumber}图鉴`}
                  style={styles.heroAtlasChip}>
                  <Text style={styles.heroAtlasText}>查看图鉴</Text>
                </Pressable>
              ) : null}
              {onOpenAtlas && isStamped && !requireVoxelPhoto ? (
                <Pressable
                  onPress={() => onOpenAtlas(spot)}
                  accessibilityRole="button"
                  accessibilityLabel={`查看${spot.houseNumber}图鉴`}
                  style={[
                    styles.heroStampChip,
                    { backgroundColor: COLORS.pine },
                  ]}>
                  <Text style={styles.heroStampText}>查看图鉴</Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={() => onRequestCheckin(spot)}
                  accessibilityRole="button"
                  accessibilityLabel={
                    requireVoxelPhoto
                      ? '去拍照打卡'
                      : isStamped
                      ? '已打卡'
                      : '去打卡'
                  }
                  style={[
                    styles.heroStampChip,
                    isStamped && !requireVoxelPhoto && { backgroundColor: COLORS.pine },
                  ]}>
                  <Text style={styles.heroStampText}>
                    {requireVoxelPhoto
                      ? '拍照打卡'
                      : isStamped
                      ? '已打卡'
                      : '打卡'}
                  </Text>
                </Pressable>
              )}
            </View>
            <View style={styles.illusNote}>
              <Text style={styles.illusNoteText}>原创门楼插画 · 非实拍</Text>
            </View>
          </View>

          <View
            testID="story-swipe-area"
            style={styles.bodySwipeWrap}
            {...panResponder.panHandlers}>
            <ScrollView
              style={styles.bodyScroll}
              contentContainerStyle={styles.bodyContent}>
              <View style={styles.ribbonRow}>
                <View style={[styles.ribbon, { backgroundColor: accent }]}>
                  <Text style={styles.ribbonText} numberOfLines={1}>
                    {spot.houseNumber} · {spot.name}
                  </Text>
                </View>
              </View>

              {showAudioPlaceholder ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="播放讲解"
                  onPress={() => onPlayGuidePlaceholder?.()}
                  style={({ pressed }) => [
                    styles.audioPlaceholderBtn,
                    pressed && styles.primaryBtnPressed,
                  ]}>
                  <Text style={styles.audioPlaceholderText}>
                    播放讲解 · 录音待提供
                  </Text>
                </Pressable>
              ) : null}

              {requireVoxelPhoto ? (
                <Text style={styles.voxelCheckinHint}>
                  体素内打卡须回到街景对准拍照验证
                </Text>
              ) : null}

              <View
                testID="story-pager-viewport"
                onLayout={handleStageLayout}
                style={styles.storyViewport}>
                {stageWidth > 0 && totalPages > 1 ? (
                  <Animated.View
                    testID="story-pager-track"
                    style={[
                      styles.storyTrack,
                      {
                        width: stageWidth * totalPages,
                        transform: [{ translateX: trackX }],
                      },
                    ]}>
                    {storyPages.map((pageText, i) => (
                      <View
                        key={`${spot.id}-page-${i}`}
                        style={{ width: stageWidth }}>
                        <Text selectable={false} style={styles.storyText}>
                          {pageText}
                        </Text>
                      </View>
                    ))}
                  </Animated.View>
                ) : (
                  <Animated.View
                    testID="story-pager-track"
                    style={{ transform: [{ translateX: trackX }] }}>
                    <Text selectable={false} style={styles.storyText}>
                      {storyPages[safePageIdx] ?? ''}
                    </Text>
                  </Animated.View>
                )}
              </View>

              {spot.visitTip ? (
                <View style={styles.tipBox}>
                  <View style={styles.tipIconWrap}>
                    <PaperHintGlyph
                      variant="tip"
                      size={15}
                      color={COLORS.slateRoof}
                    />
                  </View>
                  <View style={styles.tipBody}>
                    <Text style={styles.tipHead}>参观提示</Text>
                    <Text style={styles.tipText}>{spot.visitTip}</Text>
                  </View>
                </View>
              ) : null}

              <View style={styles.privacyBox}>
                <View style={styles.privacyIconWrap}>
                  <PaperHintGlyph
                    variant="privacy"
                    size={14}
                    color={COLORS.muted}
                  />
                </View>
                <Text style={styles.privacyText}>{PHOTO_PRIVACY_TIP}</Text>
              </View>

              <View style={styles.footerRow}>
                <View style={styles.dots}>
                  {storyPages.map((_, i) => {
                    const active = i === safePageIdx;
                    return (
                      <Pressable
                        key={i}
                        testID={`story-page-dot-${i}`}
                        accessibilityRole="button"
                        accessibilityLabel={`第 ${i + 1} 页`}
                        accessibilityState={{ selected: active }}
                        hitSlop={6}
                        onPress={() => goToPage(i, true)}
                        style={[styles.dot, active && styles.dotActive]}
                      />
                    );
                  })}
                </View>

                <GameButton
                  label={lastPage ? '读完返回' : '下一页 →'}
                  variant="vermilion"
                  compact
                  onPress={() => {
                    if (lastPage) {
                      onClose();
                    } else {
                      goToPage(safePageIdx + 1, true);
                    }
                  }}
                />
              </View>

              <Text style={styles.disclaimer}>{DISCLAIMER_TEXT}</Text>
            </ScrollView>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 364,
    maxHeight: '88%',
    backgroundColor: COLORS.cream,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    overflow: 'hidden',
    shadowColor: '#241E18',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  heroWrap: {
    position: 'relative',
    backgroundColor: '#EFE6D2',
  },
  heroBackBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 249, 238, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRightActions: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 249, 238, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAtlasChip: {
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 249, 238, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  heroAtlasText: {
    color: COLORS.brick,
    fontSize: 12,
    fontWeight: '700',
  },
  heroStampChip: {
    paddingHorizontal: 11,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 249, 238, 0.6)',
  },
  heroStampText: {
    color: COLORS.cream,
    fontSize: 12,
    fontWeight: '700',
  },
  illusNote: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(36, 44, 44, 0.58)',
  },
  illusNoteText: {
    color: COLORS.cream,
    fontSize: 10,
  },
  bodySwipeWrap: {
    width: '100%',
    flexGrow: 0,
    flexShrink: 1,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  storyViewport: {
    width: '100%',
    overflow: 'hidden',
  },
  storyTrack: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bodyContent: {
    padding: 16,
    gap: 12,
  },
  ribbonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ribbon: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  ribbonText: {
    color: COLORS.cream,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  audioPlaceholderBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: COLORS.parchment,
    borderWidth: 1.2,
    borderColor: COLORS.paperEdge,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.woodLight,
  },
  audioPlaceholderText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  voxelCheckinHint: {
    fontSize: 11.5,
    color: COLORS.muted,
    fontWeight: '600',
  },
  storyText: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.walnut,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  tipIconWrap: {
    marginTop: 2,
  },
  tipBody: {
    flex: 1,
    gap: 2,
  },
  tipHead: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  tipText: {
    fontSize: 12.2,
    lineHeight: 19,
    color: COLORS.brick,
  },
  privacyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  privacyIconWrap: {
    marginTop: 1.5,
  },
  privacyText: {
    flex: 1,
    fontSize: 11.4,
    lineHeight: 17.5,
    color: COLORS.muted,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D6CCB9',
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.vermilion,
  },
  primaryBtn: {
    backgroundColor: COLORS.vermilion,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryBtnPressed: {
    transform: [{ translateY: 1 }],
  },
  primaryBtnText: {
    color: COLORS.cream,
    fontSize: 13,
    fontWeight: '700',
  },
  disclaimer: {
    marginTop: 2,
    fontSize: 11,
    color: '#8D8377',
    textAlign: 'center',
  },
});

import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type ImageLoadEventData,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { GameButton } from './GamePrimitives';
import { CameraIcon, SpotEmblemIcon } from './icons/HutongIcons';
import { STAMP_DISCLAIMER_TEXT } from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import {
  COLORS,
  RADII,
  SERIF_FONT,
  SHADOWS,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

export interface VoxelCaptureModalProps {
  visible: boolean;
  /** 底层返回的真实成片 URI（非占位图） */
  photoUri: string | null;
  /** 命中并校验通过的目标核验院落；未命中或目标不符时必须为 null */
  matchedSpot: HutongSpot | null;
  /** 未命中或失败原因（所有 voxelPhoto.js 内部原因码均会映射为简短自然中文） */
  missReason?: string | null;
  /** 是否正在保存打卡 */
  submitting?: boolean;
  onClose: () => void;
  onRetake: () => void;
  onConfirmCheckin: (spot: HutongSpot, photoUri: string) => void;
  onWriteJournal: (photoUri: string, spot: HutongSpot | null) => void;
}

export interface PreviewFrameSize {
  width: number;
  height: number;
}

export const DEFAULT_MISS_REASON = '没拍准可打卡院落，请对准门楼正脸再拍';
export const DEFAULT_CAPTURE_FAIL_REASON = '这次没拍成功，请点击重拍再试一次';
export const DEFAULT_IMAGE_BROKEN_REASON = '照片没能打开，请点击重拍再试一次';

/**
 * voxelPhoto.js / VoxelView / voxelProgress 全部内部原因码 → 自然简短中文与操作建议
 */
export const CAPTURE_REASON_MESSAGES: Readonly<Record<string, string>> =
  Object.freeze({
    // voxelPhoto.js: evaluatePhotoFrame
    edge_only: '院落只擦到画面边角，请把它移到取景中间再拍',
    no_target: '没拍到可打卡的院落，请对准门楼正脸再拍',
    facing_away: '现在背对或偏离了院落，请转身面向正门再拍',
    too_far: '离院落有点远，请走近一些再拍',
    occluded: '院落被树木或墙体挡住了，请换个角度再拍',
    'overview-mode': '俯瞰模式下不能打卡，请回到沿街视角再拍',

    // voxelPhoto.js: captureCanvasDataUrl / validatePhotoDataUrl / evaluateScenePhoto
    'webgl-unavailable': '街景画面暂未就绪，请稍候回到漫游再试',
    'canvas-unavailable': '街景画面还没准备好，请稍候再拍',
    'capture-failed': '这次没拍成功，请点击重拍再试一次',
    'encode-failed': '照片整理没成功，请点击重拍再试一次',
    'empty-image': '没拍到画面内容，请点击重拍再试一次',
    'payload-too-large': '照片体积偏大，请微调角度后重拍',
    'invalid-image-format': '照片格式异常，请点击重拍再试一次',

    // VoxelView / VoxelView.web / voxelProgress / web3d
    'capture-timeout': '拍照等太久没回应，请点击重拍再试',
    'save-failed': '照片没能存好，请点击重拍再试一次',
    'invalid-image-payload': '照片内容不完整，请点击重拍再试一次',
    'context-lost': '街景画面临时中断，请稍候再拍',
  });

const HAS_CJK_RE = /[\u4e00-\u9fff]/;
const RAW_CODE_RE = /^[a-z0-9_.:/\s-]+$/i;
const TECH_TERM_RE =
  /\b(webgl|canvas|dataurl|base64|payload|timeout|raycast|ndc|http|https|err|error|exception|null|undefined|nan|uri|url)\b/i;

/**
 * 将底层返回的内部原因码映射为自然简短中文与操作建议，并拦截未映射的技术字段。
 * 已是自然中文的业务提示（如“当前拍到的是59号，未命中目标24号”）原样保留。
 */
export function resolveCaptureReasonText(
  rawReason: string | null | undefined,
  fallback: string = DEFAULT_MISS_REASON,
): string {
  const trimmed = rawReason?.trim() ?? '';
  if (!trimmed) {
    return fallback;
  }

  const lower = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(CAPTURE_REASON_MESSAGES, lower)) {
    return CAPTURE_REASON_MESSAGES[lower];
  }

  const underscoreKey = lower.replace(/-/g, '_');
  if (
    Object.prototype.hasOwnProperty.call(CAPTURE_REASON_MESSAGES, underscoreKey)
  ) {
    return CAPTURE_REASON_MESSAGES[underscoreKey];
  }

  const hyphenKey = lower.replace(/_/g, '-');
  if (
    Object.prototype.hasOwnProperty.call(CAPTURE_REASON_MESSAGES, hyphenKey)
  ) {
    return CAPTURE_REASON_MESSAGES[hyphenKey];
  }

  if (!HAS_CJK_RE.test(trimmed) && RAW_CODE_RE.test(trimmed)) {
    return fallback;
  }
  if (TECH_TERM_RE.test(trimmed)) {
    return fallback;
  }

  return trimmed;
}

/**
 * 按原图真实宽高比计算弹窗内完整展示尺寸（配合 resizeMode="contain" 保证不裁切、不变形）。
 */
export function computePreviewFrameSize(
  windowWidth: number,
  windowHeight: number,
  naturalSize: { width: number; height: number } | null,
  options?: { maxWidthOverride?: number; maxHeightOverride?: number },
): PreviewFrameSize {
  const safeW =
    Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 390;
  const safeH =
    Number.isFinite(windowHeight) && windowHeight > 0 ? windowHeight : 844;
  const cardW = Math.min(Math.max(240, safeW - 32), 360);
  // 卡片水平内边距 15*2 + 衬垫水平内边距 6*2 + 框线
  const maxW =
    options?.maxWidthOverride && options.maxWidthOverride > 0
      ? Math.max(140, options.maxWidthOverride)
      : Math.max(180, cardW - 48);
  const maxH =
    options?.maxHeightOverride && options.maxHeightOverride > 0
      ? Math.max(120, options.maxHeightOverride)
      : Math.max(160, Math.min(390, Math.floor(safeH * 0.45)));

  if (
    !naturalSize ||
    !Number.isFinite(naturalSize.width) ||
    !Number.isFinite(naturalSize.height) ||
    naturalSize.width <= 0 ||
    naturalSize.height <= 0
  ) {
    return {
      width: maxW,
      height: Math.min(maxH, Math.round(maxW * 0.92)),
    };
  }

  const ratio = naturalSize.width / naturalSize.height;
  let width = maxW;
  let height = Math.round(width / ratio);

  if (height > maxH) {
    height = maxH;
    width = Math.round(height * ratio);
  }

  const minW = Math.min(maxW, 88);
  if (width < minW) {
    width = minW;
  }

  return { width, height };
}

/**
 * 体素街景拍照成片预览弹窗
 * - 完整等比展示与命中校验同一张无 HUD 真实成片（竖图/横图均不裁切、不变形）
 * - 将全部内部原因码映射为自然简短中文与操作建议，避免技术字段透传
 * - 支持将真实成片写入手记；仅命中目标核验 POI 时方可确认打卡
 * - 延续暖纸面小游戏画风，无彩条、无通栏
 */
export function VoxelCaptureModal({
  visible,
  photoUri,
  matchedSpot,
  missReason,
  submitting = false,
  onClose,
  onRetake,
  onConfirmCheckin,
  onWriteJournal,
}: VoxelCaptureModalProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const insets = React.useContext(SafeAreaInsetsContext);
  const [imageBroken, setImageBroken] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    setImageBroken(false);
    setNaturalSize(null);
  }, [photoUri, visible]);

  if (!visible) {
    return null;
  }

  const trimmedUri = photoUri?.trim() ?? '';
  const hasValidPhoto = Boolean(trimmedUri) && !imageBroken;
  const canConfirmCheckin = hasValidPhoto && matchedSpot !== null && !submitting;
  const canWriteJournal = hasValidPhoto && !submitting;
  const accent = matchedSpot
    ? STAMP_COLOR_MAP[matchedSpot.stampColor]
    : COLORS.paperEdge;

  const safeWinW = Number.isFinite(winWidth) && winWidth > 0 ? winWidth : 390;
  const safeWinH =
    Number.isFinite(winHeight) && winHeight > 0 ? winHeight : 844;
  const isCompactLandscape = safeWinW > safeWinH && safeWinH <= 520;
  // Only the card avoids system bars. The dim layer fills the whole window.
  const side = isCompactLandscape ? 18 : 16;
  const vertical = isCompactLandscape ? 10 : 16;
  const safePadding = {
    paddingLeft: Math.max(side, insets?.left ?? 0),
    paddingRight: Math.max(side, insets?.right ?? 0),
    paddingTop: Math.max(vertical, insets?.top ?? 0),
    paddingBottom: Math.max(vertical, insets?.bottom ?? 0),
  };
  const cardMaxWidth = Math.min(
    isCompactLandscape ? 640 : 360,
    safeWinW - safePadding.paddingLeft - safePadding.paddingRight,
  );
  const cardMaxHeight =
    safeWinH - safePadding.paddingTop - safePadding.paddingBottom;
  const frameSize = computePreviewFrameSize(
    safeWinW,
    safeWinH,
    hasValidPhoto ? naturalSize : null,
    isCompactLandscape
      ? {
          maxWidthOverride: Math.floor((cardMaxWidth - 48) * 0.56),
          maxHeightOverride: Math.max(150, cardMaxHeight - 86),
        }
      : undefined,
  );

  const resolvedMissReason = resolveCaptureReasonText(
    missReason,
    DEFAULT_MISS_REASON,
  );
  const resolvedFailReason = imageBroken
    ? DEFAULT_IMAGE_BROKEN_REASON
    : resolveCaptureReasonText(missReason, DEFAULT_CAPTURE_FAIL_REASON);

  const handleImageLoad = (e: NativeSyntheticEvent<ImageLoadEventData>) => {
    const src = e?.nativeEvent?.source;
    const w = src?.width;
    const h = src?.height;
    if (
      typeof w === 'number' &&
      typeof h === 'number' &&
      Number.isFinite(w) &&
      Number.isFinite(h) &&
      w > 0 &&
      h > 0
    ) {
      setNaturalSize(prev =>
        prev && prev.width === w && prev.height === h
          ? prev
          : { width: w, height: h },
      );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, safePadding]}
        onPress={onClose}>
        <Pressable
          style={[
            styles.card,
            { maxWidth: cardMaxWidth, maxHeight: cardMaxHeight },
          ]}
          onPress={() => {}}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.cardInner,
              isCompactLandscape && styles.cardInnerLandscape,
            ]}>
            <View style={styles.headRow}>
              <Text style={styles.title}>街景成片预览</Text>
              <Pressable
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="关闭拍照预览"
                onPress={onClose}>
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>

            <View
              style={
                isCompactLandscape ? styles.landscapeBody : styles.portraitBody
              }>
              <View
                style={[
                  styles.previewMat,
                  isCompactLandscape && styles.previewMatLandscape,
                ]}>
                {hasValidPhoto ? (
                  <View
                    testID="voxel-capture-frame"
                    style={[
                      styles.previewPrint,
                      { width: frameSize.width, height: frameSize.height },
                    ]}>
                    <Image
                      source={{ uri: trimmedUri }}
                      resizeMode="contain"
                      testID="voxel-capture-image"
                      accessibilityLabel="体素街景真实拍照成片"
                      onLoad={handleImageLoad}
                      onError={() => setImageBroken(true)}
                      style={styles.previewImage}
                    />
                  </View>
                ) : (
                  <View
                    testID="voxel-capture-empty"
                    style={[
                      styles.previewFallback,
                      { minHeight: Math.min(frameSize.height, 210) },
                    ]}>
                    <CameraIcon size={30} color={COLORS.muted} />
                    <Text style={styles.previewFallbackTitle}>
                      {imageBroken ? '照片没能打开' : '这次没拍到画面'}
                    </Text>
                    <Text style={styles.previewFallbackText}>
                      {resolvedFailReason}
                    </Text>
                  </View>
                )}
              </View>

              <View
                style={
                  isCompactLandscape
                    ? styles.landscapeActionCol
                    : styles.portraitActionCol
                }>
                {matchedSpot && hasValidPhoto ? (
                  <View
                    testID="voxel-capture-hit-box"
                    style={[styles.resultBox, { borderColor: accent }]}>
                    <SpotEmblemIcon
                      spotId={matchedSpot.id}
                      motif={matchedSpot.motif}
                      color={matchedSpot.stampColor}
                      size={40}
                      lit
                    />
                    <View style={styles.resultMeta}>
                      <Text
                        style={[styles.resultTitle, { color: COLORS.pine }]}>
                        已命中：{matchedSpot.houseNumber} ·{' '}
                        {matchedSpot.shortLabel}
                      </Text>
                      <Text style={styles.resultDesc} numberOfLines={1}>
                        {matchedSpot.name}
                      </Text>
                      {matchedSpot.id === 'H01-P007' ? (
                        <Text
                          testID="voxel-capture-artistic-note"
                          style={styles.artisticNote}>
                          体素备注：垂花门实位于私宅院内，临街展示为艺术加工示意。
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ) : hasValidPhoto ? (
                  <View testID="voxel-capture-miss-box" style={styles.missBox}>
                    <Text style={styles.missTitle}>未命中可打卡建筑</Text>
                    <Text style={styles.missReason}>{resolvedMissReason}</Text>
                  </View>
                ) : (
                  <View testID="voxel-capture-miss-box" style={styles.missBox}>
                    <Text style={styles.missTitle}>
                      {imageBroken ? '成片预览异常' : '暂时无法完成打卡'}
                    </Text>
                    <Text style={styles.missReason}>
                      请稍候重拍一张，当前漫游进度不会丢失
                    </Text>
                  </View>
                )}

                <GameButton
                  label={submitting ? '打卡保存中…' : '确认打卡'}
                  variant={canConfirmCheckin ? 'vermilion' : 'paper'}
                  compact={isCompactLandscape}
                  disabled={!canConfirmCheckin}
                  accessibilityLabel="确认打卡"
                  onPress={() => {
                    if (canConfirmCheckin && matchedSpot) {
                      onConfirmCheckin(matchedSpot, trimmedUri);
                    }
                  }}
                />

                <View style={styles.secondaryRow}>
                  <GameButton
                    label="写入手记"
                    variant="paper"
                    compact
                    disabled={!canWriteJournal}
                    accessibilityLabel="写入手记"
                    onPress={() => {
                      if (canWriteJournal) {
                        onWriteJournal(trimmedUri, matchedSpot);
                      }
                    }}
                    style={styles.flexBtn}
                  />
                  <GameButton
                    label="重拍"
                    variant={
                      hasValidPhoto
                        ? matchedSpot
                          ? 'paper'
                          : 'gold'
                        : 'vermilion'
                    }
                    compact
                    disabled={submitting}
                    accessibilityLabel="重拍"
                    onPress={onRetake}
                    style={styles.flexBtn}
                  />
                </View>

                <Text style={styles.disclaimer}>{STAMP_DISCLAIMER_TEXT}</Text>
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 22, 17, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.cream,
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    overflow: 'hidden',
    ...SHADOWS.floating,
  },
  cardInner: {
    padding: 15,
    gap: 10,
  },
  cardInnerLandscape: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
  },
  portraitBody: {
    gap: 10,
  },
  landscapeBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  portraitActionCol: {
    gap: 10,
  },
  landscapeActionCol: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  close: {
    fontSize: 23,
    lineHeight: 23,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  previewMat: {
    width: '100%',
    borderRadius: 12,
    backgroundColor: '#EFE7D8',
    borderWidth: 1.2,
    borderColor: COLORS.paperEdge,
    paddingVertical: 8,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewMatLandscape: {
    flex: 1.22,
    width: undefined,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  previewPrint: {
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#FFFDF8',
    borderWidth: 1.5,
    borderColor: '#E6DAC2',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewFallback: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 20,
  },
  previewFallbackTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  previewFallbackText: {
    fontSize: 12,
    lineHeight: 17.5,
    color: COLORS.muted,
    textAlign: 'center',
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EEF6F0',
    borderWidth: 1.3,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  resultMeta: {
    flex: 1,
    gap: 2,
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  resultDesc: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  artisticNote: {
    fontSize: 10.5,
    lineHeight: 14.5,
    color: '#7A5420',
    marginTop: 1,
  },
  missBox: {
    backgroundColor: '#F6F0E4',
    borderWidth: 1.2,
    borderColor: COLORS.paperEdge,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 3,
  },
  missTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  missReason: {
    fontSize: 12,
    lineHeight: 17.5,
    color: COLORS.muted,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
  disclaimer: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
  },
});

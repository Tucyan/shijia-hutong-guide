import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Image,
  LayoutChangeEvent,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import type { AddPoiPhotoResult, PoiPhotoMoveDirection } from '../integration';
import { PHOTO_PRIVACY_TIP } from '../data/hutongPreviewData';
import { COLORS, RADII, SERIF_FONT, SHADOWS } from '../theme/tokens';
import { GameButton } from './GamePrimitives';
import { CameraIcon } from './icons/HutongIcons';
import { SpotPhotoPlaceholder } from './SpotPhotoPlaceholder';
import { SouvenirCard, getSouvenir } from './SouvenirCard';
import type { StampRecord } from '../db/types';

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;
const DOUBLE_TAP_MS = 280;
const DOUBLE_TAP_SCALE = 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(
  touches: ReadonlyArray<{ pageX: number; pageY: number }>,
): number {
  if (touches.length < 2) {
    return 0;
  }
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

interface ZoomablePhotoProps {
  uri: string;
  accessibilityLabel?: string;
  imageTestID?: string;
  stageHeight?: number;
  fillHeight?: boolean;
  backgroundColor?: string;
  borderRadius?: number;
  hintText?: string;
  showExpandAction?: boolean;
  expandLabel?: string;
  expandTestID?: string;
  expandAccessibilityLabel?: string;
  onExpandPress?: () => void;
  onError: () => void;
  onParentScrollEnabledChange?: (enabled: boolean) => void;
}

/**
 * 完整显示不裁切（resizeMode="contain"）+ 自由缩放平移照片组件
 * - 零新增原生依赖，基于 PanResponder + Image transform，兼容 Android 与 Web
 * - 双指捏合无级缩放（1x ~ 4x）、缩放后单指拖拽平移、双击切换 1x / 2x
 * - 独立底部缩放工具条（-/百分比/+/复位），绝不遮挡照片画面
 */
function ZoomablePhoto({
  uri,
  accessibilityLabel,
  imageTestID,
  stageHeight = 260,
  fillHeight = false,
  backgroundColor = '#26201B',
  borderRadius = 12,
  hintText = '双指捏合 / 双击缩放 · 完整显示不裁切',
  showExpandAction = false,
  expandLabel = '查看大图',
  expandTestID,
  expandAccessibilityLabel,
  onExpandPress,
  onError,
  onParentScrollEnabledChange,
}: ZoomablePhotoProps) {
  const [transform, setTransform] = useState({ scale: 1, tx: 0, ty: 0 });
  const scaleRef = useRef(1);
  const txRef = useRef(0);
  const tyRef = useRef(0);
  const sizeRef = useRef({ width: 320, height: stageHeight });

  const gestureModeRef = useRef<'none' | 'pan' | 'pinch'>('none');
  const pinchStartDistRef = useRef(1);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef({ x: 0, y: 0 });
  const panAnchorRef = useRef({ pageX: 0, pageY: 0 });
  const lastTapRef = useRef(0);
  const parentScrollCbRef = useRef(onParentScrollEnabledChange);
  parentScrollCbRef.current = onParentScrollEnabledChange;

  const applyTransform = useCallback((nextScale: number, rawTx: number, rawTy: number) => {
    const s = clamp(Math.round(nextScale * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    const { width, height } = sizeRef.current;
    const maxTx = Math.max(0, ((s - 1) * width) / 2);
    const maxTy = Math.max(0, ((s - 1) * height) / 2);
    const tx = s <= 1.01 ? 0 : clamp(rawTx, -maxTx, maxTx);
    const ty = s <= 1.01 ? 0 : clamp(rawTy, -maxTy, maxTy);
    scaleRef.current = s;
    txRef.current = tx;
    tyRef.current = ty;
    setTransform({ scale: s, tx, ty });
  }, []);

  const resetZoom = useCallback(() => {
    applyTransform(1, 0, 0);
  }, [applyTransform]);

  useEffect(() => {
    resetZoom();
    lastTapRef.current = 0;
  }, [uri, resetZoom]);

  useEffect(() => {
    return () => {
      parentScrollCbRef.current?.(true);
    };
  }, []);

  const handleLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    if (width > 0 && height > 0) {
      sizeRef.current = { width, height };
      if (scaleRef.current > 1) {
        applyTransform(scaleRef.current, txRef.current, tyRef.current);
      }
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: evt => {
          const count = evt.nativeEvent.touches.length;
          return count >= 2 || scaleRef.current > 1.01;
        },
        onStartShouldSetPanResponderCapture: evt =>
          evt.nativeEvent.touches.length >= 2,
        onMoveShouldSetPanResponder: (evt, gestureState) => {
          if (evt.nativeEvent.touches.length >= 2) {
            return true;
          }
          if (scaleRef.current > 1.01) {
            return Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3;
          }
          return false;
        },
        onMoveShouldSetPanResponderCapture: evt =>
          evt.nativeEvent.touches.length >= 2,
        onPanResponderGrant: evt => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            gestureModeRef.current = 'pinch';
            pinchStartDistRef.current = Math.max(getTouchDistance(touches), 1);
            pinchStartScaleRef.current = scaleRef.current;
            parentScrollCbRef.current?.(false);
          } else {
            gestureModeRef.current = scaleRef.current > 1.01 ? 'pan' : 'none';
            panStartRef.current = { x: txRef.current, y: tyRef.current };
            const t = touches[0];
            if (t) {
              panAnchorRef.current = { pageX: t.pageX, pageY: t.pageY };
            }
            if (scaleRef.current > 1.01) {
              parentScrollCbRef.current?.(false);
            }
          }
        },
        onPanResponderMove: evt => {
          const touches = evt.nativeEvent.touches;
          if (touches.length >= 2) {
            const dist = getTouchDistance(touches);
            if (gestureModeRef.current !== 'pinch') {
              gestureModeRef.current = 'pinch';
              pinchStartDistRef.current = Math.max(dist, 1);
              pinchStartScaleRef.current = scaleRef.current;
              parentScrollCbRef.current?.(false);
              return;
            }
            const nextScale =
              pinchStartScaleRef.current *
              (dist / Math.max(pinchStartDistRef.current, 1));
            applyTransform(nextScale, txRef.current, tyRef.current);
            return;
          }

          if (touches.length === 1 && scaleRef.current > 1.01) {
            const t = touches[0];
            if (gestureModeRef.current !== 'pan') {
              gestureModeRef.current = 'pan';
              panStartRef.current = { x: txRef.current, y: tyRef.current };
              panAnchorRef.current = { pageX: t.pageX, pageY: t.pageY };
              parentScrollCbRef.current?.(false);
              return;
            }
            const dx = t.pageX - panAnchorRef.current.pageX;
            const dy = t.pageY - panAnchorRef.current.pageY;
            applyTransform(
              scaleRef.current,
              panStartRef.current.x + dx,
              panStartRef.current.y + dy,
            );
          }
        },
        onPanResponderRelease: (_evt, gestureState) => {
          const wasTap =
            gestureModeRef.current !== 'pinch' &&
            Math.abs(gestureState.dx) < 8 &&
            Math.abs(gestureState.dy) < 8;
          gestureModeRef.current = 'none';
          parentScrollCbRef.current?.(true);

          if (wasTap) {
            const now = Date.now();
            if (now - lastTapRef.current < DOUBLE_TAP_MS) {
              lastTapRef.current = 0;
              if (scaleRef.current > 1.05) {
                applyTransform(1, 0, 0);
              } else {
                applyTransform(DOUBLE_TAP_SCALE, 0, 0);
              }
            } else {
              lastTapRef.current = now;
            }
          }
        },
        onPanResponderTerminate: () => {
          gestureModeRef.current = 'none';
          parentScrollCbRef.current?.(true);
        },
        onPanResponderTerminationRequest: () =>
          gestureModeRef.current === 'none',
      }),
    [applyTransform],
  );

  const handleToggleDoubleTapFallback = () => {
    const now = Date.now();
    if (now - lastTapRef.current < DOUBLE_TAP_MS) {
      lastTapRef.current = 0;
      if (scaleRef.current > 1.05) {
        applyTransform(1, 0, 0);
      } else {
        applyTransform(DOUBLE_TAP_SCALE, 0, 0);
      }
    } else {
      lastTapRef.current = now;
    }
  };

  const percent = Math.round(transform.scale * 100);
  const canZoomOut = transform.scale > MIN_ZOOM + 0.01;
  const canZoomIn = transform.scale < MAX_ZOOM - 0.01;
  const isModified =
    transform.scale > 1.01 ||
    Math.abs(transform.tx) > 0.5 ||
    Math.abs(transform.ty) > 0.5;

  return (
    <View style={[styles.zoomRoot, fillHeight && styles.zoomRootFill]}>
      <View
        onLayout={handleLayout}
        {...panResponder.panHandlers}
        style={[
          styles.zoomStage,
          fillHeight ? styles.zoomStageFill : { height: stageHeight },
          { backgroundColor, borderRadius },
        ]}
      >
        <Pressable
          accessible={false}
          onPress={handleToggleDoubleTapFallback}
          style={styles.zoomImageHit}
        >
          <Image
            source={{ uri }}
            resizeMode="contain"
            accessibilityLabel={accessibilityLabel}
            testID={imageTestID}
            onError={onError}
            style={[
              styles.zoomImage,
              {
                transform: [
                  { translateX: transform.tx },
                  { translateY: transform.ty },
                  { scale: transform.scale },
                ],
              },
            ]}
          />
        </Pressable>
      </View>

      {/* 独立缩放工具条：置于图片下方，绝不遮挡照片画面 */}
      <View style={[styles.zoomToolbar, fillHeight && styles.zoomToolbarDark]}>
        <View style={styles.zoomControls}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="缩小照片"
            disabled={!canZoomOut}
            onPress={() =>
              applyTransform(
                transform.scale - ZOOM_STEP,
                txRef.current,
                tyRef.current,
              )
            }
            style={({ pressed }) => [
              styles.zoomBtn,
              fillHeight && styles.zoomBtnDark,
              !canZoomOut && styles.zoomBtnDisabled,
              pressed && canZoomOut && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.zoomBtnText,
                fillHeight && styles.zoomBtnTextDark,
              ]}
            >
              −
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`当前缩放比例 ${percent}%，点击复位`}
            onPress={resetZoom}
            style={[styles.zoomPctPill, fillHeight && styles.zoomPctPillDark]}
          >
            <Text
              style={[
                styles.zoomPctText,
                fillHeight && styles.zoomPctTextDark,
              ]}
            >
              {percent}%
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="放大照片"
            disabled={!canZoomIn}
            onPress={() =>
              applyTransform(
                transform.scale + ZOOM_STEP,
                txRef.current,
                tyRef.current,
              )
            }
            style={({ pressed }) => [
              styles.zoomBtn,
              fillHeight && styles.zoomBtnDark,
              !canZoomIn && styles.zoomBtnDisabled,
              pressed && canZoomIn && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.zoomBtnText,
                fillHeight && styles.zoomBtnTextDark,
              ]}
            >
              ＋
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="复位照片缩放"
            disabled={!isModified}
            onPress={resetZoom}
            style={({ pressed }) => [
              styles.zoomResetBtn,
              fillHeight && styles.zoomResetBtnDark,
              !isModified && styles.zoomBtnDisabled,
              pressed && isModified && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.zoomResetText,
                fillHeight && styles.zoomResetTextDark,
              ]}
            >
              复位
            </Text>
          </Pressable>
        </View>

        {showExpandAction && onExpandPress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={expandAccessibilityLabel ?? expandLabel}
            testID={expandTestID}
            onPress={onExpandPress}
            style={({ pressed }) => [
              styles.expandBtn,
              pressed && styles.pressed,
            ]}
          >
            <Text style={styles.expandBtnText}>{expandLabel}</Text>
          </Pressable>
        ) : null}
      </View>

      {hintText ? (
        <Text
          style={[styles.zoomHint, fillHeight && styles.zoomHintDark]}
          numberOfLines={1}
        >
          {hintText}
        </Text>
      ) : null}
    </View>
  );
}

interface SpotCoverThumbnailProps {
  coverUri: string | null;
  photoCount: number;
  placeholderColor: string;
  spotTitle: string;
  height?: number;
  borderRadius?: number;
  testID?: string;
  onPress?: () => void;
}

/**
 * 图鉴列表封面组件（保留导出以免破坏其他引用/测试）：
 * - 无照片时回退渲染现有无字纯色占位 SpotPhotoPlaceholder
 * - 有照片时显示用户相册首张（封面）真实图片，多张时右上角显示张数角标
 */
export function SpotCoverThumbnail({
  coverUri,
  photoCount,
  placeholderColor,
  spotTitle,
  height = 40,
  borderRadius = 8,
  testID,
  onPress,
}: SpotCoverThumbnailProps) {
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    setLoadFailed(false);
  }, [coverUri]);

  if (!coverUri) {
    return (
      <SpotPhotoPlaceholder
        color={placeholderColor}
        spotTitle={spotTitle}
        height={height}
        borderRadius={borderRadius}
        testID={testID}
      />
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`查看${spotTitle}封面照片`}
      onPress={onPress}
      testID={testID ? `${testID}-cover` : undefined}
      style={({ pressed }) => [
        styles.coverWrap,
        { height, borderRadius },
        pressed && styles.pressed,
      ]}
    >
      {loadFailed ? (
        <View style={styles.coverErrorBox}>
          <Text style={styles.coverErrorText}>照片读取失败</Text>
        </View>
      ) : (
        <Image
          source={{ uri: coverUri }}
          resizeMode="cover"
          accessibilityLabel={`${spotTitle}封面图`}
          onError={() => setLoadFailed(true)}
          style={[
            styles.coverImage,
            { borderRadius: Math.max(0, borderRadius - 1) },
          ]}
        />
      )}
      {photoCount > 1 ? (
        <View style={styles.coverCountBadge}>
          <Text style={styles.coverCountText}>{photoCount}张</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export type PhotoMode = 'browse' | 'manage' | 'add' | 'delete';

interface SpotPhotoManagerProps {
  mode: PhotoMode;
  setMode: (mode: PhotoMode) => void;
  spotId: string;
  spotTitle: string;
  placeholderColor: string;
  photos: string[];
  isStamped: boolean;
  latestStamp?: StampRecord;
  requireVoxelPhoto?: boolean;
  /** 可选：横屏矮屏紧凑模式（降低占位/主图高度以适配 411dp 高分栏详情） */
  compactLandscape?: boolean;
  onAddPhoto: (source: 'camera' | 'album') => Promise<AddPoiPhotoResult>;
  onDeletePhoto: (photoUri: string) => Promise<void>;
  onMovePhoto: (
    index: number,
    direction: PoiPhotoMoveDirection,
  ) => Promise<void>;
  /** 可选：缩放/拖拽图片时通知外层 ScrollView 暂时停用滚动 */
  onParentScrollEnabledChange?: (enabled: boolean) => void;
}

/**
 * 图鉴地点多照片管理区（纸面小游戏风，禁侧边彩条）：
 * - 浏览模式主图完整显示不裁切（resizeMode="contain"），支持双指捏合 / 双击 / 工具条自由缩放与拖拽平移
 * - 未打卡亦可自由添加、排序、设封面、删除
 * - 第一张始终为封面；删光后恢复原有无字纯色占位 SpotPhotoPlaceholder
 * - 点击缩略图或「查看大图」可打开全屏无裁切缩放查看器并左右切换
 * - 删除必须经过二次确认，移除最后一张时取消打卡，不影响收藏/手记和原照片文件
 */
export function SpotPhotoManager({
  mode,
  setMode,
  spotId,
  spotTitle,
  placeholderColor,
  photos,
  isStamped,
  latestStamp,
  requireVoxelPhoto = false,
  compactLandscape = false,
  onAddPhoto,
  onDeletePhoto,
  onMovePhoto,
  onParentScrollEnabledChange,
}: SpotPhotoManagerProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const isLandscape =
    compactLandscape || (winWidth > winHeight && winHeight <= 520);
  const safeInsets = useContext(SafeAreaInsetsContext) ?? {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  };

  const [busy, setBusy] = useState<
    'album' | 'camera' | 'delete' | 'move' | null
  >(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [activeBrowseIndex, setActiveBrowseIndex] = useState(0);
  const index = Math.max(0, photos.indexOf(selected ?? ''));
  const current = photos[index];
  const managing = mode === 'manage' || mode === 'delete';
  const removing = mode === 'delete';
  const lastStamp = photos.length === 1 && isStamped;

  const safeBrowseIndex =
    photos.length > 0 ? Math.min(activeBrowseIndex, photos.length - 1) : 0;
  const activeBrowseUri = photos[safeBrowseIndex] ?? null;

  const change = (next: PhotoMode) => {
    if (busy) return;
    setError('');
    setMode(next);
  };
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [failedUris, setFailedUris] = useState<Record<string, true>>({});

  useEffect(() => {
    setError('');
    setSelected(null);
    setActiveBrowseIndex(0);
    setViewerIndex(null);
    setPreviewUri(null);
    setFailedUris({});
  }, [spotId]);

  useEffect(() => {
    if (photos.length === 0) {
      setActiveBrowseIndex(0);
    } else if (activeBrowseIndex >= photos.length) {
      setActiveBrowseIndex(photos.length - 1);
    }
  }, [photos.length, activeBrowseIndex]);

  useEffect(() => {
    if (viewerIndex === null) {
      return;
    }
    if (photos.length === 0) {
      setViewerIndex(null);
    } else if (viewerIndex >= photos.length) {
      setViewerIndex(photos.length - 1);
    }
  }, [photos.length, viewerIndex]);

  const run = async (
    action: NonNullable<typeof busy>,
    work: () => Promise<void>,
  ) => {
    if (busy) return;
    setBusy(action);
    setError('');
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setBusy(null);
    }
  };

  const add = (source: 'camera' | 'album') =>
    run(source, async () => {
      const result = await onAddPhoto(source);
      if (result.status === 'added') setMode('browse');
    });

  const move = (direction: PoiPhotoMoveDirection) =>
    run('move', async () => {
      setSelected(current);
      await onMovePhoto(index, direction);
    });

  const remove = () =>
    run('delete', async () => {
      await onDeletePhoto(current);
      setSelected(null);
      setMode(photos.length === 1 ? 'browse' : 'manage');
    });

  const action = (label: string, press: () => void, danger = false) => (
    <Pressable
      accessibilityRole="button"
      disabled={!!busy}
      onPress={press}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Text style={[styles.actionText, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );

  const activeViewerUri =
    viewerIndex !== null && viewerIndex >= 0 && viewerIndex < photos.length
      ? photos[viewerIndex]
      : null;
  const souvenir =
    activeViewerUri && isStamped && !failedUris[activeViewerUri]
      ? getSouvenir(spotId, latestStamp, activeViewerUri)
      : null;
  const previewing = !!souvenir && previewUri === activeViewerUri;
  const closeViewer = () => {
    setPreviewUri(null);
    if (!previewing) setViewerIndex(null);
  };

  const markFailed = useCallback((uri: string) => {
    setFailedUris(prev => ({ ...prev, [uri]: true }));
  }, []);

  return (
    <View style={styles.section}>
      {mode === 'add' ? (
        <>
          <View style={styles.line}>
            <Text style={styles.meta}>
              {requireVoxelPhoto
                ? '仅添加照片，打卡需回街景验证'
                : isStamped
                ? '添加照片'
                : '添加首张照片即可打卡'}
            </Text>
            {action('取消', () => change('browse'))}
          </View>
          <View style={styles.row}>
            <GameButton
              label={busy === 'album' ? '选取中…' : '从相册选择'}
              variant="paper"
              compact
              disabled={!!busy}
              onPress={() => void add('album')}
              style={styles.flexBtn}
            />
            <GameButton
              label={busy === 'camera' ? '拍摄中…' : '拍照'}
              variant="slate"
              compact
              icon={<CameraIcon size={15} color={COLORS.cream} />}
              disabled={!!busy}
              onPress={() => void add('camera')}
              style={styles.flexBtn}
            />
          </View>
          <Text style={styles.meta}>{PHOTO_PRIVACY_TIP}</Text>
        </>
      ) : (
        <>
          {!photos.length ? (
            <SpotPhotoPlaceholder
              color={placeholderColor}
              spotId={spotId}
              spotTitle={spotTitle}
              height={compactLandscape ? 124 : 136}
              borderRadius={12}
              testID="atlas-modal-placeholder"
            />
          ) : managing ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.strip}
              testID="atlas-photo-strip"
            >
              {photos.map((uri, i) => (
                <Pressable
                  key={uri}
                  testID={`atlas-photo-card-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`选择第${i + 1}张照片`}
                  accessibilityState={{ selected: index === i }}
                  disabled={!!busy}
                  onPress={() => setSelected(uri)}
                  style={[
                    styles.tile,
                    photos.length === 1 && styles.single,
                    index === i && photos.length > 1 && styles.selected,
                  ]}
                >
                  {failedUris[uri] ? (
                    <Text style={styles.tileBrokenText}>图片无法加载</Text>
                  ) : (
                    <Image
                      source={{ uri }}
                      resizeMode="contain"
                      style={styles.photo}
                      onError={() => markFailed(uri)}
                    />
                  )}
                  {i === 0 && photos.length > 1 && (
                    <Text style={styles.badge}>封面</Text>
                  )}
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <View style={styles.browseGallery}>
              {/* 浏览模式主图区：完整无裁切 + 捏合/双击/工具条自由缩放与平移 */}
              {activeBrowseUri && failedUris[activeBrowseUri] ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    photos.length === 1
                      ? '放大查看第1张照片'
                      : `放大查看第${safeBrowseIndex + 1}张照片`
                  }
                  testID={
                    photos.length === 1
                      ? 'atlas-photo-card-0'
                      : 'atlas-expand-photo-btn'
                  }
                  onPress={() => setViewerIndex(safeBrowseIndex)}
                  style={({ pressed }) => [
                    styles.mainBrokenStage,
                    compactLandscape && styles.mainBrokenStageCompact,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.viewerBrokenText}>图片无法加载</Text>
                </Pressable>
              ) : activeBrowseUri ? (
                <ZoomablePhoto
                  uri={activeBrowseUri}
                  accessibilityLabel={`${spotTitle}第${safeBrowseIndex + 1}张照片`}
                  imageTestID="atlas-main-photo"
                  stageHeight={compactLandscape ? 168 : 260}
                  hintText={
                    compactLandscape
                      ? '双指 / 双击缩放 · 完整显示'
                      : undefined
                  }
                  backgroundColor="#26201B"
                  borderRadius={14}
                  showExpandAction
                  expandLabel="查看大图"
                  expandTestID={
                    photos.length === 1 ? 'atlas-photo-card-0' : 'atlas-expand-photo-btn'
                  }
                  expandAccessibilityLabel={
                    photos.length === 1
                      ? '放大查看第1张照片'
                      : `放大查看第${safeBrowseIndex + 1}张照片`
                  }
                  onExpandPress={() => setViewerIndex(safeBrowseIndex)}
                  onError={() => markFailed(activeBrowseUri)}
                  onParentScrollEnabledChange={onParentScrollEnabledChange}
                />
              ) : null}

              {/* 多张照片时的快捷切换与无裁切缩略图条 */}
              {photos.length > 1 ? (
                <>
                  <View style={styles.switchBar}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="切换到上一张主图"
                      disabled={safeBrowseIndex <= 0}
                      onPress={() =>
                        setActiveBrowseIndex(i => Math.max(0, i - 1))
                      }
                      style={({ pressed }) => [
                        styles.switchChip,
                        safeBrowseIndex <= 0 && styles.zoomBtnDisabled,
                        pressed && safeBrowseIndex > 0 && styles.pressed,
                      ]}
                    >
                      <Text style={styles.switchChipText}>‹ 上一张</Text>
                    </Pressable>

                    <View style={styles.switchCenter}>
                      <Text style={styles.switchCounter}>
                        {safeBrowseIndex + 1} / {photos.length}
                      </Text>
                      {safeBrowseIndex === 0 ? (
                        <View style={styles.inlineCoverTag}>
                          <Text style={styles.inlineCoverTagText}>封面</Text>
                        </View>
                      ) : null}
                    </View>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="切换到下一张主图"
                      disabled={safeBrowseIndex >= photos.length - 1}
                      onPress={() =>
                        setActiveBrowseIndex(i =>
                          Math.min(photos.length - 1, i + 1),
                        )
                      }
                      style={({ pressed }) => [
                        styles.switchChip,
                        safeBrowseIndex >= photos.length - 1 &&
                          styles.zoomBtnDisabled,
                        pressed &&
                          safeBrowseIndex < photos.length - 1 &&
                          styles.pressed,
                      ]}
                    >
                      <Text style={styles.switchChipText}>下一张 ›</Text>
                    </Pressable>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.strip}
                    testID="atlas-photo-strip"
                  >
                    {photos.map((uri, i) => (
                      <Pressable
                        key={uri}
                        testID={`atlas-photo-card-${i}`}
                        accessibilityRole="button"
                        accessibilityLabel={`放大查看第${i + 1}张照片`}
                        disabled={!!busy}
                        onPress={() => {
                          setActiveBrowseIndex(i);
                          setViewerIndex(i);
                        }}
                        style={({ pressed }) => [
                          styles.thumbTile,
                          safeBrowseIndex === i && styles.thumbTileActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        {failedUris[uri] ? (
                          <Text style={styles.tileBrokenText}>加载失败</Text>
                        ) : (
                          <Image
                            source={{ uri }}
                            resizeMode="contain"
                            style={styles.photo}
                            onError={() => markFailed(uri)}
                          />
                        )}
                        {i === 0 ? (
                          <Text style={styles.thumbBadge}>封面</Text>
                        ) : null}
                      </Pressable>
                    ))}
                  </ScrollView>
                </>
              ) : null}
            </View>
          )}

          {managing ? (
            <View style={styles.line}>
              {index > 0 && action('左移', () => void move('left'))}
              {index < photos.length - 1 &&
                action('右移', () => void move('right'))}
              {index > 0 && action('设为封面', () => void move('cover'))}
              {action('移除', () => change('delete'), true)}
              {action('完成', () => change('browse'))}
            </View>
          ) : (
            <View style={styles.line}>
              <Text style={styles.meta}>
                {photos.length
                  ? `${photos.length} 张照片`
                  : requireVoxelPhoto
                  ? '地点相册'
                  : '添加首张照片即可打卡'}
              </Text>
              <View style={styles.lineRight}>
                {!!photos.length &&
                  action('管理', () => {
                    setSelected(photos[0]);
                    change('manage');
                  })}
                {action('＋ 添加照片', () => change('add'))}
              </View>
            </View>
          )}
        </>
      )}
      {!!error && !removing && <Text style={styles.danger}>{error}</Text>}

      {removing && (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          navigationBarTranslucent
          supportedOrientations={['portrait', 'landscape']}
          onRequestClose={() => change('manage')}
        >
          <View
            style={[
              styles.scrim,
              {
                paddingTop: Math.max(safeInsets.top, 12),
                paddingBottom: Math.max(safeInsets.bottom, 12),
                paddingLeft: Math.max(safeInsets.left, 24),
                paddingRight: Math.max(safeInsets.right, 24),
              },
              Platform.OS === 'web' && webBlur,
            ]}
          >
            <View
              accessibilityViewIsModal
              style={[styles.dialog, isLandscape && styles.dialogCompact]}
              testID="atlas-photo-delete-confirm"
            >
              <Text style={styles.question}>
                {lastStamp ? '移除最后一张照片？' : '移除这张照片？'}
              </Text>
              <Text style={styles.body}>
                {lastStamp
                  ? '移除后将取消此处打卡，原照片和手记仍会保留。'
                  : index === 0 && photos.length > 1
                  ? '下一张照片将成为封面，原照片仍会保留。'
                  : '仅从此地点移除，原照片仍会保留。'}
              </Text>
              {!!error && <Text style={styles.danger}>{error}</Text>}
              <View style={styles.row}>
                <GameButton
                  label="取消"
                  variant="paper"
                  disabled={!!busy}
                  onPress={() => change('manage')}
                  style={styles.flexBtn}
                />
                <GameButton
                  label={busy ? '移除中…' : '确认移除'}
                  variant="vermilion"
                  disabled={!!busy}
                  onPress={() => void remove()}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* 全屏大图预览灯箱（无裁切 + 捏合/双击/工具条自由缩放与拖拽平移） */}
      <Modal
        visible={activeViewerUri !== null}
        transparent={false}
        animationType="fade"
        statusBarTranslucent={Platform.OS === 'android'}
        navigationBarTranslucent
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={closeViewer}
      >
        {previewing && souvenir ? (
          <View
            style={[
              styles.souvenirScreen,
              {
                paddingTop: Math.max(safeInsets.top, isLandscape ? 8 : 16),
                paddingBottom: Math.max(safeInsets.bottom, isLandscape ? 8 : 16),
                paddingLeft: Math.max(safeInsets.left, 16),
                paddingRight: Math.max(safeInsets.right, 16),
              },
            ]}
          >
            <ScrollView
              style={styles.souvenirScroll}
              contentContainerStyle={styles.souvenirScrollContent}
            >
              <SouvenirCard
                key={souvenir.uri}
                {...souvenir}
                onBack={closeViewer}
              />
            </ScrollView>
          </View>
        ) : (
          <View
            style={[
              styles.viewerScreen,
              isLandscape && styles.viewerScreenCompact,
              {
                paddingTop: Math.max(safeInsets.top, isLandscape ? 6 : 12),
                paddingBottom: Math.max(safeInsets.bottom, isLandscape ? 8 : 14),
                paddingLeft: Math.max(safeInsets.left, 14),
                paddingRight: Math.max(safeInsets.right, 14),
              },
            ]}
          >
            <View style={styles.viewerHeader}>
              <View style={styles.viewerTitleWrap}>
                <Text style={styles.viewerTitle} numberOfLines={1}>
                  {spotTitle}
                </Text>
                <View style={styles.viewerMetaRow}>
                  <Text style={styles.viewerCounter}>
                    {(viewerIndex ?? 0) + 1} / {photos.length}
                  </Text>
                  {viewerIndex === 0 && photos.length > 1 ? (
                    <View style={styles.viewerCoverBadge}>
                      <Text style={styles.viewerCoverBadgeText}>封面</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="关闭大图预览"
                hitSlop={10}
                onPress={() => setViewerIndex(null)}
                style={({ pressed }) => [
                  styles.viewerCloseBtn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.viewerClose}>×</Text>
              </Pressable>
            </View>

            <View style={styles.viewerStageWrap}>
              {activeViewerUri ? (
                failedUris[activeViewerUri] ? (
                  <View style={styles.viewerBrokenStage}>
                    <Text style={styles.viewerBrokenText}>
                      图片暂无法加载，可在相册中移除后重新添加
                    </Text>
                  </View>
                ) : (
                  <ZoomablePhoto
                    uri={activeViewerUri}
                    accessibilityLabel={`${spotTitle}大图预览`}
                    imageTestID="atlas-viewer-image"
                    fillHeight
                    backgroundColor="#1A1613"
                    borderRadius={12}
                    hintText="双指捏合无级缩放 · 双击切换 1x / 2x · 放大后单指拖拽"
                    onError={() => markFailed(activeViewerUri)}
                  />
                )
              ) : null}
            </View>

            {(photos.length > 1 || souvenir) && (
              <View
                style={[
                  styles.viewerFooter,
                  isLandscape && styles.viewerFooterCompact,
                ]}
              >
                {photos.length > 1 && (
                  <View
                    style={[
                      styles.viewerControls,
                      isLandscape && styles.viewerControlsCompact,
                    ]}
                  >
                    <GameButton
                      label="上一张"
                      variant="paper"
                      compact
                      disabled={viewerIndex === null || viewerIndex <= 0}
                      onPress={() =>
                        setViewerIndex(i => (i !== null && i > 0 ? i - 1 : i))
                      }
                      style={styles.flexBtn}
                    />
                    <GameButton
                      label="下一张"
                      variant="paper"
                      compact
                      disabled={
                        viewerIndex === null || viewerIndex >= photos.length - 1
                      }
                      onPress={() =>
                        setViewerIndex(i =>
                          i !== null && i < photos.length - 1 ? i + 1 : i,
                        )
                      }
                      style={styles.flexBtn}
                    />
                  </View>
                )}
                {souvenir && (
                  <GameButton
                    label="制作纪念照"
                    compact
                    testID="atlas-souvenir"
                    onPress={() => setPreviewUri(souvenir.uri)}
                    style={isLandscape ? styles.viewerSouvenirCompact : undefined}
                  />
                )}
              </View>
            )}
          </View>
        )}
      </Modal>
    </View>
  );
}

const webBlur = {
  backdropFilter: 'blur(7px)',
  WebkitBackdropFilter: 'blur(7px)',
} as import('react-native').ViewStyle;

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.84,
  },
  coverWrap: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: 'rgba(51, 40, 32, 0.16)',
    borderBottomWidth: 2.5,
    borderBottomColor: 'rgba(51, 40, 32, 0.24)',
    backgroundColor: COLORS.paperWarm,
    overflow: 'hidden',
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverCountBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: 'rgba(36, 44, 44, 0.72)',
  },
  coverCountText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.cream,
  },
  coverErrorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFE6D5',
  },
  coverErrorText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  section: { gap: 8 },
  browseGallery: { gap: 8 },
  zoomRoot: {
    width: '100%',
    gap: 6,
  },
  zoomRootFill: {
    flex: 1,
    gap: 8,
  },
  zoomStage: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(51, 40, 32, 0.18)',
  },
  zoomStageFill: {
    flex: 1,
    borderWidth: 0,
  },
  zoomImageHit: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomImage: {
    width: '100%',
    height: '100%',
  },
  zoomToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  zoomToolbarDark: {
    justifyContent: 'center',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  zoomBtn: {
    width: 32,
    height: 30,
    borderRadius: 8,
    backgroundColor: COLORS.paperWarm,
    borderWidth: 1.2,
    borderColor: COLORS.woodLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnDark: {
    backgroundColor: 'rgba(255, 249, 238, 0.14)',
    borderColor: 'rgba(255, 249, 238, 0.28)',
  },
  zoomBtnDisabled: {
    opacity: 0.4,
  },
  zoomBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    lineHeight: 18,
  },
  zoomBtnTextDark: {
    color: COLORS.cream,
  },
  zoomPctPill: {
    minWidth: 50,
    height: 30,
    paddingHorizontal: 8,
    borderRadius: 8,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.paperEdge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomPctPillDark: {
    backgroundColor: 'rgba(255, 249, 238, 0.1)',
    borderColor: 'rgba(255, 249, 238, 0.2)',
  },
  zoomPctText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },
  zoomPctTextDark: {
    color: COLORS.cream,
  },
  zoomResetBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: COLORS.parchment,
    borderWidth: 1,
    borderColor: COLORS.woodLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomResetBtnDark: {
    backgroundColor: 'rgba(255, 249, 238, 0.14)',
    borderColor: 'rgba(255, 249, 238, 0.26)',
  },
  zoomResetText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  zoomResetTextDark: {
    color: COLORS.cream,
  },
  expandBtn: {
    height: 30,
    paddingHorizontal: 11,
    borderRadius: 8,
    backgroundColor: COLORS.slateRoof,
    borderWidth: 1,
    borderColor: COLORS.slateDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.cream,
  },
  zoomHint: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
  },
  zoomHintDark: {
    color: 'rgba(235, 226, 209, 0.72)',
  },
  mainBrokenStage: {
    width: '100%',
    height: 200,
    borderRadius: 14,
    backgroundColor: '#26201B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  mainBrokenStageCompact: {
    height: 140,
  },
  switchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  switchChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.paperWarm,
    borderWidth: 1,
    borderColor: COLORS.woodLight,
  },
  switchChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brick,
  },
  switchCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  switchCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  inlineCoverTag: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: COLORS.slateRoof,
  },
  inlineCoverTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.cream,
  },
  strip: { flexGrow: 1, gap: 8, paddingVertical: 2 },
  tile: {
    width: 128,
    height: 104,
    overflow: 'hidden',
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#26201B',
    borderWidth: 1.5,
    borderColor: 'rgba(51, 40, 32, 0.16)',
  },
  thumbTile: {
    width: 82,
    height: 68,
    overflow: 'hidden',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#26201B',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbTileActive: {
    borderColor: COLORS.vermilion,
  },
  tileBrokenText: {
    fontSize: 10.5,
    color: '#E7DEC9',
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  single: { flex: 1, height: 152 },
  selected: { borderWidth: 3, borderColor: COLORS.ochre },
  photo: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: 5,
    left: 5,
    color: COLORS.cream,
    backgroundColor: COLORS.slateRoof,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    fontSize: 10,
    fontWeight: '700',
  },
  thumbBadge: {
    position: 'absolute',
    top: 3,
    left: 3,
    color: COLORS.cream,
    backgroundColor: 'rgba(59, 91, 91, 0.88)',
    paddingHorizontal: 4.5,
    paddingVertical: 1,
    borderRadius: 5,
    fontSize: 9,
    fontWeight: '700',
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  lineRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  action: { minHeight: 36, paddingHorizontal: 8, justifyContent: 'center' },
  actionText: { fontSize: 13, color: COLORS.slateRoof, fontWeight: '700' },
  danger: { color: COLORS.vermilionDeep },
  meta: { fontSize: 12, lineHeight: 18, color: COLORS.muted, flexShrink: 1 },
  row: { flexDirection: 'row', gap: 10, marginVertical: 4 },
  flexBtn: { flex: 1 },
  scrim: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30,25,18,0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 310,
    padding: 20,
    gap: 12,
    borderRadius: 20,
    backgroundColor: COLORS.cream,
    ...SHADOWS.floating,
  },
  dialogCompact: {
    maxWidth: 380,
    padding: 16,
    gap: 10,
  },
  question: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  body: { fontSize: 14, lineHeight: 22, color: COLORS.inkSoft },
  souvenirScreen: {
    flex: 1,
    backgroundColor: 'rgba(28, 24, 20, 0.92)',
    paddingHorizontal: 16,
  },
  souvenirScroll: {
    flex: 1,
  },
  souvenirScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  viewerScreen: {
    flex: 1,
    backgroundColor: '#1A1613',
    paddingHorizontal: 14,
    gap: 10,
  },
  viewerScreenCompact: {
    gap: 6,
  },
  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingBottom: 4,
  },
  viewerTitleWrap: {
    flex: 1,
    gap: 2,
  },
  viewerTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.cream,
    fontFamily: SERIF_FONT,
  },
  viewerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewerCounter: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(235, 226, 209, 0.8)',
  },
  viewerCoverBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: COLORS.vermilion,
  },
  viewerCoverBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  viewerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 249, 238, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewerClose: {
    fontSize: 24,
    lineHeight: 26,
    color: COLORS.cream,
  },
  viewerStageWrap: {
    flex: 1,
  },
  viewerBrokenStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  viewerBrokenText: {
    color: '#E7DEC9',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  viewerFooter: {
    gap: 8,
    paddingTop: 4,
  },
  viewerFooterCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 2,
  },
  viewerControls: {
    flexDirection: 'row',
    gap: 10,
  },
  viewerControlsCompact: {
    flex: 1,
  },
  viewerSouvenirCompact: {
    minWidth: 140,
  },
});

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useOptionalAppData } from '../components/GamePrimitives';
import { HutongCompass } from '../components/HutongCompass';
import { HutongVectorMap } from '../components/HutongVectorMap';
import {
  HutongMiniMap,
  MapJoystick,
  MapZoomControls,
} from '../components/MapControls';
import {
  BeijingJiyiSeal,
  EnterRoamButtonGraphic,
  ShoujiColorIcon,
  TujianColorIcon,
} from '../components/icons/FormalHomeAssets';
import { SpeakerIcon } from '../components/icons/HutongIcons';
import { getMapPlacementForSpot } from '../components/icons/MapArtwork';
import {
  DISPLAY_SPOTS,
  HOME_SPOTS,
  MAP_WORLD,
  isDisplaySpot,
  type HutongSpot,
} from '../data/hutongPreviewData';
import { COLORS } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const HALL_Y = HOME_SPOTS.find(spot => spot.motif === 'church')!.mapNode!.y;
const MIN_ZOOM_FLOOR = 0.76;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.3;
/** 摇杆行走速率与视角左右自由平移速率（世界坐标单位/秒） */
const WALK_SPEED = 240;
const SIDE_PAN_SPEED = 320;
const PAN_MARGIN_X = 160;
const PAN_MARGIN_Y = 130;
export const LANE_TOP_BOUND = MAP_WORLD.eastY + 8;
export const LANE_BOTTOM_BOUND = MAP_WORLD.westY + 10;
export const DEFAULT_PLAYER_Y = 1740;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

/** 按首页角色实际纵向活动范围换算漫游归一化进度：0 = 西口，1 = 东口（不吸附最近点） */
export function playerYToRoamProgress(y: number): number {
  const span = LANE_BOTTOM_BOUND - LANE_TOP_BOUND;
  if (span <= 0 || !Number.isFinite(y)) {
    return 0;
  }
  return clamp((LANE_BOTTOM_BOUND - y) / span, 0, 1);
}

/** 将归一化漫游进度（0 西口 ~ 1 东口）还原为首页角色世界纵向坐标 */
export function roamProgressToPlayerY(progress: number): number {
  if (!Number.isFinite(progress)) {
    return DEFAULT_PLAYER_Y;
  }
  const p = clamp(progress, 0, 1);
  return LANE_BOTTOM_BOUND - p * (LANE_BOTTOM_BOUND - LANE_TOP_BOUND);
}

export interface HomeCameraState {
  x: number;
  y: number;
  scale: number;
}

export interface HomeRoamSnapshot {
  playerY: number;
  camera: HomeCameraState;
  selectedSpotId: string | null;
}

function isValidCameraState(
  cam: HomeCameraState | null | undefined,
): cam is HomeCameraState {
  return Boolean(
    cam &&
      Number.isFinite(cam.x) &&
      Number.isFinite(cam.y) &&
      Number.isFinite(cam.scale) &&
      cam.scale > 0,
  );
}

function clampCamera(
  camX: number,
  camY: number,
  scale: number,
  viewW: number,
  viewH: number,
) {
  const visW = viewW / scale;
  const visH = viewH / scale;
  return {
    x: clamp(camX, -PAN_MARGIN_X, Math.max(0, MAP_WORLD.width - visW) + PAN_MARGIN_X),
    y: clamp(camY, -PAN_MARGIN_Y, Math.max(0, MAP_WORLD.height - visH) + PAN_MARGIN_Y),
    visW,
    visH,
  };
}

interface RectBox {
  l: number;
  t: number;
  r: number;
  b: number;
}

function overlapArea(a: RectBox, b: RectBox): number {
  const ox = Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l));
  const oy = Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  return ox * oy;
}

/**
 * 计算就近且无遮挡的院落弹窗位置（随地图拖动/缩放实时跟随）
 * 依次评估「上方 / 下方 / 右侧 / 左侧」四个候选位，避开 HUD 区域与被点选院落本体
 */
function computeSmartPopupPlacement(
  anchorX: number,
  anchorY: number,
  viewW: number,
  viewH: number,
  cardW: number,
  cardH: number,
  topPad: number,
  bottomPad: number,
  targetHalfW: number,
  targetHalfH: number,
) {
  const safeL = 14;
  const safeR = viewW - 14;
  const safeT = topPad + 72;
  const safeB = viewH - bottomPad - 84;
  const gap = 16;

  // 实际 HUD 避让矩形（左上 图鉴/手记 + 独立罗盘 · 右上 北京记忆/小地图）
  const leftHudBottom = topPad + 216;
  const rightMiniLeft = viewW - 58;
  const rightMiniBottom = topPad + 266;

  const obstacles: RectBox[] = [
    { l: 0, t: 0, r: 92, b: leftHudBottom },
    { l: 0, t: viewH - bottomPad - 232, r: 140, b: viewH },
    { l: rightMiniLeft, t: 0, r: viewW, b: rightMiniBottom },
    { l: viewW - 56, t: viewH - bottomPad - 242, r: viewW, b: viewH - bottomPad - 94 },
    {
      l: anchorX - targetHalfW,
      t: anchorY - targetHalfH,
      r: anchorX + targetHalfW,
      b: anchorY + targetHalfH,
    },
  ];

  const candidates: Array<{
    left: number;
    top: number;
    side: 'top' | 'bottom' | 'left' | 'right';
  }> = [
    // 四向就近候选
    { left: anchorX - cardW / 2, top: anchorY - targetHalfH - gap - cardH, side: 'top' },
    { left: anchorX - cardW / 2, top: anchorY + targetHalfH + gap, side: 'bottom' },
    { left: anchorX + targetHalfW + gap, top: anchorY - cardH / 2, side: 'right' },
    { left: anchorX - targetHalfW - gap - cardW, top: anchorY - cardH / 2, side: 'left' },
    // 贴小地图左侧与下方安全候选（解决右上角院落贴边重叠）
    { left: rightMiniLeft - 8 - cardW, top: Math.max(safeT, anchorY - cardH / 2), side: 'left' },
    { left: Math.min(safeR - cardW, anchorX - cardW / 2), top: rightMiniBottom + 8, side: 'bottom' },
    // 贴左上图标右侧安全候选
    { left: 96, top: Math.max(safeT, anchorY - cardH / 2), side: 'right' },
  ];

  let best: {
    left: number;
    top: number;
    score: number;
    side: 'top' | 'bottom' | 'left' | 'right';
  } = { left: safeL, top: safeT, score: Number.POSITIVE_INFINITY, side: 'top' };

  for (const c of candidates) {
    const left = clamp(c.left, safeL, Math.max(safeL, safeR - cardW));
    const top = clamp(c.top, safeT, Math.max(safeT, safeB - cardH));
    const box: RectBox = { l: left, t: top, r: left + cardW, b: top + cardH };

    let penalty = 0;
    for (const obs of obstacles) {
      penalty += overlapArea(box, obs) * 1000;
    }
    const cx = left + cardW / 2;
    const cy = top + cardH / 2;
    const dist = Math.hypot(cx - anchorX, cy - anchorY);
    const score = penalty + dist;
    if (score < best.score) {
      best = { left, top, score, side: c.side };
    }
  }

  return best;
}

export interface FormalHomeScreenProps {
  stampedIds: string[];
  focusedSpotId?: string | null;
  /** 从漫游、图鉴或手记返回时恢复角色纵向位置、地图视野与选中院落 */
  initialPlayerY?: number;
  initialCamera?: HomeCameraState | null;
  initialSelectedSpotId?: string | null;
  /** 可选：供父层（如从故事弹层跳图鉴）实时抓取首页当前地图快照 */
  snapshotGetterRef?: React.MutableRefObject<(() => HomeRoamSnapshot) | null>;
  onFocusHandled?: () => void;
  onOpenAtlas: (snapshot?: HomeRoamSnapshot, initialSpotId?: string | null) => void;
  onOpenJournal: (snapshot?: HomeRoamSnapshot) => void;
  onOpenRoam: (
    spotId: string | null,
    startProgress: number,
    snapshot: HomeRoamSnapshot,
  ) => void;
  onOpenOverview: () => void;
  onOpenSearch: () => void;
  onOpenStory: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
  /** 当前正在播放离线语音讲解的点位 ID */
  playingAudioSpotId?: string | null;
  /** 点击首页院落弹层「播放讲解 / 停止讲解」回调 */
  onToggleGuideAudio?: (spot: HutongSpot) => void;
}

export function FormalHomeScreen({
  stampedIds,
  focusedSpotId,
  initialPlayerY,
  initialCamera,
  initialSelectedSpotId,
  snapshotGetterRef,
  onFocusHandled,
  onOpenAtlas,
  onOpenJournal,
  onOpenRoam,
  onOpenOverview,
  onOpenSearch,
  onOpenStory,
  onRequestCheckin,
  playingAudioSpotId = null,
  onToggleGuideAudio,
}: FormalHomeScreenProps) {
  const insets = useSafeAreaInsets();
  const appData = useOptionalAppData();
  const [viewport, setViewport] = useState({ width: 390, height: 820 });
  const [player, setPlayer] = useState<{ x: number; y: number }>(() => ({
    x: MAP_WORLD.laneX,
    y:
      typeof initialPlayerY === 'number' && Number.isFinite(initialPlayerY)
        ? clamp(initialPlayerY, LANE_TOP_BOUND, LANE_BOTTOM_BOUND)
        : DEFAULT_PLAYER_Y,
  }));
  const [camera, setCamera] = useState<HomeCameraState>(() =>
    isValidCameraState(initialCamera)
      ? { x: initialCamera.x, y: initialCamera.y, scale: initialCamera.scale }
      : { x: 40, y: 980, scale: 0.85 },
  );
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(() =>
    initialSelectedSpotId && isDisplaySpot(initialSelectedSpotId)
      ? initialSelectedSpotId
      : null,
  );
  const [popupHeight, setPopupHeight] = useState(156);
  const hasInitialCameraRef = useRef(isValidCameraState(initialCamera));

  const velRef = useRef({ vx: 0, vy: 0 });
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const playerRef = useRef(player);
  playerRef.current = player;
  const cameraRef = useRef(camera);
  const selectedSpotIdRef = useRef<string | null>(selectedSpotId);

  const commitCamera = useCallback(
    (updater: (prev: HomeCameraState) => HomeCameraState) => {
      const prev = cameraRef.current;
      const next = updater(prev);
      if (
        next === prev ||
        (next.x === prev.x && next.y === prev.y && next.scale === prev.scale)
      ) {
        return;
      }
      cameraRef.current = next;
      setCamera(next);
    },
    [],
  );

  const commitSelectedSpotId = useCallback((nextId: string | null) => {
    if (selectedSpotIdRef.current === nextId) {
      return;
    }
    selectedSpotIdRef.current = nextId;
    setSelectedSpotId(nextId);
  }, []);

  const captureSnapshot = useCallback((): HomeRoamSnapshot => {
    const currentCam = cameraRef.current;
    return {
      playerY: playerRef.current.y,
      camera: {
        x: currentCam.x,
        y: currentCam.y,
        scale: currentCam.scale,
      },
      selectedSpotId: selectedSpotIdRef.current,
    };
  }, []);

  useEffect(() => {
    if (!snapshotGetterRef) {
      return;
    }
    snapshotGetterRef.current = captureSnapshot;
    return () => {
      if (snapshotGetterRef.current === captureSnapshot) {
        snapshotGetterRef.current = null;
      }
    };
  }, [captureSnapshot, snapshotGetterRef]);

  const minZoom = useMemo(
    () => Math.max(MIN_ZOOM_FLOOR, viewport.width / MAP_WORLD.width),
    [viewport.width],
  );
  const minZoomRef = useRef(minZoom);
  minZoomRef.current = minZoom;

  const { visW, visH } = useMemo(() => {
    const c = clampCamera(
      camera.x,
      camera.y,
      camera.scale,
      viewport.width,
      viewport.height,
    );
    return { visW: c.visW, visH: c.visH };
  }, [camera, viewport]);

  const displaySpots = useMemo(() => {
    const source =
      appData?.spots && appData.spots.length > 0
        ? appData.spots
        : DISPLAY_SPOTS;
    return source.filter(s => isDisplaySpot(s.id));
  }, [appData?.spots]);

  const displayIdSet = useMemo(
    () => new Set(displaySpots.map(s => s.id)),
    [displaySpots],
  );

  const totalDisplayCount = displaySpots.length;

  const displayStampedIds = useMemo(
    () => Array.from(new Set(stampedIds.filter(id => displayIdSet.has(id)))),
    [stampedIds, displayIdSet],
  );

  const selectedSpot: HutongSpot | null = useMemo(
    () => displaySpots.find(s => s.id === selectedSpotId) ?? null,
    [displaySpots, selectedSpotId],
  );

  const handleSelectSpot = useCallback(
    (spotId: string) => {
      if (displayIdSet.has(spotId)) {
        commitSelectedSpotId(spotId);
      }
    },
    [displayIdSet, commitSelectedSpotId],
  );

  const progressRatio =
    totalDisplayCount > 0
      ? Math.min(1, displayStampedIds.length / totalDisplayCount)
      : 0;

  const stopLoop = useCallback(() => {
    if (rafRef.current != null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    lastTsRef.current = null;
  }, []);

  const stepLoop = useCallback(
    (ts: number) => {
      const { vx, vy } = velRef.current;
      if (Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02) {
        stopLoop();
        return;
      }
      const dt =
        lastTsRef.current == null
          ? 0.016
          : Math.min(0.05, (ts - lastTsRef.current) / 1000);
      lastTsRef.current = ts;

      const prevPlayer = playerRef.current;
      // 沿街自由前后移动：旅行者 X 固定在道路正中，允许向东（vy < 0）和向西（vy > 0）移动并限制在起止范围内
      const nextY = clamp(
        prevPlayer.y + vy * WALK_SPEED * dt,
        LANE_TOP_BOUND,
        LANE_BOTTOM_BOUND,
      );
      const yMoved = nextY !== prevPlayer.y;
      if (yMoved) {
        playerRef.current = { x: MAP_WORLD.laneX, y: nextY };
        setPlayer({ x: MAP_WORLD.laneX, y: nextY });
      }
      // 视角支持左右自由平移（放宽限位），上下跟随旅行者
      if (yMoved || Math.abs(vx) >= 0.02) {
        commitCamera(prevCam => {
          const { width, height } = viewportRef.current;
          const curVisH = height / prevCam.scale;
          const targetCamX =
            prevCam.x + vx * (SIDE_PAN_SPEED / prevCam.scale) * dt;
          const targetCamY = yMoved ? nextY - curVisH / 2 : prevCam.y;
          const clamped = clampCamera(
            targetCamX,
            targetCamY,
            prevCam.scale,
            width,
            height,
          );
          if (clamped.x === prevCam.x && clamped.y === prevCam.y) {
            return prevCam;
          }
          return { x: clamped.x, y: clamped.y, scale: prevCam.scale };
        });
      }
      rafRef.current = requestAnimationFrame(stepLoop);
    },
    [commitCamera, stopLoop],
  );

  const handleJoystickMove = useCallback(
    (vx: number, vy: number) => {
      velRef.current = { vx, vy };
      if (Math.abs(vx) < 0.02 && Math.abs(vy) < 0.02) {
        stopLoop();
        return;
      }
      if (rafRef.current == null) {
        lastTsRef.current = null;
        rafRef.current = requestAnimationFrame(stepLoop);
      }
    },
    [stepLoop, stopLoop],
  );

  useEffect(() => stopLoop, [stopLoop]);

  const applyZoomAt = useCallback(
    (rawNextScale: number, anchorX: number, anchorY: number) => {
      commitCamera(prev => {
        const nextScale = clamp(rawNextScale, minZoomRef.current, MAX_ZOOM);
        if (Math.abs(nextScale - prev.scale) < 0.001) {
          return prev;
        }
        const { width, height } = viewportRef.current;
        const worldAnchorX = prev.x + anchorX / prev.scale;
        const worldAnchorY = prev.y + anchorY / prev.scale;
        const clamped = clampCamera(
          worldAnchorX - anchorX / nextScale,
          worldAnchorY - anchorY / nextScale,
          nextScale,
          width,
          height,
        );
        return { x: clamped.x, y: clamped.y, scale: nextScale };
      });
    },
    [commitCamera],
  );

  const applyZoom = useCallback(
    (delta: number) => {
      const { width, height } = viewportRef.current;
      applyZoomAt(cameraRef.current.scale + delta, width / 2, height / 2);
    },
    [applyZoomAt],
  );

  const handlePanBy = useCallback(
    (dxWorld: number, dyWorld: number) => {
      commitCamera(prev => {
        const { width, height } = viewportRef.current;
        const clamped = clampCamera(
          prev.x + dxWorld,
          prev.y + dyWorld,
          prev.scale,
          width,
          height,
        );
        if (clamped.x === prev.x && clamped.y === prev.y) {
          return prev;
        }
        return { x: clamped.x, y: clamped.y, scale: prev.scale };
      });
    },
    [commitCamera],
  );

  const handleRecenter = useCallback(() => {
    const p = playerRef.current;
    commitCamera(prev => {
      const { width, height } = viewportRef.current;
      const curVisW = width / prev.scale;
      const curVisH = height / prev.scale;
      const clamped = clampCamera(
        p.x - curVisW / 2,
        p.y - curVisH / 2,
        prev.scale,
        width,
        height,
      );
      return { x: clamped.x, y: clamped.y, scale: prev.scale };
    });
  }, [commitCamera]);

  const handleMiniMapJump = useCallback(
    (worldX: number, worldY: number) => {
      commitCamera(prev => {
        const { width, height } = viewportRef.current;
        const curVisW = width / prev.scale;
        const curVisH = height / prev.scale;
        const clamped = clampCamera(
          worldX - curVisW / 2,
          worldY - curVisH / 2,
          prev.scale,
          width,
          height,
        );
        return { x: clamped.x, y: clamped.y, scale: prev.scale };
      });
    },
    [commitCamera],
  );

  const didFrameMap = useRef(false);
  const handleRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      // 从横屏 3D 漫游退回竖屏首页时，Android 旋转动画完成前可能先收到一次宽>高的瞬时横屏 layout；
      // 若此时按 width / MAP_WORLD.width (如 923/540≈1.7x) 钳制 camera，会导致退出后缩放卡在 1.7x 且 camera.x=0 丢失角色。
      if (Platform.OS !== 'web' && width > height) {
        return;
      }
      const firstLayout = !didFrameMap.current;
      didFrameMap.current = true;
      viewportRef.current = { width, height };
      setViewport({ width, height });
      commitCamera(prev => {
        const nextMin = Math.max(MIN_ZOOM_FLOOR, width / MAP_WORLD.width);
        const shouldUseDefaultFraming =
          firstLayout && !hasInitialCameraRef.current;
        const initial = width < 385 || height < 720 ? 0.76 : 0.85;
        const s = clamp(
          shouldUseDefaultFraming ? initial : prev.scale,
          nextMin,
          MAX_ZOOM,
        );
        // Frame the hall below the floating title and keep 59 school well above the left joystick (do not move joystick).
        const currentPlayerY = playerRef.current.y;
        const playerScreenY = Math.min(
          Math.max(height * 0.54, topPad + 98 + (currentPlayerY - HALL_Y) * s),
          height - bottomPad - 228,
        );
        const clamped = clampCamera(
          shouldUseDefaultFraming ? MAP_WORLD.laneX - width / (2 * s) : prev.x,
          shouldUseDefaultFraming ? currentPlayerY - playerScreenY / s : prev.y,
          s,
          width,
          height,
        );
        return { x: clamped.x, y: clamped.y, scale: s };
      });
    }
  };

  useEffect(() => {
    if (!focusedSpotId) {
      return;
    }
    const target = displaySpots.find(s => s.id === focusedSpotId);
    if (target) {
      const placement = getMapPlacementForSpot(target);
      if (placement) {
        commitSelectedSpotId(target.id);
        handleMiniMapJump(placement.node.x, placement.node.y);
      } else {
        onOpenStory(target);
      }
    }
    onFocusHandled?.();
  }, [
    commitSelectedSpotId,
    displaySpots,
    focusedSpotId,
    handleMiniMapJump,
    onFocusHandled,
    onOpenStory,
  ]);

  const compact = viewport.width < 385 || viewport.height < 720;
  const topPad = Math.max(insets.top, 12);
  const bottomPad = Math.max(insets.bottom, 34);

  const popupCardW = Math.min(258, Math.max(208, viewport.width - 36));
  const selectedPlacement = useMemo(
    () => (selectedSpot ? getMapPlacementForSpot(selectedSpot) : null),
    [selectedSpot],
  );
  const popupPos = useMemo(() => {
    if (!selectedSpot) {
      return null;
    }
    const plot = selectedPlacement?.node;
    const anchorX = plot
      ? (plot.x - camera.x) * camera.scale
      : viewport.width / 2;
    const anchorY = plot
      ? (plot.y - camera.y) * camera.scale
      : viewport.height / 2;
    return computeSmartPopupPlacement(
      anchorX,
      anchorY,
      viewport.width,
      viewport.height,
      popupCardW,
      popupHeight,
      topPad,
      bottomPad,
      ((plot?.width ?? 104) / 2) * camera.scale,
      ((plot?.height ?? 88) / 2) * camera.scale,
    );
  }, [
    selectedSpot,
    selectedPlacement,
    camera.x,
    camera.y,
    camera.scale,
    viewport.width,
    viewport.height,
    popupCardW,
    popupHeight,
    topPad,
    bottomPad,
  ]);

  return (
    <View style={styles.root} onLayout={handleRootLayout}>
      {/* 全屏细长比例 2.5D 建筑矢量地图（支持单指拖动、双指缩放、摇杆与小地图漫游） */}
      <HutongVectorMap
        selectedSpotId={selectedSpotId}
        stampedIds={displayStampedIds}
        onSelectSpot={handleSelectSpot}
        playerX={player.x}
        playerY={player.y}
        scale={camera.scale}
        camX={camera.x}
        camY={camera.y}
        onPanBy={handlePanBy}
        onZoomAt={applyZoomAt}
      />

      {/* Keep the map continuous beneath the controls and pass gestures through. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="homeTop" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.98} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id="homeBottom" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0} />
              <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0.98} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height={topPad + 70} fill="url(#homeTop)" />
          <Rect y={viewport.height - bottomPad - 76} width="100%" height={bottomPad + 76} fill="url(#homeBottom)" />
        </Svg>
      </View>
      <View
        pointerEvents="box-none"
        style={[styles.topHud, { paddingTop: topPad + 8, paddingHorizontal: compact ? 7 : 12 }]}>
        <View pointerEvents="box-none" style={styles.leftColumn}>
          <View style={[styles.floating, styles.leftStack, compact && styles.narrowStack]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`打开胡同图鉴，当前进度 ${displayStampedIds.length}/${totalDisplayCount}`}
              hitSlop={6}
              onPress={() => onOpenAtlas(captureSnapshot())}
              style={({ pressed }) => [
                styles.hudPlainBtn,
                pressed && styles.hudPlainBtnPressed,
              ]}>
              <TujianColorIcon size={compact ? 30 : 38} />
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.round(progressRatio * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.hudProgressNum}>
                {displayStampedIds.length}/{totalDisplayCount}
              </Text>
              <Text style={styles.hudPlainLabel}>图鉴</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="打开漫游手记"
              hitSlop={6}
              onPress={() => onOpenJournal(captureSnapshot())}
              style={({ pressed }) => [
                styles.hudPlainBtn,
                pressed && styles.hudPlainBtnPressed,
              ]}>
              <ShoujiColorIcon size={compact ? 30 : 36} />
              <Text style={styles.hudPlainLabel}>手记</Text>
            </Pressable>
          </View>
          <View pointerEvents="none" style={[styles.floating, styles.compass]}>
            <HutongCompass size={compact ? 38 : 40} />
          </View>
        </View>

        <View style={[styles.floating, styles.titleWrap]}>
          <Text style={[styles.title, compact && styles.smallTitle]}>史家胡同</Text>
          <View style={styles.quickPillRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="查看胡同概览"
              hitSlop={4}
              onPress={onOpenOverview}
              style={[styles.quickPillBtn, compact && styles.smallPill]}>
              <Text style={styles.quickPillText}>概览</Text>
            </Pressable>
            <View style={styles.quickPillSep} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="搜索院落"
              hitSlop={4}
              onPress={onOpenSearch}
              style={[styles.quickPillBtn, compact && styles.smallPill]}>
              <Text style={styles.quickPillText}>搜索</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.rightStack}>
          <BeijingJiyiSeal size={compact ? 38 : 44} variant="zhuwen" />
          <HutongMiniMap
            height={Math.round(clamp(viewport.height * 0.5 - 270, 86, 132))}
            camX={camera.x}
            camY={camera.y}
            visW={visW}
            visH={visH}
            playerX={player.x}
            playerY={player.y}
            selectedSpotId={selectedSpotId}
            onJumpTo={handleMiniMapJump}
          />
        </View>
      </View>

      {/* 底部左右两组控制栏整体上移（与居中「进入漫游 >」错落舒展，右侧定位/缩放与左侧摇杆同一水平中线） */}
      <View
        pointerEvents="box-none"
        style={[styles.leftControlGroup, { bottom: bottomPad + 112 }]}>
        <MapJoystick onMove={handleJoystickMove} size={compact ? 96 : 112} />
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.rightControlGroup,
          {
            bottom: bottomPad + 112 + ((compact ? 96 : 112) - 152) / 2,
            height: 152,
          },
        ]}>
        {!selectedSpot ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="回到当前位置"
            onPress={handleRecenter}
            style={({ pressed }) => [
              styles.recenterBtn,
              pressed && styles.recenterBtnPressed,
            ]}>
            <View style={styles.recenterOuter}>
              <View style={styles.recenterInner} />
            </View>
          </Pressable>
        ) : null}
        <MapZoomControls
          scale={camera.scale}
          minZoom={minZoom}
          maxZoom={MAX_ZOOM}
          onZoomIn={() => applyZoom(ZOOM_STEP)}
          onZoomOut={() => applyZoom(-ZOOM_STEP)}
        />
      </View>

      {/* 底部居中主按钮：进入漫游（按当前地图角色纵向位置直入体素 3D 世界） */}
      <View
        pointerEvents="box-none"
        style={[styles.roamCtaAnchor, { bottom: bottomPad + 4 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="进入漫游"
          onPress={() => {
            const snapshot = captureSnapshot();
            onOpenRoam(
              snapshot.selectedSpotId,
              playerYToRoamProgress(snapshot.playerY),
              snapshot,
            );
          }}>
          {({ pressed }) => (
            <EnterRoamButtonGraphic width={compact ? 152 : 182} pressed={pressed} />
          )}
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="link"
        onPress={() => Linking.openURL('https://www.openstreetmap.org/copyright')}
        style={[styles.credit, { bottom: bottomPad - 21 }]}>
        <Text style={styles.creditText}>位置示意 · 非等比例　© OpenStreetMap contributors</Text>
      </Pressable>

      {/* 点选院落后的三段式悬浮卡片（就近弹出、自动避让 HUD 与院落本体） */}
      {selectedSpot && popupPos ? (
        <View
          onLayout={e => {
            const h = e.nativeEvent.layout.height;
            if (h > 40 && Math.abs(h - popupHeight) > 4) {
              setPopupHeight(h);
            }
          }}
          style={[
            styles.popupAnchor,
            {
              width: popupCardW,
              left: popupPos.left,
              top: popupPos.top,
            },
          ]}>
          <View style={styles.popupCard}>
            <View style={styles.popupHeaderRow}>
              <Text style={styles.popupTitle} numberOfLines={2}>
                {selectedSpot.name.replace(/\s/g, '').includes(selectedSpot.houseNumber)
                  ? selectedSpot.name
                  : `${selectedSpot.houseNumber} · ${selectedSpot.name}`}
              </Text>
              <Pressable
                hitSlop={10}
                onPress={() => commitSelectedSpotId(null)}
                accessibilityLabel="收起卡片">
                <Text style={styles.popupClose}>×</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.popupIntroRow}
              onPress={() => onOpenStory(selectedSpot)}>
              <View style={styles.popupIntroTextWrap}>
                <Text style={styles.popupIntroLabel}>介绍</Text>
                <Text style={styles.popupIntroBody} numberOfLines={1}>
                  {selectedSpot.tagline}
                </Text>
              </View>
              <Text style={styles.popupChevron}>›</Text>
            </Pressable>

            <View style={styles.popupActionRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  playingAudioSpotId === selectedSpot.id
                    ? `停止${selectedSpot.houseNumber}讲解`
                    : `播放${selectedSpot.houseNumber}讲解`
                }
                testID="home-popup-audio-btn"
                onPress={() => onToggleGuideAudio?.(selectedSpot)}
                style={({ pressed }) => [
                  styles.audioActionBtn,
                  playingAudioSpotId === selectedSpot.id &&
                    styles.audioActionPlaying,
                  pressed && styles.stampActionPressed,
                ]}>
                <SpeakerIcon
                  size={15}
                  color={
                    playingAudioSpotId === selectedSpot.id
                      ? COLORS.cream
                      : COLORS.slateRoof
                  }
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.audioActionText,
                    playingAudioSpotId === selectedSpot.id &&
                      styles.audioActionPlayingText,
                  ]}>
                  {playingAudioSpotId === selectedSpot.id
                    ? '停止讲解'
                    : '播放讲解'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  displayStampedIds.includes(selectedSpot.id)
                    ? `查看${selectedSpot.houseNumber}图鉴`
                    : `打卡${selectedSpot.houseNumber}`
                }
                onPress={() => {
                  if (displayStampedIds.includes(selectedSpot.id)) {
                    onOpenAtlas(captureSnapshot(), selectedSpot.id);
                    return;
                  }
                  onRequestCheckin(selectedSpot);
                }}
                style={({ pressed }) => [
                  styles.stampActionBtn,
                  displayStampedIds.includes(selectedSpot.id) &&
                    styles.stampActionDone,
                  pressed && styles.stampActionPressed,
                ]}>
                <Text numberOfLines={1} style={styles.stampActionText}>
                  {displayStampedIds.includes(selectedSpot.id)
                    ? '查看图鉴'
                    : '打卡'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.mapGround,
    overflow: 'hidden',
  },
  topHud: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  floating: {
    backgroundColor: 'rgba(255, 252, 245, 0.96)',
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: '#E8DEC8',
    borderBottomWidth: 3,
    borderBottomColor: '#D2C3A7',
    shadowColor: '#173B30',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    shadowOpacity: 0.16,
    elevation: 6,
  },
  leftColumn: {
    alignItems: 'center',
    gap: 10,
  },
  leftStack: {
    width: 52,
    paddingVertical: 8,
    gap: 10,
    alignItems: 'center',
  },
  narrowStack: { width: 44 },
  leftControlGroup: {
    position: 'absolute',
    left: 20,
    zIndex: 10,
  },
  compass: { borderRadius: 22, padding: 2 },
  rightControlGroup: {
    position: 'absolute',
    right: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    zIndex: 10,
  },
  credit: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  creditText: { fontSize: 10, color: COLORS.muted },
  roamCtaAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  recenterBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor: '#C7D1CA',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CFD8CF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 10,
  },
  recenterBtnPressed: {
    transform: [{ scale: 0.94 }],
  },
  recenterOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#39736A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recenterInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#39736A',
  },
  hudPlainBtn: {
    width: '100%',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  hudPlainBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.8,
  },
  hudPlainLabel: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    paddingHorizontal: 4,
    marginTop: 2,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.walnut,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 255, 255, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  progressTrack: {
    width: 34,
    height: 4.5,
    borderRadius: 99,
    marginTop: 2,
    backgroundColor: '#E3D8BF',
    borderWidth: 0.6,
    borderColor: '#CBBFA5',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: COLORS.gold,
  },
  hudProgressNum: {
    fontSize: 8.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
    marginTop: 1,
    letterSpacing: 0.2,
  },
  titleWrap: {
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 5,
  },
  smallTitle: { fontSize: 18, paddingHorizontal: 4, letterSpacing: 2 },
  title: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 2,
    overflow: 'hidden',
    fontFamily: SERIF_FONT,
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.walnut,
    letterSpacing: 3,
    textShadowColor: 'rgba(255, 255, 255, 0.92)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  quickPillRow: {
    marginTop: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 14,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  smallPill: { paddingHorizontal: 3 },
  quickPillBtn: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  quickPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  quickPillSep: {
    width: 1,
    height: 11,
    backgroundColor: '#D6CCB9',
  },
  routePopRow: {
    marginTop: 5,
    flexDirection: 'row',
    gap: 4,
  },
  routePopChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  routePopChipActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  routePopText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  routePopTextActive: {
    color: COLORS.cream,
  },
  rightStack: {
    width: 46,
    alignItems: 'flex-end',
    gap: 10,
    paddingTop: 2,
  },
  popupAnchor: {
    position: 'absolute',
    zIndex: 12,
  },
  popupCard: {
    backgroundColor: 'rgba(255, 251, 242, 0.98)',
    borderRadius: 18,
    padding: 13,
    borderWidth: 1.6,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.wood,
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 6,
  },
  popupHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  popupTitle: {
    flex: 1,
    fontFamily: SERIF_FONT,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: COLORS.walnut,
  },
  popupClose: {
    fontSize: 20,
    lineHeight: 22,
    color: COLORS.muted,
    paddingLeft: 8,
  },
  popupIntroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    gap: 8,
  },
  popupIntroTextWrap: {
    flex: 1,
  },
  popupIntroLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.muted,
    marginBottom: 2,
  },
  popupIntroBody: {
    fontSize: 13,
    color: COLORS.walnut,
  },
  popupChevron: {
    fontSize: 22,
    color: COLORS.muted,
  },
  popupActionRow: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  audioActionBtn: {
    flex: 1.05,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#FAF9F6',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderBottomWidth: 3,
    borderBottomColor: '#DCD2C1',
  },
  audioActionPlaying: {
    backgroundColor: '#2F6F5E',
    borderColor: '#25584A',
    borderBottomColor: '#1E463B',
  },
  audioActionText: {
    color: COLORS.slateRoof,
    fontSize: 13,
    fontWeight: '700',
  },
  audioActionPlayingText: {
    color: COLORS.cream,
  },
  stampActionBtn: {
    flex: 1,
    backgroundColor: COLORS.vermilion,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  stampActionDone: {
    backgroundColor: COLORS.pine,
    borderBottomColor: '#1E3A2E',
  },
  stampActionPressed: {
    transform: [{ translateY: 1.5 }],
    borderBottomWidth: 1.5,
  },
  stampActionText: {
    color: COLORS.cream,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
  },
  toastWrap: {
    position: 'absolute',
    alignSelf: 'center',
    backgroundColor: 'rgba(36, 60, 60, 0.92)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    zIndex: 20,
  },
  toastText: {
    color: COLORS.cream,
    fontSize: 12.5,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.48)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 22,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#E2D6BE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 10,
  },
  tujianCard: {
    maxHeight: '78%',
  },
  storyRibbon: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.vermilion,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  storyRibbonText: {
    color: COLORS.cream,
    fontSize: 14.5,
    fontWeight: '700',
  },
  simpleTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.walnut,
    marginBottom: 10,
  },
  storyBody: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.walnut,
  },
  storyTipBox: {
    marginTop: 12,
    backgroundColor: '#F3EBDA',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  storyTipText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.brick,
  },
  storyFooter: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageDots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#DCD2BC',
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.vermilion,
  },
  nextBtn: {
    backgroundColor: COLORS.vermilion,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
    alignItems: 'center',
  },
  nextBtnText: {
    color: COLORS.cream,
    fontSize: 12,
    fontWeight: '700',
  },
  modalFullBtn: {
    marginTop: 14,
  },
  disclaimer: {
    marginTop: 12,
    textAlign: 'center',
    fontSize: 10.5,
    color: '#9A9185',
  },
  tujianBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.slateRoof,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  tujianBannerText: {
    gap: 3,
  },
  tujianBannerTitle: {
    fontFamily: SERIF_FONT,
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.cream,
  },
  tujianBannerSub: {
    fontSize: 12.5,
    color: '#E7E0CF',
  },
  tujianScroll: {
    maxHeight: 340,
  },
  stampGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  stampCell: {
    width: '31%',
    backgroundColor: COLORS.paper,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 6,
  },
  stampBadge: {
    width: 46,
    height: 46,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampBadgeLocked: {
    borderStyle: 'dashed',
    borderColor: '#C8BFA9',
    backgroundColor: '#F3EDE0',
  },
  stampWord: {
    fontFamily: SERIF_FONT,
    fontSize: 12,
    fontWeight: '700',
  },
  stampCellLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.walnut,
  },
});

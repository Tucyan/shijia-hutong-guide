import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, {
  Circle,
  Ellipse,
  G,
  Line,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GameButton,
  PaperTextureOverlay,
  QuestProgressBar,
  TactileIconBtn,
  WashiTapeStrip,
  WoodPlaqueHeader,
  useOptionalAppData,
} from '../components/GamePrimitives';
import {
  ShoujiColorIcon,
  TujianColorIcon,
} from '../components/icons/FormalHomeAssets';
import { BackArrowIcon, CameraIcon } from '../components/icons/HutongIcons';
import {
  PaperHintGlyph,
  getMapPlacementForSpot,
} from '../components/icons/MapArtwork';
import { VoxelCaptureModal } from '../components/VoxelCaptureModal';
import { VoxelErrorBoundary } from '../components/VoxelErrorBoundary';
import {
  DISPLAY_SPOTS,
  EAST_PENDING_NOTE,
  MAP_WORLD,
  PHOTO_PRIVACY_TIP,
  VOXEL_DISCLAIMER_TEXT,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import { sortSpotsWestToEast } from '../integration/freeRoam';
import {
  getLandscapePromptSuppressed,
  setLandscapePromptSuppressed,
  setScreenOrientation,
} from '../native/orientation';
import { VoxelView } from '../native/VoxelView';
import type { HutongSpot } from '../types/models';
import {
  COLORS,
  RADII,
  SERIF_FONT,
  SHADOWS,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

type CameraZone = 'west' | 'east' | 'all';

export interface VoxelCaptureResult {
  uri: string;
  poiId: string | null;
  reason?: string;
}

export interface VoxelCaptureTrigger {
  key: number;
  targetSpotId: string | null;
}

type VoxelViewWithProgressProps = React.ComponentProps<typeof VoxelView> & {
  startProgress?: number;
  onProgress?: (progress: number) => void;
  onNearbyChange?: (id: string | null) => void;
  captureRequest?: number;
  onCapture?: (result: VoxelCaptureResult) => void;
};

/** 复用底层组 VoxelView 契约（不改动 native/ 目录） */
const VoxelViewWithProgress =
  VoxelView as React.ComponentType<VoxelViewWithProgressProps>;

export interface StoryOpenOptions {
  fromVoxel?: boolean;
  showAudioPlaceholder?: boolean;
}

const LANE_TOP_BOUND = MAP_WORLD.eastY + 8;
const LANE_BOTTOM_BOUND = MAP_WORLD.westY + 10;

const CAPTURE_MISS_REASON_MAP: Record<string, string> = {
  no_target: '画面未命中已核验建筑，请对准建筑正脸重试',
  facing_away: '当前背对或未面向建筑正脸，请转身对准后再拍',
  too_far: '距离建筑过远，请走近后再拍',
  occluded: '建筑正门被遮挡，请换个角度重试',
  'capture-timeout': '拍照响应超时，请重拍重试',
  'webgl-unavailable': '当前 3D 沙盘暂不可用，请稍后重试',
  'save-failed': '成片保存失败，请重拍重试',
  'capture-failed': '未能生成有效成片，请重拍重试',
  'invalid-image-payload': '成片数据异常，请重拍重试',
};

function formatCaptureMissReason(
  rawReason: string | undefined,
  fallback: string,
): string {
  const trimmed = rawReason?.trim();
  if (!trimmed) {
    return fallback;
  }
  return CAPTURE_MISS_REASON_MAP[trimmed] ?? trimmed;
}

/** 附近地点标题：避免门牌重复（如 45号 + 45号院 → 45号院，11号 + 11号 → 11号） */
function formatVoxelSpotTitle(spot: HutongSpot): string {
  const houseNumber = spot.houseNumber.trim();
  const shortLabel = spot.shortLabel.trim();
  const normalizedHouse = houseNumber.replace(/\s+/g, '');
  const normalizedShort = shortLabel.replace(/\s+/g, '');
  if (!shortLabel) {
    return houseNumber;
  }
  if (!houseNumber) {
    return shortLabel;
  }
  if (normalizedShort.includes(normalizedHouse)) {
    return shortLabel;
  }
  return `${houseNumber} ${shortLabel}`;
}

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(1, value));
}

function progressToWorldY(progress: number): number {
  return (
    LANE_BOTTOM_BOUND -
    clampProgress(progress) * (LANE_BOTTOM_BOUND - LANE_TOP_BOUND)
  );
}

interface RoamScreenProps {
  initialSpotId: string | null;
  /** 进入漫游时的归一化位置（0 西口 ~ 1 东口），来自首页角色当前世界纵向坐标，不吸附最近点 */
  startProgress?: number;
  stampedIds: string[];
  onBack: (finalProgress?: number) => void;
  onOpenStory: (spot: HutongSpot, options?: StoryOpenOptions) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
  onProgress?: (progress: number) => void;
  /** 体素世界内直达图鉴 / 手记（保持 RoamScreen 挂载，返回保留位置） */
  onOpenAtlas?: () => void;
  onOpenJournal?: () => void;
  /** 体素拍照命中后确认打卡（直接写入真实 photoUri 至 SQLite） */
  onConfirmVoxelStamp?: (
    spot: HutongSpot,
    photoUri: string,
  ) => Promise<void> | void;
  /** 体素拍照成片写入手记（命中或未命中均可保存真实成片） */
  onWriteCaptureToJournal?: (photoUri: string, spot: HutongSpot | null) => void;
  /** 统一提示（如播放异常或录音待提供） */
  onNotify?: (msg: string) => void;
  /** 当前正在播放离线语音讲解的点位 ID */
  playingAudioSpotId?: string | null;
  /** 点击附近卡片「播放讲解 / 停止讲解」回调 */
  onToggleGuideAudio?: (spot: HutongSpot) => void;
  /** 外部（如体素内图鉴/详情）触发的一次性拍照验证请求 */
  captureTrigger?: VoxelCaptureTrigger | null;
  onCaptureTriggerConsumed?: () => void;
  /** 体素内打开图鉴/手记/导出等全屏覆盖页时置 true，隐藏悬浮 HUD 避免 Android elevation 反压与误触 */
  overlayOpen?: boolean;
}

/** 等距体素风胡同示意地块（2.5D 降级视图 · 无汽车、黄叶秋景） */
function VoxelDioramaSvg({
  zone,
  selectedId,
  onPick,
}: {
  zone: CameraZone;
  selectedId: string;
  onPick: (id: string) => void;
}) {
  const viewBox =
    zone === 'west'
      ? '0 20 260 220'
      : zone === 'east'
      ? '110 20 260 220'
      : '0 0 380 260';

  const blockColor = (id: string, base: string) =>
    selectedId === id ? '#EFE0BE' : base;

  const pinNodes: {
    id: string;
    label: string;
    x: number;
    y: number;
  }[] = [
    { id: 'H01-P001', label: '59 小学', x: 76, y: 120 },
    { id: 'H01-P003', label: '53 好园', x: 138, y: 88 },
    { id: 'H01-P011', label: '24 博物馆', x: 214, y: 122 },
    { id: 'H01-P013', label: '20 人艺', x: 292, y: 98 },
  ];

  return (
    <Svg width="100%" height={256} viewBox={viewBox}>
      {/* 暖秋日光底面 */}
      <Rect width="380" height="260" fill="#F4ECDC" />
      <Circle cx="74" cy="40" r="64" fill="#FCE6B1" fillOpacity={0.35} />

      {/* 抬升体素底盘 */}
      <Polygon points="28,150 190,62 352,150 190,236" fill="#E3DAC8" stroke="#A79B88" strokeWidth={1.5} />
      <Polygon points="28,150 190,236 190,248 28,162" fill="#9A836B" />
      <Polygon points="352,150 190,236 190,248 352,162" fill="#7D6955" />

      {/* 胡同石板巷道（无汽车） */}
      <Polygon points="56,162 218,74 242,88 80,176" fill="#C9C4BA" />
      <Polygon points="140,180 302,92 326,106 164,194" fill="#D2CCC2" />

      {/* 59 号小学（西段北侧） */}
      <G onPress={() => onPick('H01-P001')}>
        <Polygon points="58,136 96,115 126,132 88,153" fill={blockColor('H01-P001', '#A7BEA8')} stroke="#6D8070" strokeWidth={1} />
        <Polygon points="54,126 94,104 114,116 74,138" fill="#466868" stroke={COLORS.walnut} strokeWidth={1.2} />
        <Polygon points="54,126 74,138 74,148 54,136" fill="#DFD5C4" stroke={COLORS.walnut} strokeWidth={1} />
        <Polygon points="74,138 114,116 114,126 74,148" fill="#CEC3B2" stroke={COLORS.walnut} strokeWidth={1} />
      </G>

      {/* 53 号好园（西段中） */}
      <G onPress={() => onPick('H01-P003')}>
        <Polygon points="108,108 152,84 186,103 142,127" fill={blockColor('H01-P003', '#DCD3C3')} stroke={COLORS.walnut} strokeWidth={1.2} />
        <Polygon points="108,96 152,72 186,91 142,115" fill="#3B5B5B" stroke={COLORS.walnut} strokeWidth={1.2} />
        <Polygon points="142,115 186,91 186,103 142,127" fill="#C4B9A7" stroke={COLORS.walnut} strokeWidth={1} />
        <Polygon points="128,118 139,112 139,122 128,128" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1} />
      </G>

      {/* 24 号史家胡同博物馆（核心居中） */}
      <G onPress={() => onPick('H01-P011')}>
        <Polygon points="164,146 218,116 266,142 212,172" fill={blockColor('H01-P011', '#E7DEC9')} stroke={COLORS.walnut} strokeWidth={1.3} />
        <Polygon points="160,130 218,98 270,126 212,158" fill="#2E4E52" stroke={COLORS.walnut} strokeWidth={1.3} />
        <Polygon points="160,130 212,158 212,172 160,144" fill="#D9CEBB" stroke={COLORS.walnut} strokeWidth={1} />
        <Polygon points="212,158 270,126 270,140 212,172" fill="#C4B8A4" stroke={COLORS.walnut} strokeWidth={1} />
        <Polygon points="196,151 208,158 208,170 196,163" fill={COLORS.vermilion} stroke={COLORS.walnut} strokeWidth={1} />
        <Circle cx="218" cy="134" r="4" fill={COLORS.ginkgoGold} fillOpacity={0.9} />
      </G>

      {/* 20 号人艺大院（东段） */}
      <G onPress={() => onPick('H01-P013')}>
        <Polygon points="248,124 294,98 330,118 284,144" fill={blockColor('H01-P013', '#E0D7C5')} stroke={COLORS.walnut} strokeWidth={1.2} />
        <Polygon points="246,110 294,84 332,106 284,132" fill="#3B5B5B" stroke={COLORS.walnut} strokeWidth={1.2} />
        <Polygon points="284,132 332,106 332,118 284,144" fill="#C5B9A6" stroke={COLORS.walnut} strokeWidth={1} />
        <Polygon points="266,129 278,136 278,144 266,137" fill={COLORS.vermilion} />
      </G>

      {/* 秋景银杏黄冠为主 + 少量绿色 */}
      <G>
        <Circle cx="110" cy="84" r="13" fill="#EBB24A" stroke="#9B6E18" strokeWidth={1} />
        <Circle cx="118" cy="76" r="10" fill="#F4CA6E" />
        <Circle cx="174" cy="168" r="14" fill="#EBB24A" stroke="#9B6E18" strokeWidth={1} />
        <Circle cx="184" cy="160" r="10" fill="#F6CE72" />
        <Circle cx="268" cy="156" r="11" fill="#8EAD87" stroke="#4D6C4A" strokeWidth={1} />
        <Circle cx="308" cy="138" r="11" fill="#E5A63B" stroke="#9B6E18" strokeWidth={1} />
      </G>

      {/* 街边自行车示意（无汽车） */}
      <G stroke={COLORS.walnut} strokeWidth={1.1} fill="none">
        <Circle cx="222" cy="176" r="3" />
        <Circle cx="230" cy="172" r="3" />
        <Line x1="222" y1="176" x2="230" y2="172" />
      </G>

      {/* 落叶点缀 */}
      <Ellipse cx="150" cy="172" rx="3" ry="1.4" fill={COLORS.ginkgoGold} />
      <Ellipse cx="240" cy="160" rx="2.5" ry="1.2" fill={COLORS.ginkgoGold} />
      <Ellipse cx="192" cy="196" rx="3" ry="1.4" fill="#D99E3A" />

      {/* 悬浮地标标签 */}
      {pinNodes.map(node => {
        const active = selectedId === node.id;
        return (
          <G key={node.id} onPress={() => onPick(node.id)}>
            <Rect
              x={node.x - 34}
              y={node.y - 34}
              width={68}
              height={22}
              rx={11}
              fill={active ? COLORS.vermilion : COLORS.cream}
              stroke={active ? COLORS.vermilionDeep : COLORS.wood}
              strokeWidth={1.2}
            />
            <SvgText
              x={node.x}
              y={node.y - 19}
              fontSize={10}
              fontWeight="700"
              fill={active ? COLORS.cream : COLORS.brick}
              textAnchor="middle">
              {node.label}
            </SvgText>
            <Polygon
              points={`${node.x - 4},${node.y - 12} ${node.x + 4},${node.y - 12} ${node.x},${node.y - 6}`}
              fill={active ? COLORS.vermilion : COLORS.cream}
            />
          </G>
        );
      })}
    </Svg>
  );
}

/**
 * 4. 漫游中页（按首页角色当前纵向位置直接进入离线体素 3D 世界 · 西↔东自由前后漫游）
 * - 直接渲染全屏 VoxelView 并传入未吸附的 startProgress（0 西口 ~ 1 东口），不经过 2.5D 选站页
 * - 只有加载/渲染失败时才降级为 2.5D 等距示意视图（保留 PaperHintGlyph 样式）
 * - 浮层保留当前附近/选中院落的「介绍」与「打卡」入口，退出恢复首页角色与地图视野
 * - 不提供推荐路线与路线章；支持西↔东沿街自由前后移动，到达两端停住不越界、不循环；无音频播放按钮；东段资料不全待后续补充
 */
export function RoamScreen({
  initialSpotId,
  startProgress,
  stampedIds,
  onBack,
  onOpenStory,
  onRequestCheckin,
  onProgress,
  onOpenAtlas,
  onOpenJournal,
  onConfirmVoxelStamp,
  onWriteCaptureToJournal,
  onNotify,
  playingAudioSpotId = null,
  onToggleGuideAudio,
  captureTrigger = null,
  onCaptureTriggerConsumed,
  overlayOpen = false,
}: RoamScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const narrow = winWidth < 370;
  const isLandscape = winWidth > winHeight;
  const isShortLandscape = winHeight < 520;
  const appData = useOptionalAppData();

  const orderedSpots = useMemo(() => {
    const source =
      appData?.spots && appData.spots.length > 0
        ? appData.spots
        : DISPLAY_SPOTS;
    return sortSpotsWestToEast(source.filter(s => isDisplaySpot(s.id)));
  }, [appData?.spots]);

  const orderedSpotIds = useMemo(
    () => orderedSpots.map(s => s.id),
    [orderedSpots],
  );

  const displayIdSet = useMemo(
    () => new Set(orderedSpotIds),
    [orderedSpotIds],
  );

  const displayStampedIds = useMemo(
    () =>
      Array.from(new Set(stampedIds.filter(id => displayIdSet.has(id)))),
    [stampedIds, displayIdSet],
  );

  // 固定本次进入体素的原始归一化位置（0 西口 ~ 1 东口），不吸附最近点、不固定西口
  const entryProgressRef = useRef<number>(
    startProgress != null ? clampProgress(startProgress) : 0,
  );
  const entryProgress = entryProgressRef.current;

  const findNearestDisplaySpot = useCallback(
    (progress: number): HutongSpot | undefined => {
      if (orderedSpots.length === 0) {
        return undefined;
      }
      const targetY = progressToWorldY(progress);
      let best = orderedSpots[0];
      let bestDist = Number.POSITIVE_INFINITY;
      for (const spot of orderedSpots) {
        const placement = getMapPlacementForSpot(spot);
        if (!placement) {
          continue;
        }
        const dist = Math.abs(placement.node.y - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          best = spot;
        }
      }
      return best;
    },
    [orderedSpots],
  );

  // 仅用于底部浮层「介绍 / 打卡」的默认目标，绝不覆盖传入 VoxelView 的 startProgress
  const resolvedInitialSpotId = useMemo(() => {
    if (initialSpotId && displayIdSet.has(initialSpotId)) {
      return initialSpotId;
    }
    const nearest = findNearestDisplaySpot(entryProgress);
    return nearest?.id ?? orderedSpotIds[0] ?? 'H01-P001';
  }, [
    displayIdSet,
    entryProgress,
    findNearestDisplaySpot,
    initialSpotId,
    orderedSpotIds,
  ]);

  const [zone, setZone] = useState<CameraZone>('all');
  const [voxelFailed, setVoxelFailed] = useState(false);
  const [voxelFallbackMsg, setVoxelFallbackMsg] = useState<string | null>(null);
  const [showLandscapePrompt, setShowLandscapePrompt] = useState(false);
  const [dontAskLandscape, setDontAskLandscape] = useState(false);
  const landscapePromptCheckedRef = useRef(false);
  const [currentProgress, setCurrentProgress] = useState<number>(entryProgress);
  const currentProgressRef = useRef<number>(entryProgress);
  const [nearbySpotId, setNearbySpotId] = useState<string | null>(null);
  const [tappedSpotId, setTappedSpotId] = useState<string | null>(null);
  const [spotId, setSpotId] = useState<string>(resolvedInitialSpotId);
  const [captureRequest, setCaptureRequest] = useState<number>(0);
  const [captureSubmitting, setCaptureSubmitting] = useState<boolean>(false);
  const [inlineToast, setInlineToast] = useState<string | null>(null);
  const inlineToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const pendingTargetSpotIdRef = useRef<string | null>(null);
  const lastCaptureTargetSpotIdRef = useRef<string | null>(null);
  const consumedTriggerKeyRef = useRef<number | null>(null);
  const [capturePreview, setCapturePreview] = useState<{
    photoUri: string | null;
    matchedSpot: HutongSpot | null;
    missReason: string | null;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (inlineToastTimerRef.current) {
        clearTimeout(inlineToastTimerRef.current);
        inlineToastTimerRef.current = null;
      }
      void setScreenOrientation('portrait');
    };
  }, []);

  // 首次进入体素 3D 竖屏时读取偏好，未勾选「不再提示」则弹出横屏体验提示
  useEffect(() => {
    if (landscapePromptCheckedRef.current || voxelFailed || isLandscape) {
      return;
    }
    landscapePromptCheckedRef.current = true;
    let alive = true;
    void getLandscapePromptSuppressed().then(suppressed => {
      if (alive && !suppressed) {
        setShowLandscapePrompt(true);
      }
    });
    return () => {
      alive = false;
    };
  }, [isLandscape, voxelFailed]);

  const handleToggleOrientation = useCallback(() => {
    void setScreenOrientation(isLandscape ? 'portrait' : 'landscape');
  }, [isLandscape]);

  const handleConfirmLandscape = useCallback(() => {
    if (dontAskLandscape) {
      void setLandscapePromptSuppressed(true);
    }
    setShowLandscapePrompt(false);
    void setScreenOrientation('landscape');
  }, [dontAskLandscape]);

  const handleKeepPortrait = useCallback(() => {
    if (dontAskLandscape) {
      void setLandscapePromptSuppressed(true);
    }
    setShowLandscapePrompt(false);
  }, [dontAskLandscape]);

  const showNotice = useCallback(
    (msg: string) => {
      onNotify?.(msg);
      setInlineToast(msg);
      if (inlineToastTimerRef.current) {
        clearTimeout(inlineToastTimerRef.current);
      }
      inlineToastTimerRef.current = setTimeout(() => {
        setInlineToast(prev => (prev === msg ? null : prev));
      }, 2200);
    },
    [onNotify],
  );

  const handlePlayGuide = useCallback(
    (target: HutongSpot) => {
      if (onToggleGuideAudio) {
        onToggleGuideAudio(target);
        return;
      }
      showNotice('录音待提供');
    },
    [onToggleGuideAudio, showNotice],
  );

  useEffect(() => {
    if (!displayIdSet.has(spotId) && orderedSpotIds.length > 0) {
      setSpotId(orderedSpotIds[0]);
    }
  }, [orderedSpotIds, displayIdSet, spotId]);

  const spotById = useMemo(
    () => new Map<string, HutongSpot>(orderedSpots.map(s => [s.id, s])),
    [orderedSpots],
  );

  const selectedSpot = useMemo(
    () => spotById.get(spotId) ?? orderedSpots[0],
    [orderedSpots, spotById, spotId],
  );

  const nearbySpot = useMemo(
    () => (nearbySpotId ? spotById.get(nearbySpotId) ?? null : null),
    [nearbySpotId, spotById],
  );

  const tappedSpot = useMemo(
    () => (tappedSpotId ? spotById.get(tappedSpotId) ?? null : null),
    [spotById, tappedSpotId],
  );

  /** 体素 HUD 卡片仅在靠近有模型建筑或点选了 verified 建筑时显示，绝不吸附玩家位置 */
  const voxelCardSpot = nearbySpot ?? tappedSpot;
  const voxelCardAccent = voxelCardSpot
    ? STAMP_COLOR_MAP[voxelCardSpot.stampColor]
    : COLORS.vermilion;

  const currentIdx = selectedSpot ? orderedSpotIds.indexOf(selectedSpot.id) : -1;
  const totalStops = orderedSpotIds.length;
  const isAtEastEnd =
    currentProgress >= 0.99 ||
    (totalStops > 0 && currentIdx >= totalStops - 1 && voxelFailed);
  const isStamped = selectedSpot
    ? displayStampedIds.includes(selectedSpot.id)
    : false;
  const accent = selectedSpot
    ? STAMP_COLOR_MAP[selectedSpot.stampColor]
    : COLORS.vermilion;

  // 接收体素 3D 进度回调（两边同步东西位置，支持前后自由移动，不循环、不吸附建筑）
  const handleVoxelProgress = useCallback(
    (nextRaw: number) => {
      if (!Number.isFinite(nextRaw)) {
        return;
      }
      const next = clampProgress(nextRaw);
      if (Math.abs(next - currentProgressRef.current) < 1e-6) {
        return;
      }
      currentProgressRef.current = next;
      setCurrentProgress(next);
      onProgress?.(next);
    },
    [onProgress],
  );

  // 接收底层 onNearbyChange（仅放行 verified 10 点，离开范围传 null）
  const handleVoxelNearbyChange = useCallback(
    (nextId: string | null) => {
      if (!nextId) {
        setNearbySpotId(null);
        return;
      }
      if (!displayIdSet.has(nextId)) {
        setNearbySpotId(null);
        return;
      }
      setNearbySpotId(nextId);
      setSpotId(nextId);
    },
    [displayIdSet],
  );

  // 接收体素 3D 内点击地标回调（白名单校验，仅弹出建筑交互卡片，不改变玩家位置）
  const handleVoxelSelectSpot = useCallback(
    (targetId: string) => {
      if (!displayIdSet.has(targetId)) {
        return;
      }
      setTappedSpotId(targetId);
      setSpotId(targetId);
      appData?.selectRoamSpot?.(targetId);
    },
    [appData, displayIdSet],
  );

  const triggerVoxelCapture = useCallback(
    (targetSpotId: string | null) => {
      const validTarget =
        targetSpotId && displayIdSet.has(targetSpotId) ? targetSpotId : null;
      pendingTargetSpotIdRef.current = validTarget;
      lastCaptureTargetSpotIdRef.current = validTarget;
      setCapturePreview(null);
      setCaptureRequest(prev => prev + 1);
    },
    [displayIdSet],
  );

  // 响应从体素内图鉴/详情等入口发起的拍照验证请求（不可绕过）
  useEffect(() => {
    if (
      !captureTrigger ||
      consumedTriggerKeyRef.current === captureTrigger.key
    ) {
      return;
    }
    consumedTriggerKeyRef.current = captureTrigger.key;
    if (voxelFailed) {
      showNotice('当前 3D 沙盘不可用，暂无法执行体素拍照验证');
      onCaptureTriggerConsumed?.();
      return;
    }
    triggerVoxelCapture(captureTrigger.targetSpotId);
    onCaptureTriggerConsumed?.();
  }, [
    captureTrigger,
    onCaptureTriggerConsumed,
    showNotice,
    triggerVoxelCapture,
    voxelFailed,
  ]);

  // 接收底层 onCapture（真实成片 + 命中核验 POI + 未命中原因）
  const handleVoxelCapture = useCallback(
    (result: VoxelCaptureResult) => {
      const rawUri = typeof result?.uri === 'string' ? result.uri.trim() : '';
      const rawPoiId =
        typeof result?.poiId === 'string' && result.poiId.trim()
          ? result.poiId.trim()
          : null;
      const hitSpot =
        rawPoiId && displayIdSet.has(rawPoiId)
          ? spotById.get(rawPoiId) ?? null
          : null;
      const requiredTargetId = pendingTargetSpotIdRef.current;
      pendingTargetSpotIdRef.current = null;
      const targetSpot = requiredTargetId
        ? spotById.get(requiredTargetId) ?? null
        : null;

      let matchedSpot: HutongSpot | null = null;
      let missReason: string | null = null;

      if (!rawUri) {
        missReason = formatCaptureMissReason(
          result?.reason,
          '未获取到有效成片，请重拍重试',
        );
      } else if (requiredTargetId) {
        if (hitSpot && hitSpot.id === requiredTargetId) {
          matchedSpot = hitSpot;
        } else if (hitSpot) {
          missReason = `当前拍到的是${hitSpot.houseNumber}，未命中目标${
            targetSpot?.houseNumber ?? ''
          }`;
        } else {
          missReason = formatCaptureMissReason(
            result?.reason,
            `未命中目标${targetSpot?.houseNumber ?? '建筑'}，请对准正脸重试`,
          );
        }
      } else if (hitSpot) {
        matchedSpot = hitSpot;
      } else {
        missReason = formatCaptureMissReason(
          result?.reason,
          '未命中已核验建筑，请对准建筑正脸重试',
        );
      }

      setCapturePreview({
        photoUri: rawUri || null,
        matchedSpot,
        missReason,
      });
    },
    [displayIdSet, spotById],
  );

  const handleConfirmCaptureCheckin = useCallback(
    (spot: HutongSpot, photoUri: string) => {
      if (!displayIdSet.has(spot.id) || !photoUri.trim() || captureSubmitting) {
        return;
      }
      setCaptureSubmitting(true);
      Promise.resolve(onConfirmVoxelStamp?.(spot, photoUri))
        .then(() => {
          setCapturePreview(null);
        })
        .catch(err => {
          const msg =
            err instanceof Error && err.message.trim()
              ? err.message.trim()
              : '打卡保存失败，请重试';
          showNotice(msg);
        })
        .finally(() => {
          setCaptureSubmitting(false);
        });
    },
    [captureSubmitting, displayIdSet, onConfirmVoxelStamp, showNotice],
  );

  const handleWriteCaptureJournal = useCallback(
    (photoUri: string, spot: HutongSpot | null) => {
      setCapturePreview(null);
      onWriteCaptureToJournal?.(photoUri, spot);
    },
    [onWriteCaptureToJournal],
  );

  const handleRetakeCapture = useCallback(() => {
    triggerVoxelCapture(lastCaptureTargetSpotIdRef.current);
  }, [triggerVoxelCapture]);

  const handleCloseVoxel = useCallback(() => {
    onBack(currentProgressRef.current);
  }, [onBack]);

  // 降级视图内允许沿已核验十点前后自由切换（不越界、不循环）
  const moveToSpot = useCallback(
    (targetId: string) => {
      const targetIdx = orderedSpotIds.indexOf(targetId);
      if (targetIdx < 0) {
        return;
      }
      setSpotId(targetId);
      appData?.selectRoamSpot?.(targetId);
    },
    [appData, orderedSpotIds],
  );

  const stepWest = () => {
    if (totalStops === 0 || currentIdx <= 0) {
      return;
    }
    const prevId = orderedSpotIds[currentIdx - 1];
    setSpotId(prevId);
    appData?.stepRoamSpot?.('west');
  };

  const stepEast = () => {
    if (totalStops === 0 || currentIdx < 0 || currentIdx >= totalStops - 1) {
      return;
    }
    const nextId = orderedSpotIds[currentIdx + 1];
    setSpotId(nextId);
    appData?.stepRoamSpot?.('east');
  };

  const handleVoxelError = useCallback(() => {
    setVoxelFailed(true);
    setVoxelFallbackMsg(
      '离线 3D 沙盘暂不可用，已自动切换为 2.5D 等距示意视图。',
    );
  }, []);

  // 默认直接进入体素 3D 世界（不经过 2.5D 选站页；仅加载失败降级）
  if (!voxelFailed) {
    return (
      <View style={styles.voxelRoot}>
        <VoxelErrorBoundary
          onError={handleVoxelError}
          fallback={
            <View style={styles.voxelFallbackScreen}>
              <Text style={styles.voxelFallbackTitle}>
                离线 3D 沙盘暂不可用
              </Text>
              <Text style={styles.voxelFallbackBody}>
                已准备 2.5D 等距矢量示意视图，点击切换即可继续漫游。
              </Text>
              <GameButton
                label="切换 2.5D 视图"
                variant="vermilion"
                onPress={handleVoxelError}
              />
            </View>
          }>
          <VoxelViewWithProgress
            spotId={
              voxelCardSpot?.id ?? selectedSpot?.id ?? orderedSpotIds[0] ?? 'H01-P001'
            }
            startProgress={entryProgress}
            onProgress={handleVoxelProgress}
            onSelectSpot={handleVoxelSelectSpot}
            onNearbyChange={handleVoxelNearbyChange}
            captureRequest={captureRequest}
            onCapture={handleVoxelCapture}
            isLandscape={isLandscape}
            onToggleOrientation={handleToggleOrientation}
            hideControls={overlayOpen}
            onClose={handleCloseVoxel}
          />
        </VoxelErrorBoundary>

        {!overlayOpen ? (
          <>
        {/* 横屏顶部左侧：与返回键同行展示「图鉴 / 手记」，保持「拍照」留在原位 */}
        {isLandscape ? (
          <View
            testID="voxel-top-left-tools"
            pointerEvents="box-none"
            style={[
              styles.voxelTopLeftTools,
              {
                top: Math.max(insets.top, 8) + 6,
                left: Math.max(insets.left, 12) + 50,
              },
            ]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="打开图鉴"
              onPress={() => onOpenAtlas?.()}
              style={({ pressed }) => [
                styles.voxelTopToolPill,
                pressed && styles.cardPressed,
              ]}>
              <TujianColorIcon size={18} />
              <Text style={styles.voxelTopToolText}>图鉴</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="打开手记"
              onPress={() => onOpenJournal?.()}
              style={({ pressed }) => [
                styles.voxelTopToolPill,
                pressed && styles.cardPressed,
              ]}>
              <ShoujiColorIcon size={18} />
              <Text style={styles.voxelTopToolText}>手记</Text>
            </Pressable>
          </View>
        ) : null}

        {/* 顶部居中东端状态提示：仅在到达核验东端时出现，已撤销顶部横向附近卡片 */}
        <View
          testID="voxel-top-hud"
          pointerEvents="box-none"
          style={[
            styles.voxelTopHudWrap,
            { top: Math.max(insets.top, 8) + 54 },
          ]}>
          {isAtEastEnd ? (
            <View pointerEvents="none" style={styles.voxelEastEndPill}>
              <Text style={styles.voxelEastEndText}>
                已至核验东端 · 东段资料不全，待后续补充
              </Text>
            </View>
          ) : null}
        </View>

        {/* 中部左右对齐悬浮 HUD：左侧工具（图鉴/手记/拍照），右侧双层地点栏（附近或点选时出现）；均避开摇杆/前进按钮且不挡手势 */}
        <View
          pointerEvents="box-none"
          style={[
            styles.voxelMidHudWrap,
            {
              left: Math.max(insets.left, isShortLandscape ? 10 : 6),
              right: Math.max(insets.right, isShortLandscape ? 10 : 6),
              paddingTop: Math.max(insets.top, 8) + (isShortLandscape ? 46 : 56),
              paddingBottom:
                Math.max(insets.bottom, 12) + (isShortLandscape ? 128 : 270),
            },
          ]}>
          <View
            testID="voxel-mid-hud-row"
            pointerEvents="box-none"
            style={styles.voxelMidHudRow}>
            <View
              testID="voxel-tool-dock"
              pointerEvents="box-none"
              style={styles.voxelToolDock}>
              {isLandscape ? null : (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="打开图鉴"
                    onPress={() => onOpenAtlas?.()}
                    style={({ pressed }) => [
                      styles.voxelToolBtn,
                      pressed && styles.cardPressed,
                    ]}>
                    <TujianColorIcon size={22} />
                    <Text style={styles.voxelToolBtnText}>图鉴</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="打开手记"
                    onPress={() => onOpenJournal?.()}
                    style={({ pressed }) => [
                      styles.voxelToolBtn,
                      pressed && styles.cardPressed,
                    ]}>
                    <ShoujiColorIcon size={22} />
                    <Text style={styles.voxelToolBtnText}>手记</Text>
                  </Pressable>
                </>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="拍照打卡"
                onPress={() => triggerVoxelCapture(null)}
                style={({ pressed }) => [
                  styles.voxelToolCaptureBtn,
                  pressed && styles.cardPressed,
                ]}>
                <CameraIcon size={20} color={COLORS.cream} />
                <Text style={styles.voxelToolCaptureText}>拍照</Text>
              </Pressable>
            </View>

            {voxelCardSpot ? (
              <View
                testID="voxel-nearby-card"
                pointerEvents="box-none"
                style={styles.voxelNearbyGroup}>
                <View>
                  <View style={styles.voxelNearbyHeader}>
                    <View
                      style={[
                        styles.voxelNearbyDot,
                        { backgroundColor: voxelCardAccent },
                      ]}
                    />
                    <Text
                      style={styles.voxelNearbyTitle}
                      numberOfLines={2}>
                      {formatVoxelSpotTitle(voxelCardSpot)}
                    </Text>
                    {tappedSpotId && !nearbySpotId ? (
                      <Pressable
                        hitSlop={8}
                        accessibilityRole="button"
                        accessibilityLabel="收起建筑卡片"
                        onPress={() => setTappedSpotId(null)}>
                        <Text style={styles.voxelCardClose}>×</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  {voxelCardSpot.id === 'H01-P007' ? (
                    <Text
                      testID="voxel-artistic-note"
                      style={styles.voxelArtisticNote}>
                      备注：垂花门实位于私宅院内不对外开放，临街展示为艺术加工示意。
                    </Text>
                  ) : null}
                </View>
                <View testID="voxel-nearby-actions" style={styles.nearbyActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="查看介绍"
                    onPress={() =>
                      onOpenStory(voxelCardSpot, {
                        fromVoxel: true,
                        showAudioPlaceholder: true,
                      })
                    }
                    style={({ pressed }) => [
                      styles.nearbyAction,
                      styles.voxelNearbyIntroBtn,
                      pressed && styles.cardPressed,
                    ]}>
                    <Text style={styles.voxelNearbyIntroText}>介绍</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      playingAudioSpotId === voxelCardSpot.id
                        ? '停止讲解'
                        : '播放讲解'
                    }
                    onPress={() => handlePlayGuide(voxelCardSpot)}
                    style={({ pressed }) => [
                      styles.nearbyAction,
                      playingAudioSpotId === voxelCardSpot.id
                        ? styles.voxelAudioBtnPlaying
                        : styles.voxelAudioBtn,
                      pressed && styles.cardPressed,
                    ]}>
                    <Text
                      style={
                        playingAudioSpotId === voxelCardSpot.id
                          ? styles.voxelAudioBtnPlayingText
                          : styles.voxelAudioBtnText
                      }>
                      {playingAudioSpotId === voxelCardSpot.id
                        ? '停止讲解'
                        : '播放讲解'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}
          </View>
        </View>

        {inlineToast && !onNotify ? (
          <View
            pointerEvents="none"
            style={[
              styles.voxelInlineToastWrap,
              {
                top: Math.max(insets.top, 8) + (isAtEastEnd ? 92 : 68),
              },
            ]}>
            <Text style={styles.voxelInlineToastText}>{inlineToast}</Text>
          </View>
        ) : null}
          </>
        ) : null}

        <VoxelCaptureModal
          visible={capturePreview !== null}
          photoUri={capturePreview?.photoUri ?? null}
          matchedSpot={capturePreview?.matchedSpot ?? null}
          missReason={capturePreview?.missReason ?? null}
          submitting={captureSubmitting}
          onClose={() => setCapturePreview(null)}
          onRetake={handleRetakeCapture}
          onConfirmCheckin={handleConfirmCaptureCheckin}
          onWriteJournal={handleWriteCaptureJournal}
        />

        {/* 进入体素世界默认横屏体验提示弹窗（可勾选不再弹出） */}
        <Modal
          visible={showLandscapePrompt && !isLandscape}
          transparent
          animationType="fade"
          onRequestClose={handleKeepPortrait}>
          <View style={styles.landscapeBackdrop}>
            <View style={styles.landscapeCard}>
              <Text style={styles.landscapeTitle}>横屏体验更佳</Text>
              <Text style={styles.landscapeBody}>
                史家胡同体素沙盘支持横屏浏览，视野更开阔，左右拖动环顾与取景拍照更顺手。
              </Text>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="不再提示"
                accessibilityState={{ checked: dontAskLandscape }}
                onPress={() => setDontAskLandscape(prev => !prev)}
                style={styles.landscapeCheckRow}>
                <View
                  style={[
                    styles.landscapeCheckBox,
                    dontAskLandscape && styles.landscapeCheckBoxActive,
                  ]}>
                  {dontAskLandscape ? (
                    <Text style={styles.landscapeCheckTick}>✓</Text>
                  ) : null}
                </View>
                <Text style={styles.landscapeCheckText}>不再弹出此提示</Text>
              </Pressable>
              <View style={styles.landscapeActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="继续竖屏"
                  onPress={handleKeepPortrait}
                  style={styles.landscapeGhostBtn}>
                  <Text style={styles.landscapeGhostText}>继续竖屏</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="切换横屏"
                  onPress={handleConfirmLandscape}
                  style={styles.landscapePrimaryBtn}>
                  <Text style={styles.landscapePrimaryText}>切换横屏</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      <PaperTextureOverlay tint="#C7B695" opacity={0.28} />

      {/* 降级视图纸木牌匾顶栏 */}
      <WoodPlaqueHeader
        title="漫游降级"
        subtitle={VOXEL_DISCLAIMER_TEXT}
        left={
          <TactileIconBtn
            accessibilityLabel="返回主页"
            onPress={() => onBack(currentProgressRef.current)}>
            <BackArrowIcon size={20} />
          </TactileIconBtn>
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 18 },
        ]}>
        {/* 西↔东自由漫游进度面板（无推荐路线/路线章，到达两端停住不循环） */}
        <View style={styles.questPanel}>
          <WashiTapeStrip
            color={COLORS.washiSage}
            width={50}
            rotate="-5deg"
            style={styles.questTape}
          />
          <View style={styles.questHeadRow}>
            <Text style={styles.questTitle}>西↔东自由漫游</Text>
            <Text style={styles.questTotal}>
              已打卡 {displayStampedIds.length}/{totalStops} 站
            </Text>
          </View>

          <QuestProgressBar
            current={Math.max(0, currentIdx + 1)}
            total={totalStops}
            fillColor={isAtEastEnd ? COLORS.pine : COLORS.vermilion}
            trackColor="rgba(51, 40, 32, 0.14)"
            height={8}
            showNodes
            accessibilityLabel={`西向东漫游进度 ${Math.max(1, currentIdx + 1)}/${totalStops}`}
          />

          <View style={styles.directionNoteRow}>
            <View style={styles.directionIconWrap}>
              <PaperHintGlyph
                variant="east"
                size={14}
                color={COLORS.slateRoof}
              />
            </View>
            <Text style={styles.directionNote}>{EAST_PENDING_NOTE}</Text>
          </View>

          {/* 已核验十点站点条：支持沿街前后自由切换 */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stopStrip}>
            {orderedSpots.map((stop, idx) => {
              if (!selectedSpot) {
                return null;
              }
              const selected = stop.id === selectedSpot.id;
              const done = displayStampedIds.includes(stop.id);
              return (
                <Pressable
                  key={stop.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${idx + 1}.${stop.houseNumber}${
                    done ? '，已打卡' : ''
                  }`}
                  accessibilityState={{ selected }}
                  onPress={() => moveToSpot(stop.id)}
                  style={({ pressed }) => [
                    styles.stopPill,
                    done && !selected && styles.stopPillDone,
                    selected && styles.stopPillActive,
                    pressed && styles.cardPressed,
                  ]}>
                  <Text
                    style={[
                      styles.stopPillText,
                      done && !selected && { color: COLORS.pine },
                      selected && styles.stopPillTextActive,
                    ]}>
                    {idx + 1}.{stop.houseNumber}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {isAtEastEnd ? (
          <View style={styles.fallbackNotice}>
            <View style={styles.noticeIconWrap}>
              <PaperHintGlyph
                variant="notice"
                size={15}
                color={COLORS.ochre}
              />
            </View>
            <Text style={styles.fallbackNoticeText}>
              已到达当前已核验东端（11号）。东段资料不全，待后续补充，可向西返回。
            </Text>
          </View>
        ) : null}

        {voxelFallbackMsg ? (
          <View style={styles.fallbackNotice}>
            <View style={styles.noticeIconWrap}>
              <PaperHintGlyph
                variant="notice"
                size={15}
                color={COLORS.ochre}
              />
            </View>
            <Text style={styles.fallbackNoticeText}>{voxelFallbackMsg}</Text>
          </View>
        ) : null}

        {/* 2.5D 等距示意沙盘画布（降级默认视图 + 3D 入口） */}
        <View style={styles.stageCard}>
          {selectedSpot ? (
            <VoxelDioramaSvg
              zone={zone}
              selectedId={selectedSpot.id}
              onPick={id => {
                if (displayIdSet.has(id)) {
                  moveToSpot(id);
                }
              }}
            />
          ) : null}
          <View style={styles.stageFooter}>
            <Text style={styles.stageNoteText} numberOfLines={1}>
              2.5D 等距降级视图 · 西 → 东（3D 加载失败自动保底）
            </Text>
          </View>
        </View>

        {/* 视角段切换 */}
        <View style={styles.zoneWrap}>
          {(
            [
              { id: 'west', label: '西段' },
              { id: 'east', label: '东段' },
              { id: 'all', label: '全景' },
            ] as { id: CameraZone; label: string }[]
          ).map(z => {
            const active = zone === z.id;
            return (
              <Pressable
                key={z.id}
                onPress={() => setZone(z.id)}
                style={({ pressed }) => [
                  styles.zoneBtn,
                  active && styles.zoneBtnActive,
                  pressed && styles.cardPressed,
                ]}>
                <Text
                  style={[
                    styles.zoneBtnText,
                    active && styles.zoneBtnTextActive,
                  ]}>
                  {z.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 底部选中院落与参观/隐私提示卡片（无音频按钮、无上一站/换向/循环） */}
        {selectedSpot ? (
          <View style={styles.dockCard}>
            <View style={styles.dockHead}>
              <View style={[styles.dot, { backgroundColor: accent }]} />
              <View style={styles.dockTitleWrap}>
                <Text style={styles.dockTitle}>
                  已选中：{selectedSpot.houseNumber} · {selectedSpot.name}
                </Text>
                <Text style={styles.dockSub}>
                  西→东 第 {Math.max(1, currentIdx + 1)}/{totalStops} 站 ·{' '}
                  {selectedSpot.tagline}
                </Text>
              </View>
            </View>

            {selectedSpot.visitTip ? (
              <View style={styles.tipBox}>
                <View style={styles.noticeIconWrap}>
                  <PaperHintGlyph
                    variant="tip"
                    size={15}
                    color={COLORS.slateRoof}
                  />
                </View>
                <View style={styles.tipBody}>
                  <Text style={styles.tipHead}>参观提示</Text>
                  <Text style={styles.tipText}>{selectedSpot.visitTip}</Text>
                </View>
              </View>
            ) : null}

            <View style={styles.privacyRow}>
              <View style={styles.privacyIconWrap}>
                <PaperHintGlyph
                  variant="privacy"
                  size={14}
                  color={COLORS.muted}
                />
              </View>
              <Text style={styles.privacyText}>{PHOTO_PRIVACY_TIP}</Text>
            </View>

            {narrow ? (
              <View style={styles.actionStackNarrow}>
                <View style={styles.actionRow}>
                  <GameButton
                    label="查看介绍"
                    variant="paper"
                    compact
                    onPress={() => onOpenStory(selectedSpot)}
                    style={styles.dockMainBtn}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={isStamped ? '已打卡' : '打卡'}
                    onPress={() => onRequestCheckin(selectedSpot)}
                    style={({ pressed }) => [
                      styles.stepBtn,
                      styles.stepBtnNarrow,
                      isStamped && styles.stepBtnDone,
                      pressed && styles.cardPressed,
                    ]}>
                    <Text
                      style={[
                        styles.stepBtnText,
                        isStamped && { color: COLORS.pine },
                      ]}>
                      {isStamped ? '已打卡' : '打卡'}
                    </Text>
                  </Pressable>
                </View>
                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="向西上一站"
                    disabled={currentIdx <= 0}
                    onPress={stepWest}
                    style={({ pressed }) => [
                      styles.stepBtn,
                      styles.stepBtnNarrow,
                      currentIdx <= 0 && { opacity: 0.45 },
                      pressed && currentIdx > 0 && styles.cardPressed,
                    ]}>
                    <Text style={styles.stepBtnText}>← 上一站</Text>
                  </Pressable>
                  <GameButton
                    label={isAtEastEnd ? '已至核验东端' : '向东下一站 →'}
                    variant={isAtEastEnd ? 'pine' : 'vermilion'}
                    compact
                    disabled={isAtEastEnd}
                    accessibilityLabel={
                      isAtEastEnd ? '已至核验东端' : '向东下一站'
                    }
                    onPress={stepEast}
                    style={styles.dockNextBtn}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.actionRow}>
                <GameButton
                  label="查看介绍"
                  variant="paper"
                  compact
                  onPress={() => onOpenStory(selectedSpot)}
                  style={styles.dockMainBtn}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isStamped ? '已打卡' : '打卡'}
                  onPress={() => onRequestCheckin(selectedSpot)}
                  style={({ pressed }) => [
                    styles.stepBtn,
                    isStamped && styles.stepBtnDone,
                    pressed && styles.cardPressed,
                  ]}>
                  <Text
                    style={[
                      styles.stepBtnText,
                      isStamped && { color: COLORS.pine },
                    ]}>
                    {isStamped ? '已打卡' : '打卡'}
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="向西上一站"
                  disabled={currentIdx <= 0}
                  onPress={stepWest}
                  style={({ pressed }) => [
                    styles.stepBtn,
                    currentIdx <= 0 && { opacity: 0.45 },
                    pressed && currentIdx > 0 && styles.cardPressed,
                  ]}>
                  <Text style={styles.stepBtnText}>← 上一站</Text>
                </Pressable>
                <GameButton
                  label={isAtEastEnd ? '已至核验东端' : '向东下一站 →'}
                  variant={isAtEastEnd ? 'pine' : 'vermilion'}
                  compact
                  disabled={isAtEastEnd}
                  accessibilityLabel={
                    isAtEastEnd ? '已至核验东端' : '向东下一站'
                  }
                  onPress={stepEast}
                  style={styles.dockNextBtn}
                />
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  voxelRoot: {
    flex: 1,
    backgroundColor: '#F4ECDC',
  },
  voxelTopHudWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 62,
    gap: 6,
    alignItems: 'center',
    zIndex: 20,
  },
  voxelEastEndPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 249, 238, 0.94)',
    borderWidth: 1,
    borderColor: COLORS.paperEdge,
  },
  voxelEastEndText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.slateRoof,
  },
  voxelMidHudWrap: {
    position: 'absolute',
    left: 6,
    right: 6,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    zIndex: 20,
  },
  voxelMidHudRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  voxelNearbyGroup: {
    width: 148,
    paddingHorizontal: 7,
    paddingBottom: 7,
    borderRadius: 16,
    backgroundColor: COLORS.cream,
    borderWidth: 1.4,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.wood,
    ...SHADOWS.card,
  },
  voxelNearbyHeader: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
  },
  voxelNearbyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    flexShrink: 0,
  },
  voxelNearbyTitle: {
    flexShrink: 1,
    fontSize: 13.5,
    lineHeight: 17,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    textAlign: 'center',
  },
  voxelCardClose: {
    fontSize: 16,
    lineHeight: 16,
    color: COLORS.muted,
    paddingHorizontal: 1,
  },
  voxelArtisticNote: {
    fontSize: 10.5,
    lineHeight: 14.5,
    color: COLORS.muted,
    textAlign: 'center',
    paddingHorizontal: 4,
    marginTop: -2,
    marginBottom: 4,
  },
  nearbyActions: {
    flexDirection: 'row',
    gap: 6,
  },
  nearbyAction: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  voxelNearbyIntroBtn: {
    flex: 1,
    backgroundColor: COLORS.slateRoof,
  },
  voxelNearbyIntroText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.cream,
  },
  voxelAudioBtn: {
    flex: 1.4,
    backgroundColor: COLORS.parchment,
    borderWidth: 1,
    borderColor: COLORS.woodLight,
  },
  voxelAudioBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  voxelAudioBtnPlaying: {
    flex: 1.4,
    backgroundColor: '#2F6F5E',
    borderWidth: 1,
    borderColor: '#25584A',
  },
  voxelAudioBtnPlayingText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.cream,
  },
  voxelTopLeftTools: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 25,
  },
  voxelTopToolPill: {
    height: 42,
    paddingHorizontal: 11,
    borderRadius: 21,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 249, 238, 0.94)',
    borderWidth: 1.25,
    borderColor: '#C9A86C',
    borderBottomWidth: 2.6,
    borderBottomColor: '#AF894D',
    shadowColor: '#382716',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
    elevation: 4,
  },
  voxelTopToolText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
    lineHeight: 16,
  },
  voxelToolDock: {
    width: 52,
    gap: 8,
    alignItems: 'center',
  },
  voxelToolBtn: {
    width: 52,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 249, 238, 0.94)',
    borderWidth: 1.4,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.wood,
    ...SHADOWS.card,
  },
  voxelToolBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.brick,
    lineHeight: 13,
  },
  voxelToolCaptureBtn: {
    width: 52,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 16,
    backgroundColor: COLORS.vermilion,
    borderWidth: 1.3,
    borderColor: COLORS.vermilionDeep,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.vermilionDeep,
    ...SHADOWS.card,
  },
  voxelToolCaptureText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.cream,
    lineHeight: 13,
  },
  voxelInlineToastWrap: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: 64,
    alignItems: 'center',
    zIndex: 40,
  },
  voxelInlineToastText: {
    backgroundColor: 'rgba(36, 44, 44, 0.92)',
    color: COLORS.cream,
    fontSize: 12.5,
    fontWeight: '600',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    overflow: 'hidden',
  },
  root: {
    flex: 1,
    backgroundColor: '#F4ECDC',
  },
  flex: {
    flex: 1,
  },
  modeBtn: {
    minWidth: 62,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.slateRoof,
    borderWidth: 1.2,
    borderColor: COLORS.slateDeep,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.brickDeep,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    ...SHADOWS.card,
  },
  modeBtnPressed: {
    transform: [{ translateY: 1.5 }, { scale: 0.96 }],
    borderBottomWidth: 1.5,
  },
  modeBtnText: {
    color: COLORS.cream,
    fontSize: 11.5,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 4,
    gap: 10,
  },
  questPanel: {
    backgroundColor: COLORS.cream,
    borderRadius: RADII.card,
    borderWidth: 1.6,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.wood,
    padding: 11,
    gap: 9,
    position: 'relative',
    ...SHADOWS.card,
  },
  questTape: {
    position: 'absolute',
    top: -6,
    right: 22,
    zIndex: 2,
  },
  questHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  questTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  questTotal: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.vermilion,
    backgroundColor: '#FBEAE6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  routeProgressRow: {
    flexDirection: 'row',
    gap: 8,
  },
  routeCard: {
    flex: 1,
    backgroundColor: COLORS.paper,
    borderRadius: 13,
    borderWidth: 1.4,
    borderColor: COLORS.line,
    borderBottomWidth: 3,
    borderBottomColor: '#D0C3AA',
    padding: 9,
    gap: 6,
  },
  routeCardActive: {
    backgroundColor: COLORS.brick,
    borderColor: '#1F3434',
    borderBottomColor: COLORS.brickDeep,
  },
  routeCardComplete: {
    borderColor: COLORS.pine,
  },
  cardPressed: {
    transform: [{ scale: 0.96 }, { translateY: 1 }],
  },
  routeCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  routeCardName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  routeCardNameActive: {
    color: COLORS.cream,
  },
  routeCardCount: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  routeCardSub: {
    fontSize: 10,
    color: COLORS.muted,
  },
  routeCardSubActive: {
    color: '#E7DEC9',
  },
  stopStrip: {
    gap: 6,
    paddingHorizontal: 1,
  },
  stopPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: COLORS.paper,
    borderWidth: 1.2,
    borderColor: COLORS.line,
    borderBottomWidth: 2.5,
    borderBottomColor: '#CEC1A8',
  },
  stopPillDone: {
    borderColor: '#98BDA3',
    borderBottomColor: COLORS.pine,
    backgroundColor: '#EEF6F0',
  },
  stopPillPassed: {
    opacity: 0.56,
    backgroundColor: '#EDE7DA',
    borderColor: '#CFC4AE',
    borderBottomColor: '#C5B9A2',
  },
  stopPillActive: {
    backgroundColor: COLORS.vermilion,
    borderColor: COLORS.vermilionDeep,
    borderBottomColor: COLORS.vermilionDeep,
  },
  stopPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.muted,
  },
  stopPillTextPassed: {
    color: '#8D8273',
  },
  stopPillTextActive: {
    color: COLORS.cream,
  },
  directionNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 1,
  },
  directionIconWrap: {
    flexShrink: 0,
  },
  directionNote: {
    flex: 1,
    fontSize: 11.2,
    lineHeight: 16.5,
    color: COLORS.slateRoof,
    fontWeight: '600',
  },
  dockNextBtn: {
    flex: 1.35,
    minWidth: 108,
  },
  fallbackNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  noticeIconWrap: {
    marginTop: 2,
    flexShrink: 0,
  },
  fallbackNoticeText: {
    flex: 1,
    fontSize: 11.8,
    lineHeight: 18,
    color: COLORS.brick,
  },
  stageCard: {
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.wood,
    borderBottomWidth: 4.5,
    borderBottomColor: COLORS.woodDeep,
    backgroundColor: '#F4ECDC',
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  stageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: 'rgba(36, 44, 44, 0.08)',
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  stageNoteText: {
    flex: 1,
    fontSize: 10.5,
    color: COLORS.brick,
  },
  voxelEntryBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: COLORS.slateRoof,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.slateDeep,
  },
  voxelEntryText: {
    color: COLORS.cream,
    fontSize: 11,
    fontWeight: '700',
  },
  zoneWrap: {
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.parchment,
    borderRadius: 20,
    padding: 4,
    borderWidth: 1.3,
    borderColor: COLORS.woodLight,
    gap: 4,
  },
  zoneBtn: {
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 16,
  },
  zoneBtnActive: {
    backgroundColor: COLORS.slateRoof,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.slateDeep,
  },
  zoneBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  zoneBtnTextActive: {
    color: COLORS.cream,
  },
  alongTip: {
    backgroundColor: '#EFE6D2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.paperEdge,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  alongTipText: {
    fontSize: 12,
    color: COLORS.brick,
  },
  dockCard: {
    backgroundColor: COLORS.cream,
    borderRadius: RADII.card,
    borderWidth: 1.6,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 4,
    borderBottomColor: COLORS.wood,
    padding: 13,
    gap: 9,
    ...SHADOWS.card,
  },
  dockHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dockTitleWrap: {
    flex: 1,
    gap: 2,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  dockTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  dockSub: {
    fontSize: 12,
    color: COLORS.muted,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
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
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  privacyIconWrap: {
    marginTop: 1.5,
    flexShrink: 0,
  },
  privacyText: {
    flex: 1,
    fontSize: 11.2,
    lineHeight: 17,
    color: COLORS.muted,
  },
  actionStackNarrow: {
    gap: 6,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    rowGap: 6,
  },
  dockMainBtn: {
    flex: 1.15,
    minWidth: 80,
  },
  stepBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1.3,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3,
    borderBottomColor: '#C8B89A',
    backgroundColor: COLORS.paper,
  },
  stepBtnNarrow: {
    flex: 1,
  },
  stepBtnDone: {
    borderColor: '#98BDA3',
    borderBottomColor: COLORS.pine,
    backgroundColor: '#EEF6F0',
  },
  stepBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  voxelModalRoot: {
    flex: 1,
    backgroundColor: '#F4ECDC',
  },
  voxelFallbackScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  voxelFallbackTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  voxelFallbackBody: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
    textAlign: 'center',
  },
  landscapeBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  landscapeCard: {
    width: '100%',
    maxWidth: 332,
    borderRadius: 20,
    backgroundColor: COLORS.cream,
    borderWidth: 1.6,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.wood,
    padding: 20,
    gap: 12,
    ...SHADOWS.card,
  },
  landscapeTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    textAlign: 'center',
  },
  landscapeBody: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.walnut,
    textAlign: 'center',
  },
  landscapeCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  landscapeCheckBox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#B8AA93',
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  landscapeCheckBoxActive: {
    borderColor: COLORS.vermilion,
    backgroundColor: COLORS.vermilion,
  },
  landscapeCheckTick: {
    color: COLORS.cream,
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 13,
  },
  landscapeCheckText: {
    fontSize: 12.5,
    color: COLORS.muted,
    fontWeight: '600',
  },
  landscapeActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  landscapeGhostBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
  },
  landscapeGhostText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.brick,
  },
  landscapePrimaryBtn: {
    flex: 1.2,
    paddingVertical: 10,
    borderRadius: 16,
    backgroundColor: COLORS.vermilion,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
    alignItems: 'center',
  },
  landscapePrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.cream,
  },
});

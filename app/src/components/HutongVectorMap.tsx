import React, { useEffect, useMemo, useRef } from 'react';
import {
  GestureResponderEvent,
  PanResponder,
  Platform,
  Pressable,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import {
  HUTONG_SPOTS,
  MAP_WORLD,
  metersToWorldY,
} from '../data/hutongPreviewData';
import { COLORS } from '../theme/tokens';

import { Landmark, Traveler, Tree } from './icons/MapArtwork';

const SANS_FONT =
  Platform.OS === 'web'
    ? 'PingFang SC, Microsoft YaHei UI, Microsoft YaHei, Noto Sans CJK SC, sans-serif'
    : 'sans-serif';

interface HutongVectorMapProps {
  selectedSpotId: string | null;
  onSelectSpot: (spotId: string) => void;
  playerX: number;
  playerY: number;
  scale: number;
  camX: number;
  camY: number;
  /** 单指/鼠标直接拖动画布（世界坐标增量） */
  onPanBy: (dxWorld: number, dyWorld: number) => void;
  /** 双指缩放或桌面滚轮缩放（目标倍率 + 视口内锚点坐标） */
  onZoomAt: (nextScale: number, anchorX: number, anchorY: number) => void;
}

const LANE_LEFT = MAP_WORLD.laneX - MAP_WORLD.laneWidth / 2;
const LANE_RIGHT = MAP_WORLD.laneX + MAP_WORLD.laneWidth / 2;

const Y_SCHOOL = metersToWorldY(76.14); // ~1680
const Y_T_JUNCTION = 1405;

/**
 * 细长比例全街 2.5D 建筑矢量地图（540 × 1960 世界坐标）
 * 方向：上东（东口·朝阳门南小街）· 下西（西口·东四南大街）· 左北 · 右南
 * 平移通过 GPU translateX / translateY，缩放通过显式宽高（无 transformOrigin 平台差异）
 */
const MapWorldSvg = React.memo(function MapWorldSvg({
  selectedSpotId,
  onSelectSpot,
  renderW,
  renderH,
}: {
  selectedSpotId: string | null;
  onSelectSpot: (spotId: string) => void;
  renderW: number;
  renderH: number;
}) {
  return (
    <Svg
      width={renderW}
      height={renderH}
      viewBox={`0 0 ${MAP_WORLD.width} ${MAP_WORLD.height}`}
    >
      {/* 宣纸米白底色 */}
      <Rect
        width={MAP_WORLD.width}
        height={MAP_WORLD.height}
        fill={COLORS.mapGround}
      />

      {/* 极淡网格纹理 */}
      <G stroke="#E8E1CF" strokeWidth={0.7} opacity={0.55}>
        {[240, 480, 720, 960, 1200, 1440, 1680].map(y => (
          <Line key={`hy-${y}`} x1={0} y1={y} x2={MAP_WORLD.width} y2={y} />
        ))}
        {[120, 270, 420].map(x => (
          <Line key={`vx-${x}`} x1={x} y1={0} x2={x} y2={MAP_WORLD.height} />
        ))}
      </G>

      {/* === 次级胡同与丁字支路 === */}
      {/* 西口横街（东四南大街） */}
      <Rect
        x={0}
        y={MAP_WORLD.westY + 12}
        width={MAP_WORLD.width}
        height={42}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.2}
      />
      {/* 东口横街（朝阳门南小街） */}
      <Rect
        x={0}
        y={MAP_WORLD.eastY - 52}
        width={MAP_WORLD.width}
        height={44}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.2}
      />

      {/* 路北（左侧）支巷分隔 */}
      {[290, 560, 820, 1080, 1340, 1595, 1790].map(y => (
        <Rect
          key={`nl-${y}`}
          x={0}
          y={y}
          width={LANE_LEFT}
          height={11}
          fill="#FFFFFF"
          opacity={0.78}
        />
      ))}

      {/* 路南（右侧）丁字路口（国赫宫东侧） */}
      <Rect
        x={LANE_RIGHT - 2}
        y={Y_T_JUNCTION}
        width={MAP_WORLD.width - LANE_RIGHT + 2}
        height={24}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.2}
      />
      {/* 其他路南次级巷道 */}
      {[420, 680, 1000, 1245, 1790].map(y => (
        <Rect
          key={`sl-${y}`}
          x={LANE_RIGHT}
          y={y}
          width={MAP_WORLD.width - LANE_RIGHT}
          height={12}
          fill="#FFFFFF"
          opacity={0.78}
        />
      ))}

      {/* === 史家胡同主巷（纵贯全街 746 米） === */}
      <Rect
        x={LANE_LEFT}
        y={MAP_WORLD.eastY - 12}
        width={MAP_WORLD.laneWidth}
        height={MAP_WORLD.westY - MAP_WORLD.eastY + 26}
        fill="#FFFDF4"
        stroke={COLORS.roadOutline}
        strokeWidth={1.5}
      />
      {/* 衔接西口、东口与丁字路口 */}
      <Rect
        x={LANE_LEFT + 1}
        y={MAP_WORLD.westY + 8}
        width={MAP_WORLD.laneWidth - 2}
        height={10}
        fill="#FFFDF4"
      />
      <Rect
        x={LANE_LEFT + 1}
        y={MAP_WORLD.eastY - 14}
        width={MAP_WORLD.laneWidth - 2}
        height={10}
        fill="#FFFDF4"
      />
      <Rect
        x={LANE_RIGHT - 2}
        y={Y_T_JUNCTION + 1.2}
        width={6}
        height={21.6}
        fill="#FFFDF4"
      />

      {/* 路中竖排地名（沿全街分散出现两次，避免滑到东段丢失方向感） */}
      {[640, 1495].map(baseY => (
        <G
          key={`road-label-${baseY}`}
          fill="#637275"
          fontFamily={SANS_FONT}
          fontSize={12}
          fontWeight="600"
        >
          {['史', '家', '胡', '同'].map((ch, idx) => (
            <SvgText
              key={ch}
              x={MAP_WORLD.laneX}
              y={baseY + idx * 18}
              textAnchor="middle"
            >
              {ch}
            </SvgText>
          ))}
        </G>
      ))}

      {/* === 东口与西口街道名 === */}
      <SvgText
        x={MAP_WORLD.laneX}
        y={MAP_WORLD.eastY - 26}
        textAnchor="middle"
        fill={COLORS.muted}
        fontFamily={SANS_FONT}
        fontSize={13}
        fontWeight="700"
      >
        东口 · 朝阳门南小街
      </SvgText>
      <SvgText
        x={MAP_WORLD.laneX}
        y={MAP_WORLD.westY + 37}
        textAnchor="middle"
        fill={COLORS.muted}
        fontFamily={SANS_FONT}
        fontSize={13}
        fontWeight="700"
      >
        西口 · 东四南大街
      </SvgText>

      {/* === 背景通用建筑色块（路北 & 路南） === */}
      <G opacity={0.9}>
        {/* 东段路北肌理 */}
        <Rect
          x={82}
          y={145}
          width={142}
          height={95}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        <Rect x={100} y={168} width={104} height={48} fill="#EBE4D5" />
        <Rect
          x={110}
          y={345}
          width={120}
          height={88}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect x={136} y={366} width={68} height={46} fill="#EFE9DB" />
        <Rect
          x={62}
          y={456}
          width={166}
          height={74}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        <Rect
          x={92}
          y={608}
          width={136}
          height={96}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect x={118} y={632} width={84} height={48} fill="#EFE9DB" />
        <Rect
          x={68}
          y={722}
          width={160}
          height={74}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        {/* 中段路北肌理 */}
        <Rect
          x={96}
          y={868}
          width={136}
          height={92}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect x={122} y={890} width={82} height={48} fill="#EFE9DB" />
        <Rect
          x={58}
          y={978}
          width={174}
          height={78}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        <Rect
          x={92}
          y={1118}
          width={140}
          height={106}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect x={118} y={1142} width={88} height={58} fill="#EFE9DB" />
        <Rect
          x={64}
          y={1246}
          width={166}
          height={72}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        {/* 西口路北沿街 */}
        <Rect
          x={98}
          y={1808}
          width={134}
          height={36}
          rx={3}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />

        {/* 东段路南肌理 */}
        <Rect
          x={312}
          y={142}
          width={162}
          height={98}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        <Rect x={338} y={168} width={110} height={48} fill="#EBE4D5" />
        <Rect
          x={312}
          y={266}
          width={132}
          height={116}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={456}
          width={164}
          height={92}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={566}
          width={136}
          height={86}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        {/* 中段路南肌理（44号楼附近长条住宅与院落） */}
        <Rect
          x={312}
          y={1026}
          width={154}
          height={46}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={1268}
          width={142}
          height={110}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect
          x={464}
          y={1268}
          width={52}
          height={118}
          rx={4}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={1446}
          width={136}
          height={58}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={1516}
          width={166}
          height={46}
          rx={4}
          fill="#F9F6EE"
          stroke="#CDC5B3"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={1808}
          width={142}
          height={36}
          rx={3}
          fill="#F4EFE4"
          stroke="#D4CAB6"
          strokeWidth={0.9}
        />
      </G>

      {/* === 路南西段参照：国赫宫（U 形建筑） === */}
      <G>
        <Path
          d={`M316 ${Y_SCHOOL - 58} H462 V${Y_SCHOOL + 58} H316 V${
            Y_SCHOOL + 26
          } H348 V${Y_SCHOOL + 34} H432 V${Y_SCHOOL - 34} H348 V${
            Y_SCHOOL - 26
          } H316 Z`}
          fill="#E6DFCF"
        />
        <Path
          d={`M312 ${Y_SCHOOL - 62} H458 V${Y_SCHOOL + 54} H312 V${
            Y_SCHOOL + 22
          } H344 V${Y_SCHOOL + 30} H428 V${Y_SCHOOL - 38} H344 V${
            Y_SCHOOL - 30
          } H312 Z`}
          fill="#F9F6EE"
          stroke="#989D98"
          strokeWidth={1.1}
        />
        <SvgText
          x={386}
          y={Y_SCHOOL}
          textAnchor="middle"
          fill={COLORS.walnut}
          fontFamily={SANS_FONT}
          fontSize={14}
          fontWeight="700"
        >
          国赫宫
        </SvgText>
      </G>

      {/* Unnamed foliage is decorative, not an inventory of street trees. */}
      {[
        [220, 192, 17],
        [310, 273, 12],
        [228, 412, 15],
        [203, 428, 11],
        [315, 530, 19],
        [106, 612, 20],
        [224, 716, 16],
        [203, 729, 10],
        [322, 699, 14],
        [95, 807, 23],
        [235, 843, 13],
        [211, 953, 17],
        [320, 983, 17],
        [347, 988, 10],
        [135, 1063, 15],
        [222, 1110, 21],
        [318, 1223, 14],
        [95, 1251, 17],
        [218, 1341, 16],
        [314, 1391, 14],
        [120, 1408, 18],
        [306, 1508, 15],
        [333, 1499, 10],
        [78, 1581, 16],
        [228, 1612, 13],
        [321, 1760, 18],
        [206, 1785, 19],
      ].map(([x, y, size], i) => (
        <Tree key={y} x={x} y={y} size={size} amber={i % 3 === 1} />
      ))}
      {[
        197, 410, 527, 719, 845, 956, 985, 1110, 1227, 1390, 1502, 1615, 1761,
      ].map((y, i) => (
        <G
          key={y}
          transform={`translate(${i % 2 ? 246 : 294} ${y})`}
          fill="#DAAD55"
        >
          <Path d="M0 0Q-8 -1 -6 -6Q0 -5 0 0M2 6Q9 3 8 0Q2 0 2 6" />
          <Circle cx={-5} cy={11} r={1.6} />
        </G>
      ))}
      {ANCHORED_MAP_SPOTS.map(spot => (
        <Landmark
          key={spot.id}
          spot={spot}
          font={SANS_FONT}
          selected={selectedSpotId === spot.id}
          onSelect={onSelectSpot}
        />
      ))}
    </Svg>
  );
});

function getTouchDistance(evt: GestureResponderEvent): number {
  const touches = evt.nativeEvent.touches;
  if (!touches || touches.length < 2) {
    return 0;
  }
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
}

function getTouchMidpoint(evt: GestureResponderEvent): {
  x: number;
  y: number;
} {
  const touches = evt.nativeEvent.touches;
  if (!touches || touches.length < 2) {
    return { x: 0, y: 0 };
  }
  return {
    x: (touches[0].locationX + touches[1].locationX) / 2,
    y: (touches[0].locationY + touches[1].locationY) / 2,
  };
}

export function HutongVectorMap({
  selectedSpotId,
  onSelectSpot,
  playerX,
  playerY,
  scale,
  camX,
  camY,
  onPanBy,
  onZoomAt,
}: HutongVectorMapProps) {
  const nearby = ANCHORED_MAP_SPOTS.find(
    spot => spot.mapNode && Math.abs(spot.mapNode.y - playerY) < 15,
  );
  const renderW = Math.round(MAP_WORLD.width * scale);
  const renderH = Math.round(MAP_WORLD.height * scale);

  const viewportDomRef = useRef<View | null>(null);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const onPanByRef = useRef(onPanBy);
  onPanByRef.current = onPanBy;
  const onZoomAtRef = useRef(onZoomAt);
  onZoomAtRef.current = onZoomAt;

  // 记录单指拖动上一帧位移与双指初始间距/倍率，避免切手势瞬跳
  const gestureRef = useRef({
    lastDx: 0,
    lastDy: 0,
    wasPinching: false,
    pinchStartDist: 0,
    pinchStartScale: 1,
  });

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: evt =>
          (evt.nativeEvent.touches?.length ?? 0) >= 2,
        onMoveShouldSetPanResponder: (evt, gesture) =>
          (evt.nativeEvent.touches?.length ?? 0) >= 2 ||
          Math.hypot(gesture.dx, gesture.dy) > 5,
        onPanResponderGrant: (evt, gesture) => {
          const touchCount = evt.nativeEvent.touches?.length ?? 1;
          gestureRef.current.lastDx = gesture.dx;
          gestureRef.current.lastDy = gesture.dy;
          if (touchCount >= 2) {
            gestureRef.current.wasPinching = true;
            gestureRef.current.pinchStartDist = getTouchDistance(evt);
            gestureRef.current.pinchStartScale = scaleRef.current;
          } else {
            gestureRef.current.wasPinching = false;
          }
        },
        onPanResponderMove: (evt, gesture) => {
          const touches = evt.nativeEvent.touches;
          if (touches && touches.length >= 2) {
            const dist = getTouchDistance(evt);
            if (
              !gestureRef.current.wasPinching ||
              gestureRef.current.pinchStartDist <= 10
            ) {
              gestureRef.current.wasPinching = true;
              gestureRef.current.pinchStartDist = dist;
              gestureRef.current.pinchStartScale = scaleRef.current;
              return;
            }
            const mid = getTouchMidpoint(evt);
            const targetScale =
              gestureRef.current.pinchStartScale *
              (dist / gestureRef.current.pinchStartDist);
            onZoomAtRef.current(targetScale, mid.x, mid.y);
            gestureRef.current.lastDx = gesture.dx;
            gestureRef.current.lastDy = gesture.dy;
            return;
          }

          // 若刚从双指抬起一指，先重置基准，防止画面跳变
          if (gestureRef.current.wasPinching) {
            gestureRef.current.wasPinching = false;
            gestureRef.current.lastDx = gesture.dx;
            gestureRef.current.lastDy = gesture.dy;
            return;
          }

          const stepX = gesture.dx - gestureRef.current.lastDx;
          const stepY = gesture.dy - gestureRef.current.lastDy;
          gestureRef.current.lastDx = gesture.dx;
          gestureRef.current.lastDy = gesture.dy;
          if (stepX !== 0 || stepY !== 0) {
            const s = scaleRef.current || 1;
            onPanByRef.current(-stepX / s, -stepY / s);
          }
        },
        onPanResponderRelease: () => {
          gestureRef.current.wasPinching = false;
          gestureRef.current.pinchStartDist = 0;
        },
        onPanResponderTerminate: () => {
          gestureRef.current.wasPinching = false;
          gestureRef.current.pinchStartDist = 0;
        },
      }),
    [],
  );

  // 桌面浏览器预览附加滚轮/触控板缩放（仅 Web 生效，不影响 Android）
  useEffect(() => {
    if (Platform.OS !== 'web') {
      return;
    }
    type WebWheelEvt = {
      preventDefault: () => void;
      clientX: number;
      clientY: number;
      deltaY: number;
    };
    type WebEl = {
      getBoundingClientRect: () => { left: number; top: number };
      addEventListener: (
        type: string,
        fn: (e: WebWheelEvt) => void,
        opts?: { passive: boolean },
      ) => void;
      removeEventListener: (type: string, fn: (e: WebWheelEvt) => void) => void;
    };
    const el = viewportDomRef.current as unknown as WebEl | null;
    if (!el || typeof el.addEventListener !== 'function') {
      return;
    }
    const handleWheel = (e: WebWheelEvt) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const anchorX = e.clientX - rect.left;
      const anchorY = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      onZoomAtRef.current(scaleRef.current * factor, anchorX, anchorY);
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  return (
    <View
      ref={viewportDomRef}
      {...panResponder.panHandlers}
      style={styles.viewport}
    >
      <View
        style={[
          styles.world,
          {
            width: renderW,
            height: renderH,
            transform: [
              { translateX: -Math.round(camX * scale) },
              { translateY: -Math.round(camY * scale) },
            ],
          },
        ]}
      >
        <MapWorldSvg
          selectedSpotId={selectedSpotId}
          onSelectSpot={onSelectSpot}
          renderW={renderW}
          renderH={renderH}
        />
        <View
          pointerEvents="none"
          accessibilityLabel="我的旅行者"
          style={[
            styles.traveler,
            { left: playerX * scale - 24, top: playerY * scale - 45 },
          ]}
        >
          <Traveler step={Math.sin(playerY / 4) * 2} />
        </View>
        {nearby && !selectedSpotId && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`查看附近的${nearby.name}`}
            hitSlop={6}
            onPress={() => onSelectSpot(nearby.id)}
            style={[
              styles.hint,
              {
                left: playerX * scale - 14,
                top: playerY * scale - 78,
              },
            ]}
          >
            <Text style={styles.hintText}>!</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** 供小地图读取有真实坐标的 8 处锚点 */
export const ANCHORED_MAP_SPOTS = HUTONG_SPOTS.filter(s => s.mapNode != null);

const styles = StyleSheet.create({
  world: { position: 'absolute', left: 0, top: 0 },
  traveler: { position: 'absolute' },
  hint: {
    position: 'absolute',
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderColor: COLORS.walnut,
    borderWidth: 1.5,
    backgroundColor: COLORS.cream,
  },
  hintText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.vermilion,
  },
  viewport: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
    backgroundColor: COLORS.mapGround,
    overflow: 'hidden',
  },
});

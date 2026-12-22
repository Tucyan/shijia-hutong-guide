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
  DISPLAY_SPOTS,
  FRONTAGE_RANGES,
  HUTONG_ROUTES,
  HUTONG_SPOTS,
  MAP_SPOTS,
  MAP_WORLD,
  SOUTH_JUNCTIONS,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import { COLORS } from '../theme/tokens';

import { Landmark, Traveler, Tree } from './icons/MapArtwork';

const SANS_FONT =
  Platform.OS === 'web'
    ? 'PingFang SC, Microsoft YaHei UI, Microsoft YaHei, Noto Sans CJK SC, sans-serif'
    : 'sans-serif';

interface HutongVectorMapProps {
  selectedSpotId: string | null;
  activeRouteId?: 'R01' | 'R02' | null;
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

/**
 * 细长比例全街 2.5D 建筑矢量地图（540 × 1960 世界坐标）
 * 方向：上东（东口·朝阳门南小街）· 下西（西口·东四南大街）· 左北 · 右南
 * 平移通过 GPU translateX / translateY，缩放通过显式宽高（无 transformOrigin 平台差异）
 */
const INTERACTIVE_MAP_SPOTS = MAP_SPOTS.filter(spot => isDisplaySpot(spot.id));
const REFERENCE_MAP_SPOTS = MAP_SPOTS.filter(spot => !isDisplaySpot(spot.id));

const MapWorldSvg = React.memo(function MapWorldSvg({
  selectedSpotId,
  activeRouteId,
  onSelectSpot,
  renderW,
  renderH,
}: {
  selectedSpotId: string | null;
  activeRouteId?: 'R01' | 'R02' | null;
  onSelectSpot: (spotId: string) => void;
  renderW: number;
  renderH: number;
}) {
  const activeRouteMappedYs = useMemo(() => {
    if (!activeRouteId) {
      return [] as number[];
    }
    const route = HUTONG_ROUTES.find(r => r.id === activeRouteId);
    if (!route) {
      return [] as number[];
    }
    return route.stopIds
      .filter(isDisplaySpot)
      .map(id => DISPLAY_SPOTS.find(s => s.id === id)?.mapNode?.y)
      .filter((y): y is number => typeof y === 'number')
      .sort((a, b) => b - a);
  }, [activeRouteId]);

  const routeColor =
    activeRouteId === 'R02' ? COLORS.pine : COLORS.vermilion;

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
      <G stroke="#EFF0EB" strokeWidth={0.7} opacity={0.55}>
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

      {/* === 史家胡同主巷（沿街示意） === */}
      <Rect
        x={LANE_LEFT}
        y={MAP_WORLD.eastY - 12}
        width={MAP_WORLD.laneWidth}
        height={MAP_WORLD.westY - MAP_WORLD.eastY + 26}
        fill="#FFFFFF"
        stroke={COLORS.roadOutline}
        strokeWidth={1.5}
      />
      {/* 衔接西口、东口与丁字路口 */}
      <Rect
        x={LANE_LEFT + 1}
        y={MAP_WORLD.westY + 8}
        width={MAP_WORLD.laneWidth - 2}
        height={10}
        fill="#FFFFFF"
      />
      <Rect
        x={LANE_LEFT + 1}
        y={MAP_WORLD.eastY - 14}
        width={MAP_WORLD.laneWidth - 2}
        height={10}
        fill="#FFFFFF"
      />
      {/* Only show selected connected branches. The main street is straightened. */}
      {SOUTH_JUNCTIONS.map(({ way, y, width, label }) => (
        <G key={way} transform={`translate(${LANE_RIGHT - 1} ${y})`}>
          <Rect
            x={0}
            y={-width / 2}
            width={MAP_WORLD.width - LANE_RIGHT + 1}
            height={width}
            fill="#FFFFFF"
          />
          <Path
            d={`M1 ${-width / 2}h245 M1 ${width / 2}h245`}
            stroke="#DCE2DD"
            strokeWidth={1}
          />
          {label ? (
            <SvgText
              x={30}
              y={4}
              fontFamily={SANS_FONT}
              fontSize={12}
              fill={COLORS.muted}
            >
              {label}
            </SvgText>
          ) : null}
        </G>
      ))}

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
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect x={100} y={168} width={104} height={48} fill="#F4F6F2" />
        <Rect
          x={110}
          y={345}
          width={120}
          height={88}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect x={136} y={366} width={68} height={46} fill="#F4F6F2" />
        <Rect
          x={62}
          y={456}
          width={166}
          height={74}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect
          x={92}
          y={608}
          width={136}
          height={96}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect x={118} y={632} width={84} height={48} fill="#F4F6F2" />
        <Rect
          x={68}
          y={722}
          width={160}
          height={74}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        {/* 中段路北肌理 */}
        <Rect
          x={96}
          y={868}
          width={136}
          height={92}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect x={122} y={890} width={82} height={48} fill="#F4F6F2" />
        <Rect
          x={58}
          y={978}
          width={174}
          height={78}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect
          x={98}
          y={1808}
          width={134}
          height={36}
          rx={3}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />

        {/* 东段路南肌理 */}
        <Rect
          x={312}
          y={142}
          width={162}
          height={98}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect x={338} y={168} width={110} height={48} fill="#F4F6F2" />
        <Rect
          x={312}
          y={322}
          width={132}
          height={60}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={435}
          width={164}
          height={78}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={566}
          width={136}
          height={86}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        {/* 中段路南肌理（44号楼附近长条住宅与院落） */}
        <Rect
          x={312}
          y={1268}
          width={142}
          height={110}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect
          x={464}
          y={1268}
          width={52}
          height={118}
          rx={4}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
        <Rect
          x={312}
          y={1808}
          width={142}
          height={36}
          rx={3}
          fill="#FFFFFF"
          stroke="#DFE4DE"
          strokeWidth={0.9}
        />
      </G>

      <Rect
        x={312}
        y={1618}
        width={146}
        height={116}
        rx={4}
        fill="#FFFFFF"
        stroke="#DFE4DE"
      />

      {/* Unnamed foliage is decorative, not an inventory of street trees. */}
      {[
        [220, 192, 17],
        [310, 273, 12],
        [228, 412, 15],
        [203, 428, 11],
        [315, 505, 17],
        [106, 612, 20],
        [224, 716, 16],
        [203, 729, 10],
        [322, 699, 14],
        [95, 807, 23],
        [235, 843, 13],
        [211, 953, 17],
        [320, 997, 13],
        [343, 999, 9],
        [135, 1063, 15],
        [222, 1110, 21],
        [318, 1223, 14],
        [95, 1251, 17],
        [83, 1357, 16],
        [314, 1391, 14],
        [97, 1408, 15],
        [315, 1456, 15],
        [338, 1460, 10],
        [78, 1581, 16],
        [90, 1632, 13],
        [321, 1760, 18],
        [210, 1791, 12],
      ].map(([x, y, size], i) => (
        <Tree key={y} x={x} y={y} size={size} amber={i % 3 === 1} />
      ))}
      {[
        197, 410, 502, 719, 845, 956, 985, 1088, 1227, 1390, 1502, 1615, 1761,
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
      {FRONTAGE_RANGES.map(({ id, x, y, width, height }) => (
        <G key={id} transform={`translate(${x} ${y})`}>
          <Rect
            x={-width / 2}
            y={-height / 2}
            width={width}
            height={height}
            fill="#FFFFFF"
            stroke="#D5DCD7"
            strokeWidth={1}
            rx={5}
          />
          <SvgText
            x={0}
            y={5}
            textAnchor="middle"
            fontSize={14}
            fontFamily={SANS_FONT}
            fill={COLORS.muted}
          >
            {HUTONG_SPOTS.find(spot => spot.id === id)?.houseNumber}
          </SvgText>
        </G>
      ))}
      {/* 非 verified 展示集的有坐标院落（如 42 号）保留为不可交互街景参照 */}
      {REFERENCE_MAP_SPOTS.map(spot => {
        if (!spot.mapNode) {
          return null;
        }
        const { x, y, width, height } = spot.mapNode;
        return (
          <G key={spot.id} transform={`translate(${x} ${y})`}>
            <Rect
              x={-width / 2}
              y={-height / 2}
              width={width}
              height={height}
              fill="#FFFFFF"
              stroke="#D5DCD7"
              strokeWidth={1}
              rx={5}
            />
            <SvgText
              x={0}
              y={5}
              textAnchor="middle"
              fontSize={14}
              fontFamily={SANS_FONT}
              fill={COLORS.muted}
            >
              {spot.houseNumber}
            </SvgText>
          </G>
        );
      })}
      {/* 路线高亮虚线（仅串联当前路线内 verified 且具坐标站点） */}
      {activeRouteMappedYs.length >= 2 && (
        <G opacity={0.85}>
          <Line
            x1={MAP_WORLD.laneX}
            y1={activeRouteMappedYs[0]}
            x2={MAP_WORLD.laneX}
            y2={activeRouteMappedYs[activeRouteMappedYs.length - 1]}
            stroke={routeColor}
            strokeWidth={4}
            strokeDasharray="8 7"
            strokeLinecap="round"
          />
          {activeRouteMappedYs.map(y => (
            <Circle
              key={`rt-${y}`}
              cx={MAP_WORLD.laneX}
              cy={y}
              r={5.5}
              fill={routeColor}
              stroke="#FFFFFF"
              strokeWidth={1.6}
            />
          ))}
        </G>
      )}
      {INTERACTIVE_MAP_SPOTS.map(spot => (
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
  activeRouteId,
  onSelectSpot,
  playerX,
  playerY,
  scale,
  camX,
  camY,
  onPanBy,
  onZoomAt,
}: HutongVectorMapProps) {
  const nearby = INTERACTIVE_MAP_SPOTS.find(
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
          activeRouteId={activeRouteId}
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

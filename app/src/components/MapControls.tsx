import React, { useMemo, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import {
  DISPLAY_SPOTS,
  MAP_WORLD,
  SOUTH_JUNCTIONS,
} from '../data/hutongPreviewData';
import { getMapPlacementForSpot } from './icons/MapArtwork';
import { COLORS } from '../theme/tokens';

interface JoystickProps {
  /** 输出归一化速度向量 [-1, 1] */
  onMove: (vx: number, vy: number) => void;
  size?: number;
}

/**
 * 限位虚拟摇杆（PanResponder，兼容 Android 触控与浏览器鼠标拖拽）
 */
export function MapJoystick({ onMove, size = 78 }: JoystickProps) {
  const knobSize = Math.round(size * 0.43);
  const maxRadius = (size - knobSize) / 2;
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          setOffset({ x: 0, y: 0 });
        },
        onPanResponderMove: (_evt, gesture) => {
          const dist = Math.hypot(gesture.dx, gesture.dy);
          const clamped = dist > maxRadius ? maxRadius / dist : 1;
          const x = gesture.dx * clamped;
          const y = gesture.dy * clamped;
          setOffset({ x, y });
          onMoveRef.current(x / maxRadius, y / maxRadius);
        },
        onPanResponderRelease: () => {
          setOffset({ x: 0, y: 0 });
          onMoveRef.current(0, 0);
        },
        onPanResponderTerminate: () => {
          setOffset({ x: 0, y: 0 });
          onMoveRef.current(0, 0);
        },
      }),
    [maxRadius],
  );

  return (
    <View
      {...panResponder.panHandlers}
      accessibilityLabel="地图平移摇杆"
      style={[
        styles.joystickBase,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
      ]}>
      {/* 十字方向刻度 */}
      <View style={styles.crossH} pointerEvents="none" />
      <View style={styles.crossV} pointerEvents="none" />
      {/* 摇杆圆钮 */}
      <View
        pointerEvents="none"
        style={[
          styles.joystickKnob,
          {
            width: knobSize,
            height: knobSize,
            borderRadius: knobSize / 2,
            transform: [{ translateX: offset.x }, { translateY: offset.y }],
          },
        ]}
      />
    </View>
  );
}

interface ZoomControlsProps {
  scale: number;
  minZoom: number;
  maxZoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * 带限位态的 + / − 缩放按钮
 */
export function MapZoomControls({
  scale,
  minZoom,
  maxZoom,
  onZoomIn,
  onZoomOut,
}: ZoomControlsProps) {
  const canZoomIn = scale < maxZoom - 0.001;
  const canZoomOut = scale > minZoom + 0.001;

  return (
    <View style={styles.zoomWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="放大地图"
        disabled={!canZoomIn}
        onPress={onZoomIn}
        style={({ pressed }) => [
          styles.zoomBtn,
          !canZoomIn && styles.zoomBtnDisabled,
          pressed && canZoomIn && styles.zoomBtnPressed,
        ]}>
        <Text style={styles.zoomText}>+</Text>
      </Pressable>
      <View style={styles.zoomDivider} />
      <Text style={styles.zoomRatio}>{scale.toFixed(1)}×</Text>
      <View style={styles.zoomDivider} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="缩小地图"
        disabled={!canZoomOut}
        onPress={onZoomOut}
        style={({ pressed }) => [
          styles.zoomBtn,
          !canZoomOut && styles.zoomBtnDisabled,
          pressed && canZoomOut && styles.zoomBtnPressed,
        ]}>
        <Text style={styles.zoomText}>−</Text>
      </Pressable>
    </View>
  );
}

interface MiniMapProps {
  height: number;
  camX: number;
  camY: number;
  visW: number;
  visH: number;
  playerX: number;
  playerY: number;
  selectedSpotId: string | null;
  /** 点击小地图跳转至指定世界坐标中心 */
  onJumpTo: (worldX: number, worldY: number) => void;
}

const MINI_W = 34;


/**
 * 细长全街小地图 + 当前预览范围框（支持点击/拖动快速跳转）
 */
export function HutongMiniMap({
  height,
  camX,
  camY,
  visW,
  visH,
  playerX,
  playerY,
  selectedSpotId,
  onJumpTo,
}: MiniMapProps) {
  const sx = MINI_W / MAP_WORLD.width;
  const sy = height / MAP_WORLD.height;

  const leftEdge = Math.max(0.8, camX * sx);
  const rightEdge = Math.min(MINI_W - 0.8, (camX + visW) * sx);
  const topEdge = Math.max(0.8, camY * sy);
  const bottomEdge = Math.min(height - 0.8, (camY + visH) * sy);
  const boxX = leftEdge;
  const boxY = topEdge;
  const boxW = Math.max(6, rightEdge - leftEdge);
  const boxH = Math.max(10, bottomEdge - topEdge);

  const jumpFromEvent = (evt: GestureResponderEvent) => {
    const native = evt.nativeEvent as GestureResponderEvent['nativeEvent'] & {
      offsetX?: number;
      offsetY?: number;
    };
    const lx = native.locationX ?? native.offsetX ?? MINI_W / 2;
    const ly = native.locationY ?? native.offsetY ?? height / 2;
    const wx = Math.max(0, Math.min(MAP_WORLD.width, lx / sx));
    const wy = Math.max(0, Math.min(MAP_WORLD.height, ly / sy));
    onJumpTo(wx, wy);
  };

  return (
    <View style={styles.miniCard}>
      <Text style={styles.miniEndLabel}>东</Text>
      <Pressable
        onPress={jumpFromEvent}
        accessibilityLabel="全街小地图"
        style={{ width: MINI_W, height }}>
        <Svg width={MINI_W} height={height} viewBox={`0 0 ${MINI_W} ${height}`}>
        {/* 小地图背景 */}
        <Rect width={MINI_W} height={height} rx={7} fill="#F5F7F3" />
        {/* 东口 / 西口横街与主巷 */}
        <Rect x={0} y={(MAP_WORLD.eastY - 12) * sy} width={MINI_W} height={3} fill="#FFFFFF" />
        <Rect x={0} y={(MAP_WORLD.westY + 4) * sy} width={MINI_W} height={3} fill="#FFFFFF" />
        <Rect
          x={(MAP_WORLD.laneX - MAP_WORLD.laneWidth / 2) * sx}
          y={(MAP_WORLD.eastY - 12) * sy}
          width={MAP_WORLD.laneWidth * sx}
          height={(MAP_WORLD.westY - MAP_WORLD.eastY + 20) * sy}
          fill="#FFFFFF"
          stroke={COLORS.roadOutline}
          strokeWidth={0.7}
        />
        {SOUTH_JUNCTIONS.map(({ way, y, width }) => (
          <Line key={way} x1={MAP_WORLD.laneX * sx} y1={y * sy}
            x2={MINI_W} y2={y * sy} stroke="#FFFFFF"
            strokeWidth={Math.max(1, width * sy)} />
        ))}

        {/* 首页互动地标（全十点：实心点=OSM 参考，空心环=相对示意 47/45/11 号） */}
        {DISPLAY_SPOTS.map(spot => {
          const placement = getMapPlacementForSpot(spot);
          if (!placement) {
            return null;
          }
          const isSel = spot.id === selectedSpotId;
          const color = isSel ? COLORS.ginkgoGold : COLORS.vermilion;
          return (
            <Circle
              key={spot.id}
              cx={placement.node.x * sx}
              cy={placement.node.y * sy}
              r={isSel ? 3 : placement.isSchematic ? 1.9 : 2.1}
              fill={placement.isSchematic && !isSel ? '#FFFFFF' : color}
              stroke={placement.isSchematic && !isSel ? '#4F626C' : '#FFFFFF'}
              strokeWidth={placement.isSchematic && !isSel ? 0.9 : 0.6}
            />
          );
        })}

        {/* 旅行者位置 */}
        <Circle
          cx={playerX * sx}
          cy={playerY * sy}
          r={2.9}
          fill="#39736A"
          stroke="#FFFFFF"
          strokeWidth={0.9}
        />

        {/* 当前预览范围框 */}
        <Rect
          x={boxX}
          y={boxY}
          width={boxW}
          height={boxH}
          rx={2.5}
          fill="rgba(199, 69, 50, 0.14)"
          stroke={COLORS.vermilion}
          strokeWidth={1.6}
        />
        </Svg>
      </Pressable>
      <Text style={styles.miniEndLabel}>西</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  joystickBase: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    borderWidth: 1.5,
    borderColor: '#CFD8CF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  crossH: {
    position: 'absolute',
    width: '62%',
    height: 1,
    backgroundColor: 'rgba(51, 40, 32, 0.14)',
  },
  crossV: {
    position: 'absolute',
    height: '62%',
    width: 1,
    backgroundColor: 'rgba(51, 40, 32, 0.14)',
  },
  joystickKnob: {
    backgroundColor: COLORS.vermilion,
    borderWidth: 2,
    borderColor: COLORS.vermilionDeep,
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
    elevation: 4,
  },
  zoomWrap: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#C7D1CA',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CFD8CF',
    alignItems: 'center',
    overflow: 'hidden',
    width: 40,
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  zoomBtn: {
    width: 40,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBtnPressed: {
    backgroundColor: '#F1E8D5',
  },
  zoomBtnDisabled: {
    opacity: 0.36,
  },
  zoomText: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.walnut,
    lineHeight: 22,
  },
  zoomRatio: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
    paddingVertical: 3,
  },
  zoomDivider: {
    width: '68%',
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.line,
  },
  miniCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 3,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D1CA',
    borderBottomWidth: 1.5,
    borderBottomColor: '#CFD8CF',
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  miniEndLabel: {
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
});

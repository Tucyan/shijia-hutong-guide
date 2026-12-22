import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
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
import {
  DISCLAIMER_TEXT,
  HUTONG_SPOTS,
  INITIAL_STAMPED_IDS,
  MAP_WORLD,
  type HutongSpot,
} from '../data/hutongPreviewData';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const TOTAL_DISPLAY_COUNT = 15;
const MIN_ZOOM_FLOOR = 0.85;
const MAX_ZOOM = 2.4;
const ZOOM_STEP = 0.3;
/** 摇杆行走速率与视角左右自由平移速率（世界坐标单位/秒） */
const WALK_SPEED = 240;
const SIDE_PAN_SPEED = 320;
const PAN_MARGIN_X = 160;
const PAN_MARGIN_Y = 80;
const LANE_TOP_BOUND = MAP_WORLD.eastY + 8;
const LANE_BOTTOM_BOUND = MAP_WORLD.westY + 10;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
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

type ActivePanel = 'story' | 'tujian' | 'shouji' | 'roam' | null;

export function FormalHomeScreen() {
  const insets = useSafeAreaInsets();
  const [viewport, setViewport] = useState({ width: 390, height: 820 });
  const [player, setPlayer] = useState<{ x: number; y: number }>({
    x: MAP_WORLD.laneX,
    y: 1640,
  });
  const [camera, setCamera] = useState({ x: 40, y: 980, scale: 0.85 });
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [stampedIds, setStampedIds] = useState<string[]>(INITIAL_STAMPED_IDS);
  const [panel, setPanel] = useState<ActivePanel>(null);
  const [storyPage, setStoryPage] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const velRef = useRef({ vx: 0, vy: 0 });
  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const playerRef = useRef(player);
  playerRef.current = player;
  const cameraRef = useRef(camera);
  cameraRef.current = camera;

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

  const selectedSpot: HutongSpot | null = useMemo(
    () => HUTONG_SPOTS.find(s => s.id === selectedSpotId) ?? null,
    [selectedSpotId],
  );

  const progressRatio = Math.min(1, stampedIds.length / TOTAL_DISPLAY_COUNT);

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
      // 玩家圆点 X 严格固定在道路正中，仅随上下方向沿主巷移动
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
      // 视角支持左右自由平移（放宽限位），上下跟随玩家圆点
      if (yMoved || Math.abs(vx) >= 0.02) {
        setCamera(prevCam => {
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
    [stopLoop],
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
      setCamera(prev => {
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
    [],
  );

  const applyZoom = useCallback(
    (delta: number) => {
      const { width, height } = viewportRef.current;
      applyZoomAt(cameraRef.current.scale + delta, width / 2, height / 2);
    },
    [applyZoomAt],
  );

  const handlePanBy = useCallback((dxWorld: number, dyWorld: number) => {
    setCamera(prev => {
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
  }, []);

  const handleRecenter = useCallback(() => {
    const p = playerRef.current;
    setCamera(prev => {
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
  }, []);

  const handleMiniMapJump = useCallback((worldX: number, worldY: number) => {
    setCamera(prev => {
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
  }, []);

  const handleRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      setViewport({ width, height });
      setCamera(prev => {
        const nextMin = Math.max(MIN_ZOOM_FLOOR, width / MAP_WORLD.width);
        const s = clamp(prev.scale, nextMin, MAX_ZOOM);
        const clamped = clampCamera(prev.x, prev.y, s, width, height);
        return { x: clamped.x, y: clamped.y, scale: s };
      });
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast(prev => (prev === msg ? null : prev));
    }, 2000);
  };

  const handleToggleStamp = (spot: HutongSpot) => {
    setStampedIds(prev => {
      if (prev.includes(spot.id)) {
        showToast(`${spot.houseNumber}已在图鉴中点亮`);
        return prev;
      }
      showToast(`已点亮 ${spot.houseNumber} · ${spot.stampWord}印`);
      return [...prev, spot.id];
    });
  };

  const openStory = (spotId: string) => {
    setSelectedSpotId(spotId);
    setStoryPage(0);
    setPanel('story');
  };

  const topPad = Math.max(insets.top, 12);
  const bottomPad = Math.max(insets.bottom, 14);

  return (
    <View style={styles.root} onLayout={handleRootLayout}>
      {/* 全屏细长比例 2.5D 建筑矢量地图（支持单指拖动、双指缩放、摇杆与小地图漫游） */}
      <HutongVectorMap
        selectedSpotId={selectedSpotId}
        onSelectSpot={id => {
          setSelectedSpotId(id);
          setStoryPage(0);
        }}
        playerX={player.x}
        playerY={player.y}
        scale={camera.scale}
        camX={camera.x}
        camY={camera.y}
        onPanBy={handlePanBy}
        onZoomAt={applyZoomAt}
      />

      {/* 顶部 HUD（非高频点击区：左罗盘 · 中标题 · 右红印与小地图） */}
      <View
        pointerEvents="box-none"
        style={[styles.topHud, { paddingTop: topPad + 6 }]}>
        <View style={styles.topLeftCompass} pointerEvents="none">
          <HutongCompass size={54} />
        </View>

        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.title}>史家胡同</Text>
        </View>

        <View style={styles.rightStack}>
          <BeijingJiyiSeal size={46} variant="zhuwen" />
          <HutongMiniMap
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

      {/* 右侧大拇指高频操作栏（自上而下：缩放 → 图鉴 → 手记，贴合右手单手弧线） */}
      <View
        pointerEvents="box-none"
        style={[styles.rightThumbRail, { bottom: bottomPad + 72 }]}>
        <MapZoomControls
          scale={camera.scale}
          minZoom={minZoom}
          maxZoom={MAX_ZOOM}
          onZoomIn={() => applyZoom(ZOOM_STEP)}
          onZoomOut={() => applyZoom(-ZOOM_STEP)}
        />

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`打开胡同图鉴，当前进度 ${stampedIds.length}/${TOTAL_DISPLAY_COUNT}`}
          hitSlop={6}
          onPress={() => setPanel('tujian')}
          style={({ pressed }) => [
            styles.hudPlainBtn,
            pressed && styles.hudPlainBtnPressed,
          ]}>
          <TujianColorIcon size={54} />
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(progressRatio * 100)}%` },
              ]}
            />
          </View>
          <Text style={styles.hudPlainLabel}>图鉴</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="打开漫游手记"
          hitSlop={6}
          onPress={() => setPanel('shouji')}
          style={({ pressed }) => [
            styles.hudPlainBtn,
            pressed && styles.hudPlainBtnPressed,
          ]}>
          <ShoujiColorIcon size={48} />
          <Text style={styles.hudPlainLabel}>手记</Text>
        </Pressable>
      </View>

      {/* 左下轻巧「回到自己位置」定位按钮（卡片收起时显示，避免被弹层遮挡） */}
      {!(selectedSpot && panel === null) ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="回到当前位置"
          onPress={handleRecenter}
          style={({ pressed }) => [
            styles.recenterBtn,
            { bottom: bottomPad + 86 },
            pressed && styles.recenterBtnPressed,
          ]}>
          <View style={styles.recenterOuter}>
            <View style={styles.recenterInner} />
          </View>
        </Pressable>
      ) : null}

      {/* 点选院落后的三段式悬浮卡片（位于左侧视野，避开右侧拇指栏） */}
      {selectedSpot && panel === null ? (
        <View style={[styles.popupAnchor, { bottom: bottomPad + 86 }]}>
          <View style={styles.popupCard}>
            <View style={styles.popupHeaderRow}>
              <Text style={styles.popupTitle} numberOfLines={1}>
                {selectedSpot.houseNumber} · {selectedSpot.name}
              </Text>
              <Pressable
                hitSlop={10}
                onPress={() => setSelectedSpotId(null)}
                accessibilityLabel="收起卡片">
                <Text style={styles.popupClose}>×</Text>
              </Pressable>
            </View>

            <Pressable
              style={styles.popupIntroRow}
              onPress={() => openStory(selectedSpot.id)}>
              <View style={styles.popupIntroTextWrap}>
                <Text style={styles.popupIntroLabel}>介绍</Text>
                <Text style={styles.popupIntroBody} numberOfLines={1}>
                  {selectedSpot.tagline}
                </Text>
              </View>
              <Text style={styles.popupChevron}>›</Text>
            </Pressable>

            <Pressable
              onPress={() => handleToggleStamp(selectedSpot)}
              style={({ pressed }) => [
                styles.stampActionBtn,
                stampedIds.includes(selectedSpot.id) && styles.stampActionDone,
                pressed && styles.stampActionPressed,
              ]}>
              <Text style={styles.stampActionText}>
                {stampedIds.includes(selectedSpot.id) ? '已打卡' : '打卡'}
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* 底部 HUD：左摇杆 + 右下主拇指位「进入漫游 >」 */}
      <View
        pointerEvents="box-none"
        style={[styles.bottomHud, { paddingBottom: bottomPad }]}>
        <MapJoystick onMove={handleJoystickMove} size={72} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="进入漫游"
          onPress={() => setPanel('roam')}>
          {({ pressed }) => (
            <EnterRoamButtonGraphic width={196} pressed={pressed} />
          )}
        </Pressable>
      </View>

      {/* 轻提示 Toast */}
      {toast ? (
        <View
          pointerEvents="none"
          style={[styles.toastWrap, { bottom: bottomPad + 116 }]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      {/* 院落故事绘本弹窗 */}
      <Modal
        visible={panel === 'story' && selectedSpot !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPanel(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPanel(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {selectedSpot ? (
              <>
                <View style={styles.storyRibbon}>
                  <Text style={styles.storyRibbonText}>
                    {selectedSpot.houseNumber} · {selectedSpot.name}
                  </Text>
                </View>

                <Text style={styles.storyBody}>
                  {selectedSpot.storyPages[storyPage]}
                </Text>

                {selectedSpot.visitTip ? (
                  <View style={styles.storyTipBox}>
                    <Text style={styles.storyTipText}>
                      {selectedSpot.visitTip}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.storyFooter}>
                  <View style={styles.pageDots}>
                    {selectedSpot.storyPages.map((_, idx) => (
                      <View
                        key={idx}
                        style={[
                          styles.dot,
                          idx === storyPage && styles.dotActive,
                        ]}
                      />
                    ))}
                  </View>

                  <Pressable
                    onPress={() => {
                      if (storyPage < selectedSpot.storyPages.length - 1) {
                        setStoryPage(storyPage + 1);
                      } else {
                        setPanel(null);
                      }
                    }}
                    style={styles.nextBtn}>
                    <Text style={styles.nextBtnText}>
                      {storyPage < selectedSpot.storyPages.length - 1
                        ? '下一页 →'
                        : '读完返回'}
                    </Text>
                  </Pressable>
                </View>

                <Text style={styles.disclaimer}>{DISCLAIMER_TEXT}</Text>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* 胡同图鉴弹窗（展示白文印深色徽标 + 集章网格） */}
      <Modal
        visible={panel === 'tujian'}
        transparent
        animationType="fade"
        onRequestClose={() => setPanel(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPanel(null)}>
          <Pressable
            style={[styles.modalCard, styles.tujianCard]}
            onPress={() => {}}>
            <View style={styles.tujianBanner}>
              <View style={styles.tujianBannerText}>
                <Text style={styles.tujianBannerTitle}>胡同图鉴</Text>
                <Text style={styles.tujianBannerSub}>
                  已点亮 {stampedIds.length} / {TOTAL_DISPLAY_COUNT}
                </Text>
              </View>
              <BeijingJiyiSeal size={44} variant="baiwen" />
            </View>

            <ScrollView
              style={styles.tujianScroll}
              contentContainerStyle={styles.stampGrid}>
              {HUTONG_SPOTS.map(spot => {
                const done = stampedIds.includes(spot.id);
                const tint = STAMP_COLOR_MAP[spot.stampColor];
                return (
                  <Pressable
                    key={spot.id}
                    onPress={() => handleToggleStamp(spot)}
                    style={[
                      styles.stampCell,
                      done && { borderColor: tint, backgroundColor: '#FFFBF0' },
                    ]}>
                    <View
                      style={[
                        styles.stampBadge,
                        done
                          ? { borderColor: tint, backgroundColor: `${tint}18` }
                          : styles.stampBadgeLocked,
                      ]}>
                      <Text
                        style={[
                          styles.stampWord,
                          { color: done ? tint : '#B0A696' },
                        ]}>
                        {done
                          ? spot.stampWord
                          : spot.houseNumber.replace('号', '')}
                      </Text>
                    </View>
                    <Text style={styles.stampCellLabel} numberOfLines={1}>
                      {spot.houseNumber} {spot.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setPanel(null)}
              style={[styles.nextBtn, styles.modalFullBtn]}>
              <Text style={styles.nextBtnText}>返回地图</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* 手记与漫游占位提示卡 */}
      <Modal
        visible={panel === 'shouji' || panel === 'roam'}
        transparent
        animationType="fade"
        onRequestClose={() => setPanel(null)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setPanel(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.simpleTitle}>
              {panel === 'shouji' ? '漫游手记' : '进入体素漫游'}
            </Text>
            <Text style={styles.storyBody}>
              {panel === 'shouji'
                ? '这里将接入明信片贴纸工坊，支持导出报刊特刊与拍立得风格 3:4 纪念卡片。'
                : '这里将接入离线体素胡同 3D 沙盘（dist-web3d），支持步行、飞行与点选建筑联动故事卡。'}
            </Text>
            <Pressable
              onPress={() => setPanel(null)}
              style={[styles.nextBtn, styles.modalFullBtn]}>
              <Text style={styles.nextBtnText}>知道了</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  topLeftCompass: {
    width: 64,
    alignItems: 'flex-start',
  },
  rightThumbRail: {
    position: 'absolute',
    right: 10,
    alignItems: 'center',
    gap: 11,
    zIndex: 11,
  },
  recenterBtn: {
    position: 'absolute',
    left: 31,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 249, 238, 0.94)',
    borderWidth: 1,
    borderColor: COLORS.line,
    borderBottomWidth: 2.5,
    borderBottomColor: '#D6CBB3',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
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
    borderColor: '#2E6FA3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  recenterInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2E6FA3',
  },
  hudPlainBtn: {
    width: 58,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  hudPlainBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.8,
  },
  hudPlainLabel: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.walnut,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 249, 238, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  progressTrack: {
    width: 46,
    height: 5.5,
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
  titleWrap: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 6,
  },
  title: {
    fontFamily: SERIF_FONT,
    fontSize: 27,
    fontWeight: '700',
    color: COLORS.walnut,
    letterSpacing: 3,
    textShadowColor: 'rgba(255, 249, 238, 0.92)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  rightStack: {
    width: 64,
    alignItems: 'flex-end',
    gap: 8,
    paddingTop: 2,
  },
  popupAnchor: {
    position: 'absolute',
    left: 16,
    right: 88,
    zIndex: 12,
  },
  popupCard: {
    backgroundColor: 'rgba(255, 249, 238, 0.98)',
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E2D8C2',
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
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
    fontSize: 16,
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
  stampActionBtn: {
    marginTop: 4,
    backgroundColor: COLORS.vermilion,
    borderRadius: 999,
    paddingVertical: 9,
    alignItems: 'center',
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
  bottomHud: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 10,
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
    fontSize: 13.5,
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
    fontSize: 13.5,
    fontWeight: '700',
  },
  stampCellLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: COLORS.walnut,
  },
});

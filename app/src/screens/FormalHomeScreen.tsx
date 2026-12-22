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
/** 摇杆最大行走速率（世界坐标单位/秒，限位在主巷道路内） */
const WALK_SPEED = 240;
const LANE_LEFT_BOUND = MAP_WORLD.laneX - MAP_WORLD.laneWidth / 2 + 8;
const LANE_RIGHT_BOUND = MAP_WORLD.laneX + MAP_WORLD.laneWidth / 2 - 8;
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
  const visW = Math.min(MAP_WORLD.width, viewW / scale);
  const visH = Math.min(MAP_WORLD.height, viewH / scale);
  return {
    x: clamp(camX, 0, Math.max(0, MAP_WORLD.width - visW)),
    y: clamp(camY, 0, Math.max(0, MAP_WORLD.height - visH)),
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
      const nextX = clamp(
        prevPlayer.x + vx * WALK_SPEED * dt,
        LANE_LEFT_BOUND,
        LANE_RIGHT_BOUND,
      );
      const nextY = clamp(
        prevPlayer.y + vy * WALK_SPEED * dt,
        LANE_TOP_BOUND,
        LANE_BOTTOM_BOUND,
      );
      if (nextX !== prevPlayer.x || nextY !== prevPlayer.y) {
        playerRef.current = { x: nextX, y: nextY };
        setPlayer({ x: nextX, y: nextY });
        setCamera(prevCam => {
          const { width, height } = viewportRef.current;
          const curVisW = Math.min(MAP_WORLD.width, width / prevCam.scale);
          const curVisH = Math.min(MAP_WORLD.height, height / prevCam.scale);
          const clamped = clampCamera(
            nextX - curVisW / 2,
            nextY - curVisH / 2,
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

  const applyZoom = useCallback((delta: number) => {
    setCamera(prev => {
      const nextScale = clamp(prev.scale + delta, minZoomRef.current, MAX_ZOOM);
      if (Math.abs(nextScale - prev.scale) < 0.001) {
        return prev;
      }
      const { width, height } = viewportRef.current;
      const oldVisW = Math.min(MAP_WORLD.width, width / prev.scale);
      const oldVisH = Math.min(MAP_WORLD.height, height / prev.scale);
      const centerX = prev.x + oldVisW / 2;
      const centerY = prev.y + oldVisH / 2;

      const nextVisW = Math.min(MAP_WORLD.width, width / nextScale);
      const nextVisH = Math.min(MAP_WORLD.height, height / nextScale);
      const clamped = clampCamera(
        centerX - nextVisW / 2,
        centerY - nextVisH / 2,
        nextScale,
        width,
        height,
      );
      return { x: clamped.x, y: clamped.y, scale: nextScale };
    });
  }, []);

  const handleMiniMapJump = useCallback((worldX: number, worldY: number) => {
    setCamera(prev => {
      const { width, height } = viewportRef.current;
      const curVisW = Math.min(MAP_WORLD.width, width / prev.scale);
      const curVisH = Math.min(MAP_WORLD.height, height / prev.scale);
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
      {/* 全屏细长比例 2.5D 建筑矢量地图（仅展示局部，通过摇杆/小地图/缩放漫游） */}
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
      />

      {/* 顶部 HUD */}
      <View
        pointerEvents="box-none"
        style={[styles.topHud, { paddingTop: topPad + 8 }]}>
        {/* 左上：无外框放大图标 + 进度条（与图鉴外边距等宽）+ 文字居下 */}
        <View style={styles.leftStack}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`打开胡同图鉴，当前进度 ${stampedIds.length}/${TOTAL_DISPLAY_COUNT}`}
            hitSlop={6}
            onPress={() => setPanel('tujian')}
            style={({ pressed }) => [
              styles.hudPlainBtn,
              pressed && styles.hudPlainBtnPressed,
            ]}>
            <TujianColorIcon size={60} />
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
            <ShoujiColorIcon size={54} />
            <Text style={styles.hudPlainLabel}>手记</Text>
          </Pressable>
        </View>

        {/* 居中标题：史家胡同 */}
        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.title}>史家胡同</Text>
        </View>

        {/* 右上：北京记忆朱文印 + 细长小地图预览框 */}
        <View style={styles.rightStack}>
          <BeijingJiyiSeal size={48} variant="zhuwen" />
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

      {/* 左下罗盘（置于摇杆正上方，保持上东下西左北右南） */}
      <View
        pointerEvents="none"
        style={[styles.compassAnchor, { bottom: bottomPad + 90 }]}>
        <HutongCompass size={56} />
      </View>

      {/* 点选院落后的三段式悬浮卡片（地点名 / 介绍 / 打卡） */}
      {selectedSpot && panel === null ? (
        <View style={[styles.popupAnchor, { bottom: bottomPad + 96 }]}>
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

      {/* 底部 HUD：左摇杆 + 居中「进入漫游」主按钮 + 右侧限位 +/- 缩放 */}
      <View
        pointerEvents="box-none"
        style={[styles.bottomHud, { paddingBottom: bottomPad }]}>
        <MapJoystick onMove={handleJoystickMove} size={78} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="进入漫游"
          onPress={() => setPanel('roam')}>
          {({ pressed }) => (
            <EnterRoamButtonGraphic width={178} pressed={pressed} />
          )}
        </Pressable>
        <MapZoomControls
          scale={camera.scale}
          minZoom={minZoom}
          maxZoom={MAX_ZOOM}
          onZoomIn={() => applyZoom(ZOOM_STEP)}
          onZoomOut={() => applyZoom(-ZOOM_STEP)}
        />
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
  leftStack: {
    width: 72,
    gap: 12,
    alignItems: 'center',
  },
  hudPlainBtn: {
    width: 60,
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  hudPlainBtnPressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.8,
  },
  hudPlainLabel: {
    marginTop: 2,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.walnut,
    textAlign: 'center',
    textShadowColor: 'rgba(255, 249, 238, 0.95)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  progressTrack: {
    width: 52,
    height: 6,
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
    width: 72,
    alignItems: 'flex-end',
    gap: 10,
    paddingTop: 2,
  },
  compassAnchor: {
    position: 'absolute',
    left: 25,
    zIndex: 9,
  },
  popupAnchor: {
    position: 'absolute',
    left: 24,
    right: 78,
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

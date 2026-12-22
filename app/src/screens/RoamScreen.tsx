import React, { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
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
import { BackArrowIcon } from '../components/icons/HutongIcons';
import { VoxelErrorBoundary } from '../components/VoxelErrorBoundary';
import {
  DISPLAY_SPOTS,
  HUTONG_ROUTES,
  PHOTO_PRIVACY_TIP,
  VOXEL_DISCLAIMER_TEXT,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import { VoxelView } from '../native/VoxelView';
import type { HutongSpot } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

type CameraZone = 'west' | 'east' | 'all';

interface RoamScreenProps {
  initialSpotId: string | null;
  initialRouteId: 'R01' | 'R02' | null;
  stampedIds: string[];
  onBack: () => void;
  onOpenStory: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
  onChangeRoute: (routeId: 'R01' | 'R02') => void;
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
    <Svg width="100%" height={270} viewBox={viewBox}>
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
              stroke={active ? COLORS.vermilionDeep : COLORS.line}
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
 * 4. 漫游中页（2.5D 示意降级视图 + 离线体素 3D 沙盘入口 + 路线导览）
 * - 使用原生组契约：import { VoxelView } from '../native/VoxelView'（props: { spotId, onClose }）
 * - 通过 VoxelErrorBoundary 捕获异常并自动降级回 2.5D 等距矢量沙盘
 * - 已移除音频播放按钮，直接呈现核准参观提示与隐私礼仪
 */
export function RoamScreen({
  initialSpotId,
  initialRouteId,
  stampedIds,
  onBack,
  onOpenStory,
  onRequestCheckin,
  onChangeRoute,
}: RoamScreenProps) {
  const insets = useSafeAreaInsets();
  const routeId = initialRouteId ?? 'R02';
  const activeRoute =
    HUTONG_ROUTES.find(r => r.id === routeId) ?? HUTONG_ROUTES[1];

  const activeStopIds = useMemo(
    () => activeRoute.stopIds.filter(isDisplaySpot),
    [activeRoute],
  );

  const displayStampedIds = useMemo(
    () => stampedIds.filter(isDisplaySpot),
    [stampedIds],
  );

  const resolvedInitialSpotId =
    initialSpotId && isDisplaySpot(initialSpotId)
      ? initialSpotId
      : activeStopIds[0] ?? DISPLAY_SPOTS[0].id;

  const [zone, setZone] = useState<CameraZone>('all');
  const [voxelOpen, setVoxelOpen] = useState(false);
  const [voxelFallbackMsg, setVoxelFallbackMsg] = useState<string | null>(null);
  const [spotId, setSpotId] = useState<string>(resolvedInitialSpotId);

  const selectedSpot = useMemo(
    () =>
      DISPLAY_SPOTS.find(s => s.id === spotId) ??
      DISPLAY_SPOTS.find(s => s.id === 'H01-P011') ??
      DISPLAY_SPOTS[0],
    [spotId],
  );

  const routeIdx = activeStopIds.indexOf(selectedSpot.id);
  const isStamped = displayStampedIds.includes(selectedSpot.id);
  const accent = STAMP_COLOR_MAP[selectedSpot.stampColor];

  const stepRoute = (delta: number) => {
    if (activeStopIds.length === 0) {
      return;
    }
    const cur = activeStopIds.indexOf(selectedSpot.id);
    const nextIdx =
      cur === -1 ? 0 : (cur + delta + activeStopIds.length) % activeStopIds.length;
    setSpotId(activeStopIds[nextIdx]);
  };

  const handleOpenVoxel = useCallback(() => {
    setVoxelFallbackMsg(null);
    setVoxelOpen(true);
  }, []);

  const handleCloseVoxel = useCallback(() => {
    setVoxelOpen(false);
  }, []);

  const handleVoxelError = useCallback(() => {
    setVoxelOpen(false);
    setVoxelFallbackMsg('离线 3D 沙盘暂不可用，已自动切换为 2.5D 等距示意视图。');
  }, []);

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      {/* 顶部轻 HUD */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回主页"
          onPress={onBack}
          style={styles.iconBtn}>
          <BackArrowIcon size={20} />
        </Pressable>

        <View style={styles.badgePill}>
          <Text style={styles.badgePillText}>{VOXEL_DISCLAIMER_TEXT}</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="打开离线 3D 沙盘"
          onPress={handleOpenVoxel}
          style={styles.modeBtn}>
          <Text style={styles.modeBtnText}>3D 沙盘</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 12 },
        ]}>
        {/* 路线切换 */}
        <View style={styles.routeSwitchRow}>
          {HUTONG_ROUTES.map(r => {
            const active = r.id === activeRoute.id;
            const validIds = r.stopIds.filter(isDisplaySpot);
            return (
              <Pressable
                key={r.id}
                onPress={() => {
                  onChangeRoute(r.id);
                  if (validIds.length > 0) {
                    setSpotId(validIds[0]);
                  }
                }}
                style={[styles.routeChip, active && styles.routeChipActive]}>
                <Text
                  style={[
                    styles.routeChipText,
                    active && styles.routeChipTextActive,
                  ]}>
                  {r.title}（{validIds.length}站）
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 路线站点进度条（严格西 → 东） */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stopStrip}>
          {activeStopIds.map((id, idx) => {
            const stop = DISPLAY_SPOTS.find(s => s.id === id);
            if (!stop) {
              return null;
            }
            const selected = stop.id === selectedSpot.id;
            const done = displayStampedIds.includes(stop.id);
            return (
              <Pressable
                key={stop.id}
                onPress={() => setSpotId(stop.id)}
                style={[
                  styles.stopPill,
                  done && styles.stopPillDone,
                  selected && styles.stopPillActive,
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

        {voxelFallbackMsg ? (
          <View style={styles.fallbackNotice}>
            <Text style={styles.fallbackNoticeText}>{voxelFallbackMsg}</Text>
          </View>
        ) : null}

        {/* 2.5D 等距示意沙盘画布（降级默认视图 + 3D 入口） */}
        <View style={styles.stageCard}>
          <VoxelDioramaSvg
            zone={zone}
            selectedId={selectedSpot.id}
            onPick={id => {
              if (isDisplaySpot(id)) {
                setSpotId(id);
              }
            }}
          />
          <View style={styles.stageFooter}>
            <Text style={styles.stageNoteText}>
              当前为 2.5D 等距矢量降级视图（无 WebGL 时自动保底）
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={handleOpenVoxel}
              style={styles.voxelEntryBtn}>
              <Text style={styles.voxelEntryText}>进入 3D</Text>
            </Pressable>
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
                style={[styles.zoneBtn, active && styles.zoneBtnActive]}>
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

        {/* 路线微花园沿途提示 */}
        {activeRoute.alongTip ? (
          <View style={styles.alongTip}>
            <Text style={styles.alongTipText}>沿途提示：{activeRoute.alongTip}</Text>
          </View>
        ) : null}

        {/* 底部选中院落与参观/隐私提示卡片（无音频按钮） */}
        <View style={styles.dockCard}>
          <View style={styles.dockHead}>
            <View style={[styles.dot, { backgroundColor: accent }]} />
            <View style={styles.dockTitleWrap}>
              <Text style={styles.dockTitle}>
                已选中：{selectedSpot.houseNumber} · {selectedSpot.name}
              </Text>
              <Text style={styles.dockSub}>
                {routeIdx >= 0
                  ? `${activeRoute.title} 第 ${routeIdx + 1}/${activeStopIds.length} 站`
                  : selectedSpot.tagline}
              </Text>
            </View>
          </View>

          {selectedSpot.visitTip ? (
            <View style={styles.tipBox}>
              <Text style={styles.tipHead}>参观提示</Text>
              <Text style={styles.tipText}>{selectedSpot.visitTip}</Text>
            </View>
          ) : null}

          <Text style={styles.privacyText}>{PHOTO_PRIVACY_TIP}</Text>

          <View style={styles.actionRow}>
            <Pressable style={styles.stepBtn} onPress={() => stepRoute(-1)}>
              <Text style={styles.stepBtnText}>上一站</Text>
            </Pressable>
            <Pressable
              style={styles.primaryBtn}
              onPress={() => onOpenStory(selectedSpot)}>
              <Text style={styles.primaryBtnText}>查看介绍</Text>
            </Pressable>
            <Pressable
              style={[
                styles.stepBtn,
                isStamped && {
                  borderColor: COLORS.pine,
                  backgroundColor: '#F1F7F2',
                },
              ]}
              onPress={() => onRequestCheckin(selectedSpot)}>
              <Text
                style={[
                  styles.stepBtnText,
                  isStamped && { color: COLORS.pine },
                ]}>
                {isStamped ? '已打卡' : '打卡'}
              </Text>
            </Pressable>
            <Pressable style={styles.stepBtn} onPress={() => stepRoute(1)}>
              <Text style={styles.stepBtnText}>下一站</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* 原生离线体素 3D 入口（带错误边界自动降级回 2.5D） */}
      <Modal
        visible={voxelOpen}
        animationType="fade"
        onRequestClose={handleCloseVoxel}>
        <View style={styles.voxelModalRoot}>
          <VoxelErrorBoundary
            onError={handleVoxelError}
            fallback={
              <View style={styles.voxelFallbackScreen}>
                <Text style={styles.voxelFallbackTitle}>
                  离线 3D 沙盘暂不可用
                </Text>
                <Text style={styles.voxelFallbackBody}>
                  已准备 2.5D 等距矢量示意视图，点击返回即可继续漫游。
                </Text>
                <Pressable
                  style={styles.voxelFallbackBtn}
                  onPress={handleVoxelError}>
                  <Text style={styles.voxelFallbackBtnText}>返回 2.5D 视图</Text>
                </Pressable>
              </View>
            }>
            <VoxelView spotId={selectedSpot.id} onClose={handleCloseVoxel} />
          </VoxelErrorBoundary>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F4ECDC',
  },
  flex: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 249, 238, 0.9)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  badgePillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  modeBtn: {
    minWidth: 64,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.slateRoof,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  modeBtnText: {
    color: COLORS.cream,
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 14,
    gap: 10,
  },
  routeSwitchRow: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  routeChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  routeChipActive: {
    backgroundColor: COLORS.vermilion,
    borderColor: COLORS.vermilionDeep,
  },
  routeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  routeChipTextActive: {
    color: COLORS.cream,
  },
  stopStrip: {
    gap: 6,
    paddingHorizontal: 2,
  },
  stopPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  stopPillDone: {
    borderColor: COLORS.pine,
    backgroundColor: '#F1F7F2',
  },
  stopPillActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  stopPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },
  stopPillTextActive: {
    color: COLORS.cream,
  },
  fallbackNotice: {
    backgroundColor: '#F3ECE0',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.ochre,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  fallbackNoticeText: {
    fontSize: 11.5,
    color: COLORS.brick,
  },
  stageCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    backgroundColor: '#F4ECDC',
    overflow: 'hidden',
  },
  stageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: 'rgba(36, 44, 44, 0.08)',
    paddingVertical: 6,
    paddingHorizontal: 12,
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
  },
  voxelEntryText: {
    color: COLORS.cream,
    fontSize: 11,
    fontWeight: '700',
  },
  zoneWrap: {
    alignSelf: 'center',
    flexDirection: 'row',
    backgroundColor: COLORS.cream,
    borderRadius: 20,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.line,
    gap: 4,
  },
  zoneBtn: {
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 16,
  },
  zoneBtnActive: {
    backgroundColor: COLORS.slateRoof,
  },
  zoneBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  zoneBtnTextActive: {
    color: COLORS.cream,
  },
  alongTip: {
    backgroundColor: '#EFE6D2',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  alongTipText: {
    fontSize: 12,
    color: COLORS.brick,
  },
  dockCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    padding: 14,
    gap: 10,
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
    backgroundColor: '#F3ECE0',
    borderLeftWidth: 3,
    borderLeftColor: COLORS.slateRoof,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 2,
  },
  tipHead: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  tipText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.brick,
  },
  privacyText: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.muted,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
  },
  stepBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.brick,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.vermilion,
    borderRadius: 18,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryBtnText: {
    color: COLORS.cream,
    fontSize: 13,
    fontWeight: '700',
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
  voxelFallbackBtn: {
    marginTop: 4,
    backgroundColor: COLORS.vermilion,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  voxelFallbackBtnText: {
    color: COLORS.cream,
    fontSize: 13.5,
    fontWeight: '700',
  },
});

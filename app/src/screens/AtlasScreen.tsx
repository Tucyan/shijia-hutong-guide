import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BeijingJiyiSeal } from '../components/icons/FormalHomeAssets';
import {
  BackArrowIcon,
  CameraIcon,
  SearchIcon,
  SpotEmblemIcon,
  StarIcon,
} from '../components/icons/HutongIcons';
import { SpotPhotoPlaceholder } from '../components/SpotPhotoPlaceholder';
import {
  DISPLAY_SPOTS,
  EXPORT_FOOTER_TEXT,
  HUTONG_ROUTES,
  PHOTO_PRIVACY_TIP,
  SPOT_PLACEHOLDER_COLORS,
  STAMP_DISCLAIMER_TEXT,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import { exportCard } from '../native/media';
import type { HutongSpot } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

type AtlasFilter = 'all' | 'stamped' | 'pending' | 'R01' | 'R02';

interface AtlasScreenProps {
  stampedIds: string[];
  favoriteIds: string[];
  onBack: () => void;
  onOpenSearch: () => void;
  onOpenStory: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
  onNotify: (msg: string) => void;
}

function getPlaceholderColor(spotId: string): string {
  return SPOT_PLACEHOLDER_COLORS[spotId] ?? '#B8AE9E';
}

/**
 * 2. 图鉴页（严格展示 10 处 verified 点位、独有矢量图案、无字纯色实拍占位与海报导出）
 * - 打卡状态统一交由 App 层通过 onRequestCheckin 处理
 * - 分享海报通过 ../native/media 的 exportCard(ref.current, 'share' | 'save') 截取非折叠 View
 */
export function AtlasScreen({
  stampedIds,
  favoriteIds,
  onBack,
  onOpenSearch,
  onOpenStory,
  onRequestCheckin,
  onNotify,
}: AtlasScreenProps) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<AtlasFilter>('all');
  const [activeSpot, setActiveSpot] = useState<HutongSpot | null>(null);
  const [posterOpen, setPosterOpen] = useState(false);
  const [exportingMode, setExportingMode] = useState<'share' | 'save' | null>(
    null,
  );
  const posterRef = useRef<View | null>(null);

  const displayStampedIds = useMemo(
    () => stampedIds.filter(isDisplaySpot),
    [stampedIds],
  );
  const displayFavoriteIds = useMemo(
    () => favoriteIds.filter(isDisplaySpot),
    [favoriteIds],
  );

  const progress = Math.round(
    (displayStampedIds.length / DISPLAY_SPOTS.length) * 100,
  );

  const filteredSpots = useMemo(() => {
    if (filter === 'stamped') {
      return DISPLAY_SPOTS.filter(s => displayStampedIds.includes(s.id));
    }
    if (filter === 'pending') {
      return DISPLAY_SPOTS.filter(s => !displayStampedIds.includes(s.id));
    }
    if (filter === 'R01' || filter === 'R02') {
      const route = HUTONG_ROUTES.find(r => r.id === filter);
      return route
        ? route.stopIds
            .filter(isDisplaySpot)
            .map(id => DISPLAY_SPOTS.find(s => s.id === id))
            .filter((s): s is HutongSpot => Boolean(s))
        : DISPLAY_SPOTS;
    }
    return DISPLAY_SPOTS;
  }, [filter, displayStampedIds]);

  const nextPendingSpot =
    DISPLAY_SPOTS.find(s => !displayStampedIds.includes(s.id)) ??
    DISPLAY_SPOTS[0];

  const filterTabs: { id: AtlasFilter; label: string }[] = [
    { id: 'all', label: `全部 ${DISPLAY_SPOTS.length}` },
    { id: 'stamped', label: `已亮 ${displayStampedIds.length}` },
    {
      id: 'pending',
      label: `待亮 ${DISPLAY_SPOTS.length - displayStampedIds.length}`,
    },
    { id: 'R01', label: '名人线' },
    { id: 'R02', label: '声音线' },
  ];

  const handleExportPoster = async (mode: 'share' | 'save') => {
    if (exportingMode !== null) {
      return;
    }
    if (!posterRef.current) {
      onNotify('海报视图尚未准备就绪，请稍后重试');
      return;
    }
    try {
      setExportingMode(mode);
      await exportCard(posterRef.current, mode);
      onNotify(mode === 'share' ? '已调起图鉴海报分享' : '图鉴海报已保存');
    } catch (err) {
      const reason =
        err instanceof Error && err.message ? `：${err.message}` : '';
      onNotify(`${mode === 'share' ? '分享' : '保存'}失败${reason}`);
    } finally {
      setExportingMode(null);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      {/* 顶部栏 */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回主页"
          onPress={onBack}
          style={styles.iconBtn}>
          <BackArrowIcon size={20} />
        </Pressable>
        <Text style={styles.topTitle}>胡同图鉴</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="搜索院落"
          onPress={onOpenSearch}
          style={styles.iconBtn}>
          <SearchIcon size={18} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 84 },
        ]}>
        {/* 青灰深色成就横幅 */}
        <View style={styles.banner}>
          <View style={styles.bannerLeft}>
            <Text style={styles.bannerTitle}>史家胡同集章志</Text>
            <View style={styles.bannerProgressTrack}>
              <View
                style={[styles.bannerProgressFill, { width: `${progress}%` }]}
              />
            </View>
            <View style={styles.bannerMetaRow}>
              <StarIcon size={14} filled />
              <Text style={styles.bannerSub}>
                已点亮 {displayStampedIds.length} / {DISPLAY_SPOTS.length} · 收藏{' '}
                {displayFavoriteIds.length}
              </Text>
            </View>
          </View>
          <BeijingJiyiSeal size={52} variant="baiwen" />
        </View>

        {/* 路线成就章 */}
        <View style={styles.routeBadgeRow}>
          {HUTONG_ROUTES.map(route => {
            const validStopIds = route.stopIds.filter(isDisplaySpot);
            const doneCount = validStopIds.filter(id =>
              displayStampedIds.includes(id),
            ).length;
            const complete =
              validStopIds.length > 0 && doneCount === validStopIds.length;
            return (
              <Pressable
                key={route.id}
                onPress={() => setFilter(route.id)}
                style={[
                  styles.routeBadgeCard,
                  complete && styles.routeBadgeDone,
                ]}>
                <View style={styles.routeBadgeTop}>
                  <Text style={styles.routeBadgeName}>{route.title}</Text>
                  <Text
                    style={[
                      styles.routeBadgeCount,
                      complete && { color: COLORS.pine },
                    ]}>
                    {doneCount}/{validStopIds.length}
                  </Text>
                </View>
                <Text style={styles.routeBadgeHint}>
                  {complete ? `已获「${route.badgeLabel}」` : route.badgeLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 筛选条 */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          {filterTabs.map(t => {
            const active = filter === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setFilter(t.id)}
                style={[styles.filterPill, active && styles.filterPillActive]}>
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 2 列 × 5 行精致风物卡片网格（独有矢量徽章 + 无字纯色实拍占位块） */}
        <View style={styles.woodFrame}>
          <View style={styles.grid}>
            {filteredSpots.map(spot => {
              const done = displayStampedIds.includes(spot.id);
              const tint = STAMP_COLOR_MAP[spot.stampColor];
              return (
                <View
                  key={spot.id}
                  style={[
                    styles.cell,
                    done
                      ? { borderColor: COLORS.gold, backgroundColor: '#FFFDF5' }
                      : styles.cellLocked,
                  ]}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${spot.houseNumber} ${spot.name} ${
                      done ? '已点亮' : '未点亮'
                    }`}
                    onPress={() => setActiveSpot(spot)}
                    style={({ pressed }) => [
                      styles.cellHeaderPress,
                      pressed && styles.cellPressed,
                    ]}>
                    <SpotEmblemIcon
                      spotId={spot.id}
                      motif={spot.motif}
                      color={spot.stampColor}
                      size={62}
                      lit={done}
                    />
                    <Text
                      style={[styles.cellLabel, done && { color: tint }]}
                      numberOfLines={1}>
                      {spot.houseNumber} · {spot.shortLabel}
                    </Text>
                    <Text
                      style={[
                        styles.cellStatus,
                        done && { color: COLORS.pine },
                      ]}>
                      {done ? '已点亮' : '待打卡'}
                    </Text>
                  </Pressable>

                  {/* 实拍图无字纯色矩形占位（点击放大） */}
                  <SpotPhotoPlaceholder
                    color={getPlaceholderColor(spot.id)}
                    spotTitle={`${spot.houseNumber} · ${spot.name}`}
                    height={38}
                    borderRadius={7}
                    testID={`atlas-placeholder-${spot.id}`}
                  />
                </View>
              );
            })}
          </View>
          {filteredSpots.length === 0 ? (
            <Text style={styles.emptyText}>当前筛选下暂无院落</Text>
          ) : null}
        </View>

        <Text style={styles.disclaimer}>{STAMP_DISCLAIMER_TEXT}</Text>
      </ScrollView>

      {/* 底部双按钮栏 */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}>
        <Pressable
          style={({ pressed }) => [
            styles.primaryAction,
            pressed && styles.actionPressed,
          ]}
          onPress={() => onRequestCheckin(nextPendingSpot)}>
          <CameraIcon size={17} color={COLORS.cream} />
          <Text style={styles.primaryActionText}>拍照点亮印章</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryAction}
          onPress={() => setPosterOpen(true)}>
          <Text style={styles.secondaryActionText}>分享图鉴</Text>
        </Pressable>
      </View>

      {/* 单点操作弹窗 */}
      <Modal
        visible={activeSpot !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveSpot(null)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setActiveSpot(null)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            {activeSpot ? (
              <>
                <View style={styles.spotSheetHead}>
                  <SpotEmblemIcon
                    spotId={activeSpot.id}
                    motif={activeSpot.motif}
                    color={activeSpot.stampColor}
                    size={58}
                    lit={displayStampedIds.includes(activeSpot.id)}
                  />
                  <View style={styles.spotSheetTitleWrap}>
                    <Text style={styles.spotSheetTitle}>
                      {activeSpot.houseNumber} · {activeSpot.name}
                    </Text>
                    <Text style={styles.spotSheetSub}>
                      {activeSpot.tagline}
                    </Text>
                  </View>
                </View>

                <SpotPhotoPlaceholder
                  color={getPlaceholderColor(activeSpot.id)}
                  spotTitle={`${activeSpot.houseNumber} · ${activeSpot.name}`}
                  height={92}
                  showCaption
                  borderRadius={10}
                  testID="atlas-modal-placeholder"
                />

                {activeSpot.visitTip ? (
                  <View style={styles.tipBox}>
                    <Text style={styles.tipHead}>参观提示</Text>
                    <Text style={styles.tipText}>{activeSpot.visitTip}</Text>
                  </View>
                ) : null}

                <Text style={styles.privacyHint}>{PHOTO_PRIVACY_TIP}</Text>

                <View style={styles.spotSheetBtns}>
                  <Pressable
                    style={styles.secondaryAction}
                    onPress={() => {
                      const s = activeSpot;
                      setActiveSpot(null);
                      onOpenStory(s);
                    }}>
                    <Text style={styles.secondaryActionText}>查看介绍</Text>
                  </Pressable>
                  <Pressable
                    style={styles.primaryAction}
                    onPress={() => {
                      const s = activeSpot;
                      setActiveSpot(null);
                      onRequestCheckin(s);
                    }}>
                    <CameraIcon size={15} color={COLORS.cream} />
                    <Text style={styles.primaryActionText}>
                      {displayStampedIds.includes(activeSpot.id)
                        ? '再次打卡'
                        : '拍照打卡'}
                    </Text>
                  </Pressable>
                </View>
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* 图鉴分享海报弹窗（非折叠 View，调用 exportCard 导出） */}
      <Modal
        visible={posterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPosterOpen(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPosterOpen(false)}>
          <Pressable style={styles.posterCard} onPress={() => {}}>
            <View style={styles.posterTopRow}>
              <Text style={styles.posterHead}>集章图鉴海报</Text>
              <Pressable
                hitSlop={10}
                accessibilityLabel="关闭海报预览"
                onPress={() => setPosterOpen(false)}>
                <Text style={styles.posterClose}>×</Text>
              </Pressable>
            </View>

            {/* collapsable={false} 保障安卓端 ViewShot 完整截取 */}
            <View
              ref={posterRef}
              collapsable={false}
              testID="atlas-poster-canvas"
              style={styles.posterCanvas}>
              <View style={styles.posterBanner}>
                <View style={styles.posterBannerText}>
                  <Text style={styles.posterBrand}>史家胡同 · 漫游志</Text>
                  <Text style={styles.posterSub}>
                    十处核验风物 · 西起东四南大街
                  </Text>
                </View>
                <BeijingJiyiSeal size={42} variant="baiwen" />
              </View>

              <View style={styles.posterProgressWrap}>
                <View style={styles.posterProgressTrack}>
                  <View
                    style={[
                      styles.posterProgressFill,
                      { width: `${progress}%` },
                    ]}
                  />
                </View>
                <Text style={styles.posterCount}>
                  已收集 {displayStampedIds.length} / {DISPLAY_SPOTS.length}{' '}
                  枚原创电子章
                </Text>
              </View>

              <View style={styles.posterGrid}>
                {DISPLAY_SPOTS.map(s => {
                  const done = displayStampedIds.includes(s.id);
                  return (
                    <View
                      key={s.id}
                      style={[
                        styles.posterItem,
                        done && styles.posterItemDone,
                      ]}>
                      <SpotEmblemIcon
                        spotId={s.id}
                        motif={s.motif}
                        color={s.stampColor}
                        size={38}
                        lit={done}
                      />
                      <Text
                        style={[
                          styles.posterItemLabel,
                          done && { color: STAMP_COLOR_MAP[s.stampColor] },
                        ]}
                        numberOfLines={1}>
                        {s.houseNumber}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.posterRouteSummary}>
                {HUTONG_ROUTES.map(route => {
                  const validIds = route.stopIds.filter(isDisplaySpot);
                  const doneCount = validIds.filter(id =>
                    displayStampedIds.includes(id),
                  ).length;
                  return (
                    <Text key={route.id} style={styles.posterRouteText}>
                      {route.title} {doneCount}/{validIds.length}
                    </Text>
                  );
                })}
              </View>

              <View style={styles.posterFootWrap}>
                <Text style={styles.posterFoot}>{STAMP_DISCLAIMER_TEXT}</Text>
                <Text style={styles.posterFoot}>{EXPORT_FOOTER_TEXT}</Text>
              </View>
            </View>

            <View style={styles.posterActions}>
              <Pressable
                accessibilityRole="button"
                disabled={exportingMode !== null}
                style={[
                  styles.secondaryAction,
                  exportingMode !== null && styles.disabledBtn,
                ]}
                onPress={() => {
                  handleExportPoster('save');
                }}>
                <Text style={styles.secondaryActionText}>
                  {exportingMode === 'save' ? '保存中…' : '保存海报'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={exportingMode !== null}
                style={[
                  styles.primaryAction,
                  exportingMode !== null && styles.disabledBtn,
                ]}
                onPress={() => {
                  handleExportPoster('share');
                }}>
                <Text style={styles.primaryActionText}>
                  {exportingMode === 'share' ? '导出中…' : '分享海报'}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.paper,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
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
  topTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    gap: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: COLORS.brick,
    borderRadius: 16,
    padding: 15,
    borderBottomWidth: 3,
    borderBottomColor: '#192A2A',
  },
  bannerLeft: {
    flex: 1,
    gap: 8,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.cream,
    fontFamily: SERIF_FONT,
  },
  bannerProgressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 249, 238, 0.2)',
    overflow: 'hidden',
  },
  bannerProgressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: COLORS.ginkgoGold,
  },
  bannerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bannerSub: {
    fontSize: 12,
    color: '#EAE2D2',
  },
  routeBadgeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  routeBadgeCard: {
    flex: 1,
    backgroundColor: COLORS.cream,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 10,
    gap: 3,
  },
  routeBadgeDone: {
    borderColor: COLORS.pine,
    backgroundColor: '#F1F7F2',
  },
  routeBadgeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeBadgeName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brick,
  },
  routeBadgeCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  routeBadgeHint: {
    fontSize: 11,
    color: COLORS.muted,
  },
  filterRow: {
    gap: 6,
    paddingVertical: 2,
    paddingRight: 4,
  },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  filterPillActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  filterText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  filterTextActive: {
    color: COLORS.cream,
  },
  woodFrame: {
    backgroundColor: '#F6EEDF',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#C4A882',
    padding: 10,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  cell: {
    width: '48.6%',
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 9,
    gap: 8,
  },
  cellLocked: {
    borderStyle: 'dashed',
    borderColor: '#CFC4AF',
    backgroundColor: '#F3ECE0',
  },
  cellHeaderPress: {
    alignItems: 'center',
    gap: 3,
  },
  cellPressed: {
    transform: [{ scale: 0.97 }],
  },
  cellLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#6E6458',
  },
  cellStatus: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#9B907E',
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 13,
    color: COLORS.muted,
    paddingVertical: 24,
  },
  disclaimer: {
    fontSize: 11,
    color: '#8D8377',
    textAlign: 'center',
    marginTop: 2,
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 14,
    paddingTop: 10,
    backgroundColor: 'rgba(250, 247, 237, 0.96)',
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    flexDirection: 'row',
    gap: 10,
  },
  primaryAction: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.vermilion,
    borderRadius: 22,
    paddingVertical: 11,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryActionText: {
    color: COLORS.cream,
    fontSize: 13.5,
    fontWeight: '700',
  },
  secondaryAction: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cream,
    borderRadius: 22,
    paddingVertical: 11,
    borderWidth: 1.2,
    borderColor: '#CBBFA6',
  },
  secondaryActionText: {
    color: COLORS.brick,
    fontSize: 13.5,
    fontWeight: '700',
  },
  actionPressed: {
    transform: [{ translateY: 1 }],
  },
  disabledBtn: {
    opacity: 0.6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 356,
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    gap: 12,
  },
  spotSheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  spotSheetTitleWrap: {
    flex: 1,
    gap: 3,
  },
  spotSheetTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.brick,
  },
  spotSheetSub: {
    fontSize: 12.5,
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
  privacyHint: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.muted,
  },
  spotSheetBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  posterCard: {
    width: '100%',
    maxWidth: 344,
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    gap: 12,
  },
  posterTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  posterHead: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  posterClose: {
    fontSize: 22,
    lineHeight: 22,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  posterCanvas: {
    backgroundColor: COLORS.paper,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#C4A882',
    padding: 14,
    gap: 10,
  },
  posterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: COLORS.brick,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  posterBannerText: {
    flex: 1,
    gap: 2,
  },
  posterBrand: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.cream,
    fontFamily: SERIF_FONT,
  },
  posterSub: {
    fontSize: 10.5,
    color: '#E7DEC9',
  },
  posterProgressWrap: {
    gap: 5,
  },
  posterProgressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E5DCC8',
    overflow: 'hidden',
  },
  posterProgressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: COLORS.vermilion,
  },
  posterCount: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brick,
    textAlign: 'center',
  },
  posterGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 6,
  },
  posterItem: {
    width: '18.6%',
    alignItems: 'center',
    paddingVertical: 5,
    paddingHorizontal: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E0D6C1',
    backgroundColor: '#F3ECE0',
    gap: 2,
  },
  posterItemDone: {
    borderColor: COLORS.gold,
    backgroundColor: '#FFFDF5',
  },
  posterItemLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#8D8377',
  },
  posterRouteSummary: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.line,
  },
  posterRouteText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.slateRoof,
  },
  posterFootWrap: {
    alignItems: 'center',
    gap: 2,
  },
  posterFoot: {
    fontSize: 9.5,
    color: COLORS.muted,
    textAlign: 'center',
  },
  posterActions: {
    flexDirection: 'row',
    gap: 10,
  },
});

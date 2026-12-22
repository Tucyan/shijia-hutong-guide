import React, { useMemo, useState } from 'react';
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
  LockedGateSilhouette,
  SearchIcon,
  SpotEmblemIcon,
  StarIcon,
} from '../components/icons/HutongIcons';
import {
  EXPORT_FOOTER_TEXT,
  HUTONG_ROUTES,
  HUTONG_SPOTS,
  STAMP_DISCLAIMER_TEXT,
} from '../data/hutongPreviewData';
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

/**
 * 2. 图鉴页（整合 POI 列表、收藏进度、路线成就章与拍照打卡）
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

  const progress = Math.round((stampedIds.length / HUTONG_SPOTS.length) * 100);

  const filteredSpots = useMemo(() => {
    if (filter === 'stamped') {
      return HUTONG_SPOTS.filter(s => stampedIds.includes(s.id));
    }
    if (filter === 'pending') {
      return HUTONG_SPOTS.filter(s => !stampedIds.includes(s.id));
    }
    if (filter === 'R01' || filter === 'R02') {
      const route = HUTONG_ROUTES.find(r => r.id === filter);
      return route
        ? route.stopIds
            .map(id => HUTONG_SPOTS.find(s => s.id === id))
            .filter((s): s is HutongSpot => Boolean(s))
        : HUTONG_SPOTS;
    }
    return HUTONG_SPOTS;
  }, [filter, stampedIds]);

  const nextPendingSpot =
    HUTONG_SPOTS.find(s => !stampedIds.includes(s.id)) ?? HUTONG_SPOTS[0];

  const filterTabs: { id: AtlasFilter; label: string }[] = [
    { id: 'all', label: `全部 ${HUTONG_SPOTS.length}` },
    { id: 'stamped', label: `已亮 ${stampedIds.length}` },
    { id: 'pending', label: `待亮 ${HUTONG_SPOTS.length - stampedIds.length}` },
    { id: 'R01', label: '名人线' },
    { id: 'R02', label: '声音线' },
  ];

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
        {/* 青灰深色成就横幅（呼应 05-game-stamps.jpg + 白文印） */}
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
                已点亮 {stampedIds.length} / {HUTONG_SPOTS.length} · 收藏{' '}
                {favoriteIds.length}
              </Text>
            </View>
          </View>
          <BeijingJiyiSeal size={52} variant="baiwen" />
        </View>

        {/* 路线成就章 */}
        <View style={styles.routeBadgeRow}>
          {HUTONG_ROUTES.map(route => {
            const doneCount = route.stopIds.filter(id =>
              stampedIds.includes(id),
            ).length;
            const complete = doneCount === route.stopIds.length;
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
                    {doneCount}/{route.stopIds.length}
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

        {/* 3 列原创矢量印章木框网格 */}
        <View style={styles.woodFrame}>
          <View style={styles.grid}>
            {filteredSpots.map(spot => {
              const done = stampedIds.includes(spot.id);
              const tint = STAMP_COLOR_MAP[spot.stampColor];
              return (
                <Pressable
                  key={spot.id}
                  onPress={() => setActiveSpot(spot)}
                  style={({ pressed }) => [
                    styles.cell,
                    done
                      ? { borderColor: COLORS.gold, backgroundColor: '#FFFDF5' }
                      : styles.cellLocked,
                    pressed && styles.cellPressed,
                  ]}>
                  {done ? (
                    <SpotEmblemIcon
                      motif={spot.motif}
                      color={spot.stampColor}
                      size={52}
                    />
                  ) : (
                    <LockedGateSilhouette size={46} />
                  )}
                  <Text
                    style={[styles.cellLabel, done && { color: tint }]}
                    numberOfLines={1}>
                    {spot.houseNumber.replace('号', '')}{' '}
                    {done ? spot.shortLabel : ''}
                  </Text>
                  {!done ? (
                    <Text style={styles.cellSub} numberOfLines={1}>
                      {spot.shortLabel}
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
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
                    motif={activeSpot.motif}
                    color={activeSpot.stampColor}
                    size={54}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.spotSheetTitle}>
                      {activeSpot.houseNumber} · {activeSpot.name}
                    </Text>
                    <Text style={styles.spotSheetSub}>
                      {activeSpot.tagline}
                    </Text>
                  </View>
                </View>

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
                      {stampedIds.includes(activeSpot.id)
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

      {/* 图鉴长图导出预览 */}
      <Modal
        visible={posterOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPosterOpen(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPosterOpen(false)}>
          <Pressable style={styles.posterCard} onPress={() => {}}>
            <Text style={styles.posterHead}>史家胡同 · 集章图鉴长图预览</Text>
            <View style={styles.posterCanvas}>
              <View style={styles.posterMiniGrid}>
                {HUTONG_SPOTS.slice(0, 15).map(s => {
                  const done = stampedIds.includes(s.id);
                  return (
                    <View
                      key={s.id}
                      style={[
                        styles.posterDot,
                        done && {
                          backgroundColor: STAMP_COLOR_MAP[s.stampColor],
                          borderColor: STAMP_COLOR_MAP[s.stampColor],
                        },
                      ]}>
                      <Text
                        style={[
                          styles.posterDotText,
                          done && { color: COLORS.cream },
                        ]}>
                        {done ? s.stampWord.slice(0, 1) : '·'}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <Text style={styles.posterCount}>
                已收集 {stampedIds.length} / {HUTONG_SPOTS.length} 枚原创电子章
              </Text>
              <Text style={styles.posterFoot}>{EXPORT_FOOTER_TEXT}</Text>
            </View>
            <Pressable
              style={styles.primaryAction}
              onPress={() => {
                setPosterOpen(false);
                onNotify('原型模式：真机将通过 ViewShot 导出高清图鉴长图');
              }}>
              <Text style={styles.primaryActionText}>保存长图（原型示意）</Text>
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
    paddingHorizontal: 10,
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
    width: '31.5%',
    aspectRatio: 0.9,
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  cellLocked: {
    borderStyle: 'dashed',
    borderColor: '#CFC4AF',
    backgroundColor: '#F3ECE0',
  },
  cellPressed: {
    transform: [{ scale: 0.97 }],
  },
  cellLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#8D8377',
  },
  cellSub: {
    fontSize: 10,
    color: '#A19686',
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
    flex: 1.35,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    gap: 14,
  },
  spotSheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  spotSheetBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  posterCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    gap: 12,
  },
  posterHead: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.brick,
    textAlign: 'center',
    fontFamily: SERIF_FONT,
  },
  posterCanvas: {
    backgroundColor: COLORS.paper,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 14,
    gap: 10,
    alignItems: 'center',
  },
  posterMiniGrid: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
  },
  posterDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: '#CFC4AF',
    backgroundColor: '#EFE8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  posterDotText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#A19686',
    fontFamily: SERIF_FONT,
  },
  posterCount: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  posterFoot: {
    fontSize: 10.5,
    color: COLORS.muted,
  },
});

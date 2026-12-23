import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import {
  GameButton,
  PaperTextureOverlay,
  TactileIconBtn,
  WashiTapeStrip,
  useOptionalAppData,
} from './GamePrimitives';
import {
  BackArrowIcon,
  CameraIcon,
  SearchIcon,
  SpotEmblemIcon,
} from './icons/HutongIcons';
import { PaperHintGlyph, getMapPlacementForSpot } from './icons/MapArtwork';
import {
  DISPLAY_SPOTS,
  EAST_PENDING_NOTE,
  HUTONG_OVERVIEW,
  PHOTO_PRIVACY_TIP,
  STAMP_DISCLAIMER_TEXT,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import {
  COLORS,
  RADII,
  SERIF_FONT,
  SHADOWS,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

const EMPTY_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };

/** 胡同概览全屏页（优先消费 AppDataProvider SQLite 数据，覆盖 FUNC-CORE-01） */
export function HutongOverviewModal({
  onOpenStory,
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenStory: (spot: HutongSpot) => void;
}) {
  const insets = useContext(SafeAreaInsetsContext) ?? EMPTY_INSETS;
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!visible) setExpanded(false);
  }, [visible]);
  const appData = useOptionalAppData();
  const route = appData?.overviewRoute;
  const dbOverview = appData?.overview;

  const displaySpots = useMemo(() => {
    const source =
      appData?.spots && appData.spots.length > 0
        ? appData.spots
        : DISPLAY_SPOTS;
    return source.filter(s => isDisplaySpot(s.id));
  }, [appData?.spots]);

  const name = dbOverview?.name || HUTONG_OVERVIEW.name;
  const district = dbOverview
    ? `${dbOverview.district} · ${dbOverview.subdistrict}`
    : HUTONG_OVERVIEW.district;
  const span = dbOverview
    ? `西起东四南大街，东至朝阳门南小街，全长约 ${Math.round(dbOverview.lengthOfficialM)} 米`
    : HUTONG_OVERVIEW.span;
  const origin = dbOverview?.originNote || HUTONG_OVERVIEW.origin;
  const transit: string[] =
    dbOverview?.transit && dbOverview.transit.length > 0
      ? dbOverview.transit.map(item => {
          const distParts: string[] = [];
          if (typeof item.distanceToWestM === 'number') {
            distParts.push(`距西口直线约 ${Math.round(item.distanceToWestM)} 米`);
          }
          if (typeof item.distanceToMuseumM === 'number') {
            distParts.push(
              `距博物馆直线约 ${Math.round(item.distanceToMuseumM)} 米`,
            );
          }
          const suffix =
            distParts.length > 0
              ? `（${distParts.join('，')}）`
              : item.note
              ? `（${item.note}）`
              : '';
          return `${item.station}${suffix}`;
        })
      : [...HUTONG_OVERVIEW.transit];
  const etiquette =
    dbOverview?.etiquette && dbOverview.etiquette.length > 0
      ? dbOverview.etiquette
      : HUTONG_OVERVIEW.etiquette;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <View
        style={[
          styles.fullScreen,
          {
            paddingTop: Math.max(insets.top, 8),
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <PaperTextureOverlay opacity={0.08} />

        <View style={styles.fullHeader}>
          <TactileIconBtn accessibilityLabel="关闭概览" onPress={onClose}>
            <BackArrowIcon size={20} />
          </TactileIconBtn>
          <Text style={styles.fullHeaderTitle} numberOfLines={1}>
            胡同概览
          </Text>
          <View style={styles.fullHeaderSpacer} />
        </View>

        <ScrollView
          style={styles.fullScroll}
          contentContainerStyle={[
            styles.overviewScrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}
          showsVerticalScrollIndicator={false}>
          <View style={styles.overviewHeroCard}>
            <WashiTapeStrip
              color={COLORS.washiGold}
              width={56}
              rotate="-4deg"
              style={styles.heroTape}
            />
            <Text style={styles.overviewHeroTitle}>{name}</Text>
            <Text style={styles.meta}>{district}</Text>
            <Text style={styles.para}>{span}</Text>
          </View>

          {route && (
            <View style={styles.walk}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="推荐走法"
                accessibilityState={{ expanded }}
                onPress={() => setExpanded(prev => !prev)}
                style={styles.walkHead}>
                <Text style={styles.walkTitle}>推荐走法</Text>
                <Text style={styles.walkDirection}>
                  西 → 东 · {route.stops.length} 站　{expanded ? '收起' : '展开'}
                </Text>
              </Pressable>
              <Text style={styles.walkSummary}>{route.title}</Text>
              {expanded &&
                route.stops.map(stop => {
                  const spot = displaySpots.find(item => item.id === stop.poiId);
                  if (!spot) return null;
                  const label = spot.shortLabel.startsWith(spot.houseNumber)
                    ? spot.shortLabel
                    : `${spot.houseNumber} · ${spot.shortLabel}`;
                  return (
                    <Pressable
                      key={stop.poiId}
                      accessibilityRole="button"
                      accessibilityLabel={`第${stop.stopOrder}站，${label}，查看介绍`}
                      onPress={() => onOpenStory(spot)}
                      style={({ pressed }) => [
                        styles.walkStop,
                        pressed && styles.walkPressed,
                      ]}>
                      <Text style={styles.walkNumber}>{stop.stopOrder}</Text>
                      <View style={styles.walkInfo}>
                        <Text style={styles.walkTitle}>{label}</Text>
                        <Text style={styles.walkTip}>{stop.tip}</Text>
                      </View>
                      <Text style={styles.walkArrow}>›</Text>
                    </Pressable>
                  );
                })}
            </View>
          )}

          <View style={styles.sectionCard}>
            <Text style={styles.sectionHead}>胡同起源</Text>
            <Text style={styles.para}>{origin}</Text>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionHead}>交通接驳</Text>
            {transit.map(line => (
              <Text key={line} style={styles.bullet}>
                · {line}
              </Text>
            ))}
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionHead}>
              漫游说明（共 {displaySpots.length} 处已核验院落）
            </Text>
            <View style={styles.noteBox}>
              <View style={styles.noteIconWrap}>
                <PaperHintGlyph
                  variant="east"
                  size={15}
                  color={COLORS.slateRoof}
                />
              </View>
              <Text style={styles.noteText}>
                由西口（东四南大街）向东沿街自由漫游，展示 {displaySpots.length}{' '}
                处已核验院落。{EAST_PENDING_NOTE}。进入漫游时从地图当前位置出发。
              </Text>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionHead}>24 号博物馆开放提示</Text>
            <View style={styles.noteBox}>
              <View style={styles.noteIconWrap}>
                <PaperHintGlyph
                  variant="tip"
                  size={15}
                  color={COLORS.slateRoof}
                />
              </View>
              <Text style={styles.noteText}>{HUTONG_OVERVIEW.museumRule}</Text>
            </View>
          </View>

          <View style={styles.sectionCard}>
            <Text style={styles.sectionHead}>活态社区礼仪</Text>
            {etiquette.map(line => (
              <Text key={line} style={styles.bullet}>
                · {line}
              </Text>
            ))}
          </View>

          <View style={styles.overviewFooter}>
            <GameButton
              label="知道了"
              variant="vermilion"
              compact
              onPress={onClose}
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

/** 名称/门牌/简介/参观提示全屏搜索页（接入 SQLite searchSpots，独立单测自动回退 DISPLAY_SPOTS） */
export function SpotSearchModal({
  visible,
  stampedIds,
  onClose,
  onSelectSpot,
}: {
  visible: boolean;
  stampedIds: string[];
  onClose: () => void;
  onSelectSpot: (spot: HutongSpot) => void;
}) {
  const insets = useContext(SafeAreaInsetsContext) ?? EMPTY_INSETS;
  const appData = useOptionalAppData();
  const [query, setQuery] = useState('');
  const [remoteResults, setRemoteResults] = useState<HutongSpot[] | null>(null);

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

  const displayStampedIds = useMemo(
    () => stampedIds.filter(id => displayIdSet.has(id)),
    [stampedIds, displayIdSet],
  );

  // 接入真实 SQLite LIKE 搜索（有 Provider 时）
  useEffect(() => {
    if (!visible || !appData?.searchSpots) {
      setRemoteResults(null);
      return;
    }
    let cancelled = false;
    appData
      .searchSpots(query)
      .then(list => {
        if (!cancelled) {
          setRemoteResults(list.filter(s => isDisplaySpot(s.id)));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteResults(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [visible, query, appData]);

  const localResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return displaySpots;
    }
    return displaySpots.filter(s =>
      `${s.houseNumber} ${s.name} ${s.shortLabel} ${s.tagline} ${
        s.visitTip ?? ''
      } ${s.storyPages.join(' ')}`
        .toLowerCase()
        .includes(q),
    );
  }, [displaySpots, query]);

  const results = remoteResults ?? localResults;
  const hotWords = ['24号', '博物馆', '人艺', '好园', '小学', '47号', '11号'];

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[
          styles.fullScreen,
          {
            paddingTop: Math.max(insets.top, 8),
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
        ]}>
        <PaperTextureOverlay opacity={0.08} />

        <View style={styles.fullHeader}>
          <TactileIconBtn accessibilityLabel="关闭搜索" onPress={onClose}>
            <BackArrowIcon size={20} />
          </TactileIconBtn>
          <Text style={styles.fullHeaderTitle} numberOfLines={1}>
            搜索院落
          </Text>
          <View style={styles.fullHeaderSpacer} />
        </View>

        <View style={styles.searchControls}>
          <View style={styles.searchBar}>
            <SearchIcon size={15} color={COLORS.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="搜门牌、院名、人物或提示"
              placeholderTextColor="#9C9182"
              returnKeyType="search"
              style={styles.searchInput}
            />
            {query ? (
              <Pressable hitSlop={8} onPress={() => setQuery('')}>
                <Text style={styles.clearText}>清空</Text>
              </Pressable>
            ) : null}
          </View>

          <View style={styles.hotRow}>
            {hotWords.map(w => (
              <Pressable
                key={w}
                onPress={() => setQuery(w)}
                style={({ pressed }) => [
                  styles.hotChip,
                  pressed && styles.chipPressed,
                ]}>
                <Text style={styles.hotChipText}>{w}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.resultCountText}>
            共找到 {results.length} 处展示院落
          </Text>
        </View>

        <ScrollView
          style={styles.fullScroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.searchScrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 12 },
          ]}>
          {results.length === 0 ? (
            <Text style={styles.emptyText}>
              未找到匹配“{query}”的院落，试试门牌号、“博物馆”或“人艺”。
            </Text>
          ) : (
            results.map(spot => {
              const done = displayStampedIds.includes(spot.id);
              const placement = getMapPlacementForSpot(spot);
              return (
                <Pressable
                  key={spot.id}
                  onPress={() => {
                    onSelectSpot(spot);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.resultRow,
                    pressed && styles.resultRowPressed,
                  ]}>
                  <SpotEmblemIcon
                    spotId={spot.id}
                    motif={spot.motif}
                    color={spot.stampColor}
                    size={38}
                    lit={done}
                  />
                  <View style={styles.resultMain}>
                    <Text style={styles.resultTitle}>
                      {spot.houseNumber} · {spot.name}
                    </Text>
                    <Text style={styles.resultSub} numberOfLines={1}>
                      {spot.tagline}
                    </Text>
                  </View>
                  <View style={styles.resultRight}>
                    <Text
                      style={[
                        styles.resultBadge,
                        done && { color: COLORS.pine },
                      ]}>
                      {done ? '已打卡' : '查看 ›'}
                    </Text>
                    <Text style={styles.resultMeta}>
                      {placement ? '地图定位' : '详情卡'}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** 拍照打卡隐私礼仪确认弹窗（已对齐真实 ShijiaMedia 拍照 / 相册） */
export function CheckinPrivacyModal({
  visible,
  spot,
  isStamped,
  onClose,
  onConfirmStamp,
}: {
  visible: boolean;
  spot: HutongSpot | null;
  isStamped: boolean;
  onClose: () => void;
  onConfirmStamp: (spot: HutongSpot, source: 'camera' | 'album') => void;
}) {
  if (!spot) {
    return null;
  }
  const accent = STAMP_COLOR_MAP[spot.stampColor];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <WashiTapeStrip
            color={COLORS.washiRose}
            width={52}
            rotate="-4deg"
            style={styles.cardTape}
          />
          <View style={styles.headRow}>
            <Text style={styles.title}>
              {isStamped ? '更新打卡印记' : '打卡点亮印章'}
            </Text>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="关闭打卡提示"
              onPress={onClose}>
              <Text style={styles.close}>×</Text>
            </Pressable>
          </View>

          <View style={[styles.stampPreview, { borderColor: accent }]}>
            <SpotEmblemIcon
              spotId={spot.id}
              motif={spot.motif}
              color={spot.stampColor}
              size={64}
              lit
            />
            <Text style={styles.stampPreviewName}>
              {spot.houseNumber} · {spot.name}
            </Text>
          </View>

          <View style={styles.noteBox}>
            <View style={styles.noteIconWrap}>
              <PaperHintGlyph
                variant="privacy"
                size={15}
                color={COLORS.slateRoof}
              />
            </View>
            <Text style={styles.noteText}>{PHOTO_PRIVACY_TIP}</Text>
          </View>

          <Text style={styles.protoHint}>
            至少保留一张照片才能点亮印章。删除最后一张照片将取消打卡。
          </Text>

          <GameButton
            label="拍照并落章"
            variant="vermilion"
            icon={<CameraIcon size={16} color="#FFFFFF" />}
            onPress={() => onConfirmStamp(spot, 'camera')}
          />

          <View style={styles.secondaryRow}>
            <GameButton
              label="从相册选图"
              variant="paper"
              compact
              onPress={() => onConfirmStamp(spot, 'album')}
              style={styles.flexBtn}
            />
          </View>

          <Text style={styles.disclaimer}>{STAMP_DISCLAIMER_TEXT}</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    backgroundColor: '#FCFBF7',
  },
  fullHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ECE5D8',
    backgroundColor: '#FFFFFF',
  },
  fullHeaderTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    letterSpacing: 0.6,
  },
  fullHeaderSpacer: {
    width: 40,
    height: 40,
  },
  fullScroll: {
    flex: 1,
  },
  overviewScrollContent: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 12,
  },
  overviewHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.card,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderBottomWidth: 3,
    borderBottomColor: '#DCD2C1',
    padding: 14,
    gap: 6,
    position: 'relative',
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  heroTape: {
    position: 'absolute',
    top: -7,
    left: 20,
    zIndex: 2,
  },
  overviewHeroTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    lineHeight: 26,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.card,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 7,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  sectionHead: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  overviewFooter: {
    paddingTop: 4,
  },
  searchControls: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE5D8',
  },
  searchScrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 9,
  },
  walk: {
    backgroundColor: '#FAF9F6',
    borderRadius: RADII.card,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    paddingHorizontal: 13,
    paddingBottom: 10,
  },
  walkHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
  },
  walkTitle: {fontSize: 14, fontWeight: '700', color: COLORS.slateRoof},
  walkDirection: {fontSize: 12, fontWeight: '600', color: COLORS.vermilionDeep},
  walkSummary: {fontSize: 13, color: COLORS.brick, marginBottom: 4},
  walkStop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ECE5D8',
  },
  walkPressed: {opacity: 0.6},
  walkNumber: {
    width: 23, lineHeight: 23, borderRadius: 12, overflow: 'hidden',
    textAlign: 'center', fontWeight: '700', backgroundColor: COLORS.slateRoof,
    color: '#FFFFFF', fontSize: 12,
  },
  walkInfo: {flex: 1, gap: 3},
  walkTip: {color: COLORS.brick, fontSize: 12, lineHeight: 18},
  walkArrow: {color: COLORS.muted, fontSize: 21},
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 26, 20, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 364,
    maxHeight: '86%',
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    padding: 16,
    gap: 10,
    position: 'relative',
    ...SHADOWS.floating,
  },
  cardTape: {
    position: 'absolute',
    top: -7,
    left: 24,
    zIndex: 2,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  close: {
    fontSize: 22,
    lineHeight: 22,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  scroll: {
    maxHeight: 380,
  },
  scrollInner: {
    gap: 8,
    paddingBottom: 4,
  },
  meta: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  subHead: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brick,
  },
  para: {
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.walnut,
  },
  bullet: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.walnut,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  noteIconWrap: {
    marginTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 12.2,
    lineHeight: 19.5,
    color: COLORS.brick,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.walnut,
    padding: 0,
  },
  clearText: {
    fontSize: 12,
    color: COLORS.vermilion,
    fontWeight: '700',
  },
  hotRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  routeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderBottomWidth: 2.5,
    borderBottomColor: '#DCD2C1',
    padding: 9,
    gap: 2,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  routeCardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  routeCardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brick,
  },
  routeCardCount: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  routeCardSub: {
    fontSize: 11.5,
    color: COLORS.slateRoof,
  },
  routeCardTip: {
    fontSize: 11,
    color: COLORS.muted,
  },
  routeFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  routeTab: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderBottomWidth: 2.5,
    borderBottomColor: '#DCD2C1',
  },
  routeTabActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateDeep,
    borderBottomColor: COLORS.brickDeep,
  },
  chipPressed: {
    transform: [{ scale: 0.96 }],
  },
  routeTabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  routeTabTextActive: {
    color: '#FFFFFF',
  },
  resultCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.muted,
  },
  resultRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  resultMeta: {
    fontSize: 10,
    color: COLORS.muted,
  },
  hotChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  hotChipText: {
    fontSize: 11.5,
    color: COLORS.slateRoof,
    fontWeight: '700',
  },
  searchList: {
    maxHeight: 280,
  },
  searchListInner: {
    paddingRight: 4,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DECF',
    borderBottomWidth: 2.5,
    borderBottomColor: '#DCD2C1',
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 1,
  },
  resultRowPressed: {
    transform: [{ scale: 0.98 }],
    backgroundColor: '#FAF9F6',
  },
  resultMain: {
    flex: 1,
    gap: 2,
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brick,
  },
  resultSub: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  resultBadge: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    paddingVertical: 20,
  },
  stampPreview: {
    borderWidth: 1.6,
    borderBottomWidth: 3.5,
    borderRadius: 14,
    backgroundColor: '#FAF9F6',
    paddingVertical: 12,
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 6,
  },
  stampPreviewName: {
    fontSize: 13.5,
    color: COLORS.walnut,
    fontWeight: '700',
    textAlign: 'center',
  },
  protoHint: {
    fontSize: 11,
    color: COLORS.muted,
    textAlign: 'center',
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
  disclaimer: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
  },
});

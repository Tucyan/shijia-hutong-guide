import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  GameButton,
  PaperTextureOverlay,
  QuestProgressBar,
  TactileIconBtn,
  WashiTapeStrip,
  WoodGrainStrip,
  WoodPlaqueHeader,
  useOptionalAppData,
} from '../components/GamePrimitives';
import {
  BackArrowIcon,
  CameraIcon,
  SearchIcon,
  SpotEmblemIcon,
  StarIcon,
} from '../components/icons/HutongIcons';
import { PaperHintGlyph } from '../components/icons/MapArtwork';
import {
  type PhotoMode,
  SpotPhotoManager,
} from '../components/SpotPhotoGallery';
import { HistoricalNoteCard } from '../components/HistoricalNoteCard';
import { VisitTipsModal } from '../components/VisitTipsModal';
import type { AddPoiPhotoResult, PoiPhotoMoveDirection } from '../integration';
import {
  DISCLAIMER_TEXT,
  DISPLAY_SPOTS,
  EXPORT_FOOTER_TEXT,
  SPOT_PLACEHOLDER_COLORS,
  STAMP_DISCLAIMER_TEXT,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import { exportCard } from '../native/media';
import type { HutongSpot } from '../types/models';
import {
  COLORS,
  RADII,
  SERIF_FONT,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

interface AtlasScreenProps {
  stampedIds: string[];
  favoriteIds: string[];
  /** 可选外部覆盖图鉴地点照片表（独立测试或无 Provider 时使用） */
  photosByPoi?: Record<string, string[]>;
  onAddPhoto?: (
    spotId: string,
    source: 'camera' | 'album',
  ) => Promise<AddPoiPhotoResult>;
  onDeletePhoto?: (spotId: string, photoUri: string) => Promise<void>;
  onMovePhoto?: (
    spotId: string,
    index: number,
    direction: PoiPhotoMoveDirection,
  ) => Promise<void>;
  /** 从体素世界内打开时为 true：所有打卡入口须回到街景拍照验证，不可绕过 */
  requireVoxelPhoto?: boolean;
  /** 可选：打开图鉴时直接展开的核验地点 ID（例如从首页卡片点「查看图鉴」） */
  initialSpotId?: string | null;
  onInitialSpotConsumed?: () => void;
  onBack: () => void;
  onOpenSearch: () => void;
  onOpenStory: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
  onNotify: (msg: string) => void;
}

function getPlaceholderColor(spotId: string): string {
  return SPOT_PLACEHOLDER_COLORS[spotId] ?? '#B8AE9E';
}

function getCleanSpotName(spot: HutongSpot): string {
  const cleaned = spot.name
    .replace(/^史家胡同\s*\d+\s*号(?:院)?[（(]?/, '')
    .replace(/[）)]$/, '')
    .replace(/\s*·\s*\d+\s*号宅院$/, '')
    .trim();
  return cleaned || spot.shortLabel || spot.tagline;
}

function getLocationLabel(spot: HutongSpot): string | null {
  const parts: string[] = [];
  if (spot.mapNode?.side === 'north') {
    parts.push('胡同北侧');
  } else if (spot.mapNode?.side === 'south') {
    parts.push('胡同南侧');
  }
  if (typeof spot.streetOrder === 'number' && spot.streetOrder > 0) {
    parts.push(`西→东第 ${spot.streetOrder} 站`);
  }
  return parts.length > 0 ? parts.join(' · ') : null;
}

/**
 * 2. 胡同地点图鉴页（纯地点收集格 · 无成就章与其它收藏品）
 * - 图鉴网格卡片仅展示徽章、门牌简称与状态，不渲染实拍图或纯色占位矩形
 * - 点开地点进入全屏详情页：完整展示无裁切可缩放照片、「地点介绍」与全部「院落故事」
 * - 参观提示与拍照礼仪统一收起至「参观贴士」按钮弹窗（VisitTipsModal）
 * - 数据动态对齐 AppDataProvider.spots（独立预览/单测自动回退 DISPLAY_SPOTS），数量绝不写死
 */
export function AtlasScreen({
  stampedIds,
  favoriteIds,
  photosByPoi: photosByPoiProp,
  onAddPhoto,
  onDeletePhoto,
  onMovePhoto,
  requireVoxelPhoto = false,
  initialSpotId = null,
  onInitialSpotConsumed,
  onBack,
  onOpenSearch,
  onRequestCheckin,
  onNotify,
}: AtlasScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const narrow = winWidth < 370;
  const isLandscape = winWidth > winHeight && winHeight <= 520;
  const rootPadLeft = isLandscape ? Math.max(insets.left, 12) : 0;
  const rootPadRight = isLandscape ? Math.max(insets.right, 12) : 0;
  const landscapeGridGap = 8;
  const landscapeContentPadH = 10;
  const landscapeFramePadH = 8;
  const landscapeFrameBorderH = 3;
  const landscapeGridInnerWidth = Math.max(
    0,
    winWidth -
      rootPadLeft -
      rootPadRight -
      landscapeContentPadH * 2 -
      landscapeFramePadH * 2 -
      landscapeFrameBorderH,
  );
  const landscapeCellWidth = Math.max(
    120,
    Math.floor((landscapeGridInnerWidth - landscapeGridGap * 3 - 1) / 4),
  );
  const appData = useOptionalAppData();

  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);
  const [photoMode, setPhotoMode] = useState<PhotoMode>('browse');
  const [tipsOpen, setTipsOpen] = useState(false);
  const [detailScrollEnabled, setDetailScrollEnabled] = useState(true);
  const [posterOpen, setPosterOpen] = useState(false);
  const [exportingMode, setExportingMode] = useState<'share' | 'save' | null>(
    null,
  );
  const posterRef = useRef<View | null>(null);

  // 优先消费 AppDataProvider 的 verified 地点集，无 Provider 时回退 DISPLAY_SPOTS
  const displaySpots = useMemo(() => {
    const source =
      appData?.spots && appData.spots.length > 0
        ? appData.spots
        : DISPLAY_SPOTS;
    return source.filter(s => isDisplaySpot(s.id));
  }, [appData?.spots]);

  const activeSpot = useMemo(
    () =>
      activeSpotId
        ? displaySpots.find(s => s.id === activeSpotId) ?? null
        : null,
    [activeSpotId, displaySpots],
  );

  useEffect(() => {
    setTipsOpen(false);
    setDetailScrollEnabled(true);
  }, [activeSpotId]);

  useEffect(() => {
    if (!initialSpotId) {
      return;
    }
    const target = isDisplaySpot(initialSpotId)
      ? displaySpots.find(s => s.id === initialSpotId)
      : undefined;
    if (target) {
      setActiveSpotId(target.id);
      setPhotoMode('browse');
      setTipsOpen(false);
    }
    onInitialSpotConsumed?.();
  }, [displaySpots, initialSpotId, onInitialSpotConsumed]);

  const displayIdSet = useMemo(
    () => new Set(displaySpots.map(s => s.id)),
    [displaySpots],
  );

  const displayStampedIds = useMemo(
    () => Array.from(new Set(stampedIds.filter(id => displayIdSet.has(id)))),
    [stampedIds, displayIdSet],
  );
  const displayFavoriteIds = useMemo(
    () => Array.from(new Set(favoriteIds.filter(id => displayIdSet.has(id)))),
    [favoriteIds, displayIdSet],
  );

  const totalCount = displaySpots.length;
  const litCount = displayStampedIds.length;
  const progress =
    totalCount > 0 ? Math.round((litCount / totalCount) * 100) : 0;

  const nextPendingSpot =
    displaySpots.find(s => !displayStampedIds.includes(s.id)) ??
    displaySpots[0] ??
    null;

  const handleOpenSpot = (spot: HutongSpot) => {
    setTipsOpen(false);
    setPhotoMode('browse');
    setDetailScrollEnabled(true);
    setActiveSpotId(spot.id);
  };

  const handleCloseSpot = () => {
    setTipsOpen(false);
    setDetailScrollEnabled(true);
    setActiveSpotId(null);
  };

  const handleToggleActiveFavorite = () => {
    if (!activeSpot) {
      return;
    }
    if (!appData?.toggleFavorite) {
      onNotify('当前独立预览暂不支持修改收藏');
      return;
    }
    void appData
      .toggleFavorite(activeSpot.id)
      .then(nextFav => {
        onNotify(
          nextFav
            ? `已收藏 ${activeSpot.houseNumber} · ${activeSpot.shortLabel}`
            : `已取消收藏 ${activeSpot.houseNumber}`,
        );
      })
      .catch(err => {
        const reason =
          err instanceof Error && err.message ? `：${err.message}` : '';
        onNotify(`收藏操作失败${reason}`);
      });
  };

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

  const effectivePhotosByPoi = photosByPoiProp ?? appData?.photosByPoi ?? {};

  const handleSpotAddPhoto = async (
    spotId: string,
    source: 'camera' | 'album',
  ): Promise<AddPoiPhotoResult> => {
    if (onAddPhoto) {
      return onAddPhoto(spotId, source);
    }
    if (!appData) {
      throw new Error('当前独立预览未接入本地存储，无法添加照片');
    }
    const spot = displaySpots.find(item => item.id === spotId);
    if (!requireVoxelPhoto && spot && !displayStampedIds.includes(spotId)) {
      const result = await appData.stampSpot(spot, source);
      if (result.status === 'cancelled') {
        return { status: 'cancelled', reason: result.reason };
      }
      return {
        status: 'added',
        photoUri: result.record?.photoUri ?? undefined,
      };
    }
    return appData.addPoiPhoto(spotId, source);
  };

  const handleSpotDeletePhoto = async (
    spotId: string,
    photoUri: string,
  ): Promise<void> => {
    if (onDeletePhoto) {
      await onDeletePhoto(spotId, photoUri);
      return;
    }
    if (!appData) {
      throw new Error('当前独立预览未接入本地存储，无法删除照片');
    }
    await appData.deletePoiPhoto(spotId, photoUri);
  };

  const handleSpotMovePhoto = async (
    spotId: string,
    index: number,
    direction: PoiPhotoMoveDirection,
  ): Promise<void> => {
    if (onMovePhoto) {
      await onMovePhoto(spotId, index, direction);
      return;
    }
    if (!appData) {
      throw new Error('当前独立预览未接入本地存储，无法调整顺序');
    }
    await appData.movePoiPhoto(spotId, index, direction);
  };

  const activeIsLit = activeSpot
    ? displayStampedIds.includes(activeSpot.id)
    : false;
  const activeIsFav = activeSpot
    ? displayFavoriteIds.includes(activeSpot.id)
    : false;
  const activePhotos = activeSpot
    ? effectivePhotosByPoi[activeSpot.id] ?? []
    : [];
  const activeAccent = activeSpot
    ? STAMP_COLOR_MAP[activeSpot.stampColor]
    : COLORS.vermilion;
  const activeVisitTip = activeSpot
    ? activeSpot.visitTip ?? activeSpot.openingNote ?? null
    : null;
  const activeLocationLabel = activeSpot ? getLocationLabel(activeSpot) : null;
  const activeCleanName = activeSpot ? getCleanSpotName(activeSpot) : '';
  const activeHeaderDisplayName = activeSpot
    ? activeCleanName === activeSpot.houseNumber
      ? activeSpot.name
      : activeCleanName
    : '';
  const activeLandscapeHeaderTitle = activeSpot
    ? activeCleanName === activeSpot.houseNumber
      ? activeSpot.name
      : `${activeSpot.houseNumber} · ${activeCleanName}`
    : '';

  const renderDetailIntroCard = () =>
    activeSpot ? (
      <View style={styles.sectionCard} testID="atlas-detail-intro">
        <View style={styles.sectionHead}>
          <View
            style={[styles.sectionDot, { backgroundColor: activeAccent }]}
          />
          <Text style={styles.sectionTitle}>地点介绍</Text>
        </View>

        {activeSpot.tagline ? (
          <Text style={styles.introTagline}>{activeSpot.tagline}</Text>
        ) : null}

        {activeSpot.intro ? (
          <Text style={styles.introBody}>{activeSpot.intro}</Text>
        ) : null}

        {activeSpot.glimpse && activeSpot.glimpse.length > 0 ? (
          <View testID="atlas-detail-glimpse" style={styles.introBlock}>
            <Text style={styles.introSubLabel}>门外三看</Text>
            <View style={styles.glimpseList}>
              {activeSpot.glimpse.map((item, idx) => (
                <View
                  key={`${activeSpot.id}-glimpse-${idx}`}
                  style={styles.glimpseRow}
                >
                  <Text style={styles.glimpseIndex}>{idx + 1}</Text>
                  <Text style={styles.glimpseText}>{item}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : activeSpot.architecture ? (
          <View style={styles.introBlock}>
            <Text style={styles.introSubLabel}>建筑特色</Text>
            <Text style={styles.introBody}>{activeSpot.architecture}</Text>
          </View>
        ) : null}

        {activeLocationLabel ||
        activeSpot.category ||
        activeSpot.protectionTier ||
        activeSpot.soundTag ||
        activeVisitTip ? (
          <View style={styles.infoGrid}>
            {activeLocationLabel ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>位置朝向</Text>
                <Text style={styles.infoVal}>{activeLocationLabel}</Text>
              </View>
            ) : null}
            {activeSpot.category ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>院落类别</Text>
                <Text style={styles.infoVal}>{activeSpot.category}</Text>
              </View>
            ) : null}
            {activeSpot.protectionTier ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>保护等级</Text>
                <Text style={styles.infoVal}>{activeSpot.protectionTier}</Text>
              </View>
            ) : null}
            {activeSpot.soundTag ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>声景意象</Text>
                <Text style={styles.infoVal}>{activeSpot.soundTag}</Text>
              </View>
            ) : null}
            {activeVisitTip ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="打开参观贴士"
                onPress={() => setTipsOpen(true)}
                style={({ pressed }) => [
                  styles.infoRow,
                  styles.infoRowInteractive,
                  pressed && styles.cellPressed,
                ]}
              >
                <Text style={styles.infoKey}>开放与礼仪</Text>
                <Text style={styles.infoValLink}>点击查看参观贴士 →</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>
    ) : null;

  const renderDetailStoryCard = () =>
    activeSpot ? (
      <View style={styles.sectionCard} testID="atlas-detail-story">
        <View style={styles.sectionHead}>
          <View
            style={[styles.sectionDot, { backgroundColor: activeAccent }]}
          />
          <Text style={styles.sectionTitle}>院落故事</Text>
          <Text style={styles.sectionMeta}>
            共 {activeSpot.storyPages.length} 段
          </Text>
        </View>

        <View style={styles.storyBodyWrap}>
          {activeSpot.storyPages.map((para, idx) => (
            <Text key={idx} style={styles.storyPara}>
              {para}
            </Text>
          ))}
        </View>
      </View>
    ) : null;

  const renderDetailActionRow = (compactLandscape = false) =>
    activeSpot ? (
      <View
        style={[
          styles.detailActionRow,
          compactLandscape && styles.landscapeDetailActionRow,
        ]}
      >
        <GameButton
          label="参观贴士"
          variant="paper"
          compact
          testID="atlas-visit-tips-btn"
          icon={
            <PaperHintGlyph
              variant="tip"
              size={15}
              color={COLORS.slateRoof}
            />
          }
          onPress={() => setTipsOpen(true)}
          style={styles.detailActionBtn}
        />
        {requireVoxelPhoto ? (
          <GameButton
            label="回街景拍照打卡"
            variant="vermilion"
            compact
            icon={<CameraIcon size={15} color="#FFFFFF" />}
            onPress={() => {
              handleCloseSpot();
              onRequestCheckin(activeSpot);
            }}
            style={styles.detailActionPrimary}
          />
        ) : null}
      </View>
    ) : null;

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, isLandscape ? 4 : 8),
          paddingLeft: rootPadLeft,
          paddingRight: rootPadRight,
        },
      ]}
    >
      <PaperTextureOverlay opacity={0.08} />

      {isLandscape ? (
        <View testID="atlas-landscape-toolbar" style={styles.landscapeToolbar}>
          <View style={styles.landscapeToolbarLeft}>
            <TactileIconBtn
              accessibilityLabel="返回主页"
              onPress={onBack}
              style={styles.landscapeIconBtn}
            >
              <BackArrowIcon size={18} />
            </TactileIconBtn>
            <Text style={styles.landscapeTitle} numberOfLines={1}>
              胡同图鉴
            </Text>
            <View style={styles.landscapeProgressPill}>
              <View style={styles.landscapeProgressBarWrap}>
                <QuestProgressBar
                  current={litCount}
                  total={totalCount}
                  fillColor={COLORS.ginkgoGold}
                  trackColor="rgba(255, 255, 255, 0.24)"
                  height={7}
                  showNodes={false}
                  accessibilityLabel={`地点收集进度 ${litCount}/${totalCount}`}
                />
              </View>
              <Text style={styles.landscapeProgressText} numberOfLines={1}>
                已点亮 {litCount}/{totalCount} · {progress}% · 收藏{' '}
                {displayFavoriteIds.length}
              </Text>
            </View>
          </View>

          <View style={styles.landscapeToolbarRight}>
            <GameButton
              label={requireVoxelPhoto ? '回街景拍照打卡' : '拍照点亮印章'}
              variant="vermilion"
              compact
              disabled={!nextPendingSpot}
              icon={<CameraIcon size={14} color="#FFFFFF" />}
              onPress={() => {
                if (nextPendingSpot) {
                  onRequestCheckin(nextPendingSpot);
                }
              }}
            />
            <GameButton
              label="分享图鉴"
              variant="paper"
              compact
              onPress={() => setPosterOpen(true)}
            />
            <TactileIconBtn
              accessibilityLabel="搜索院落"
              onPress={onOpenSearch}
              style={styles.landscapeIconBtn}
            >
              <SearchIcon size={16} />
            </TactileIconBtn>
          </View>
        </View>
      ) : (
        /* 纸木牌匾顶栏 */
        <WoodPlaqueHeader
          title="胡同图鉴"
          subtitle={`地点收集 · 共 ${totalCount} 处`}
          left={
            <TactileIconBtn accessibilityLabel="返回主页" onPress={onBack}>
              <BackArrowIcon size={20} />
            </TactileIconBtn>
          }
          right={
            <TactileIconBtn
              accessibilityLabel="搜索院落"
              onPress={onOpenSearch}
            >
              <SearchIcon size={18} />
            </TactileIconBtn>
          }
        />
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          isLandscape ? styles.landscapeContent : styles.content,
          isLandscape && {
            paddingBottom: Math.max(insets.bottom, 6) + 4,
          },
        ]}
        showsVerticalScrollIndicator={!isLandscape}
      >
        {!isLandscape ? (
          /* 青灰木框地点收集进度横幅（无成就章/其它收藏品） */
          <View style={styles.banner}>
            <WashiTapeStrip
              color={COLORS.washiGold}
              width={52}
              rotate="-8deg"
              style={styles.bannerTape}
            />
            <View style={styles.bannerLeft}>
              <Text style={styles.bannerTitle}>史家胡同集章志</Text>
              <QuestProgressBar
                current={litCount}
                total={totalCount}
                fillColor={COLORS.ginkgoGold}
                trackColor="rgba(255, 255, 255, 0.24)"
                height={10}
                showNodes
                accessibilityLabel={`地点收集进度 ${litCount}/${totalCount}`}
              />
              <View style={styles.bannerMetaRow}>
                <StarIcon size={13} filled />
                <Text style={styles.bannerSub}>
                  已点亮 {litCount} / {totalCount} · 收藏{' '}
                  {displayFavoriteIds.length}
                </Text>
              </View>
            </View>

            <View style={styles.tallyPlaque}>
              <Text style={styles.tallyValue}>{progress}%</Text>
              <Text style={styles.tallyLabel}>地点进度</Text>
            </View>
          </View>
        ) : null}

        {/* 木盒收集格（竖屏 2 列；横屏 4 列横向紧凑卡） */}
        <View
          style={[
            styles.woodFrame,
            isLandscape && styles.landscapeWoodFrame,
          ]}
        >
          <WoodGrainStrip
            height={isLandscape ? 4 : 7}
            style={styles.woodStripTop}
          />
          <View
            testID="atlas-spot-grid"
            style={[
              styles.grid,
              isLandscape && [
                styles.landscapeGrid,
                { gap: landscapeGridGap },
              ],
            ]}
          >
            {displaySpots.map(spot => {
              const done = displayStampedIds.includes(spot.id);
              const fav = displayFavoriteIds.includes(spot.id);
              const photoCount = (effectivePhotosByPoi[spot.id] ?? []).length;
              const tint = STAMP_COLOR_MAP[spot.stampColor];

              if (isLandscape) {
                return (
                  <Pressable
                    key={spot.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${spot.houseNumber} ${spot.name} ${
                      done ? '已点亮' : '未点亮'
                    }`}
                    onPress={() => handleOpenSpot(spot)}
                    style={({ pressed }) => [
                      styles.cellLandscape,
                      { width: landscapeCellWidth },
                      done
                        ? [styles.cellLit, { borderColor: COLORS.gold }]
                        : styles.cellLocked,
                      pressed && styles.cellPressed,
                    ]}
                  >
                    <SpotEmblemIcon
                      spotId={spot.id}
                      motif={spot.motif}
                      color={spot.stampColor}
                      size={40}
                      lit={done}
                    />
                    <View style={styles.cellLandscapeText}>
                      <Text
                        style={[
                          styles.cellLandscapeHouse,
                          done && { color: tint },
                        ]}
                        numberOfLines={1}
                      >
                        {spot.houseNumber} · {spot.shortLabel}
                      </Text>
                      <View style={styles.cellLandscapeMeta}>
                        <View
                          style={[
                            styles.statusChip,
                            styles.statusChipCompact,
                            done
                              ? styles.statusChipLit
                              : styles.statusChipPending,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusChipText,
                              styles.statusChipTextCompact,
                              done && { color: COLORS.pine },
                            ]}
                          >
                            {done ? '已点亮' : '待打卡'}
                          </Text>
                        </View>
                        {photoCount > 0 ? (
                          <View style={styles.landscapePhotoPill}>
                            <Text style={styles.cellPhotoCountText}>
                              {photoCount}张
                            </Text>
                          </View>
                        ) : null}
                        {fav ? (
                          <StarIcon size={12} filled />
                        ) : (
                          <View
                            style={[
                              styles.landscapePinDot,
                              {
                                backgroundColor: done
                                  ? COLORS.ginkgoGold
                                  : '#C9BFA9',
                              },
                            ]}
                          />
                        )}
                      </View>
                    </View>
                  </Pressable>
                );
              }

              return (
                <Pressable
                  key={spot.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${spot.houseNumber} ${spot.name} ${
                    done ? '已点亮' : '未点亮'
                  }`}
                  onPress={() => handleOpenSpot(spot)}
                  style={({ pressed }) => [
                    styles.cell,
                    narrow && styles.cellNarrow,
                    done
                      ? [styles.cellLit, { borderColor: COLORS.gold }]
                      : styles.cellLocked,
                    pressed && styles.cellPressed,
                  ]}
                >
                  {photoCount > 0 ? (
                    <View
                      pointerEvents="none"
                      style={styles.cellPhotoCountPill}
                    >
                      <Text style={styles.cellPhotoCountText}>
                        {photoCount}张
                      </Text>
                    </View>
                  ) : null}

                  {fav ? (
                    <View pointerEvents="none" style={styles.cellFavBadge}>
                      <StarIcon size={13} filled />
                    </View>
                  ) : (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.cellCornerPin,
                        {
                          backgroundColor: done ? COLORS.ginkgoGold : '#C9BFA9',
                        },
                      ]}
                    />
                  )}

                  <View style={styles.cellBody}>
                    <SpotEmblemIcon
                      spotId={spot.id}
                      motif={spot.motif}
                      color={spot.stampColor}
                      size={narrow ? 56 : 64}
                      lit={done}
                    />
                    <Text
                      style={[styles.cellHouse, done && { color: tint }]}
                      numberOfLines={1}
                    >
                      {spot.houseNumber} · {spot.shortLabel}
                    </Text>

                    <View
                      style={[
                        styles.statusChip,
                        done ? styles.statusChipLit : styles.statusChipPending,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusChipText,
                          done && { color: COLORS.pine },
                        ]}
                      >
                        {done ? '已点亮' : '待打卡'}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
          <WoodGrainStrip
            height={isLandscape ? 4 : 6}
            style={styles.woodStripBottom}
          />
        </View>

        <Text
          style={[
            styles.disclaimer,
            isLandscape && styles.landscapeDisclaimer,
          ]}
        >
          {STAMP_DISCLAIMER_TEXT}
        </Text>
      </ScrollView>

      {!isLandscape ? (
        /* 底部双立体按钮栏 */
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <GameButton
            label={requireVoxelPhoto ? '回街景拍照打卡' : '拍照点亮印章'}
            variant="vermilion"
            disabled={!nextPendingSpot}
            icon={<CameraIcon size={16} color="#FFFFFF" />}
            onPress={() => {
              if (nextPendingSpot) {
                onRequestCheckin(nextPendingSpot);
              }
            }}
            style={styles.bottomPrimary}
          />
          <GameButton
            label="分享图鉴"
            variant="paper"
            onPress={() => setPosterOpen(true)}
            style={styles.bottomSecondary}
          />
        </View>
      ) : null}

      {/* 全屏地点详情页（非弹窗：默认完整展示无裁切可缩放照片、「地点介绍」与全部「院落故事」；提示收起至「参观贴士」） */}
      <Modal
        visible={activeSpot !== null}
        transparent={false}
        animationType="slide"
        presentationStyle="fullScreen"
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={handleCloseSpot}
      >
        <View
          style={[
            styles.detailScreen,
            {
              paddingTop: Math.max(insets.top, isLandscape ? 4 : 8),
              paddingLeft: rootPadLeft,
              paddingRight: rootPadRight,
            },
            photoMode === 'delete' &&
              Platform.OS === 'android' &&
              styles.blurred,
          ]}
        >
          <PaperTextureOverlay opacity={0.08} />

          {/* 顶部导航栏：返回 + 地点标题 + 收藏 */}
          <View
            style={[
              styles.detailHeader,
              isLandscape && styles.landscapeDetailHeader,
            ]}
          >
            <TactileIconBtn
              accessibilityLabel="关闭地点卡"
              onPress={handleCloseSpot}
              style={isLandscape ? styles.landscapeIconBtn : undefined}
            >
              <BackArrowIcon size={isLandscape ? 18 : 20} />
            </TactileIconBtn>

            {isLandscape ? (
              <View style={styles.landscapeDetailHeaderCenter}>
                <Text
                  style={styles.landscapeDetailHeaderTitle}
                  numberOfLines={1}
                >
                  {activeLandscapeHeaderTitle}
                </Text>
                <View
                  style={[
                    styles.inlineStateBadge,
                    activeIsLit
                      ? styles.statusChipLit
                      : styles.statusChipPending,
                  ]}
                >
                  <Text
                    style={[
                      styles.inlineStateText,
                      activeIsLit && { color: COLORS.pine },
                    ]}
                  >
                    {activeIsLit ? '已点亮' : '未打卡'}
                  </Text>
                </View>
                {activeSpot &&
                typeof activeSpot.streetOrder === 'number' &&
                activeSpot.streetOrder > 0 ? (
                  <View style={styles.metaChip}>
                    <Text style={styles.metaChipText}>
                      第 {activeSpot.streetOrder} 站
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : (
              <View style={styles.detailHeaderCenter}>
                {activeSpot && activeCleanName !== activeSpot.houseNumber ? (
                  <Text style={styles.detailHeaderHouse} numberOfLines={1}>
                    {activeSpot.houseNumber}
                  </Text>
                ) : null}
                <Text style={styles.detailHeaderTitle} numberOfLines={1}>
                  {activeHeaderDisplayName}
                </Text>
              </View>
            )}

            <TactileIconBtn
              accessibilityLabel={activeIsFav ? '取消收藏' : '收藏地点'}
              onPress={handleToggleActiveFavorite}
              style={isLandscape ? styles.landscapeIconBtn : undefined}
            >
              <StarIcon size={isLandscape ? 16 : 18} filled={activeIsFav} />
            </TactileIconBtn>
          </View>

          {activeSpot ? (
            isLandscape ? (
              <View
                testID="atlas-detail-landscape-body"
                style={[
                  styles.landscapeDetailBody,
                  { paddingBottom: Math.max(insets.bottom, 6) + 2 },
                ]}
              >
                <ScrollView
                  style={styles.landscapeDetailLeftCol}
                  contentContainerStyle={styles.landscapeDetailColContent}
                  scrollEnabled={detailScrollEnabled}
                  showsVerticalScrollIndicator={false}
                >
                  <View
                    style={[styles.sectionCard, styles.landscapeSectionCard]}
                  >
                    <SpotPhotoManager
                      mode={photoMode}
                      setMode={setPhotoMode}
                      spotId={activeSpot.id}
                      spotTitle={`${activeSpot.houseNumber} · ${activeSpot.name}`}
                      placeholderColor={getPlaceholderColor(activeSpot.id)}
                      photos={activePhotos}
                      isStamped={activeIsLit}
                      latestStamp={appData?.latestStampByPoi?.[activeSpot.id]}
                      requireVoxelPhoto={requireVoxelPhoto}
                      compactLandscape
                      onAddPhoto={source =>
                        handleSpotAddPhoto(activeSpot.id, source)
                      }
                      onDeletePhoto={uri =>
                        handleSpotDeletePhoto(activeSpot.id, uri)
                      }
                      onMovePhoto={(index, direction) =>
                        handleSpotMovePhoto(activeSpot.id, index, direction)
                      }
                      onParentScrollEnabledChange={setDetailScrollEnabled}
                    />
                  </View>

                  {photoMode === 'browse' ? renderDetailActionRow(true) : null}
                </ScrollView>

                <ScrollView
                  style={styles.landscapeDetailRightCol}
                  contentContainerStyle={styles.landscapeDetailColContent}
                  showsVerticalScrollIndicator={false}
                >
                  {renderDetailIntroCard()}
                  {renderDetailStoryCard()}
                  {activeSpot.correctionNote ? (
                    <HistoricalNoteCard
                      note={activeSpot.correctionNote}
                      resetKey={activeSpot.id}
                      testID="atlas-historical-note"
                    />
                  ) : null}
                  <Text style={styles.detailDisclaimer}>{DISCLAIMER_TEXT}</Text>
                </ScrollView>
              </View>
            ) : (
              <ScrollView
                style={styles.detailScroll}
                contentContainerStyle={[
                  styles.detailScrollContent,
                  { paddingBottom: Math.max(insets.bottom, 24) + 12 },
                ]}
                scrollEnabled={detailScrollEnabled}
                showsVerticalScrollIndicator={false}
              >
                {/* 地点抬头卡 */}
                <View style={styles.heroCard}>
                  <SpotEmblemIcon
                    spotId={activeSpot.id}
                    motif={activeSpot.motif}
                    color={activeSpot.stampColor}
                    size={54}
                    lit={activeIsLit}
                  />
                  <View style={styles.heroTextWrap}>
                    <View style={styles.heroBadgeRow}>
                      <View
                        style={[
                          styles.inlineStateBadge,
                          activeIsLit
                            ? styles.statusChipLit
                            : styles.statusChipPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.inlineStateText,
                            activeIsLit && { color: COLORS.pine },
                          ]}
                        >
                          {activeIsLit ? '已点亮' : '未打卡'}
                        </Text>
                      </View>
                      {typeof activeSpot.streetOrder === 'number' &&
                      activeSpot.streetOrder > 0 ? (
                        <View style={styles.metaChip}>
                          <Text style={styles.metaChipText}>
                            第 {activeSpot.streetOrder} 站
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.heroTitle}>{activeSpot.name}</Text>
                  </View>
                </View>

                {/* 地点相册区（主图完整无裁切 + 捏合/双击/工具条缩放平移） */}
                <View style={styles.sectionCard}>
                  <SpotPhotoManager
                    mode={photoMode}
                    setMode={setPhotoMode}
                    spotId={activeSpot.id}
                    spotTitle={`${activeSpot.houseNumber} · ${activeSpot.name}`}
                    placeholderColor={getPlaceholderColor(activeSpot.id)}
                    photos={activePhotos}
                    isStamped={activeIsLit}
                    latestStamp={appData?.latestStampByPoi?.[activeSpot.id]}
                    requireVoxelPhoto={requireVoxelPhoto}
                    onAddPhoto={source =>
                      handleSpotAddPhoto(activeSpot.id, source)
                    }
                    onDeletePhoto={uri =>
                      handleSpotDeletePhoto(activeSpot.id, uri)
                    }
                    onMovePhoto={(index, direction) =>
                      handleSpotMovePhoto(activeSpot.id, index, direction)
                    }
                    onParentScrollEnabledChange={setDetailScrollEnabled}
                  />
                </View>

                {photoMode === 'browse' ? (
                  <>
                    {/* 醒目操作行：参观贴士（弹窗） + 体素模式拍照打卡入口 */}
                    {renderDetailActionRow(false)}

                    {/* 地点介绍区块（默认完整可见，不平铺参观提示/拍照礼仪长文） */}
                    {renderDetailIntroCard()}

                    {/* 院落故事区块（默认完整展开显示全部段落，无需再点击折叠开关） */}
                    {renderDetailStoryCard()}

                    {activeSpot.correctionNote ? (
                      <HistoricalNoteCard
                        note={activeSpot.correctionNote}
                        resetKey={activeSpot.id}
                        testID="atlas-historical-note"
                      />
                    ) : null}

                    <Text style={styles.detailDisclaimer}>
                      {DISCLAIMER_TEXT}
                    </Text>
                  </>
                ) : null}
              </ScrollView>
            )
          ) : null}

          <VisitTipsModal
            visible={tipsOpen && activeSpot !== null}
            spotTitle={
              activeSpot ? `${activeSpot.houseNumber} · ${activeSpot.name}` : ''
            }
            visitTip={activeVisitTip}
            onClose={() => setTipsOpen(false)}
          />
        </View>
      </Modal>

      {/* 纯地点图鉴分享海报弹窗（非折叠 View，调用 exportCard 导出，无成就章） */}
      <Modal
        visible={posterOpen}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        supportedOrientations={['portrait', 'landscape']}
        onRequestClose={() => setPosterOpen(false)}
      >
        <Pressable
          style={[
            styles.modalBackdrop,
            isLandscape && {
              paddingLeft: Math.max(insets.left, 16),
              paddingRight: Math.max(insets.right, 16),
              paddingTop: Math.max(insets.top, 8),
              paddingBottom: Math.max(insets.bottom, 8),
            },
          ]}
          onPress={() => setPosterOpen(false)}
        >
          <Pressable
            style={[
              styles.posterCard,
              isLandscape && styles.posterCardLandscape,
            ]}
            onPress={() => {}}
          >
            {isLandscape ? (
              <>
                <View
                  ref={posterRef}
                  collapsable={false}
                  testID="atlas-poster-canvas"
                  style={[styles.posterCanvas, styles.posterCanvasLandscape]}
                >
                  <View
                    style={[styles.posterBanner, styles.posterBannerLandscape]}
                  >
                    <View style={styles.posterBannerText}>
                      <Text style={styles.posterBrand}>
                        史家胡同 · 地点图鉴
                      </Text>
                      <Text style={styles.posterSub}>
                        {totalCount} 处核验风物地点 · 西起东四南大街
                      </Text>
                    </View>
                    <View style={styles.posterTally}>
                      <Text style={styles.posterTallyNum}>
                        {litCount}/{totalCount}
                      </Text>
                    </View>
                  </View>

                  <QuestProgressBar
                    current={litCount}
                    total={totalCount}
                    fillColor={COLORS.vermilion}
                    trackColor="#EFE9DD"
                    height={6}
                  />

                  <View style={[styles.posterGrid, styles.posterGridLandscape]}>
                    {displaySpots.map(s => {
                      const done = displayStampedIds.includes(s.id);
                      return (
                        <View
                          key={s.id}
                          style={[
                            styles.posterItem,
                            styles.posterItemLandscape,
                            done && styles.posterItemDone,
                          ]}
                        >
                          <SpotEmblemIcon
                            spotId={s.id}
                            motif={s.motif}
                            color={s.stampColor}
                            size={30}
                            lit={done}
                          />
                          <Text
                            style={[
                              styles.posterItemLabel,
                              done && { color: STAMP_COLOR_MAP[s.stampColor] },
                            ]}
                            numberOfLines={1}
                          >
                            {s.houseNumber}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.posterFootWrap}>
                    <Text style={styles.posterFoot}>
                      {STAMP_DISCLAIMER_TEXT}
                    </Text>
                    <Text style={styles.posterFoot}>{EXPORT_FOOTER_TEXT}</Text>
                  </View>
                </View>

                <View style={styles.posterLandscapeSide}>
                  <View style={styles.posterTopRow}>
                    <Text style={styles.posterHead}>地点图鉴海报</Text>
                    <Pressable
                      hitSlop={10}
                      accessibilityLabel="关闭海报预览"
                      onPress={() => setPosterOpen(false)}
                    >
                      <Text style={styles.modalClose}>×</Text>
                    </Pressable>
                  </View>

                  <View style={styles.posterLandscapeStats}>
                    <Text style={styles.posterLandscapeStatValue}>
                      {progress}%
                    </Text>
                    <Text style={styles.posterLandscapeStatLabel}>
                      已点亮 {litCount} / {totalCount} 处
                    </Text>
                  </View>

                  <View style={styles.posterLandscapeActions}>
                    <GameButton
                      label={exportingMode === 'save' ? '保存中…' : '保存海报'}
                      variant="paper"
                      compact
                      disabled={exportingMode !== null}
                      onPress={() => {
                        handleExportPoster('save');
                      }}
                    />
                    <GameButton
                      label={
                        exportingMode === 'share' ? '导出中…' : '分享海报'
                      }
                      variant="vermilion"
                      compact
                      disabled={exportingMode !== null}
                      onPress={() => {
                        handleExportPoster('share');
                      }}
                    />
                  </View>
                </View>
              </>
            ) : (
              <>
                <View style={styles.posterTopRow}>
                  <Text style={styles.posterHead}>地点图鉴海报</Text>
                  <Pressable
                    hitSlop={10}
                    accessibilityLabel="关闭海报预览"
                    onPress={() => setPosterOpen(false)}
                  >
                    <Text style={styles.modalClose}>×</Text>
                  </Pressable>
                </View>

                {/* collapsable={false} 保障安卓端 ViewShot 完整截取 */}
                <View
                  ref={posterRef}
                  collapsable={false}
                  testID="atlas-poster-canvas"
                  style={styles.posterCanvas}
                >
                  <View style={styles.posterBanner}>
                    <View style={styles.posterBannerText}>
                      <Text style={styles.posterBrand}>
                        史家胡同 · 地点图鉴
                      </Text>
                      <Text style={styles.posterSub}>
                        {totalCount} 处核验风物地点 · 西起东四南大街
                      </Text>
                    </View>
                    <View style={styles.posterTally}>
                      <Text style={styles.posterTallyNum}>
                        {litCount}/{totalCount}
                      </Text>
                    </View>
                  </View>

                  <QuestProgressBar
                    current={litCount}
                    total={totalCount}
                    fillColor={COLORS.vermilion}
                    trackColor="#EFE9DD"
                    height={7}
                  />

                  <View style={styles.posterGrid}>
                    {displaySpots.map(s => {
                      const done = displayStampedIds.includes(s.id);
                      return (
                        <View
                          key={s.id}
                          style={[
                            styles.posterItem,
                            done && styles.posterItemDone,
                          ]}
                        >
                          <SpotEmblemIcon
                            spotId={s.id}
                            motif={s.motif}
                            color={s.stampColor}
                            size={36}
                            lit={done}
                          />
                          <Text
                            style={[
                              styles.posterItemLabel,
                              done && { color: STAMP_COLOR_MAP[s.stampColor] },
                            ]}
                            numberOfLines={1}
                          >
                            {s.houseNumber}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.posterFootWrap}>
                    <Text style={styles.posterFoot}>
                      {STAMP_DISCLAIMER_TEXT}
                    </Text>
                    <Text style={styles.posterFoot}>{EXPORT_FOOTER_TEXT}</Text>
                  </View>
                </View>

                <View style={styles.posterActions}>
                  <GameButton
                    label={exportingMode === 'save' ? '保存中…' : '保存海报'}
                    variant="paper"
                    compact
                    disabled={exportingMode !== null}
                    onPress={() => {
                      handleExportPoster('save');
                    }}
                    style={styles.sheetSideBtn}
                  />
                  <GameButton
                    label={exportingMode === 'share' ? '导出中…' : '分享海报'}
                    variant="vermilion"
                    compact
                    disabled={exportingMode !== null}
                    onPress={() => {
                      handleExportPoster('share');
                    }}
                    style={styles.sheetMainBtn}
                  />
                </View>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const LIGHT_SHADOW = {
  shadowColor: '#2B2118',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.05,
  shadowRadius: 6,
  elevation: 2,
} as const;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FCFBF7',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 16,
    paddingHorizontal: 14,
    paddingTop: 4,
    gap: 12,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: COLORS.brick,
    borderRadius: RADII.card,
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 14,
    borderWidth: 1.5,
    borderColor: '#1F3434',
    borderBottomWidth: 4,
    borderBottomColor: COLORS.brickDeep,
    position: 'relative',
    shadowColor: '#182A2A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  bannerTape: {
    position: 'absolute',
    top: -7,
    left: 22,
    zIndex: 2,
  },
  bannerLeft: {
    flex: 1,
    gap: 8,
  },
  bannerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    fontFamily: SERIF_FONT,
    letterSpacing: 0.6,
  },
  bannerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  bannerSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
    fontWeight: '600',
  },
  tallyPlaque: {
    minWidth: 66,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E6DECF',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.goldDeep,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tallyValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.vermilion,
    fontFamily: SERIF_FONT,
  },
  tallyLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.muted,
    marginTop: 1,
  },
  woodFrame: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.panel,
    borderWidth: 1.5,
    borderColor: '#E6DECF',
    borderBottomWidth: 3,
    borderBottomColor: '#DCD2C0',
    padding: 10,
    gap: 8,
    ...LIGHT_SHADOW,
  },
  woodStripTop: {
    opacity: 0.42,
  },
  woodStripBottom: {
    opacity: 0.36,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  cell: {
    width: '48.6%',
    borderRadius: RADII.slot,
    borderWidth: 1.6,
    borderBottomWidth: 3.5,
    paddingVertical: 12,
    paddingHorizontal: 9,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellNarrow: {
    width: '48.4%',
    paddingVertical: 10,
    paddingHorizontal: 7,
  },
  cellLit: {
    backgroundColor: '#FFFFFF',
    borderBottomColor: COLORS.goldDeep,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cellLocked: {
    borderStyle: 'dashed',
    borderColor: '#E6DECF',
    borderBottomColor: '#DDD4C3',
    backgroundColor: '#FAF9F6',
  },
  cellCornerPin: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.75,
  },
  cellFavBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
  },
  cellPhotoCountPill: {
    position: 'absolute',
    top: 6,
    left: 6,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: 'rgba(59, 91, 91, 0.08)',
    borderWidth: 0.8,
    borderColor: 'rgba(59, 91, 91, 0.16)',
  },
  cellPhotoCountText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  cellBody: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
    width: '100%',
  },
  cellPressed: {
    transform: [{ scale: 0.96 }, { translateY: 1 }],
  },
  cellHouse: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9,
    borderWidth: 1,
  },
  statusChipLit: {
    backgroundColor: '#ECF6F0',
    borderColor: '#C2DCCB',
  },
  statusChipPending: {
    backgroundColor: '#FAF9F6',
    borderColor: '#E6DECF',
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },
  disclaimer: {
    fontSize: 11,
    color: '#8D8377',
    textAlign: 'center',
    marginTop: 2,
  },
  bottomBar: {
    paddingHorizontal: 14,
    paddingTop: 8,
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#ECE5D8',
  },
  bottomPrimary: {
    flex: 1.3,
  },
  bottomSecondary: {
    flex: 1,
  },
  blurred: { filter: [{ blur: 6 }] },
  detailScreen: {
    flex: 1,
    backgroundColor: '#FCFBF7',
  },
  detailHeader: {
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
  detailHeaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  detailHeaderHouse: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.slateRoof,
    letterSpacing: 0.4,
  },
  detailHeaderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  detailScroll: {
    flex: 1,
  },
  detailScrollContent: {
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 12,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.card,
    borderWidth: 1.5,
    borderColor: '#E6DECF',
    padding: 13,
    ...LIGHT_SHADOW,
  },
  heroTextWrap: {
    flex: 1,
    gap: 5,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  heroTitle: {
    fontSize: 17.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    lineHeight: 24,
  },
  inlineStateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
  },
  inlineStateText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  metaChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  metaChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  detailActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailActionBtn: {
    flex: 1,
  },
  detailActionPrimary: {
    flex: 1.35,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.card,
    borderWidth: 1.4,
    borderColor: '#E6DECF',
    padding: 14,
    gap: 10,
    ...LIGHT_SHADOW,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ECE5D8',
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    flex: 1,
  },
  sectionMeta: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  introTagline: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '600',
    color: COLORS.walnut,
  },
  introBlock: {
    gap: 4,
    backgroundColor: '#FAF9F6',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  introSubLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  introBody: {
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.inkSoft,
  },
  glimpseList: {
    gap: 7,
    marginTop: 2,
  },
  glimpseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  glimpseIndex: {
    width: 18,
    height: 18,
    lineHeight: 18,
    borderRadius: 9,
    overflow: 'hidden',
    textAlign: 'center',
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
    backgroundColor: '#EFE9DD',
    marginTop: 2,
  },
  glimpseText: {
    flex: 1,
    fontSize: 13.2,
    lineHeight: 20,
    color: COLORS.inkSoft,
  },
  infoGrid: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E6DECF',
    overflow: 'hidden',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ECE5D8',
  },
  infoRowInteractive: {
    backgroundColor: '#FAF9F6',
  },
  infoKey: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  infoVal: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.inkSoft,
    flexShrink: 1,
    textAlign: 'right',
  },
  infoValLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  storyBodyWrap: {
    gap: 12,
  },
  storyPara: {
    fontSize: 15,
    lineHeight: 25,
    color: COLORS.inkSoft,
  },
  correctionNote: {
    fontSize: 11.5,
    lineHeight: 18,
    color: COLORS.muted,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ECE5D8',
  },
  detailDisclaimer: {
    fontSize: 11,
    lineHeight: 17,
    color: '#8D8377',
    textAlign: 'center',
    paddingHorizontal: 8,
    paddingTop: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 26, 20, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalClose: {
    fontSize: 24,
    lineHeight: 24,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  sheetSideBtn: { flex: 1 },
  sheetMainBtn: { flex: 1.35 },
  posterCard: {
    width: '100%',
    maxWidth: 348,
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.panel,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E6DECF',
    borderBottomWidth: 3,
    borderBottomColor: '#DCD2C0',
    gap: 12,
    shadowColor: '#173B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 4,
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
  posterCanvas: {
    backgroundColor: '#FCFBF7',
    borderRadius: 14,
    borderWidth: 1.4,
    borderColor: '#E6DECF',
    padding: 13,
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
    color: '#FFFFFF',
    fontFamily: SERIF_FONT,
  },
  posterSub: {
    fontSize: 10.5,
    color: 'rgba(255, 255, 255, 0.88)',
  },
  posterTally: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  posterTallyNum: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.vermilion,
    fontFamily: SERIF_FONT,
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
    borderColor: '#E6DECF',
    backgroundColor: '#FAF9F6',
    gap: 2,
  },
  posterItemDone: {
    borderColor: COLORS.gold,
    backgroundColor: '#FFFFFF',
  },
  posterItemLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#8D8377',
  },
  posterFootWrap: {
    alignItems: 'center',
    gap: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#ECE5D8',
    paddingTop: 6,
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
  landscapeToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 46,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE5D8',
  },
  landscapeToolbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
    minWidth: 0,
  },
  landscapeToolbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  landscapeIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
  },
  landscapeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  landscapeProgressPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.brick,
    borderRadius: 12,
    paddingHorizontal: 9,
    paddingVertical: 4,
    flexShrink: 1,
  },
  landscapeProgressBarWrap: {
    width: 60,
  },
  landscapeProgressText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  landscapeContent: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 6,
  },
  landscapeWoodFrame: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
  },
  landscapeGrid: {
    justifyContent: 'flex-start',
    rowGap: 7,
  },
  cellLandscape: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: RADII.slot,
    borderWidth: 1.5,
    borderBottomWidth: 3,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  cellLandscapeText: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  cellLandscapeHouse: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.inkSoft,
  },
  cellLandscapeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusChipCompact: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 7,
  },
  statusChipTextCompact: {
    fontSize: 9.5,
  },
  landscapePhotoPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: 'rgba(59, 91, 91, 0.08)',
    borderWidth: 0.8,
    borderColor: 'rgba(59, 91, 91, 0.16)',
  },
  landscapePinDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.75,
  },
  landscapeDisclaimer: {
    fontSize: 10,
    marginTop: 0,
  },
  landscapeDetailHeader: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    minHeight: 44,
    gap: 8,
  },
  landscapeDetailHeaderCenter: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minWidth: 0,
  },
  landscapeDetailHeaderTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    flexShrink: 1,
  },
  landscapeDetailBody: {
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  landscapeDetailLeftCol: {
    width: '41%',
    flexGrow: 0,
    flexShrink: 0,
  },
  landscapeDetailRightCol: {
    flex: 1,
  },
  landscapeDetailColContent: {
    gap: 10,
    paddingBottom: 6,
  },
  landscapeSectionCard: {
    padding: 10,
    gap: 8,
  },
  landscapeDetailActionRow: {
    gap: 8,
  },
  posterCardLandscape: {
    maxWidth: 740,
    maxHeight: '96%',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 14,
    padding: 12,
  },
  posterCanvasLandscape: {
    flex: 1.55,
    padding: 10,
    gap: 7,
    justifyContent: 'space-between',
  },
  posterBannerLandscape: {
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  posterGridLandscape: {
    justifyContent: 'flex-start',
    columnGap: 6,
    rowGap: 5,
  },
  posterItemLandscape: {
    width: '18.6%',
    paddingVertical: 4,
    gap: 1,
  },
  posterLandscapeSide: {
    width: 196,
    justifyContent: 'space-between',
    gap: 10,
  },
  posterLandscapeStats: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6DECF',
    paddingVertical: 14,
    paddingHorizontal: 10,
    gap: 3,
  },
  posterLandscapeStatValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.vermilion,
    fontFamily: SERIF_FONT,
  },
  posterLandscapeStatLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  posterLandscapeActions: {
    gap: 8,
  },
});

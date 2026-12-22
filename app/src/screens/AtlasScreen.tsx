import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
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
  SoftPopIn,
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
  SpotCoverThumbnail,
  SpotPhotoManager,
} from '../components/SpotPhotoGallery';
import type { AddPoiPhotoResult, PoiPhotoMoveDirection } from '../integration';
import {
  DISCLAIMER_TEXT,
  DISPLAY_SPOTS,
  EXPORT_FOOTER_TEXT,
  PHOTO_PRIVACY_TIP,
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
  SHADOWS,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

type AtlasFilter = 'all' | 'stamped' | 'pending';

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
 * 2. 胡同地点图鉴页（纯地点收集格 · 无成就章与其它收藏品）
 * - 数据动态对齐 AppDataProvider.spots（独立预览/单测自动回退 DISPLAY_SPOTS），数量绝不写死
 * - 每点位保留独立矢量徽章（未亮亦可清晰区分）+ 无字纯色矩形实拍占位
 * - 点开地点后提供明确的「展开故事」按钮，无需打卡即可原地展开完整可滚动故事并收起
 * - 单向西→东漫游进度在「漫游中」页面展示
 */
export function AtlasScreen({
  stampedIds,
  favoriteIds,
  photosByPoi: photosByPoiProp,
  onAddPhoto,
  onDeletePhoto,
  onMovePhoto,
  requireVoxelPhoto = false,
  onBack,
  onOpenSearch,
  onRequestCheckin,
  onNotify,
}: AtlasScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: winWidth } = useWindowDimensions();
  const narrow = winWidth < 370;
  const appData = useOptionalAppData();

  const [filter, setFilter] = useState<AtlasFilter>('all');
  const [activeSpot, setActiveSpot] = useState<HutongSpot | null>(null);
  const [storyExpanded, setStoryExpanded] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [exportingMode, setExportingMode] = useState<'share' | 'save' | null>(
    null,
  );
  const posterRef = useRef<View | null>(null);

  useEffect(() => {
    setStoryExpanded(false);
  }, [activeSpot?.id]);

  // 优先消费 AppDataProvider 的 verified 地点集，无 Provider 时回退 DISPLAY_SPOTS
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
    () =>
      Array.from(new Set(stampedIds.filter(id => displayIdSet.has(id)))),
    [stampedIds, displayIdSet],
  );
  const displayFavoriteIds = useMemo(
    () =>
      Array.from(new Set(favoriteIds.filter(id => displayIdSet.has(id)))),
    [favoriteIds, displayIdSet],
  );

  const totalCount = displaySpots.length;
  const litCount = displayStampedIds.length;
  const pendingCount = Math.max(0, totalCount - litCount);
  const progress =
    totalCount > 0 ? Math.round((litCount / totalCount) * 100) : 0;

  const filteredSpots = useMemo(() => {
    if (filter === 'stamped') {
      return displaySpots.filter(s => displayStampedIds.includes(s.id));
    }
    if (filter === 'pending') {
      return displaySpots.filter(s => !displayStampedIds.includes(s.id));
    }
    return displaySpots;
  }, [displaySpots, filter, displayStampedIds]);

  const nextPendingSpot =
    displaySpots.find(s => !displayStampedIds.includes(s.id)) ??
    displaySpots[0] ??
    null;

  const filterTabs: { id: AtlasFilter; label: string }[] = [
    { id: 'all', label: `全部 ${totalCount}` },
    { id: 'stamped', label: `已亮 ${litCount}` },
    { id: 'pending', label: `待亮 ${pendingCount}` },
  ];

  const handleOpenSpot = (spot: HutongSpot) => {
    setStoryExpanded(false);
    setActiveSpot(spot);
  };

  const handleCloseSpot = () => {
    setStoryExpanded(false);
    setActiveSpot(null);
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
        return {status: 'cancelled', reason: result.reason};
      }
      return {status: 'added', photoUri: result.record?.photoUri ?? undefined};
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
  const activePhotos = activeSpot
    ? effectivePhotosByPoi[activeSpot.id] ?? []
    : [];
  const activeAccent = activeSpot
    ? STAMP_COLOR_MAP[activeSpot.stampColor]
    : COLORS.vermilion;

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      <PaperTextureOverlay opacity={0.34} />

      {/* 纸木牌匾顶栏 */}
      <WoodPlaqueHeader
        title="胡同图鉴"
        subtitle={`地点收集 · 共 ${totalCount} 处`}
        left={
          <TactileIconBtn accessibilityLabel="返回主页" onPress={onBack}>
            <BackArrowIcon size={20} />
          </TactileIconBtn>
        }
        right={
          <TactileIconBtn accessibilityLabel="搜索院落" onPress={onOpenSearch}>
            <SearchIcon size={18} />
          </TactileIconBtn>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 90 },
        ]}>
        {/* 青灰木框地点收集进度横幅（无成就章/其它收藏品） */}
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
              trackColor="rgba(255, 249, 238, 0.22)"
              height={10}
              showNodes
              accessibilityLabel={`地点收集进度 ${litCount}/${totalCount}`}
            />
            <View style={styles.bannerMetaRow}>
              <StarIcon size={13} filled />
              <Text style={styles.bannerSub}>
                已点亮 {litCount} / {totalCount} · 收藏 {displayFavoriteIds.length}
              </Text>
            </View>
          </View>

          <View style={styles.tallyPlaque}>
            <Text style={styles.tallyValue}>{progress}%</Text>
            <Text style={styles.tallyLabel}>地点进度</Text>
          </View>
        </View>

        {/* 纯地点状态筛选条 */}
        <View style={styles.filterTray}>
          {filterTabs.map(t => {
            const active = filter === t.id;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                accessibilityLabel={`筛选${t.label}`}
                onPress={() => setFilter(t.id)}
                style={({ pressed }) => [
                  styles.filterPill,
                  active && styles.filterPillActive,
                  pressed && styles.filterPressed,
                ]}>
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
        </View>

        {/* 木盒收集格（2 列响应式网格，每格含独立徽章 + 状态 + 无字纯色实拍占位） */}
        <View style={styles.woodFrame}>
          <WoodGrainStrip height={7} style={styles.woodStripTop} />
          <View style={styles.grid}>
            {filteredSpots.map(spot => {
              const done = displayStampedIds.includes(spot.id);
              const tint = STAMP_COLOR_MAP[spot.stampColor];
              return (
                <View
                  key={spot.id}
                  style={[
                    styles.cell,
                    narrow && styles.cellNarrow,
                    done
                      ? [styles.cellLit, { borderColor: COLORS.gold }]
                      : styles.cellLocked,
                  ]}>
                  <View
                    pointerEvents="none"
                    style={[
                      styles.cellCornerPin,
                      { backgroundColor: done ? COLORS.ginkgoGold : '#C9BFA9' },
                    ]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${spot.houseNumber} ${spot.name} ${
                      done ? '已点亮' : '未点亮'
                    }`}
                    onPress={() => handleOpenSpot(spot)}
                    style={({ pressed }) => [
                      styles.cellHeaderPress,
                      pressed && styles.cellPressed,
                    ]}>
                    <SpotEmblemIcon
                      spotId={spot.id}
                      motif={spot.motif}
                      color={spot.stampColor}
                      size={narrow ? 56 : 64}
                      lit={done}
                    />
                    <Text
                      style={[styles.cellHouse, done && { color: tint }]}
                      numberOfLines={1}>
                      {spot.houseNumber} · {spot.shortLabel}
                    </Text>

                    <View
                      style={[
                        styles.statusChip,
                        done ? styles.statusChipLit : styles.statusChipPending,
                      ]}>
                      <Text
                        style={[
                          styles.statusChipText,
                          done && { color: COLORS.pine },
                        ]}>
                        {done ? '已点亮' : '待打卡'}
                      </Text>
                    </View>
                  </Pressable>

                  {/* 有照片显示真实封面（首张）；删光/无图恢复无字纯色矩形占位 */}
                  {(() => {
                    const spotPhotos = effectivePhotosByPoi[spot.id] ?? [];
                    return (
                      <SpotCoverThumbnail
                        coverUri={spotPhotos[0] ?? null}
                        photoCount={spotPhotos.length}
                        placeholderColor={getPlaceholderColor(spot.id)}
                        spotTitle={`${spot.houseNumber} · ${spot.name}`}
                        height={narrow ? 34 : 40}
                        borderRadius={8}
                        testID={`atlas-placeholder-${spot.id}`}
                        onPress={() => handleOpenSpot(spot)}
                      />
                    );
                  })()}
                </View>
              );
            })}
          </View>
          {filteredSpots.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>当前筛选下暂无地点</Text>
              <Pressable onPress={() => setFilter('all')}>
                <Text style={styles.emptyReset}>查看全部 {totalCount} 处</Text>
              </Pressable>
            </View>
          ) : null}
          <WoodGrainStrip height={6} style={styles.woodStripBottom} />
        </View>

        <Text style={styles.disclaimer}>{STAMP_DISCLAIMER_TEXT}</Text>
      </ScrollView>

      {/* 底部双立体按钮栏 */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}>
        <GameButton
          label={requireVoxelPhoto ? '回街景拍照打卡' : '拍照点亮印章'}
          variant="vermilion"
          disabled={!nextPendingSpot}
          icon={<CameraIcon size={16} color={COLORS.cream} />}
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

      {/* 单地点收集卡弹窗（含明确「展开故事」原地展开/收起，无需打卡，保留无字纯色占位） */}
      <Modal
        visible={activeSpot !== null}
        transparent
        animationType="fade"
        onRequestClose={handleCloseSpot}>
        <Pressable style={styles.modalBackdrop} onPress={handleCloseSpot}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <WashiTapeStrip
              color={COLORS.washiSage}
              width={56}
              rotate="6deg"
              style={styles.modalTape}
            />
            {activeSpot ? (
              <ScrollView
                style={styles.modalOuterScroll}
                contentContainerStyle={styles.modalOuterContent}
                showsVerticalScrollIndicator={false}>
                <View style={styles.spotSheetHead}>
                  <SpotEmblemIcon
                    spotId={activeSpot.id}
                    motif={activeSpot.motif}
                    color={activeSpot.stampColor}
                    size={62}
                    lit={activeIsLit}
                  />
                  <View style={styles.spotSheetTitleWrap}>
                    <View style={styles.spotBadgeLine}>
                      <View
                        style={[
                          styles.inlineStateBadge,
                          activeIsLit
                            ? styles.statusChipLit
                            : styles.statusChipPending,
                        ]}>
                        <Text
                          style={[
                            styles.inlineStateText,
                            activeIsLit && { color: COLORS.pine },
                          ]}>
                          {activeIsLit ? '已点亮' : '未打卡 · 可读故事'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.spotSheetTitle}>
                      {activeSpot.houseNumber} · {activeSpot.name}
                    </Text>
                    <Text style={styles.spotSheetSub}>
                      {activeSpot.tagline}
                    </Text>
                  </View>
                  <Pressable
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="关闭地点卡"
                    onPress={handleCloseSpot}>
                    <Text style={styles.modalClose}>×</Text>
                  </Pressable>
                </View>

                {/* 地点多照片管理（未打卡也可编辑；删光恢复纯色占位；支持大图/排序/设封面/确认删除） */}
                <SpotPhotoManager
                  spotId={activeSpot.id}
                  spotTitle={`${activeSpot.houseNumber} · ${activeSpot.name}`}
                  placeholderColor={getPlaceholderColor(activeSpot.id)}
                  photos={activePhotos}
                  isStamped={activeIsLit}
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
                />

                {activeSpot.visitTip ? (
                  <View style={styles.tipBox}>
                    <View style={styles.tipIconWrap}>
                      <PaperHintGlyph
                        variant="tip"
                        size={15}
                        color={COLORS.slateRoof}
                      />
                    </View>
                    <View style={styles.tipBody}>
                      <Text style={styles.tipHead}>参观提示</Text>
                      <Text style={styles.tipText}>{activeSpot.visitTip}</Text>
                    </View>
                  </View>
                ) : null}

                {/* 明确的原地「展开故事」/「收起故事」按钮（无需打卡） */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={storyExpanded ? '收起故事' : '展开故事'}
                  accessibilityState={{ expanded: storyExpanded }}
                  testID="atlas-toggle-story-btn"
                  onPress={() => setStoryExpanded(prev => !prev)}
                  style={({ pressed }) => [
                    styles.storyToggleBtn,
                    storyExpanded && styles.storyToggleBtnOpen,
                    pressed && styles.storyTogglePressed,
                  ]}>
                  <View
                    style={[
                      styles.storyToggleDot,
                      {
                        backgroundColor: storyExpanded
                          ? COLORS.cream
                          : activeAccent,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.storyToggleText,
                      storyExpanded && styles.storyToggleTextOpen,
                    ]}>
                    {storyExpanded ? '收起故事 ▲' : '展开故事 ▼'}
                  </Text>
                </Pressable>

                {/* 原地展开完整可滚动故事正文 */}
                {storyExpanded ? (
                  <SoftPopIn style={styles.inlineStoryBox}>
                    <View style={styles.inlineStoryHead}>
                      <Text style={styles.inlineStoryTitle}>
                        {activeSpot.houseNumber} · 院落故事
                      </Text>
                      <Text style={styles.inlineStoryMeta}>
                        共 {activeSpot.storyPages.length} 段 · 上下滑动阅读
                      </Text>
                    </View>
                    <ScrollView
                      nestedScrollEnabled
                      testID="atlas-inline-story-scroll"
                      style={styles.inlineStoryScroll}
                      contentContainerStyle={styles.inlineStoryContent}>
                      {activeSpot.storyPages.map((para, idx) => (
                        <Text key={idx} style={styles.inlineStoryPara}>
                          {para}
                        </Text>
                      ))}
                      <Text style={styles.inlineStoryDisclaimer}>
                        {DISCLAIMER_TEXT}
                      </Text>
                    </ScrollView>
                  </SoftPopIn>
                ) : null}

                <View style={styles.privacyRow}>
                  <View style={styles.privacyIconWrap}>
                    <PaperHintGlyph
                      variant="privacy"
                      size={14}
                      color={COLORS.muted}
                    />
                  </View>
                  <Text style={styles.privacyHint}>
                    {requireVoxelPhoto
                      ? '体素内打卡须回到街景对准拍照验证，命中后方可落章。'
                      : PHOTO_PRIVACY_TIP}
                  </Text>
                </View>

                <View style={styles.spotSheetBtns}>
                  <GameButton
                    label="收起"
                    variant="paper"
                    compact
                    onPress={handleCloseSpot}
                    style={styles.sheetSideBtn}
                  />
                  <GameButton
                    label={
                      requireVoxelPhoto
                        ? '去拍照验证'
                        : activeIsLit
                        ? '再次打卡'
                        : '拍照打卡'
                    }
                    variant={activeIsLit && !requireVoxelPhoto ? 'pine' : 'vermilion'}
                    compact
                    icon={<CameraIcon size={15} color={COLORS.cream} />}
                    onPress={() => {
                      const s = activeSpot;
                      handleCloseSpot();
                      onRequestCheckin(s);
                    }}
                    style={styles.sheetMainBtn}
                  />
                </View>
              </ScrollView>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* 纯地点图鉴分享海报弹窗（非折叠 View，调用 exportCard 导出，无成就章） */}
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
              <Text style={styles.posterHead}>地点图鉴海报</Text>
              <Pressable
                hitSlop={10}
                accessibilityLabel="关闭海报预览"
                onPress={() => setPosterOpen(false)}>
                <Text style={styles.modalClose}>×</Text>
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
                  <Text style={styles.posterBrand}>史家胡同 · 地点图鉴</Text>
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
                trackColor="#E5DCC8"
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
                      ]}>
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
                        numberOfLines={1}>
                        {s.houseNumber}
                      </Text>
                    </View>
                  );
                })}
              </View>

              <View style={styles.posterFootWrap}>
                <Text style={styles.posterFoot}>{STAMP_DISCLAIMER_TEXT}</Text>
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
  scroll: {
    flex: 1,
  },
  content: {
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
    ...SHADOWS.plaque,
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
    color: COLORS.cream,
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
    color: '#EDE4D3',
    fontWeight: '600',
  },
  tallyPlaque: {
    minWidth: 66,
    backgroundColor: COLORS.cream,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.woodLight,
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
  filterTray: {
    flexDirection: 'row',
    backgroundColor: COLORS.parchment,
    borderRadius: 16,
    borderWidth: 1.2,
    borderColor: COLORS.line,
    padding: 4,
    gap: 6,
  },
  filterPill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  filterPillActive: {
    backgroundColor: COLORS.slateRoof,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.slateDeep,
  },
  filterPressed: {
    transform: [{ scale: 0.96 }],
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  filterTextActive: {
    color: COLORS.cream,
  },
  woodFrame: {
    backgroundColor: COLORS.woodTray,
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.wood,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.woodDeep,
    padding: 10,
    gap: 8,
    ...SHADOWS.card,
  },
  woodStripTop: {
    opacity: 0.72,
  },
  woodStripBottom: {
    opacity: 0.65,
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
    padding: 9,
    gap: 8,
    position: 'relative',
  },
  cellNarrow: {
    width: '48.4%',
    padding: 7,
  },
  cellLit: {
    backgroundColor: '#FFFDF5',
    borderBottomColor: COLORS.goldDeep,
    ...SHADOWS.card,
  },
  cellLocked: {
    borderStyle: 'dashed',
    borderColor: '#C2B49C',
    borderBottomColor: '#AFA088',
    backgroundColor: '#F5EFE3',
  },
  cellCornerPin: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 6,
    height: 6,
    borderRadius: 3,
    opacity: 0.75,
  },
  cellHeaderPress: {
    alignItems: 'center',
    gap: 4,
    paddingTop: 2,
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
    backgroundColor: '#EBF4EE',
    borderColor: '#B5CEBD',
  },
  statusChipPending: {
    backgroundColor: '#EFE8D8',
    borderColor: '#D6CAB2',
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 24,
    gap: 6,
  },
  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
  },
  emptyReset: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.vermilion,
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
    backgroundColor: 'rgba(250, 247, 237, 0.97)',
    borderTopWidth: 1.5,
    borderTopColor: COLORS.paperEdge,
    flexDirection: 'row',
    gap: 10,
  },
  bottomPrimary: {
    flex: 1.3,
  },
  bottomSecondary: {
    flex: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(32, 26, 20, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 368,
    maxHeight: '88%',
    backgroundColor: COLORS.cream,
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    position: 'relative',
    ...SHADOWS.floating,
  },
  modalTape: {
    position: 'absolute',
    top: -7,
    right: 30,
    zIndex: 4,
  },
  modalOuterScroll: {
    flexGrow: 0,
  },
  modalOuterContent: {
    padding: 15,
    gap: 11,
  },
  spotSheetHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  spotSheetTitleWrap: {
    flex: 1,
    gap: 3,
  },
  spotBadgeLine: {
    flexDirection: 'row',
  },
  inlineStateBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 8,
    borderWidth: 1,
  },
  inlineStateText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.muted,
  },
  spotSheetTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  spotSheetSub: {
    fontSize: 12,
    color: COLORS.muted,
    lineHeight: 17,
  },
  modalClose: {
    fontSize: 24,
    lineHeight: 24,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  tipIconWrap: {
    marginTop: 2,
  },
  tipBody: {
    flex: 1,
    gap: 2,
  },
  tipHead: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  tipText: {
    fontSize: 12.2,
    lineHeight: 19,
    color: COLORS.brick,
  },
  storyToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: COLORS.parchment,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.wood,
    paddingVertical: 10,
  },
  storyToggleBtnOpen: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateDeep,
    borderBottomColor: COLORS.brickDeep,
  },
  storyTogglePressed: {
    transform: [{ translateY: 1.5 }, { scale: 0.98 }],
    borderBottomWidth: 2,
  },
  storyToggleDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  storyToggleText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.brick,
    letterSpacing: 0.6,
  },
  storyToggleTextOpen: {
    color: COLORS.cream,
  },
  inlineStoryBox: {
    backgroundColor: '#FFFDF7',
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: COLORS.paperEdge,
    overflow: 'hidden',
  },
  inlineStoryHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.paperWarm,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  inlineStoryTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  inlineStoryMeta: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  inlineStoryScroll: {
    maxHeight: 208,
  },
  inlineStoryContent: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  inlineStoryPara: {
    fontSize: 14,
    lineHeight: 22.5,
    color: COLORS.walnut,
  },
  inlineStoryDisclaimer: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    paddingHorizontal: 2,
    paddingVertical: 2,
  },
  privacyIconWrap: {
    marginTop: 1.5,
  },
  privacyHint: {
    flex: 1,
    fontSize: 11.2,
    lineHeight: 17,
    color: COLORS.muted,
  },
  spotSheetBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  sheetSideBtn: {
    flex: 1,
  },
  sheetMainBtn: {
    flex: 1.35,
  },
  posterCard: {
    width: '100%',
    maxWidth: 348,
    backgroundColor: COLORS.cream,
    borderRadius: RADII.panel,
    padding: 14,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    gap: 12,
    ...SHADOWS.floating,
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
    backgroundColor: COLORS.paper,
    borderRadius: 14,
    borderWidth: 1.6,
    borderColor: COLORS.wood,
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
    color: COLORS.cream,
    fontFamily: SERIF_FONT,
  },
  posterSub: {
    fontSize: 10.5,
    color: '#E7DEC9',
  },
  posterTally: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: COLORS.woodLight,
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
  posterFootWrap: {
    alignItems: 'center',
    gap: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.line,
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
});

import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import {
  GameButton,
  PaperTextureOverlay,
  TactileIconBtn,
} from './GamePrimitives';
import {
  BackArrowIcon,
  HutongGateIllustration,
  StarIcon,
} from './icons/HutongIcons';
import { PaperHintGlyph } from './icons/MapArtwork';
import { HistoricalNoteCard } from './HistoricalNoteCard';
import { VisitTipsModal } from './VisitTipsModal';
import { getHeroLabel } from '../assets/images/poiArt';
import { DISCLAIMER_TEXT } from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import {
  COLORS,
  RADII,
  SERIF_FONT,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

const ZERO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };

function getCleanSpotName(spot: HutongSpot): string {
  const cleaned = spot.name
    .replace(/^史家胡同\s*\d+\s*号(?:院)?[（(]?/, '')
    .replace(/[）)]$/, '')
    .replace(/\s*·\s*\d+\s*号宅院$/, '')
    .trim();
  return cleaned || spot.shortLabel || spot.tagline;
}

interface SpotStoryModalProps {
  visible: boolean;
  spot: HutongSpot | null;
  isFavorite: boolean;
  isStamped: boolean;
  /** 仅体素内附近有模型建筑详情启用：显示「播放讲解」按钮 */
  showAudioPlaceholder?: boolean;
  /** 当前点位是否正在播放离线语音讲解 */
  isAudioPlaying?: boolean;
  /** 体素内打开时点击「播放讲解 / 停止讲解」的回调 */
  onPlayGuidePlaceholder?: (spot?: HutongSpot) => void;
  /** 体素内打开时打卡不可绕过拍照验证 */
  requireVoxelPhoto?: boolean;
  /** 可选：从故事弹层便捷直达对应图鉴详情 */
  onOpenAtlas?: (spot: HutongSpot) => void;
  onClose: () => void;
  onToggleFavorite: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
}

/**
 * 院落故事全屏阅读页（主页 / 图鉴 / 漫游中共用）
 * - 真全屏阅读体验，与图鉴地点全屏详情视觉与交互保持一致
 * - 纵向完整呈现「地点介绍」与「院落故事」全部内容，避免分页漏读
 * - 参观提示与拍照礼仪收起至「参观贴士」按钮弹窗（VisitTipsModal）
 * - 普通地图不展示音频按钮；体素内可按需显示预留「播放讲解」（只提示「录音待提供」，绝不播放或 TTS）
 */
export function SpotStoryModal({
  visible,
  spot,
  isFavorite,
  isStamped,
  showAudioPlaceholder = false,
  isAudioPlaying = false,
  onPlayGuidePlaceholder,
  requireVoxelPhoto = false,
  onOpenAtlas,
  onClose,
  onToggleFavorite,
  onRequestCheckin,
}: SpotStoryModalProps) {
  const insets = useContext(SafeAreaInsetsContext) ?? ZERO_INSETS;
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const landscape = winWidth > winHeight;
  const leftScrollRef = useRef<ScrollView | null>(null);
  const [tipsOpen, setTipsOpen] = useState(false);
  const bodyScrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    setTipsOpen(false);
    leftScrollRef.current?.scrollTo({ y: 0, animated: false });
    bodyScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [spot?.id, visible]);

  if (!spot) {
    return null;
  }

  const accent = STAMP_COLOR_MAP[spot.stampColor];
  const spotTitle = `${spot.houseNumber} · ${spot.name}`;
  const cleanName = getCleanSpotName(spot);
  const heroHeight = landscape
    ? Math.round(Math.min(240, Math.max(112, winHeight * 0.36)))
    : Math.round(Math.min(240, Math.max(198, winWidth * 0.54)));

  const tagline = spot.tagline?.trim() ?? '';
  const intro = spot.intro?.trim() ?? '';
  const glimpse = (spot.glimpse ?? [])
    .map(item => item.trim())
    .filter(Boolean);
  const architecture = spot.architecture?.trim() ?? '';
  const category = spot.category?.trim() ?? '';
  const protectionTier = spot.protectionTier?.trim() ?? '';
  const soundTag = spot.soundTag?.trim() ?? '';
  const metaTags = [category, protectionTier, soundTag].filter(Boolean);

  const storyPages = (spot.storyPages ?? [])
    .map(page => page.trim())
    .filter(Boolean);

  const hasIntroContent = Boolean(
    tagline ||
      intro ||
      glimpse.length > 0 ||
      architecture ||
      metaTags.length > 0,
  );
  const visitTip = spot.visitTip ?? spot.openingNote;
  const historicalNote = spot.correctionNote?.trim() ?? '';

  const showAtlasPrimaryOnly = Boolean(
    onOpenAtlas && isStamped && !requireVoxelPhoto,
  );

  const hero = (
    <View style={[styles.heroWrap, landscape && styles.landscapeHero]}>
      <HutongGateIllustration spotId={spot.id} accent={accent} height={heroHeight} />
      <View style={styles.illusNote}>
        <Text style={styles.illusNoteText}>{getHeroLabel(spot.id)}</Text>
      </View>
    </View>
  );
  const actions = (
    <>
      <View style={[styles.actionRow, landscape && styles.landscapeActions]}>
        {onOpenAtlas ? (
          <Pressable
            onPress={() => onOpenAtlas(spot)}
            accessibilityRole="button"
            accessibilityLabel={`查看${spot.houseNumber}图鉴`}
            style={({ pressed }) => [
              styles.actionChip,
              showAtlasPrimaryOnly
                ? styles.actionChipPine
                : styles.actionChipPaper,
              pressed && styles.btnPressed,
            ]}>
            <Text
              style={[
                styles.actionChipText,
                showAtlasPrimaryOnly
                  ? styles.actionChipTextLight
                  : styles.actionChipTextDark,
              ]}>
              查看图鉴
            </Text>
          </Pressable>
        ) : null}

        {!showAtlasPrimaryOnly ? (
          <Pressable
            onPress={() => onRequestCheckin(spot)}
            accessibilityRole="button"
            accessibilityLabel={
              requireVoxelPhoto
                ? '去拍照打卡'
                : isStamped
                ? '已打卡'
                : '去打卡'
            }
            style={({ pressed }) => [
              styles.actionChip,
              isStamped && !requireVoxelPhoto
                ? styles.actionChipPine
                : styles.actionChipVermilion,
              pressed && styles.btnPressed,
            ]}>
            <Text
              style={[
                styles.actionChipText,
                styles.actionChipTextLight,
              ]}>
              {requireVoxelPhoto
                ? '拍照打卡'
                : isStamped
                ? '已打卡'
                : '打卡'}
            </Text>
          </Pressable>
        ) : null}

        {showAudioPlaceholder ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isAudioPlaying ? '停止讲解' : '播放讲解'}
            onPress={() => onPlayGuidePlaceholder?.(spot)}
            style={({ pressed }) => [
              styles.audioPlaceholderBtn,
              isAudioPlaying && styles.audioPlayingBtn,
              pressed && styles.btnPressed,
            ]}>
            <Text
              style={[
                styles.audioPlaceholderText,
                isAudioPlaying && styles.audioPlayingText,
              ]}>
              {!spot.hasAudio
                ? '播放讲解 · 录音待提供'
                : isAudioPlaying
                ? '停止讲解'
                : '播放讲解'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {requireVoxelPhoto ? (
        <Text style={styles.voxelCheckinHint}>
          体素内打卡须回到街景对准拍照验证
        </Text>
      ) : null}
    </>
  );
  const footer = (
    <View
      style={[
        styles.footerBar,
        landscape ? styles.landscapeFooter : { paddingBottom: Math.max(insets.bottom, 12) },
      ]}>
      <GameButton
        testID="story-visit-tips-btn"
        accessibilityLabel="参观贴士"
        label="参观贴士"
        variant="paper"
        compact
        icon={
          <PaperHintGlyph
            variant="tip"
            size={15}
            color={COLORS.slateRoof}
          />
        }
        onPress={() => setTipsOpen(true)}
        style={styles.footerTipsBtn}
      />

      <GameButton
        accessibilityLabel="读完返回"
        label="读完返回"
        variant="vermilion"
        compact
        onPress={onClose}
        style={styles.footerCloseBtn}
      />
    </View>
  );

  return (
    <Modal
      visible={visible}
      transparent={false}
      statusBarTranslucent
      navigationBarTranslucent
      supportedOrientations={['portrait', 'landscape']}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          {
            paddingTop: Math.max(insets.top, landscape ? 4 : 8),
            paddingLeft: landscape ? Math.max(insets.left, 12) : insets.left,
            paddingRight: landscape ? Math.max(insets.right, 12) : insets.right,
          },
        ]}>
        <PaperTextureOverlay opacity={0.08} />

        {/* 顶部固定导航栏：返回 + 门牌院名 + 收藏 */}
        <View style={[styles.header, landscape && styles.landscapeHeader]}>
          <TactileIconBtn
            accessibilityLabel="关闭故事卡"
            onPress={onClose}>
            <BackArrowIcon size={20} />
          </TactileIconBtn>

          <View style={[styles.headerCenter, landscape && styles.landscapeTitle]}>
            <Text style={styles.headerHouse} numberOfLines={1}>
              {spot.houseNumber}
            </Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              {cleanName}
            </Text>
          </View>

          <TactileIconBtn
            accessibilityLabel={isFavorite ? '取消收藏' : '收藏院落'}
            onPress={() => onToggleFavorite(spot)}>
            <StarIcon size={18} filled={isFavorite} />
          </TactileIconBtn>
        </View>

        <View
          testID="story-content-area"
          style={[
            styles.bodyWrap,
            landscape && styles.landscapeBody,
            landscape && { paddingBottom: Math.max(insets.bottom, 6) + 2 },
          ]}>
          {landscape && (
            <ScrollView
              ref={leftScrollRef}
              testID="story-landscape-left"
              style={styles.landscapeLeft}
              contentContainerStyle={styles.landscapeLeftContent}
              showsVerticalScrollIndicator={false}>
              {hero}
              {actions}
              {footer}
            </ScrollView>
          )}
          <ScrollView
            ref={bodyScrollRef}
            testID="story-body-scroll"
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}>
            {!landscape && hero}
            <View style={[styles.readingColumn, landscape && styles.landscapeReading]}>
              {!landscape && (
                <View style={[styles.titleCard, { borderLeftColor: accent }]}>
                  <Text style={styles.titleText}>{spotTitle}</Text>
                </View>
              )}
              {!landscape && actions}

              {requireVoxelPhoto && spot.id === 'H01-P007' ? (
                <Text
                  testID="voxel-story-artistic-note"
                  style={styles.voxelArtisticNote}>
                  体素世界备注：45 号实为私人住宅不对外开放，垂花门位于院内；体素中临街呈现为艺术加工示意（参考图亦为院内拍摄）。
                </Text>
              ) : null}

              {/* 地点介绍区块 */}
              {hasIntroContent ? (
                <View
                  testID="story-intro-section"
                  style={styles.sectionCard}>
                  <View style={styles.sectionHead}>
                    <View
                      style={[
                        styles.sectionDot,
                        { backgroundColor: accent },
                      ]}
                    />
                    <Text style={styles.sectionTitle}>地点介绍</Text>
                  </View>

                  {metaTags.length > 0 ? (
                    <View style={styles.metaRow}>
                      {metaTags.map((tag, idx) => (
                        <View key={`${tag}-${idx}`} style={styles.metaChip}>
                          <Text style={styles.metaChipText}>{tag}</Text>
                        </View>
                      ))}
                    </View>
                  ) : null}

                  {tagline ? (
                    <Text style={styles.introTagline}>{tagline}</Text>
                  ) : null}

                  {intro ? (
                    <Text style={styles.introDetail}>{intro}</Text>
                  ) : null}

                  {glimpse.length > 0 ? (
                    <View
                      testID="story-glimpse-section"
                      style={styles.introBlock}>
                      <Text style={styles.introSubLabel}>门外三看</Text>
                      <View style={styles.glimpseList}>
                        {glimpse.map((item, idx) => (
                          <View
                            key={`${spot.id}-glimpse-${idx}`}
                            style={styles.glimpseRow}>
                            <Text style={styles.glimpseIndex}>
                              {idx + 1}
                            </Text>
                            <Text style={styles.glimpseText}>{item}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  ) : architecture ? (
                    <View style={styles.introBlock}>
                      <Text style={styles.introSubLabel}>建筑特征</Text>
                      <Text style={styles.introDetail}>{architecture}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {/* 院落故事区块 */}
              {storyPages.length > 0 ? (
                <View
                  testID="story-narrative-section"
                  style={styles.sectionCard}>
                  <View style={styles.sectionHead}>
                    <View
                      style={[
                        styles.sectionDot,
                        { backgroundColor: COLORS.vermilion },
                      ]}
                    />
                    <Text style={styles.sectionTitle}>院落故事</Text>
                    {storyPages.length > 1 ? (
                      <Text style={styles.sectionMeta}>
                        共 {storyPages.length} 段
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.storyParagraphs}>
                    {storyPages.map((pageText, i) => (
                      <Text
                        key={`${spot.id}-story-${i}`}
                        style={styles.storyText}>
                        {pageText}
                      </Text>
                    ))}
                  </View>
                </View>
              ) : null}

              {historicalNote ? (
                <HistoricalNoteCard
                  note={historicalNote}
                  resetKey={`${spot.id}-${visible}`}
                  testID="story-historical-note"
                />
              ) : null}

              <Text style={styles.disclaimer}>{DISCLAIMER_TEXT}</Text>
            </View>
          </ScrollView>

          {!landscape && footer}
        </View>
      </View>

      <VisitTipsModal
        visible={visible && tipsOpen}
        spotTitle={spotTitle}
        visitTip={visitTip}
        onClose={() => setTipsOpen(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FCFBF7',
  },
  header: {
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
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  headerHouse: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.slateRoof,
    letterSpacing: 0.4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  bodyWrap: {
    flex: 1,
  },
  landscapeHeader: { paddingVertical: 4, paddingHorizontal: 10 },
  landscapeTitle: { flexDirection: 'row', gap: 8 },
  landscapeBody: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 10,
    paddingTop: 8,
  },
  landscapeLeft: { width: '41%', flexGrow: 0, flexShrink: 0 },
  landscapeLeftContent: { gap: 8, paddingBottom: 6 },
  landscapeHero: { overflow: 'hidden', borderRadius: 12 },
  landscapeActions: { gap: 6, justifyContent: 'center' },
  landscapeFooter: {
    paddingHorizontal: 0,
    paddingTop: 0,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
    gap: 8,
  },
  landscapeReading: { paddingHorizontal: 0, paddingTop: 0 },
  bodyScroll: {
    flex: 1,
  },
  bodyContent: {
    paddingBottom: 24,
  },
  heroWrap: {
    position: 'relative',
    width: '100%',
    backgroundColor: '#F7F3EA',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE5D8',
  },
  illusNote: {
    position: 'absolute',
    right: 12,
    bottom: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(36, 44, 44, 0.58)',
  },
  illusNoteText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '600',
  },
  readingColumn: {
    paddingHorizontal: 16,
    paddingTop: 14,
    gap: 13,
  },
  titleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderLeftWidth: 4,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  titleText: {
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
  actionChip: {
    paddingHorizontal: 15,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderBottomWidth: 3,
  },
  actionChipPaper: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E6DECF',
    borderBottomColor: '#DCD2C1',
  },
  actionChipVermilion: {
    backgroundColor: COLORS.vermilion,
    borderColor: COLORS.vermilionDeep,
    borderBottomColor: COLORS.vermilionDeep,
  },
  actionChipPine: {
    backgroundColor: COLORS.pine,
    borderColor: COLORS.pineDeep,
    borderBottomColor: COLORS.pineDeep,
  },
  actionChipText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  actionChipTextDark: {
    color: COLORS.brick,
  },
  actionChipTextLight: {
    color: '#FFFFFF',
  },
  audioPlaceholderBtn: {
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F6',
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    borderBottomWidth: 3,
    borderBottomColor: '#DCD2C1',
  },
  audioPlaceholderText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  audioPlayingBtn: {
    backgroundColor: '#2F6F5E',
    borderColor: '#25584A',
    borderBottomColor: '#1E463B',
  },
  audioPlayingText: {
    color: '#FFFFFF',
  },
  btnPressed: {
    transform: [{ translateY: 1 }],
  },
  voxelCheckinHint: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.muted,
    fontWeight: '600',
    marginTop: -4,
  },
  voxelArtisticNote: {
    fontSize: 12,
    lineHeight: 18,
    color: '#7A5420',
    backgroundColor: '#FBF2DC',
    borderWidth: 1,
    borderColor: '#E5CFA0',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: RADII.card,
    borderWidth: 1.2,
    borderColor: '#E6DECF',
    padding: 15,
    gap: 11,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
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
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  metaChip: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  metaChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.slateRoof,
  },
  introTagline: {
    fontSize: 15.5,
    lineHeight: 24,
    fontWeight: '700',
    color: COLORS.walnut,
    fontFamily: SERIF_FONT,
  },
  introBlock: {
    gap: 4,
    backgroundColor: '#FAF9F6',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E6DECF',
  },
  introSubLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  introDetail: {
    fontSize: 14,
    lineHeight: 22,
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
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.inkSoft,
  },
  storyParagraphs: {
    gap: 13,
  },
  storyText: {
    fontSize: 15.5,
    lineHeight: 26,
    color: COLORS.inkSoft,
  },
  disclaimer: {
    marginTop: 4,
    fontSize: 11.5,
    lineHeight: 18,
    color: '#8D8377',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#ECE5D8',
    backgroundColor: '#FFFFFF',
  },
  footerTipsBtn: {
    flex: 1,
  },
  footerCloseBtn: {
    flex: 1.25,
  },
});

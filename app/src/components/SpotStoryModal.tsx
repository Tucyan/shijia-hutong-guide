import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GameButton } from './GamePrimitives';
import {
  BackArrowIcon,
  HutongGateIllustration,
  StarIcon,
} from './icons/HutongIcons';
import { PaperHintGlyph } from './icons/MapArtwork';
import { VisitTipsModal } from './VisitTipsModal';
import { DISCLAIMER_TEXT } from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

interface SpotStoryModalProps {
  visible: boolean;
  spot: HutongSpot | null;
  isFavorite: boolean;
  isStamped: boolean;
  /** 仅体素内附近有模型建筑详情启用：显示预留「播放讲解」按钮（绝不播放或 TTS） */
  showAudioPlaceholder?: boolean;
  /** 体素内打开时点击「播放讲解」的回调（只提示「录音待提供」） */
  onPlayGuidePlaceholder?: () => void;
  /** 体素内打开时打卡不可绕过拍照验证 */
  requireVoxelPhoto?: boolean;
  /** 可选：从故事弹层便捷直达对应图鉴详情 */
  onOpenAtlas?: (spot: HutongSpot) => void;
  onClose: () => void;
  onToggleFavorite: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
}

/**
 * 院落故事绘本弹窗（主页 / 图鉴 / 漫游中共用）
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
  onPlayGuidePlaceholder,
  requireVoxelPhoto = false,
  onOpenAtlas,
  onClose,
  onToggleFavorite,
  onRequestCheckin,
}: SpotStoryModalProps) {
  const [tipsOpen, setTipsOpen] = useState(false);
  const bodyScrollRef = useRef<ScrollView | null>(null);

  useEffect(() => {
    setTipsOpen(false);
    bodyScrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [spot?.id, visible]);

  if (!spot) {
    return null;
  }

  const accent = STAMP_COLOR_MAP[spot.stampColor];
  const spotTitle = `${spot.houseNumber} · ${spot.name}`;
  const tagline = spot.tagline?.trim() ?? '';
  const architecture = spot.architecture?.trim() ?? '';
  const category = spot.category?.trim() ?? '';
  const protectionTier = spot.protectionTier?.trim() ?? '';
  const metaTags = [category, protectionTier].filter(Boolean);

  const storyPages = (spot.storyPages ?? [])
    .map(page => page.trim())
    .filter(Boolean);

  const rawAudioScript = spot.audioScript?.trim() ?? '';
  const showAudioScript = Boolean(
    rawAudioScript &&
      rawAudioScript !== tagline &&
      !storyPages.some(page => page === rawAudioScript),
  );

  const hasIntroContent = Boolean(
    tagline || architecture || showAudioScript || metaTags.length > 0,
  );
  const visitTip = spot.visitTip ?? spot.openingNote;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          {/* 顶部秋日门楼原创 SVG 插画 */}
          <View style={styles.heroWrap}>
            <HutongGateIllustration accent={accent} height={164} />
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="关闭故事卡"
              style={styles.heroBackBtn}>
              <BackArrowIcon size={18} />
            </Pressable>
            <View style={styles.heroRightActions}>
              <Pressable
                onPress={() => onToggleFavorite(spot)}
                accessibilityRole="button"
                accessibilityLabel={isFavorite ? '取消收藏' : '收藏院落'}
                style={styles.heroCircleBtn}>
                <StarIcon size={18} filled={isFavorite} />
              </Pressable>
              {onOpenAtlas && (!isStamped || requireVoxelPhoto) ? (
                <Pressable
                  onPress={() => onOpenAtlas(spot)}
                  accessibilityRole="button"
                  accessibilityLabel={`查看${spot.houseNumber}图鉴`}
                  style={styles.heroAtlasChip}>
                  <Text style={styles.heroAtlasText}>查看图鉴</Text>
                </Pressable>
              ) : null}
              {onOpenAtlas && isStamped && !requireVoxelPhoto ? (
                <Pressable
                  onPress={() => onOpenAtlas(spot)}
                  accessibilityRole="button"
                  accessibilityLabel={`查看${spot.houseNumber}图鉴`}
                  style={[
                    styles.heroStampChip,
                    { backgroundColor: COLORS.pine },
                  ]}>
                  <Text style={styles.heroStampText}>查看图鉴</Text>
                </Pressable>
              ) : (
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
                  style={[
                    styles.heroStampChip,
                    isStamped &&
                      !requireVoxelPhoto && { backgroundColor: COLORS.pine },
                  ]}>
                  <Text style={styles.heroStampText}>
                    {requireVoxelPhoto
                      ? '拍照打卡'
                      : isStamped
                      ? '已打卡'
                      : '打卡'}
                  </Text>
                </Pressable>
              )}
            </View>
            <View style={styles.illusNote}>
              <Text style={styles.illusNoteText}>原创门楼插画 · 非实拍</Text>
            </View>
          </View>

          <View testID="story-content-area" style={styles.bodyWrap}>
            <ScrollView
              ref={bodyScrollRef}
              testID="story-body-scroll"
              style={styles.bodyScroll}
              contentContainerStyle={styles.bodyContent}
              showsVerticalScrollIndicator>
              <View style={styles.ribbonRow}>
                <View style={[styles.ribbon, { backgroundColor: accent }]}>
                  <Text style={styles.ribbonText} numberOfLines={2}>
                    {spotTitle}
                  </Text>
                </View>
              </View>

              {showAudioPlaceholder ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="播放讲解"
                  onPress={() => onPlayGuidePlaceholder?.()}
                  style={({ pressed }) => [
                    styles.audioPlaceholderBtn,
                    pressed && styles.btnPressed,
                  ]}>
                  <Text style={styles.audioPlaceholderText}>
                    播放讲解 · 录音待提供
                  </Text>
                </Pressable>
              ) : null}

              {requireVoxelPhoto ? (
                <Text style={styles.voxelCheckinHint}>
                  体素内打卡须回到街景对准拍照验证
                </Text>
              ) : null}

              {/* 地点介绍区块 */}
              {hasIntroContent ? (
                <View
                  testID="story-intro-section"
                  style={styles.introSection}>
                  <View style={styles.sectionHeader}>
                    <View
                      style={[
                        styles.sectionDot,
                        { backgroundColor: accent },
                      ]}
                    />
                    <Text style={styles.sectionLabel}>地点介绍</Text>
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

                  {architecture ? (
                    <Text style={styles.introDetail}>
                      <Text style={styles.introDetailLead}>建筑特征：</Text>
                      {architecture}
                    </Text>
                  ) : null}

                  {showAudioScript ? (
                    <Text style={styles.introDetail}>{rawAudioScript}</Text>
                  ) : null}
                </View>
              ) : null}

              {/* 院落故事区块 */}
              {storyPages.length > 0 ? (
                <View
                  testID="story-narrative-section"
                  style={styles.storySection}>
                  <View style={styles.sectionHeader}>
                    <View
                      style={[
                        styles.sectionDot,
                        { backgroundColor: COLORS.vermilion },
                      ]}
                    />
                    <Text style={styles.sectionLabel}>院落故事</Text>
                    {storyPages.length > 1 ? (
                      <Text style={styles.sectionCount}>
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

              <Text style={styles.disclaimer}>{DISCLAIMER_TEXT}</Text>
            </ScrollView>

            {/* 底部固定操作栏：参观贴士弹窗入口 + 读完返回 */}
            <View style={styles.footerBar}>
              <GameButton
                testID="story-visit-tips-btn"
                accessibilityLabel="参观贴士"
                label="参观贴士"
                variant="paper"
                compact
                icon={
                  <PaperHintGlyph
                    variant="tip"
                    size={14}
                    color={COLORS.slateRoof}
                  />
                }
                onPress={() => setTipsOpen(true)}
                style={styles.footerTipsBtn}
              />

              <GameButton
                label="读完返回"
                variant="vermilion"
                compact
                onPress={onClose}
                style={styles.footerCloseBtn}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>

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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  sheet: {
    width: '100%',
    maxWidth: 368,
    maxHeight: '88%',
    backgroundColor: COLORS.cream,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    overflow: 'hidden',
    shadowColor: '#241E18',
    shadowOpacity: 0.24,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  heroWrap: {
    position: 'relative',
    backgroundColor: '#EFE6D2',
  },
  heroBackBtn: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 249, 238, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroRightActions: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 249, 238, 0.92)',
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAtlasChip: {
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 249, 238, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  heroAtlasText: {
    color: COLORS.brick,
    fontSize: 12,
    fontWeight: '700',
  },
  heroStampChip: {
    paddingHorizontal: 11,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 249, 238, 0.6)',
  },
  heroStampText: {
    color: COLORS.cream,
    fontSize: 12,
    fontWeight: '700',
  },
  illusNote: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(36, 44, 44, 0.58)',
  },
  illusNoteText: {
    color: COLORS.cream,
    fontSize: 10,
  },
  bodyWrap: {
    width: '100%',
    flexGrow: 0,
    flexShrink: 1,
  },
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    gap: 12,
  },
  ribbonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ribbon: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
  },
  ribbonText: {
    color: COLORS.cream,
    fontSize: 15,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  audioPlaceholderBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: COLORS.parchment,
    borderWidth: 1.2,
    borderColor: COLORS.paperEdge,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.woodLight,
  },
  audioPlaceholderText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  btnPressed: {
    transform: [{ translateY: 1 }],
  },
  voxelCheckinHint: {
    fontSize: 11.5,
    color: COLORS.muted,
    fontWeight: '600',
  },
  introSection: {
    backgroundColor: COLORS.paperWarm,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.paperEdge,
    paddingHorizontal: 13,
    paddingVertical: 11,
    gap: 7,
  },
  storySection: {
    gap: 8,
    paddingTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  sectionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
    letterSpacing: 0.4,
  },
  sectionCount: {
    marginLeft: 'auto',
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaChip: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 10,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.slateRoof,
  },
  introTagline: {
    fontSize: 14.5,
    lineHeight: 22,
    fontWeight: '700',
    color: COLORS.walnut,
    fontFamily: SERIF_FONT,
  },
  introDetail: {
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.inkSoft,
  },
  introDetailLead: {
    fontWeight: '700',
    color: COLORS.brick,
  },
  storyParagraphs: {
    gap: 10,
  },
  storyText: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.walnut,
  },
  disclaimer: {
    marginTop: 2,
    fontSize: 11,
    color: '#8D8377',
    textAlign: 'center',
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    backgroundColor: COLORS.cream,
  },
  footerTipsBtn: {
    flexShrink: 0,
  },
  footerCloseBtn: {
    flexShrink: 0,
  },
});

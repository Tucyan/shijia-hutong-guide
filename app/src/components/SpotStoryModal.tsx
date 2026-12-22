import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  BackArrowIcon,
  HutongGateIllustration,
  SpeakerIcon,
  StarIcon,
} from './icons/HutongIcons';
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
  onClose: () => void;
  onToggleFavorite: (spot: HutongSpot) => void;
  onRequestCheckin: (spot: HutongSpot) => void;
}

/**
 * 院落故事绘本弹窗（主页 / 图鉴 / 漫游中共用）
 * 遵循展示规则：隐藏底层待核标签；录音未录制时友好降级展示可读文字讲稿
 */
export function SpotStoryModal({
  visible,
  spot,
  isFavorite,
  isStamped,
  onClose,
  onToggleFavorite,
  onRequestCheckin,
}: SpotStoryModalProps) {
  const [pageIdx, setPageIdx] = useState(0);
  const [showTranscript, setShowTranscript] = useState(false);

  useEffect(() => {
    setPageIdx(0);
    setShowTranscript(false);
  }, [spot?.id, visible]);

  if (!spot) {
    return null;
  }

  const accent = STAMP_COLOR_MAP[spot.stampColor];
  const lastPage = pageIdx >= spot.storyPages.length - 1;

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
            <HutongGateIllustration accent={accent} height={172} />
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
              <Pressable
                onPress={() => onRequestCheckin(spot)}
                accessibilityRole="button"
                accessibilityLabel={isStamped ? '已打卡' : '去打卡'}
                style={[
                  styles.heroStampChip,
                  isStamped && { backgroundColor: COLORS.pine },
                ]}>
                <Text style={styles.heroStampText}>
                  {isStamped ? '已打卡' : '打卡'}
                </Text>
              </Pressable>
            </View>
            <View style={styles.illusNote}>
              <Text style={styles.illusNoteText}>原创门楼插画 · 非实拍</Text>
            </View>
          </View>

          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}>
            <View style={styles.ribbonRow}>
              <View style={[styles.ribbon, { backgroundColor: accent }]}>
                <Text style={styles.ribbonText} numberOfLines={1}>
                  {spot.houseNumber} · {spot.name}
                </Text>
              </View>

              <Pressable
                onPress={() => setShowTranscript(prev => !prev)}
                accessibilityRole="button"
                style={[
                  styles.audioPill,
                  showTranscript && styles.audioPillActive,
                ]}>
                <SpeakerIcon size={14} color={COLORS.slateRoof} />
                <Text style={styles.audioPillText}>
                  {spot.hasAudio ? '听讲解' : '语音稿'}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.storyText}>{spot.storyPages[pageIdx]}</Text>

            {showTranscript ? (
              <View style={styles.transcriptBox}>
                <Text style={styles.transcriptHead}>
                  {spot.hasAudio
                    ? '录音讲解文字稿'
                    : '暂无随包录音文件 · 已降级展示可读文字讲稿'}
                </Text>
                <Text style={styles.transcriptBody}>{spot.audioScript}</Text>
              </View>
            ) : null}

            {spot.visitTip ? (
              <View style={styles.tipBox}>
                <Text style={styles.tipText}>{spot.visitTip}</Text>
              </View>
            ) : null}

            <View style={styles.footerRow}>
              <View style={styles.dots}>
                {spot.storyPages.map((_, i) => (
                  <Pressable
                    key={i}
                    hitSlop={6}
                    onPress={() => setPageIdx(i)}
                    style={[styles.dot, i === pageIdx && styles.dotActive]}
                  />
                ))}
              </View>

              <Pressable
                onPress={() => {
                  if (lastPage) {
                    onClose();
                  } else {
                    setPageIdx(pageIdx + 1);
                  }
                }}
                style={({ pressed }) => [
                  styles.primaryBtn,
                  pressed && styles.primaryBtnPressed,
                ]}>
                <Text style={styles.primaryBtnText}>
                  {lastPage ? '读完返回' : '下一页 →'}
                </Text>
              </Pressable>
            </View>

            <Text style={styles.disclaimer}>{DISCLAIMER_TEXT}</Text>
          </ScrollView>
        </Pressable>
      </Pressable>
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
    maxWidth: 360,
    maxHeight: '88%',
    backgroundColor: COLORS.cream,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.line,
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
  bodyScroll: {
    flexGrow: 0,
  },
  bodyContent: {
    padding: 16,
    gap: 12,
  },
  ribbonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ribbon: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  ribbonText: {
    color: COLORS.cream,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  audioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  audioPillActive: {
    backgroundColor: COLORS.highlightSand,
    borderColor: COLORS.gold,
  },
  audioPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.slateRoof,
  },
  storyText: {
    fontSize: 15,
    lineHeight: 24,
    color: COLORS.walnut,
  },
  transcriptBox: {
    backgroundColor: COLORS.paper,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.slateRoof,
    borderRadius: 6,
    paddingHorizontal: 11,
    paddingVertical: 9,
    gap: 4,
  },
  transcriptHead: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  transcriptBody: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
  },
  tipBox: {
    backgroundColor: '#F3ECE0',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  tipText: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.brick,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#D6CCB9',
  },
  dotActive: {
    width: 18,
    backgroundColor: COLORS.vermilion,
  },
  primaryBtn: {
    backgroundColor: COLORS.vermilion,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 20,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryBtnPressed: {
    transform: [{ translateY: 1 }],
  },
  primaryBtnText: {
    color: COLORS.cream,
    fontSize: 13,
    fontWeight: '700',
  },
  disclaimer: {
    marginTop: 2,
    fontSize: 11,
    color: '#8D8377',
    textAlign: 'center',
  },
});

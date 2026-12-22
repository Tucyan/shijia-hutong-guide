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
import { HutongCompass } from '../components/HutongCompass';
import { HutongVectorMap } from '../components/HutongVectorMap';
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
  type HutongSpot,
} from '../data/hutongPreviewData';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const TOTAL_DISPLAY_COUNT = 15;

type ActivePanel = 'story' | 'tujian' | 'shouji' | 'roam' | null;

export function FormalHomeScreen() {
  const insets = useSafeAreaInsets();
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [stampedIds, setStampedIds] = useState<string[]>(INITIAL_STAMPED_IDS);
  const [panel, setPanel] = useState<ActivePanel>(null);
  const [storyPage, setStoryPage] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const selectedSpot: HutongSpot | null = useMemo(
    () => HUTONG_SPOTS.find(s => s.id === selectedSpotId) ?? null,
    [selectedSpotId],
  );

  const progressRatio = Math.min(1, stampedIds.length / TOTAL_DISPLAY_COUNT);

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

  const topPad = Math.max(insets.top, 14);
  const bottomPad = Math.max(insets.bottom, 16);

  return (
    <View style={styles.root}>
      {/* 全屏极简 2.5D 建筑矢量地图（上东下西 · 左北右南） */}
      <HutongVectorMap
        selectedSpotId={selectedSpotId}
        onSelectSpot={id => {
          setSelectedSpotId(id);
          setStoryPage(0);
        }}
      />

      {/* 顶部 HUD：严格对齐 formal-home-hifi-map.jpg */}
      <View
        pointerEvents="box-none"
        style={[styles.topHud, { paddingTop: topPad + 10 }]}>
        {/* 左上：图鉴（含 5/15 进度条）+ 手记 */}
        <View style={styles.leftStack}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="打开胡同图鉴"
            onPress={() => setPanel('tujian')}
            style={({ pressed }) => [
              styles.hudCard,
              pressed && styles.hudCardPressed,
            ]}>
            <View style={styles.hudCardRow}>
              <TujianColorIcon size={20} />
              <Text style={styles.hudCardLabel}>图鉴</Text>
            </View>
            <View style={styles.progressRow}>
              <View style={styles.progressTrack}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.round(progressRatio * 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {stampedIds.length}/{TOTAL_DISPLAY_COUNT}
              </Text>
            </View>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="打开漫游手记"
            onPress={() => setPanel('shouji')}
            style={({ pressed }) => [
              styles.hudCard,
              styles.hudCardCompact,
              pressed && styles.hudCardPressed,
            ]}>
            <View style={styles.hudCardRow}>
              <ShoujiColorIcon size={18} />
              <Text style={styles.hudCardLabel}>手记</Text>
            </View>
          </Pressable>
        </View>

        {/* 居中标题：史家胡同 */}
        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.title}>史家胡同</Text>
        </View>

        {/* 右上：北京记忆朱文印（正式采用资产） */}
        <View style={styles.rightSeal}>
          <BeijingJiyiSeal size={48} variant="zhuwen" />
        </View>
      </View>

      {/* 点选院落后的三段式悬浮卡片（地点名 / 介绍 / 打卡） */}
      {selectedSpot && panel === null ? (
        <View style={[styles.popupAnchor, { bottom: bottomPad + 86 }]}>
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

      {/* 底部 HUD：左下罗盘 + 居中/偏右「进入漫游」立体主按钮 */}
      <View
        pointerEvents="box-none"
        style={[styles.bottomHud, { paddingBottom: bottomPad }]}>
        <HutongCompass size={68} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="进入漫游"
          onPress={() => setPanel('roam')}>
          {({ pressed }) => (
            <EnterRoamButtonGraphic width={198} pressed={pressed} />
          )}
        </Pressable>
        <View style={styles.bottomSpacer} />
      </View>

      {/* 轻提示 Toast */}
      {toast ? (
        <View pointerEvents="none" style={[styles.toastWrap, { bottom: bottomPad + 74 }]}>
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
                        {done ? spot.stampWord : spot.houseNumber.replace('号', '')}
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
    width: 98,
    gap: 8,
    alignItems: 'flex-start',
  },
  hudCard: {
    backgroundColor: 'rgba(255, 249, 238, 0.96)',
    borderRadius: 13,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderBottomWidth: 3,
    borderBottomColor: '#D6CBB3',
    shadowColor: COLORS.walnut,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  hudCardCompact: {
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  hudCardPressed: {
    transform: [{ translateY: 1.5 }],
    borderBottomWidth: 1.5,
  },
  hudCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  hudCardLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.walnut,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 4,
  },
  progressTrack: {
    width: 40,
    height: 5,
    borderRadius: 99,
    backgroundColor: '#E7DEC8',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: COLORS.gold,
  },
  progressText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.muted,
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
  },
  rightSeal: {
    width: 98,
    alignItems: 'flex-end',
    paddingTop: 2,
  },
  popupAnchor: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 12,
  },
  popupCard: {
    backgroundColor: 'rgba(255, 249, 238, 0.98)',
    borderRadius: 18,
    padding: 14,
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
    paddingBottom: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.line,
  },
  popupTitle: {
    flex: 1,
    fontFamily: SERIF_FONT,
    fontSize: 17,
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
    paddingVertical: 10,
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
    fontSize: 13.5,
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
    paddingVertical: 10,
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
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 2,
  },
  bottomHud: {
    position: 'absolute',
    left: 14,
    right: 14,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  bottomSpacer: {
    width: 68,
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

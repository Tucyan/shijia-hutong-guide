import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  PaperTextureOverlay,
  TactileIconBtn,
  WoodPlaqueHeader,
} from '../components/GamePrimitives';
import {
  BackArrowIcon,
  HutongGateIllustration,
  StickerSvg,
} from '../components/icons/HutongIcons';
import {
  EXPORT_FOOTER_TEXT,
  STICKER_OPTIONS,
} from '../data/hutongPreviewData';
import { copyText, exportCard, sharePhoto } from '../native/media';
import type { HutongSpot, JournalEntry, StickerId } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';
import {
  JOURNAL_CARD_SEAL_DISCLAIMER,
  JOURNAL_EXPORT_ASPECT_RATIO,
  JOURNAL_EXPORT_PX,
  JOURNAL_MAX_STICKERS,
  JOURNAL_TEMPLATE_OPTIONS,
  buildJournalShareCopy,
  filterDisplayPoiIds,
  formatDateDot,
  getDisplaySpotById,
  getEntryPrimaryPhotoUri,
  journalPosterSize,
  normalizeTemplateId,
  toggleStickerSelection,
  type JournalEntryExtended,
  type JournalTemplateId,
} from './journal/journalHelpers';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const STICKER_ROTATIONS = ['-6deg', '5deg', '-3deg'] as const;

interface JournalExportScreenProps {
  entry: JournalEntry;
  onBack: () => void;
  onUpdateEntry: (entry: JournalEntry) => void;
  onNotify: (msg: string) => void;
}

/**
 * 5. 手记导出页（两套精致 3:4 模板、真实配图预览、贴纸、复制文案、保存与分享）
 * 严格合规：仅展示 verified 10 点关联院落，不放置伪造官网域名或未上线二维码。
 */
export function JournalExportScreen({
  entry,
  onBack,
  onUpdateEntry,
  onNotify,
}: JournalExportScreenProps) {
  const insets = useSafeAreaInsets();
  const { width, scale } = useWindowDimensions();
  const cardRef = useRef<View | null>(null);
  const [templateId, setTemplateId] = useState<JournalTemplateId>(() =>
    normalizeTemplateId(entry.templateId),
  );
  const [stickers, setStickers] = useState<StickerId[]>(() =>
    entry.stickers.slice(0, JOURNAL_MAX_STICKERS),
  );
  const [photoBroken, setPhotoBroken] = useState(false);
  const [busyAction, setBusyAction] = useState<
    'copy' | 'save' | 'share' | 'photo' | null
  >(null);

  const photoUri = getEntryPrimaryPhotoUri(entry);
  const [photoOptions, setPhotoOptions] = useState(false);

  useEffect(() => setPhotoOptions(false), [entry.id, photoUri]);

  useEffect(() => {
    setTemplateId(normalizeTemplateId(entry.templateId));
    setStickers(entry.stickers.slice(0, JOURNAL_MAX_STICKERS));
    setPhotoBroken(false);
  }, [entry.id, entry.templateId, entry.stickers, photoUri]);

  const linkedSpots = useMemo(
    () =>
      filterDisplayPoiIds(entry.poiIds)
        .map(id => getDisplaySpotById(id))
        .filter((spot): spot is HutongSpot => Boolean(spot)),
    [entry.poiIds],
  );

  const primarySpot = linkedSpots[0];
  const accent = primarySpot
    ? STAMP_COLOR_MAP[primarySpot.stampColor]
    : COLORS.vermilion;
  const isPolaroid = templateId === 'polaroid_collage';
  const showRealPhoto = Boolean(photoUri && !photoBroken);

  const shareCopy = useMemo(
    () =>
      buildJournalShareCopy({
        ...entry,
        templateId,
        aspectRatio: JOURNAL_EXPORT_ASPECT_RATIO,
        stickers,
      }),
    [entry, templateId, stickers],
  );

  const emitUpdate = (
    nextTemplate: JournalTemplateId,
    nextStickers: StickerId[],
  ) => {
    const ext = entry as JournalEntryExtended;
    const updated: JournalEntryExtended = {
      ...ext,
      templateId: nextTemplate,
      aspectRatio: JOURNAL_EXPORT_ASPECT_RATIO,
      stickers: nextStickers,
    };
    onUpdateEntry(updated);
  };

  const selectTemplate = (id: JournalTemplateId) => {
    setTemplateId(id);
    emitUpdate(id, stickers);
  };

  const handleToggleSticker = (id: StickerId) => {
    const next = toggleStickerSelection(stickers, id);
    setStickers(next);
    emitUpdate(templateId, next);
  };

  const handleCopy = async () => {
    if (busyAction) {
      return;
    }
    setBusyAction('copy');
    try {
      const result: unknown = await copyText(shareCopy);
      onNotify(
        result === false
          ? '当前环境暂不支持复制文案，请在 Android 端重试'
          : '已复制分享文案',
      );
    } catch (err) {
      const detail = err instanceof Error ? err.message.trim() : '';
      onNotify(detail || '复制文案失败，请稍后重试');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = async (action: 'save' | 'share') => {
    if (busyAction) {
      return;
    }
    setBusyAction(action);
    try {
      await exportCard(cardRef.current, action);
      onNotify(
        action === 'save'
          ? '已保存分享图到相册'
          : '已生成分享图并呼出分享',
      );
    } catch (err) {
      const detail = err instanceof Error ? err.message.trim() : '';
      onNotify(
        detail ||
          (action === 'save'
            ? '保存图片失败，请检查存储权限后重试'
            : '分享图片失败，请稍后重试'),
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSharePhoto = async (watermarked: boolean) => {
    if (busyAction || !photoUri || photoBroken) {
      return;
    }
    setBusyAction('photo');
    try {
      await sharePhoto(photoUri, watermarked);
      setPhotoOptions(false);
      onNotify('已打开照片分享面板');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : '分享照片失败，请重试');
    } finally {
      setBusyAction(null);
    }
  };

  const routeDots = linkedSpots.slice(0, 5);

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      <PaperTextureOverlay opacity={0.32} />
      <WoodPlaqueHeader
        title="手记导出"
        subtitle={`${JOURNAL_EXPORT_ASPECT_RATIO} · ${JOURNAL_EXPORT_PX}`}
        left={
          <TactileIconBtn accessibilityLabel="返回手记" onPress={onBack}>
            <BackArrowIcon size={20} />
          </TactileIconBtn>
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}>
        {/* 两套精致 3:4 模板切换 */}
        <View style={styles.segmented}>
          {JOURNAL_TEMPLATE_OPTIONS.map(t => {
            const active = templateId === t.id;
            return (
              <Pressable
                key={t.id}
                accessibilityRole="button"
                accessibilityLabel={`切换${t.label}模板`}
                accessibilityState={{ selected: active }}
                onPress={() => selectTemplate(t.id)}
                style={[styles.segBtn, active && styles.segBtnActive]}>
                <Text
                  style={[styles.segText, active && styles.segTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 实时 3:4 导出卡片画布 */}
        <View style={styles.canvasStage}>
          <View
            ref={cardRef}
            collapsable={false}
            style={[
              styles.poster,
              journalPosterSize(width, scale),
              isPolaroid ? styles.posterPolaroid : styles.posterEditorial,
            ]}>
            {isPolaroid ? (
              <>
                <View style={styles.washiTapeMain} />
                <View style={styles.washiTapeGold} />

                {/* 拍立得顶部手账刊眉 */}
                <View style={styles.polaroidTopRow}>
                  <Text style={styles.polaroidKicker}>秋日漫游碎片</Text>
                  <Text style={styles.polaroidDate}>
                    {formatDateDot(entry.visitDate)}
                  </Text>
                </View>

                {/* 倾斜白框相纸 */}
                <View style={styles.polaroidFrame}>
                  <View style={styles.polaroidMedia}>
                    {showRealPhoto && photoUri ? (
                      <Image
                        source={{ uri: photoUri }}
                        resizeMode="cover"
                        accessibilityLabel="导出卡片配图"
                        onError={() => setPhotoBroken(true)}
                        style={styles.cardPhoto}
                      />
                    ) : (
                      <>
                        <HutongGateIllustration accent={accent} height={176} />
                        <View style={styles.artBadge}>
                          <Text style={styles.artBadgeText}>原创插画</Text>
                        </View>
                      </>
                    )}
                    {primarySpot ? (
                      <View
                        style={[styles.postmark, { borderColor: accent }]}>
                        <Text
                          style={[styles.postmarkNo, { color: accent }]}>
                          {primarySpot.houseNumber.replace('号', '')}
                        </Text>
                        <Text
                          style={[styles.postmarkWord, { color: accent }]}>
                          {primarySpot.stampWord}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.polaroidChin}>
                    <Text style={styles.polaroidChinLeft} numberOfLines={1}>
                      {primarySpot
                        ? `${primarySpot.houseNumber} · ${primarySpot.shortLabel}`
                        : '史家胡同'}
                    </Text>
                    <Text style={styles.polaroidChinRight} numberOfLines={1}>
                      {entry.weatherTag || '晴'}
                    </Text>
                  </View>
                </View>

                {/* 标题、正文与票根标签 */}
                <View style={styles.polaroidCopy}>
                  <Text style={styles.polaroidTitle} numberOfLines={2}>
                    {entry.title}
                  </Text>
                  <Text style={styles.polaroidExcerpt} numberOfLines={3}>
                    {entry.body}
                  </Text>
                </View>

                <View style={styles.polaroidBottomRow}>
                  <View style={styles.ticketRow}>
                    {linkedSpots.slice(0, 3).map(spot => (
                      <View key={spot.id} style={styles.ticketStub}>
                        <Text style={styles.ticketText}>
                          {spot.houseNumber} {spot.shortLabel}
                        </Text>
                      </View>
                    ))}
                  </View>
                  {stickers.length > 0 ? (
                    <View style={styles.stickerCluster}>
                      {stickers.map((st, idx) => (
                        <View
                          key={st}
                          style={[
                            styles.stickerBadge,
                            {
                              transform: [
                                {
                                  rotate:
                                    STICKER_ROTATIONS[
                                      idx % STICKER_ROTATIONS.length
                                    ],
                                },
                              ],
                            },
                          ]}>
                          <StickerSvg id={st} size={22} />
                        </View>
                      ))}
                    </View>
                  ) : null}
                </View>

                <View style={styles.posterFooterPolaroid}>
                  <View style={styles.footerTopLine}>
                    <Text style={styles.footerBrand} numberOfLines={1}>
                      {EXPORT_FOOTER_TEXT}
                    </Text>
                    <Text style={styles.footerWeather} numberOfLines={1}>
                      {entry.weatherTag || '晴'}
                    </Text>
                  </View>
                  <Text style={styles.footerSeal} numberOfLines={1}>
                    {JOURNAL_CARD_SEAL_DISCLAIMER}
                  </Text>
                </View>
              </>
            ) : (
              <>
                <View style={styles.editorialInnerBorder}>
                  {/* 报刊刊头 */}
                  <View style={styles.editorialMasthead}>
                    <Text style={styles.mastheadBrand}>史家胡同漫游志</Text>
                    <View style={styles.mastheadRuleRow}>
                      <View style={styles.mastheadRule} />
                      <Text style={styles.mastheadIssue}>
                        ISSUE 01 · 东城卷 · {formatDateDot(entry.visitDate)}
                      </Text>
                      <View style={styles.mastheadRule} />
                    </View>
                  </View>

                  {/* 主视觉画框 */}
                  <View style={styles.editorialMedia}>
                    {showRealPhoto && photoUri ? (
                      <Image
                        source={{ uri: photoUri }}
                        resizeMode="cover"
                        accessibilityLabel="导出卡片配图"
                        onError={() => setPhotoBroken(true)}
                        style={styles.cardPhoto}
                      />
                    ) : (
                      <>
                        <HutongGateIllustration accent={accent} height={184} />
                        <View style={styles.artBadge}>
                          <Text style={styles.artBadgeText}>原创插画</Text>
                        </View>
                      </>
                    )}
                    {primarySpot ? (
                      <View style={styles.editorialSpotTag}>
                        <View
                          style={[
                            styles.editorialSpotDot,
                            { backgroundColor: accent },
                          ]}
                        />
                        <Text style={styles.editorialSpotText}>
                          {primarySpot.houseNumber} · {primarySpot.shortLabel}
                        </Text>
                      </View>
                    ) : null}
                    {primarySpot ? (
                      <View
                        style={[styles.postmark, { borderColor: accent }]}>
                        <Text
                          style={[styles.postmarkNo, { color: accent }]}>
                          {primarySpot.houseNumber.replace('号', '')}
                        </Text>
                        <Text
                          style={[styles.postmarkWord, { color: accent }]}>
                          {primarySpot.stampWord}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* 标题与短评 */}
                  <View style={styles.editorialCopy}>
                    <Text style={styles.editorialTitle} numberOfLines={2}>
                      {entry.title}
                    </Text>
                    <Text style={styles.editorialExcerpt} numberOfLines={3}>
                      {entry.body}
                    </Text>
                  </View>

                  {/* 经过院落轨迹 + 贴纸印章行 */}
                  <View style={styles.editorialMetaBand}>
                    <View style={styles.routeTrackBox}>
                      {routeDots.length > 1 ? (
                        <View>
                          <Svg width="100%" height={18} viewBox="0 0 220 18">
                            <Line
                              x1="14"
                              y1="9"
                              x2="206"
                              y2="9"
                              stroke={COLORS.slateRoof}
                              strokeWidth={1.6}
                              strokeDasharray="4 3"
                            />
                            {routeDots.map((spot, idx) => {
                              const cx =
                                14 + (idx * 192) / (routeDots.length - 1);
                              const isLast = idx === routeDots.length - 1;
                              return (
                                <Circle
                                  key={spot.id}
                                  cx={cx}
                                  cy={9}
                                  r={3.8}
                                  fill={
                                    isLast ? COLORS.vermilion : COLORS.cream
                                  }
                                  stroke={COLORS.slateRoof}
                                  strokeWidth={1.5}
                                />
                              );
                            })}
                          </Svg>
                          <View style={styles.routeStopLabels}>
                            {routeDots.map(spot => (
                              <Text
                                key={spot.id}
                                style={styles.routeStopText}
                                numberOfLines={1}>
                                {spot.houseNumber}
                              </Text>
                            ))}
                          </View>
                        </View>
                      ) : null}
                    </View>

                    {stickers.length > 0 ? (
                      <View style={styles.editorialStickers}>
                        {stickers.map(st => (
                          <View key={st} style={styles.stickerBadge}>
                            <StickerSvg id={st} size={20} />
                          </View>
                        ))}
                      </View>
                    ) : null}
                  </View>

                  {/* 合规底栏 */}
                  <View style={styles.posterFooterEditorial}>
                    <View style={styles.footerTopLine}>
                      <Text style={styles.footerBrand} numberOfLines={1}>
                        {EXPORT_FOOTER_TEXT}
                      </Text>
                      <Text style={styles.footerWeather} numberOfLines={1}>
                        {entry.weatherTag || '晴'}
                      </Text>
                    </View>
                    <Text style={styles.footerSeal} numberOfLines={1}>
                      {JOURNAL_CARD_SEAL_DISCLAIMER}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>

        {showRealPhoto && (
          <View style={styles.copyCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="只分享照片"
              accessibilityState={{ expanded: photoOptions }}
              disabled={busyAction !== null}
              onPress={() => setPhotoOptions(value => !value)}
              style={styles.trayHead}>
              <Text style={styles.trayLabel}>只分享照片</Text>
              <Text style={styles.trayCount}>{photoOptions ? '收起' : '选择方式 ›'}</Text>
            </Pressable>
            {photoOptions && (
              <>
                <Text style={styles.copyBody}>
                  原图可能含拍摄位置。水印版会在右下角加上「史家胡同」，保留原件。
                </Text>
                {busyAction === 'photo' ? (
                  <ActivityIndicator color={COLORS.brick} />
                ) : (
                  <View style={styles.photoActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="分享原图"
                      disabled={busyAction !== null}
                      style={styles.secondaryBtn}
                      onPress={() => handleSharePhoto(false)}>
                      <Text style={styles.secondaryBtnText}>分享原图</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="加水印分享"
                      disabled={busyAction !== null}
                      style={styles.saveBtn}
                      onPress={() => handleSharePhoto(true)}>
                      <Text style={styles.saveBtnText}>加水印分享</Text>
                    </Pressable>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* 贴纸开关条 */}
        <View style={styles.stickerTray}>
          <View style={styles.trayHead}>
            <Text style={styles.trayLabel}>点缀贴纸</Text>
            <Text style={styles.trayCount}>
              已选 {stickers.length}/{JOURNAL_MAX_STICKERS}
            </Text>
          </View>
          <View style={styles.stickerGrid}>
            {STICKER_OPTIONS.map(st => {
              const active = stickers.includes(st.id);
              return (
                <Pressable
                  key={st.id}
                  accessibilityRole="button"
                  accessibilityLabel={`开关贴纸${st.label}`}
                  onPress={() => handleToggleSticker(st.id)}
                  style={[
                    styles.stickerBtn,
                    active && styles.stickerBtnActive,
                  ]}>
                  <StickerSvg id={st.id} size={28} />
                  <Text style={styles.stickerBtnLabel}>{st.label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* 分享文案预览 */}
        <View style={styles.copyCard}>
          <Text style={styles.trayLabel}>分享文案预览</Text>
          <Text style={styles.copyBody}>{shareCopy}</Text>
        </View>
      </ScrollView>

      {/* 底部操作栏：复制文案 / 保存相册 / 分享 */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="复制文案"
          disabled={busyAction !== null}
          style={[
            styles.secondaryBtn,
            busyAction !== null && styles.btnDisabled,
          ]}
          onPress={handleCopy}>
          {busyAction === 'copy' ? (
            <ActivityIndicator size="small" color={COLORS.brick} />
          ) : (
            <Text style={styles.secondaryBtnText}>复制文案</Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="保存图片"
          disabled={busyAction !== null}
          style={[
            styles.saveBtn,
            busyAction !== null && styles.btnDisabled,
          ]}
          onPress={() => handleExport('save')}>
          {busyAction === 'save' ? (
            <ActivityIndicator size="small" color={COLORS.cream} />
          ) : (
            <Text style={styles.saveBtnText}>保存相册</Text>
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="分享图片"
          disabled={busyAction !== null}
          style={[
            styles.primaryBtn,
            busyAction !== null && styles.btnDisabled,
          ]}
          onPress={() => handleExport('share')}>
          {busyAction === 'share' ? (
            <ActivityIndicator size="small" color={COLORS.cream} />
          ) : (
            <Text style={styles.primaryBtnText}>分享卡片</Text>
          )}
        </Pressable>
      </View>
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
    paddingBottom: 16,
    gap: 12,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.parchment,
    borderRadius: 17,
    borderWidth: 1.4,
    borderColor: COLORS.woodLight,
    padding: 4,
    gap: 5,
  },
  segBtn: {
    flex: 1,
    minHeight: 36,
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 13,
    alignItems: 'center',
    gap: 1,
  },
  segBtnActive: {
    backgroundColor: COLORS.vermilion,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  segText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  segTextActive: {
    color: COLORS.cream,
  },
  canvasStage: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  poster: {
    flexShrink: 0,
    borderRadius: 14,
    borderWidth: 1.5,
    position: 'relative',
    shadowColor: '#241E18',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  posterEditorial: {
    backgroundColor: '#FFFDF7',
    borderColor: '#CBBBA0',
    padding: 9,
  },
  editorialInnerBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5D9C2',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'space-between',
  },
  editorialMasthead: {
    alignItems: 'center',
    gap: 4,
  },
  mastheadBrand: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    letterSpacing: 2.2,
  },
  mastheadRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  mastheadRule: {
    flex: 1,
    height: 1,
    backgroundColor: '#CFC2A8',
  },
  mastheadIssue: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.slateRoof,
    letterSpacing: 0.6,
  },
  editorialMedia: {
    flexShrink: 1,
    height: 184,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: '#D6C9B0',
    backgroundColor: '#EFE8D8',
  },
  cardPhoto: {
    width: '100%',
    height: '100%',
  },
  artBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(36, 44, 44, 0.56)',
  },
  artBadgeText: {
    fontSize: 9,
    color: COLORS.cream,
    fontWeight: '600',
  },
  editorialSpotTag: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 253, 247, 0.92)',
    borderWidth: 1,
    borderColor: '#D9CDB6',
  },
  editorialSpotDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  editorialSpotText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.brick,
  },
  postmark: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.4,
    backgroundColor: 'rgba(255, 249, 238, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postmarkNo: {
    fontSize: 11,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
    lineHeight: 13,
  },
  postmarkWord: {
    fontSize: 7.5,
    fontWeight: '700',
    lineHeight: 9,
  },
  editorialCopy: {
    gap: 4,
  },
  editorialTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    lineHeight: 23,
  },
  editorialExcerpt: {
    fontSize: 11.5,
    lineHeight: 17.5,
    color: COLORS.walnut,
  },
  editorialMetaBand: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  routeTrackBox: {
    flex: 1,
    gap: 1,
  },
  routeCaption: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  routeStopLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  routeStopText: {
    fontSize: 8.5,
    color: COLORS.muted,
    fontWeight: '600',
  },
  editorialStickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stickerBadge: {
    padding: 3,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 249, 238, 0.96)',
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  posterFooterEditorial: {
    borderTopWidth: 1,
    borderTopColor: '#DDD1BA',
    paddingTop: 5,
    gap: 1,
  },
  footerTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerBrand: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  footerWeather: {
    fontSize: 9.5,
    color: COLORS.muted,
  },
  footerSeal: {
    fontSize: 8,
    color: '#8D8377',
  },

  /* 拍立得手账模板 */
  posterPolaroid: {
    backgroundColor: '#F3ECE0',
    borderColor: '#D6C8AF',
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 10,
    justifyContent: 'space-between',
  },
  washiTapeMain: {
    position: 'absolute',
    top: 5,
    right: 100,
    width: 72,
    height: 16,
    backgroundColor: 'rgba(143, 173, 146, 0.78)',
    borderRadius: 2,
    transform: [{ rotate: '10deg' }],
    zIndex: 5,
  },
  washiTapeGold: {
    position: 'absolute',
    top: 33,
    left: 2,
    width: 44,
    height: 13,
    backgroundColor: 'rgba(235, 178, 74, 0.56)',
    borderRadius: 2,
    transform: [{ rotate: '-28deg' }],
    zIndex: 5,
  },
  polaroidTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  polaroidKicker: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
    letterSpacing: 1.2,
  },
  polaroidDate: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  polaroidFrame: {
    flexShrink: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    padding: 7,
    paddingBottom: 8,
    transform: [{ rotate: '-1.1deg' }],
    shadowColor: '#241E18',
    shadowOpacity: 0.14,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
    borderWidth: 1,
    borderColor: '#EAE2D2',
    gap: 6,
  },
  polaroidMedia: {
    flexShrink: 1,
    height: 176,
    borderRadius: 2,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#EFE8D8',
  },
  polaroidChin: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  polaroidChinLeft: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  polaroidChinRight: {
    fontSize: 10,
    color: COLORS.muted,
  },
  polaroidCopy: {
    gap: 4,
    paddingHorizontal: 2,
  },
  polaroidTitle: {
    fontSize: 17.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
    lineHeight: 22,
  },
  polaroidExcerpt: {
    fontSize: 11.5,
    lineHeight: 17.5,
    color: COLORS.walnut,
  },
  polaroidBottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  ticketRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  ticketStub: {
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBBBA0',
  },
  ticketText: {
    fontSize: 9.5,
    color: COLORS.brick,
    fontWeight: '600',
  },
  stickerCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  posterFooterPolaroid: {
    borderTopWidth: 1,
    borderTopColor: '#DBD0BC',
    paddingTop: 5,
    gap: 1,
  },

  /* 控件区域 */
  stickerTray: {
    backgroundColor: COLORS.cream,
    borderRadius: 16,
    borderWidth: 1.6,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.wood,
    padding: 12,
    gap: 8,
  },
  trayHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trayLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brick,
  },
  trayCount: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: '600',
  },
  stickerGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  stickerBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: 7,
    borderRadius: 13,
    borderWidth: 1.4,
    borderColor: COLORS.paperEdge,
    borderBottomWidth: 3,
    borderBottomColor: '#CEC1A8',
    backgroundColor: COLORS.paper,
  },
  stickerBtnActive: {
    borderColor: COLORS.vermilion,
    borderBottomColor: COLORS.vermilionDeep,
    backgroundColor: '#FBEAE6',
    transform: [{ translateY: -1 }],
  },
  stickerBtnLabel: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  photoActions: {
    flexDirection: 'row',
    gap: 8,
  },
  copyCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.wood,
    padding: 12,
    gap: 6,
  },
  copyBody: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.walnut,
  },
  bottomBar: {
    paddingHorizontal: 14,
    paddingTop: 8,
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cream,
    borderRadius: 20,
    paddingVertical: 11,
    borderWidth: 1.2,
    borderColor: '#CBBFA6',
  },
  secondaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  saveBtn: {
    flex: 1.1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.slateRoof,
    borderRadius: 20,
    paddingVertical: 11,
    borderBottomWidth: 3,
    borderBottomColor: '#253D3D',
  },
  saveBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  primaryBtn: {
    flex: 1.05,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.vermilion,
    borderRadius: 20,
    paddingVertical: 11,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  btnDisabled: {
    opacity: 0.65,
  },
});

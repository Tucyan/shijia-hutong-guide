import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BackArrowIcon,
  HutongGateIllustration,
  StickerSvg,
} from '../components/icons/HutongIcons';
import {
  EXPORT_FOOTER_TEXT,
  HUTONG_SPOTS,
  STICKER_OPTIONS,
  generateShareCopy,
} from '../data/hutongPreviewData';
import type {
  AspectRatioId,
  ExportTemplateId,
  JournalEntry,
  StickerId,
} from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

interface JournalExportScreenProps {
  entry: JournalEntry;
  onBack: () => void;
  onUpdateEntry: (entry: JournalEntry) => void;
  onNotify: (msg: string) => void;
}

const RATIO_META: Record<AspectRatioId, { label: string; ratio: number; px: string }> = {
  '3:4': { label: '3:4 小红书', ratio: 3 / 4, px: '1080×1440' },
  '1:1': { label: '1:1 朋友圈', ratio: 1, px: '1080×1080' },
  '9:16': { label: '9:16 海报', ratio: 9 / 16, px: '1080×1920' },
};

/**
 * 5. 手记导出页（选择模板/画幅/贴纸，一键复制文案并导出可分享图片）
 * 严格合规：不放置伪造官网域名或未上线二维码
 */
export function JournalExportScreen({
  entry,
  onBack,
  onUpdateEntry,
  onNotify,
}: JournalExportScreenProps) {
  const insets = useSafeAreaInsets();
  const [templateId, setTemplateId] = useState<ExportTemplateId>(
    entry.templateId,
  );
  const [aspectRatio, setAspectRatio] = useState<AspectRatioId>(
    entry.aspectRatio,
  );
  const [stickers, setStickers] = useState<StickerId[]>(entry.stickers);

  const shareCopy = useMemo(
    () =>
      generateShareCopy({
        ...entry,
        templateId,
        aspectRatio,
        stickers,
      }),
    [entry, templateId, aspectRatio, stickers],
  );

  const primarySpot =
    HUTONG_SPOTS.find(s => entry.poiIds.includes(s.id)) ?? HUTONG_SPOTS[10];
  const accent = STAMP_COLOR_MAP[primarySpot.stampColor];
  const isSquare = aspectRatio === '1:1';
  const isCinema = templateId === 'minimal_cinema';
  const isPolaroid = templateId === 'polaroid_collage';

  const selectTemplate = (id: ExportTemplateId) => {
    setTemplateId(id);
    onUpdateEntry({ ...entry, templateId: id, aspectRatio, stickers });
  };

  const selectRatio = (id: AspectRatioId) => {
    setAspectRatio(id);
    onUpdateEntry({ ...entry, templateId, aspectRatio: id, stickers });
  };

  const toggleSticker = (id: StickerId) => {
    const next = stickers.includes(id)
      ? stickers.filter(s => s !== id)
      : [...stickers, id].slice(-3);
    setStickers(next);
    onUpdateEntry({ ...entry, templateId, aspectRatio, stickers: next });
  };

  const handleCopy = async () => {
    try {
      const nav = (
        globalThis as {
          navigator?: {
            clipboard?: { writeText?: (text: string) => Promise<void> };
          };
        }
      ).navigator;
      if (Platform.OS === 'web' && nav?.clipboard?.writeText) {
        await nav.clipboard.writeText(shareCopy);
        onNotify('已复制分享文案');
        return;
      }
    } catch {
      // fall through to prototype message
    }
    onNotify('原型模式：安卓端将复制完整文案到系统剪贴板');
  };

  const handleExport = () => {
    onNotify(
      `原型模式：真机将通过 ViewShot 生成 ${RATIO_META[aspectRatio].px} PNG 并呼出系统分享`,
    );
  };

  const routeStopsCount = Math.max(2, Math.min(5, entry.poiIds.length));

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回手记"
          onPress={onBack}
          style={styles.iconBtn}>
          <BackArrowIcon size={20} />
        </Pressable>
        <Text style={styles.topTitle}>手记导出</Text>
        <View style={styles.pxBadge}>
          <Text style={styles.pxBadgeText}>{RATIO_META[aspectRatio].px}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 78 },
        ]}>
        {/* 模板切换（呼应 04-game-journal.jpg） */}
        <View style={styles.segmented}>
          {(
            [
              { id: 'editorial_paper', label: '报刊特刊' },
              { id: 'polaroid_collage', label: '拍立得手账' },
              { id: 'minimal_cinema', label: '青砖电影感' },
            ] as { id: ExportTemplateId; label: string }[]
          ).map(t => {
            const active = templateId === t.id;
            return (
              <Pressable
                key={t.id}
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

        {/* 画幅切换 */}
        <View style={styles.ratioRow}>
          {(['3:4', '1:1', '9:16'] as AspectRatioId[]).map(r => {
            const active = aspectRatio === r;
            return (
              <Pressable
                key={r}
                onPress={() => selectRatio(r)}
                style={[styles.ratioPill, active && styles.ratioPillActive]}>
                <Text
                  style={[
                    styles.ratioText,
                    active && styles.ratioTextActive,
                  ]}>
                  {RATIO_META[r].label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* 实时分享卡片预览画布 */}
        <View style={styles.canvasStage}>
          <View
            style={[
              styles.poster,
              isSquare && styles.posterCompact,
              {
                aspectRatio: RATIO_META[aspectRatio].ratio,
                backgroundColor: isCinema
                  ? '#283535'
                  : isPolaroid
                  ? '#F4EFE4'
                  : COLORS.cream,
                borderColor: isCinema ? '#1F2A2A' : '#D5C7AC',
              },
            ]}>
            {/* 和纸胶带装饰（拍立得模板） */}
            {isPolaroid ? <View style={styles.washiTape} /> : null}

            {/* 顶部刊头 */}
            <View style={[styles.posterTop, isSquare && { marginBottom: 4 }]}>
              <Text
                style={[
                  styles.posterIssue,
                  isCinema && { color: '#C8C1B2' },
                ]}>
                {isCinema
                  ? 'SHIJIA HUTONG · 726M'
                  : isPolaroid
                  ? '秋日漫游碎片'
                  : 'ISSUE 01 · 东城卷'}
              </Text>
              <Text
                style={[
                  styles.posterDate,
                  isCinema && { color: '#C8C1B2' },
                ]}>
                {entry.visitDate}
              </Text>
            </View>

            {/* 图片槽位（原型使用原创 SVG 门楼插画） */}
            <View
              style={[
                styles.photoFrame,
                isPolaroid && (isSquare ? styles.photoFramePolaroidCompact : styles.photoFramePolaroid),
              ]}>
              <HutongGateIllustration
                accent={accent}
                height={isSquare ? (isPolaroid ? 96 : 108) : 158}
              />
              {/* 邮戳角标 */}
              <View style={[styles.postmark, { borderColor: accent }]}>
                <Text style={[styles.postmarkText, { color: accent }]}>
                  {primarySpot.houseNumber.replace('号', '')}
                </Text>
              </View>
            </View>

            {/* 标题与短评 */}
            <View style={[styles.posterCopy, isSquare && { gap: 3, marginVertical: 4 }]}>
              <Text
                style={[
                  styles.posterTitle,
                  isSquare && { fontSize: 15.5 },
                  isCinema && { color: COLORS.cream },
                ]}
                numberOfLines={isSquare ? 1 : 2}>
                {entry.title}
              </Text>
              <Text
                style={[
                  styles.posterExcerpt,
                  isSquare && { fontSize: 11, lineHeight: 15 },
                  isCinema && { color: '#DFD8C8' },
                ]}
                numberOfLines={isSquare ? 2 : 3}>
                {entry.body}
              </Text>
            </View>

            {/* 贴纸层（最多 3 枚） */}
            {stickers.length > 0 && !isSquare ? (
              <View style={styles.stickerFloatRow}>
                {stickers.map(st => (
                  <View key={st} style={styles.stickerBubble}>
                    <StickerSvg id={st} size={24} />
                  </View>
                ))}
              </View>
            ) : null}

            {/* 迷你路线轨迹（报刊风专属，1:1 画幅精简留白） */}
            {templateId === 'editorial_paper' && !isSquare ? (
              <Svg width="100%" height={20} viewBox="0 0 240 20">
                <Line
                  x1="16"
                  y1="10"
                  x2="224"
                  y2="10"
                  stroke={COLORS.slateRoof}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
                {Array.from({ length: routeStopsCount }).map((_, idx) => {
                  const cx =
                    routeStopsCount === 1
                      ? 120
                      : 16 + (idx * 208) / (routeStopsCount - 1);
                  return (
                    <Circle
                      key={idx}
                      cx={cx}
                      cy={10}
                      r={4.2}
                      fill={idx === routeStopsCount - 1 ? COLORS.vermilion : COLORS.cream}
                      stroke={COLORS.slateRoof}
                      strokeWidth={1.6}
                    />
                  );
                })}
              </Svg>
            ) : null}

            {/* 合规底栏（绝不放伪造网址或未上线二维码） */}
            <View
              style={[
                styles.posterFooter,
                isSquare && { paddingTop: 4, marginTop: 2 },
                isCinema && { borderTopColor: 'rgba(255,249,238,0.22)' },
              ]}>
              <View style={styles.footerLeft}>
                {isSquare && stickers.length > 0 ? (
                  <View style={styles.inlineStickers}>
                    {stickers.map(st => (
                      <StickerSvg key={st} id={st} size={15} />
                    ))}
                  </View>
                ) : null}
                <Text
                  style={[
                    styles.posterFooterText,
                    isCinema && { color: '#C8C1B2' },
                  ]}
                  numberOfLines={1}>
                  {EXPORT_FOOTER_TEXT}
                </Text>
              </View>
              <Text
                style={[
                  styles.posterFooterText,
                  isCinema && { color: '#C8C1B2' },
                ]}>
                {entry.weatherTag}
              </Text>
            </View>
          </View>
        </View>

        {/* 贴纸开关条（呼应 04-game-journal.jpg） */}
        <View style={styles.stickerTray}>
          <Text style={styles.trayLabel}>点选贴纸（最多 3 枚）</Text>
          <View style={styles.stickerGrid}>
            {STICKER_OPTIONS.map(st => {
              const active = stickers.includes(st.id);
              return (
                <Pressable
                  key={st.id}
                  onPress={() => toggleSticker(st.id)}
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

        {/* 生成的分享文案 */}
        <View style={styles.copyCard}>
          <View style={styles.copyHead}>
            <Text style={styles.trayLabel}>一键分享文案预览</Text>
            <Pressable hitSlop={8} onPress={handleCopy}>
              <Text style={styles.copyLink}>复制文案</Text>
            </Pressable>
          </View>
          <Text style={styles.copyBody}>{shareCopy}</Text>
        </View>
      </ScrollView>

      {/* 底部操作栏 */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 12) },
        ]}>
        <Pressable style={styles.secondaryBtn} onPress={handleCopy}>
          <Text style={styles.secondaryBtnText}>复制文案</Text>
        </Pressable>
        <Pressable style={styles.primaryBtn} onPress={handleExport}>
          <Text style={styles.primaryBtnText}>一键导出分享图</Text>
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
  pxBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#EFE6D2',
  },
  pxBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    gap: 12,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: '#EFE8D8',
    borderRadius: 16,
    padding: 3,
    gap: 3,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 13,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: COLORS.vermilion,
  },
  segText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.muted,
  },
  segTextActive: {
    color: COLORS.cream,
  },
  ratioRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  ratioPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  ratioPillActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  ratioText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  ratioTextActive: {
    color: COLORS.cream,
  },
  canvasStage: {
    alignItems: 'center',
    paddingVertical: 6,
  },
  poster: {
    width: '100%',
    maxWidth: 300,
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    justifyContent: 'space-between',
    position: 'relative',
    shadowColor: '#241E18',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  posterCompact: {
    padding: 11,
  },
  photoFramePolaroidCompact: {
    padding: 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    transform: [{ rotate: '-0.8deg' }],
    shadowColor: '#241E18',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    marginRight: 6,
  },
  inlineStickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  washiTape: {
    position: 'absolute',
    top: -8,
    right: 28,
    width: 68,
    height: 16,
    backgroundColor: 'rgba(143, 173, 146, 0.72)',
    transform: [{ rotate: '12deg' }],
    zIndex: 5,
  },
  posterTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  posterIssue: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
    letterSpacing: 0.5,
  },
  posterDate: {
    fontSize: 10.5,
    color: COLORS.muted,
  },
  photoFrame: {
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(51,40,32,0.12)',
  },
  photoFramePolaroid: {
    padding: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    transform: [{ rotate: '-1.2deg' }],
    shadowColor: '#241E18',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  postmark: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 249, 238, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postmarkText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: SERIF_FONT,
  },
  posterCopy: {
    gap: 5,
    marginVertical: 8,
  },
  posterTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  posterExcerpt: {
    fontSize: 12,
    lineHeight: 18,
    color: COLORS.walnut,
  },
  stickerFloatRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 4,
  },
  stickerBubble: {
    padding: 3,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 249, 238, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  posterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    paddingTop: 6,
    marginTop: 4,
  },
  posterFooterText: {
    fontSize: 10,
    color: COLORS.muted,
  },
  stickerTray: {
    backgroundColor: COLORS.cream,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 12,
    gap: 8,
  },
  trayLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.brick,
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
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
  },
  stickerBtnActive: {
    borderColor: COLORS.vermilion,
    backgroundColor: '#FBEAE6',
  },
  stickerBtnLabel: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '600',
  },
  copyCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 12,
    gap: 6,
  },
  copyHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  copyLink: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  copyBody: {
    fontSize: 12,
    lineHeight: 19,
    color: COLORS.walnut,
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
  secondaryBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.cream,
    borderRadius: 22,
    paddingVertical: 11,
    borderWidth: 1.2,
    borderColor: '#CBBFA6',
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  primaryBtn: {
    flex: 1.4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.vermilion,
    borderRadius: 22,
    paddingVertical: 11,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
});

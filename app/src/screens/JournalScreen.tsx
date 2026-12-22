import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackArrowIcon } from '../components/icons/HutongIcons';
import {
  HUTONG_ROUTES,
  HUTONG_SPOTS,
  JOURNAL_MOOD_TAGS,
} from '../data/hutongPreviewData';
import type { JournalEntry } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

interface JournalScreenProps {
  entries: JournalEntry[];
  stampedIds: string[];
  onBack: () => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onExportEntry: (entryId: string) => void;
}

function createEmptyDraft(stampedIds: string[]): JournalEntry {
  return {
    id: `entry-${Date.now()}`,
    title: '',
    body: '',
    routeId: 'R02',
    poiIds: stampedIds.slice(0, 3),
    moodTags: ['秋日胡同'],
    weatherTag: '晴',
    visitDate: '2026-12-22',
    templateId: 'editorial_paper',
    aspectRatio: '3:4',
    stickers: ['ginkgo', 'seal'],
  };
}

/**
 * 3. 手记页（记录/编辑/删除图文漫步手记 + 跳转手记导出页）
 */
export function JournalScreen({
  entries,
  stampedIds,
  onBack,
  onSaveEntry,
  onDeleteEntry,
  onExportEntry,
}: JournalScreenProps) {
  const insets = useSafeAreaInsets();
  const [draft, setDraft] = useState<JournalEntry | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const openNew = () => {
    setErrorMsg('');
    setDraft(createEmptyDraft(stampedIds));
  };

  const openEdit = (entry: JournalEntry) => {
    setErrorMsg('');
    setDraft({
      ...entry,
      poiIds: [...entry.poiIds],
      moodTags: [...entry.moodTags],
      stickers: [...entry.stickers],
    });
  };

  const handleSave = (goExport: boolean) => {
    if (!draft) {
      return;
    }
    const cleanTitle = draft.title.trim();
    if (!cleanTitle) {
      setErrorMsg('请先填写手记标题');
      return;
    }
    const saved: JournalEntry = {
      ...draft,
      title: cleanTitle,
      body: draft.body.trim() || '在史家胡同慢慢走过一程。',
      isSample: false,
    };
    onSaveEntry(saved);
    setDraft(null);
    if (goExport) {
      onExportEntry(saved.id);
    }
  };

  const toggleMood = (tag: string) => {
    if (!draft) {
      return;
    }
    setDraft({
      ...draft,
      moodTags: draft.moodTags.includes(tag)
        ? draft.moodTags.filter(t => t !== tag)
        : [...draft.moodTags, tag],
    });
  };

  const togglePoi = (poiId: string) => {
    if (!draft) {
      return;
    }
    setDraft({
      ...draft,
      poiIds: draft.poiIds.includes(poiId)
        ? draft.poiIds.filter(id => id !== poiId)
        : [...draft.poiIds, poiId],
    });
  };

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="返回主页"
          onPress={onBack}
          style={styles.iconBtn}>
          <BackArrowIcon size={20} />
        </Pressable>
        <Text style={styles.topTitle}>漫游手记</Text>
        <Pressable onPress={openNew} style={styles.addBtn}>
          <Text style={styles.addBtnText}>+ 新建</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 16) + 20 },
        ]}>
        <View style={styles.summaryStrip}>
          <Text style={styles.summaryText}>
            共 {entries.length} 篇手记 · 可勾选多个院落并一键前往导出页生成分享图
          </Text>
        </View>

        {entries.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>还没有漫游手记</Text>
            <Text style={styles.emptySub}>
              记录今天走过的门牌、光影与心情，然后选模板一键导出分享图。
            </Text>
            <Pressable style={styles.primaryBtn} onPress={openNew}>
              <Text style={styles.primaryBtnText}>写第一篇手记</Text>
            </Pressable>
          </View>
        ) : (
          entries.map(entry => {
            const linkedSpots = entry.poiIds
              .map(id => HUTONG_SPOTS.find(s => s.id === id))
              .filter(Boolean);
            const route = HUTONG_ROUTES.find(r => r.id === entry.routeId);
            return (
              <View key={entry.id} style={styles.entryCard}>
                <View style={styles.entryHead}>
                  <Text style={styles.entryTitle} numberOfLines={1}>
                    {entry.title}
                  </Text>
                  <Text style={styles.entryDate}>{entry.visitDate}</Text>
                </View>

                {entry.isSample ? (
                  <Text style={styles.sampleNote}>
                    内置演示示例 · 非真实走访记录
                  </Text>
                ) : null}

                <Text style={styles.entryBody} numberOfLines={3}>
                  {entry.body}
                </Text>

                <View style={styles.metaRow}>
                  {route ? (
                    <Text style={styles.routeTag}>{route.title}</Text>
                  ) : null}
                  {entry.moodTags.slice(0, 3).map(tag => (
                    <Text key={tag} style={styles.moodTag}>
                      #{tag}
                    </Text>
                  ))}
                </View>

                {linkedSpots.length > 0 ? (
                  <View style={styles.spotChips}>
                    {linkedSpots.map(s =>
                      s ? (
                        <View key={s.id} style={styles.spotChip}>
                          <View
                            style={[
                              styles.spotDot,
                              { backgroundColor: STAMP_COLOR_MAP[s.stampColor] },
                            ]}
                          />
                          <Text style={styles.spotChipText}>
                            {s.houseNumber} {s.shortLabel}
                          </Text>
                        </View>
                      ) : null,
                    )}
                  </View>
                ) : null}

                <View style={styles.cardActions}>
                  <Pressable
                    style={styles.ghostBtn}
                    onPress={() => openEdit(entry)}>
                    <Text style={styles.ghostBtnText}>编辑</Text>
                  </Pressable>
                  <Pressable
                    style={styles.ghostBtn}
                    onPress={() => onDeleteEntry(entry.id)}>
                    <Text style={[styles.ghostBtnText, { color: COLORS.vermilion }]}>
                      删除
                    </Text>
                  </Pressable>
                  <Pressable
                    style={styles.exportBtn}
                    onPress={() => onExportEntry(entry.id)}>
                    <Text style={styles.exportBtnText}>去导出 →</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <Text style={styles.footerHint}>
          原型预览：数据保存在当前会话内存中；安卓端将持久化至本地 SQLite（journal_entries / journal_media）。
        </Text>
      </ScrollView>

      {/* 新建 / 编辑手记模态层 */}
      <Modal
        visible={draft !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setDraft(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.editorSheet}>
            <View style={styles.editorHead}>
              <Text style={styles.editorTitle}>记录手记</Text>
              <Pressable hitSlop={10} onPress={() => setDraft(null)}>
                <Text style={styles.close}>×</Text>
              </Pressable>
            </View>

            {draft ? (
              <ScrollView
                style={styles.editorScroll}
                contentContainerStyle={styles.editorBody}>
                <Text style={styles.fieldLabel}>标题</Text>
                <TextInput
                  value={draft.title}
                  onChangeText={text => {
                    setErrorMsg('');
                    setDraft({ ...draft, title: text });
                  }}
                  placeholder="例如：秋风里的史家胡同"
                  placeholderTextColor="#9C9182"
                  style={styles.input}
                />
                {errorMsg ? (
                  <Text style={styles.errorText}>{errorMsg}</Text>
                ) : null}

                <Text style={styles.fieldLabel}>正文</Text>
                <TextInput
                  value={draft.body}
                  onChangeText={text => setDraft({ ...draft, body: text })}
                  placeholder="写下今天印象最深的一扇门、一段声响或一刻慢下来……"
                  placeholderTextColor="#9C9182"
                  multiline
                  style={[styles.input, styles.textArea]}
                />

                <Text style={styles.fieldLabel}>关联路线</Text>
                <View style={styles.wrapRow}>
                  {([null, 'R01', 'R02'] as const).map(rid => {
                    const active = draft.routeId === rid;
                    const label =
                      rid === null
                        ? '无'
                        : HUTONG_ROUTES.find(r => r.id === rid)?.title ?? rid;
                    return (
                      <Pressable
                        key={String(rid)}
                        onPress={() => setDraft({ ...draft, routeId: rid })}
                        style={[styles.pill, active && styles.pillActive]}>
                        <Text
                          style={[
                            styles.pillText,
                            active && styles.pillTextActive,
                          ]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>心情标签</Text>
                <View style={styles.wrapRow}>
                  {JOURNAL_MOOD_TAGS.map(tag => {
                    const active = draft.moodTags.includes(tag);
                    return (
                      <Pressable
                        key={tag}
                        onPress={() => toggleMood(tag)}
                        style={[styles.pill, active && styles.pillActive]}>
                        <Text
                          style={[
                            styles.pillText,
                            active && styles.pillTextActive,
                          ]}>
                          #{tag}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>
                  关联院落（无图纯文字也可多选）
                </Text>
                <View style={styles.wrapRow}>
                  {HUTONG_SPOTS.slice(0, 10).map(spot => {
                    const active = draft.poiIds.includes(spot.id);
                    return (
                      <Pressable
                        key={spot.id}
                        onPress={() => togglePoi(spot.id)}
                        style={[styles.pill, active && styles.pillActive]}>
                        <Text
                          style={[
                            styles.pillText,
                            active && styles.pillTextActive,
                          ]}>
                          {spot.houseNumber}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.photoNotice}>
                  <Text style={styles.photoNoticeText}>
                    配图说明：原型模式暂用原创门楼插画占位；安卓端支持相机/相册与直接复用图鉴已拍照片。
                  </Text>
                </View>
              </ScrollView>
            ) : null}

            <View style={styles.editorFooter}>
              <Pressable
                style={styles.ghostBtnWide}
                onPress={() => handleSave(false)}>
                <Text style={styles.ghostBtnText}>仅保存</Text>
              </Pressable>
              <Pressable
                style={styles.primaryBtn}
                onPress={() => handleSave(true)}>
                <Text style={styles.primaryBtnText}>保存并去导出 →</Text>
              </Pressable>
            </View>
          </View>
        </View>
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
  addBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: COLORS.vermilion,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.vermilionDeep,
  },
  addBtnText: {
    color: COLORS.cream,
    fontSize: 12.5,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    gap: 12,
  },
  summaryStrip: {
    backgroundColor: '#F3ECE0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  summaryText: {
    fontSize: 12,
    color: COLORS.brick,
  },
  emptyBox: {
    backgroundColor: COLORS.cream,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  emptySub: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
    textAlign: 'center',
  },
  entryCard: {
    backgroundColor: COLORS.cream,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    padding: 14,
    gap: 9,
  },
  entryHead: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  entryTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  entryDate: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  sampleNote: {
    fontSize: 11,
    color: COLORS.ochre,
    fontWeight: '600',
  },
  entryBody: {
    fontSize: 13.5,
    lineHeight: 21,
    color: COLORS.walnut,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  routeTag: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.slateRoof,
    backgroundColor: '#E5EDE9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  moodTag: {
    fontSize: 11.5,
    color: COLORS.muted,
    backgroundColor: '#F3ECE0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  spotChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  spotChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: COLORS.paper,
  },
  spotDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  spotChipText: {
    fontSize: 11,
    color: COLORS.brick,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  ghostBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
  },
  ghostBtnWide: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
  },
  ghostBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.brick,
  },
  exportBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: COLORS.vermilion,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.vermilionDeep,
  },
  exportBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  footerHint: {
    fontSize: 11,
    color: '#8D8377',
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.45)',
    justifyContent: 'flex-end',
  },
  editorSheet: {
    maxHeight: '88%',
    backgroundColor: COLORS.cream,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1.5,
    borderColor: COLORS.line,
    overflow: 'hidden',
  },
  editorHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  editorTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  close: {
    fontSize: 22,
    color: COLORS.muted,
    lineHeight: 22,
  },
  editorScroll: {
    flexGrow: 0,
  },
  editorBody: {
    padding: 16,
    gap: 10,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: COLORS.walnut,
  },
  textArea: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: 12,
    color: COLORS.vermilion,
    fontWeight: '600',
  },
  wrapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  pill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
  },
  pillActive: {
    backgroundColor: COLORS.slateRoof,
    borderColor: COLORS.slateRoof,
  },
  pillText: {
    fontSize: 12,
    color: COLORS.muted,
    fontWeight: '600',
  },
  pillTextActive: {
    color: COLORS.cream,
  },
  photoNotice: {
    backgroundColor: '#F3ECE0',
    borderRadius: 10,
    padding: 10,
    marginTop: 4,
  },
  photoNoticeText: {
    fontSize: 11.5,
    color: COLORS.brick,
    lineHeight: 18,
  },
  editorFooter: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    backgroundColor: COLORS.cream,
  },
  primaryBtn: {
    flex: 1.4,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: COLORS.vermilion,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  primaryBtnText: {
    color: COLORS.cream,
    fontSize: 13.5,
    fontWeight: '700',
  },
});

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Image,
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
import {
  SafeAreaInsetsContext,
  type EdgeInsets,
} from 'react-native-safe-area-context';
import {
  PaperTextureOverlay,
  TactileIconBtn,
  WashiTapeStrip,
  WoodPlaqueHeader,
} from '../components/GamePrimitives';
import {
  BackArrowIcon,
  CameraIcon,
  SearchIcon,
  StickerSvg,
} from '../components/icons/HutongIcons';
import { pickPhoto } from '../native/media';
import type { JournalEntry } from '../types/models';
import { COLORS, STAMP_COLOR_MAP } from '../theme/tokens';
import {
  JOURNAL_MAX_BODY_LENGTH,
  JOURNAL_MAX_TAGS,
  JOURNAL_MAX_TITLE_LENGTH,
  JOURNAL_PRIVACY_TIP,
  JOURNAL_QUICK_TAGS,
  commitJournalTagInput,
  createEmptyJournalDraft,
  filterDisplayPoiIds,
  filterJournalEntries,
  formatDateDot,
  getDisplaySpotById,
  getEntryPrimaryPhotoUri,
  getJournalAccessibleTitle,
  getJournalDisplayTitle,
  getTodayDateString,
  getVisibleJournalTags,
  normalizeEntryForEdit,
  normalizeTemplateId,
  shouldShowJournalDate,
  validateJournalDraft,
  withEntryPhoto,
  type JournalEntryExtended,
} from './journal/journalHelpers';

const SERIF_FONT =
  Platform.OS === 'web'
    ? 'Songti SC, STSong, Noto Serif CJK SC, SimSun, serif'
    : 'serif';

const ZERO_INSETS: EdgeInsets = { top: 0, bottom: 0, left: 0, right: 0 };
const FALLBACK_INSETS_CONTEXT = createContext<EdgeInsets | null>(ZERO_INSETS);

export interface JournalDraftSeed {
  key: number;
  photoUri: string;
  poiId?: string | null;
  title?: string;
  source?: 'camera' | 'album';
}

interface JournalScreenProps {
  entries: JournalEntry[];
  stampedIds: string[];
  /** 可选：从体素拍照预览「写入手记」预填的新手记草稿 */
  initialDraftSeed?: JournalDraftSeed | null;
  onInitialDraftConsumed?: () => void;
  onBack: () => void;
  onSaveEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onExportEntry: (entryId: string) => void;
}

/**
 * 3. 手记页（极简自由编辑：标题/正文选填 + 配图 + 可勾选记录日期 + 自由 #标签 + 导出）
 * 贴纸功能暂延后至导出预览自由粘贴；模板选择保留在导出页。
 */
export function JournalScreen({
  entries,
  stampedIds,
  initialDraftSeed = null,
  onInitialDraftConsumed,
  onBack,
  onSaveEntry,
  onDeleteEntry,
  onExportEntry,
}: JournalScreenProps) {
  const insets =
    useContext(SafeAreaInsetsContext ?? FALLBACK_INSETS_CONTEXT) ?? ZERO_INSETS;
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState<JournalEntryExtended | null>(null);
  const [tagInput, setTagInput] = useState('');
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [pickingSource, setPickingSource] = useState<
    'camera' | 'album' | null
  >(null);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>(
    {},
  );
  const [draftPhotoBroken, setDraftPhotoBroken] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<JournalEntry | null>(null);
  const consumedSeedKeyRef = useRef<number | null>(null);

  useEffect(() => {
    if (!initialDraftSeed || consumedSeedKeyRef.current === initialDraftSeed.key) {
      return;
    }
    consumedSeedKeyRef.current = initialDraftSeed.key;
    const validPoiIds =
      initialDraftSeed.poiId &&
      filterDisplayPoiIds([initialDraftSeed.poiId]).length > 0
        ? [initialDraftSeed.poiId]
        : [];
    const baseDraft = createEmptyJournalDraft(validPoiIds);
    const trimmedUri = initialDraftSeed.photoUri.trim();
    const nextDraft: JournalEntryExtended = trimmedUri
      ? {
          ...withEntryPhoto(
            baseDraft,
            trimmedUri,
            initialDraftSeed.source ?? 'camera',
          ),
          title: initialDraftSeed.title ?? '',
          poiIds: validPoiIds,
          photos: [
            {
              uri: trimmedUri,
              source: initialDraftSeed.source ?? 'camera',
              poiId: validPoiIds[0] ?? null,
            },
          ],
        }
      : {
          ...baseDraft,
          title: initialDraftSeed.title ?? '',
          poiIds: validPoiIds,
        };
    setErrorMsg('');
    setPhotoError('');
    setDraftPhotoBroken(false);
    setTagInput('');
    setIsEditingExisting(false);
    setDraft(nextDraft);
    onInitialDraftConsumed?.();
  }, [initialDraftSeed, onInitialDraftConsumed]);

  const visibleEntries = useMemo(
    () => filterJournalEntries(entries, searchQuery),
    [entries, searchQuery],
  );

  const openNew = () => {
    setErrorMsg('');
    setPhotoError('');
    setDraftPhotoBroken(false);
    setTagInput('');
    setIsEditingExisting(false);
    setDraft(createEmptyJournalDraft(stampedIds));
  };

  const openEdit = (entry: JournalEntry) => {
    setErrorMsg('');
    setPhotoError('');
    setDraftPhotoBroken(false);
    setTagInput('');
    setIsEditingExisting(true);
    setDraft(normalizeEntryForEdit(entry));
  };

  const closeEditor = () => {
    if (pickingSource) {
      return;
    }
    setDraft(null);
    setTagInput('');
    setErrorMsg('');
    setPhotoError('');
  };

  const handleSave = (goExport: boolean) => {
    if (!draft) {
      return;
    }
    const mergedTags = commitJournalTagInput(tagInput, draft.moodTags, {
      flushAll: true,
    });
    const draftToValidate: JournalEntryExtended = {
      ...draft,
      moodTags: mergedTags.tags,
    };
    const result = validateJournalDraft(draftToValidate);
    if (!result.ok || !result.entry) {
      setErrorMsg(result.error ?? '请检查手记内容后再保存');
      return;
    }
    const saved = result.entry;
    onSaveEntry(saved);
    setBrokenPhotoIds(prev => {
      if (!prev[saved.id]) {
        return prev;
      }
      const next = { ...prev };
      delete next[saved.id];
      return next;
    });
    setDraft(null);
    setTagInput('');
    setErrorMsg('');
    setPhotoError('');
    if (goExport) {
      onExportEntry(saved.id);
    }
  };

  const handlePickPhoto = async (source: 'camera' | 'album') => {
    if (!draft || pickingSource) {
      return;
    }
    setPhotoError('');
    setPickingSource(source);
    try {
      const uri = await pickPhoto(source);
      if (uri && uri.trim()) {
        setDraftPhotoBroken(false);
        setDraft(prev => (prev ? withEntryPhoto(prev, uri, source) : prev));
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message.trim() : '';
      setPhotoError(
        detail ||
          (source === 'camera'
            ? '未能调用相机，请确认相机权限后重试'
            : '未能读取相册图片，请确认相册权限后重试'),
      );
    } finally {
      setPickingSource(null);
    }
  };

  const handleRemovePhoto = () => {
    if (!draft) {
      return;
    }
    setPhotoError('');
    setDraftPhotoBroken(false);
    setDraft(withEntryPhoto(draft, null));
  };

  const handleTagInputChange = (text: string) => {
    const parsed = commitJournalTagInput(text, [], { flushAll: false });
    if (parsed.tags.length > 0) {
      setDraft(prev => {
        if (!prev) {
          return prev;
        }
        const merged = commitJournalTagInput(text, prev.moodTags, {
          flushAll: false,
        });
        return merged.tags.length === prev.moodTags.length
          ? prev
          : { ...prev, moodTags: merged.tags };
      });
    }
    setTagInput(parsed.remainingInput);
  };

  const handleCommitTagInput = () => {
    if (!tagInput.trim()) {
      return;
    }
    const pending = tagInput;
    setDraft(prev => {
      if (!prev) {
        return prev;
      }
      const merged = commitJournalTagInput(pending, prev.moodTags, {
        flushAll: true,
      });
      return merged.tags.length === prev.moodTags.length
        ? prev
        : { ...prev, moodTags: merged.tags };
    });
    setTagInput('');
  };

  const toggleQuickTag = (tag: string) => {
    setDraft(prev => {
      if (!prev) {
        return prev;
      }
      const current = prev.moodTags;
      if (current.includes(tag)) {
        return { ...prev, moodTags: current.filter(t => t !== tag) };
      }
      if (current.length >= JOURNAL_MAX_TAGS) {
        return prev;
      }
      return { ...prev, moodTags: [...current, tag] };
    });
  };

  const removeTag = (tag: string) => {
    setDraft(prev =>
      prev
        ? { ...prev, moodTags: prev.moodTags.filter(t => t !== tag) }
        : prev,
    );
  };

  const toggleShowDate = () => {
    setErrorMsg('');
    setDraft(prev => {
      if (!prev) {
        return prev;
      }
      const nextShowDate = !shouldShowJournalDate(prev);
      return {
        ...prev,
        showDate: nextShowDate,
        visitDate:
          nextShowDate && !prev.visitDate.trim()
            ? getTodayDateString()
            : prev.visitDate,
      };
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) {
      return;
    }
    onDeleteEntry(deleteTarget.id);
    setDeleteTarget(null);
  };

  const draftPhotoUri = draft ? getEntryPrimaryPhotoUri(draft) : null;

  return (
    <View
      style={[
        styles.root,
        deleteTarget && Platform.OS === 'android' && styles.blurred,
      ]}>
      <PaperTextureOverlay opacity={0.08} />
      <View
        style={[
          styles.headerBar,
          { paddingTop: Math.max(insets.top, 8) },
        ]}>
        <WoodPlaqueHeader
          title="漫游手记"
          subtitle={entries.length ? `已记录 ${entries.length} 篇` : undefined}
          left={
            <TactileIconBtn
              accessibilityLabel="返回主页"
              onPress={onBack}
              style={styles.headerIconBtn}>
              <BackArrowIcon size={20} />
            </TactileIconBtn>
          }
          right={entries.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="新建手记"
              onPress={openNew}
              style={({ pressed }) => [
                styles.addBtn,
                pressed && styles.addBtnPressed,
              ]}>
              <Text style={styles.addBtnText}>+ 新建</Text>
            </Pressable>
          ) : null}
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          !entries.length && styles.emptyContent,
          { paddingBottom: Math.max(insets.bottom, 16) + 24 },
        ]}>
        {entries.length > 0 ? (
          <View style={styles.searchBar}>
            <SearchIcon size={15} color={COLORS.muted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="搜索标题、正文、心情标签或门牌"
              placeholderTextColor="#9C9182"
              accessibilityLabel="搜索手记"
              style={styles.searchInput}
            />
            {searchQuery ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="清空搜索"
                hitSlop={8}
                onPress={() => setSearchQuery('')}>
                <Text style={styles.clearText}>清空</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {entries.length === 0 ? (
          <View style={styles.emptyBox}>
            <WashiTapeStrip
              color={COLORS.washiSage}
              width={68}
              rotate="-4deg"
              style={styles.emptyTape}
            />
            <View style={styles.emptyStickerRow}>
              <StickerSvg id="ginkgo" size={38} />
              <StickerSvg id="gate" size={54} />
              <StickerSvg id="persimmon" size={38} />
            </View>
            <Text style={styles.emptyTitle}>还没有漫游手记</Text>
            <Text style={styles.emptySub}>
              记下今天路过的院门和树影，{'\n'}配上照片，做一张漫游纪念卡。
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="写第一篇手记"
              style={({ pressed }) => [
                styles.emptyPrimaryBtn,
                pressed && styles.addBtnPressed,
              ]}
              onPress={openNew}>
              <Text style={styles.primaryBtnText}>写第一篇手记</Text>
            </Pressable>
          </View>
        ) : visibleEntries.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>未找到匹配手记</Text>
            <Text style={styles.emptySub}>
              换个关键词试试，或清空搜索查看全部 {entries.length} 篇手记。
            </Text>
            <Pressable
              style={styles.ghostBtn}
              onPress={() => setSearchQuery('')}>
              <Text style={styles.ghostBtnText}>清空搜索</Text>
            </Pressable>
          </View>
        ) : (
          visibleEntries.map(entry => {
            const linkedSpots = filterDisplayPoiIds(entry.poiIds)
              .map(id => getDisplaySpotById(id))
              .filter(Boolean);
            const photoUri = getEntryPrimaryPhotoUri(entry);
            const showPhoto = Boolean(photoUri && !brokenPhotoIds[entry.id]);
            const displayTitle = getJournalDisplayTitle(entry);
            const accessibleTitle = getJournalAccessibleTitle(entry);
            const showDate = shouldShowJournalDate(entry);
            const visibleTags = getVisibleJournalTags(entry);
            const cleanBody = entry.body.trim();
            const metaLine = [
              showDate && entry.visitDate ? formatDateDot(entry.visitDate) : '',
              entry.weatherTag?.trim() ?? '',
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <View key={entry.id} style={styles.entryCard}>
                <WashiTapeStrip
                  color={
                    normalizeTemplateId(entry.templateId) === 'polaroid_collage'
                      ? COLORS.washiGold
                      : COLORS.washiSage
                  }
                  width={48}
                  rotate="-4deg"
                  style={styles.entryTape}
                />
                <View style={styles.entryTopRow}>
                  <View style={styles.entryTextCol}>
                    {displayTitle ? (
                      <View style={styles.entryHead}>
                        <Text style={styles.entryTitle} numberOfLines={1}>
                          {displayTitle}
                        </Text>
                      </View>
                    ) : null}
                    {metaLine ? (
                      <Text style={styles.entryMetaLine}>{metaLine}</Text>
                    ) : null}
                    {entry.isSample ? (
                      <Text style={styles.sampleNote}>
                        内置演示示例 · 非真实走访记录
                      </Text>
                    ) : null}
                    {cleanBody ? (
                      <Text style={styles.entryBody} numberOfLines={3}>
                        {cleanBody}
                      </Text>
                    ) : null}
                  </View>

                  {showPhoto && photoUri ? (
                    <Image
                      source={{ uri: photoUri }}
                      resizeMode="cover"
                      accessibilityLabel={`${accessibleTitle}配图`}
                      onError={() =>
                        setBrokenPhotoIds(prev => ({
                          ...prev,
                          [entry.id]: true,
                        }))
                      }
                      style={styles.entryThumb}
                    />
                  ) : null}
                </View>

                {visibleTags.length > 0 ? (
                  <View style={styles.metaRow}>
                    {visibleTags.slice(0, 5).map(tag => (
                      <Text key={tag} style={styles.moodTag}>
                        #{tag}
                      </Text>
                    ))}
                  </View>
                ) : null}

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
                    accessibilityRole="button"
                    accessibilityLabel={`编辑${accessibleTitle}`}
                    style={styles.ghostBtn}
                    onPress={() => openEdit(entry)}>
                    <Text style={styles.ghostBtnText}>编辑</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`删除${accessibleTitle}`}
                    style={styles.ghostBtn}
                    onPress={() => setDeleteTarget(entry)}>
                    <Text
                      style={[styles.ghostBtnText, { color: COLORS.vermilion }]}>
                      删除
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`导出${accessibleTitle}`}
                    style={styles.exportBtn}
                    onPress={() => onExportEntry(entry.id)}>
                    <Text style={styles.exportBtnText}>去导出 →</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* 新建 / 编辑手记全屏编辑页 */}
      <Modal
        visible={draft !== null}
        transparent={false}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeEditor}>
        <View
          style={[
            styles.editorScreen,
            {
              paddingTop: Math.max(insets.top, 8),
              paddingLeft: insets.left,
              paddingRight: insets.right,
            },
          ]}>
          <PaperTextureOverlay opacity={0.08} />
          <KeyboardAvoidingView
            style={styles.editorFlex}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <View style={styles.editorHead}>
              <View style={styles.editorHeadSide}>
                <TactileIconBtn
                  accessibilityLabel="关闭编辑器"
                  onPress={closeEditor}
                  style={styles.headerIconBtn}>
                  <BackArrowIcon size={20} />
                </TactileIconBtn>
              </View>
              <Text
                style={styles.editorTitle}
                numberOfLines={1}
                accessibilityRole="header">
                {isEditingExisting ? '编辑手记' : '新建手记'}
              </Text>
              <View style={styles.editorHeadSideRight} />
            </View>

            {draft ? (
              <ScrollView
                style={styles.editorScroll}
                contentContainerStyle={styles.editorBody}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator>
                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>标题（选填）</Text>
                  <Text style={styles.counterText}>
                    {draft.title.length}/{JOURNAL_MAX_TITLE_LENGTH}
                  </Text>
                </View>
                <TextInput
                  value={draft.title}
                  maxLength={JOURNAL_MAX_TITLE_LENGTH}
                  onChangeText={text => {
                    setErrorMsg('');
                    setDraft(prev => (prev ? { ...prev, title: text } : prev));
                  }}
                  placeholder="留空也可以，例如：秋风里的史家胡同"
                  placeholderTextColor="#9C9182"
                  accessibilityLabel="手记标题"
                  style={styles.input}
                />
                {errorMsg ? (
                  <Text style={styles.errorText}>{errorMsg}</Text>
                ) : null}

                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>正文（选填）</Text>
                  <Text style={styles.counterText}>
                    {draft.body.length}/{JOURNAL_MAX_BODY_LENGTH}
                  </Text>
                </View>
                <TextInput
                  value={draft.body}
                  maxLength={JOURNAL_MAX_BODY_LENGTH}
                  onChangeText={text => {
                    setErrorMsg('');
                    setDraft(prev => (prev ? { ...prev, body: text } : prev));
                  }}
                  placeholder="随手写一句今天看到的门楼、树影或声音……"
                  placeholderTextColor="#9C9182"
                  accessibilityLabel="手记正文"
                  multiline
                  style={[styles.input, styles.textArea]}
                />

                {/* 真实配图（拍照 / 相册选图 / 实时预览 / 移除） */}
                <Text style={styles.fieldLabel}>手记配图</Text>
                <View style={styles.photoCard}>
                  {draftPhotoUri && !draftPhotoBroken ? (
                    <View style={styles.photoPreviewWrap}>
                      <Image
                        source={{ uri: draftPhotoUri }}
                        resizeMode="cover"
                        accessibilityLabel="手记配图预览"
                        onError={() => setDraftPhotoBroken(true)}
                        style={styles.photoPreview}
                      />
                    </View>
                  ) : draftPhotoUri && draftPhotoBroken ? (
                    <View style={styles.photoBrokenBox}>
                      <Text style={styles.photoBrokenText}>
                        图片暂无法预览，可重新拍照或从相册选择
                      </Text>
                    </View>
                  ) : (
                    <View style={styles.photoEmptyBox}>
                      <CameraIcon size={22} color={COLORS.slateRoof} />
                      <Text style={styles.photoEmptyText}>
                        拍一张胡同光影，或从相册挑一张照片；留空时使用地点插画，暂无插画时显示待补充底图
                      </Text>
                    </View>
                  )}

                  <View style={styles.photoBtnRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="拍照配图"
                      disabled={pickingSource !== null}
                      onPress={() => handlePickPhoto('camera')}
                      style={[
                        styles.photoBtn,
                        pickingSource !== null && styles.btnDisabled,
                      ]}>
                      {pickingSource === 'camera' ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.photoBtnText}>
                          {draftPhotoUri ? '重新拍照' : '拍照'}
                        </Text>
                      )}
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="相册选图"
                      disabled={pickingSource !== null}
                      onPress={() => handlePickPhoto('album')}
                      style={[
                        styles.photoBtnSecondary,
                        pickingSource !== null && styles.btnDisabled,
                      ]}>
                      {pickingSource === 'album' ? (
                        <ActivityIndicator
                          size="small"
                          color={COLORS.brick}
                        />
                      ) : (
                        <Text style={styles.photoBtnSecondaryText}>
                          {draftPhotoUri ? '换相册图' : '相册选图'}
                        </Text>
                      )}
                    </Pressable>
                    {draftPhotoUri ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="移除配图"
                        disabled={pickingSource !== null}
                        onPress={handleRemovePhoto}
                        style={styles.photoRemoveBtn}>
                        <Text style={styles.photoRemoveText}>移除</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {photoError ? (
                    <Text style={styles.errorText}>{photoError}</Text>
                  ) : null}
                  <Text style={styles.privacyHint}>{JOURNAL_PRIVACY_TIP}</Text>
                </View>

                {/* 自动记录日期勾选框（取消则在列表与导出页隐藏日期） */}
                <View style={styles.dateOptionCard}>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel="记录日期"
                    accessibilityState={{ checked: shouldShowJournalDate(draft) }}
                    onPress={toggleShowDate}
                    style={styles.checkboxRow}>
                    <View
                      style={[
                        styles.checkboxBox,
                        shouldShowJournalDate(draft) && styles.checkboxBoxChecked,
                      ]}>
                      {shouldShowJournalDate(draft) ? (
                        <Text style={styles.checkboxTick}>✓</Text>
                      ) : null}
                    </View>
                    <View style={styles.checkboxTextWrap}>
                      <Text style={styles.fieldLabel}>记录日期</Text>
                      <Text style={styles.counterText}>
                        {shouldShowJournalDate(draft)
                          ? `当前 ${draft.visitDate || getTodayDateString()}，可手动修改`
                          : '取消后列表和导出卡片将不显示日期'}
                      </Text>
                    </View>
                  </Pressable>
                  {shouldShowJournalDate(draft) ? (
                    <TextInput
                      value={draft.visitDate}
                      onChangeText={text => {
                        setErrorMsg('');
                        setDraft(prev =>
                          prev ? { ...prev, visitDate: text } : prev,
                        );
                      }}
                      placeholder="YYYY-MM-DD"
                      placeholderTextColor="#9C9182"
                      accessibilityLabel="漫游日期"
                      style={styles.input}
                    />
                  ) : null}
                </View>

                {/* 自由标签（合并心情与地点，输入 #标签名 回车/空格/+ 确认） */}
                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>标签（选填）</Text>
                  <Text style={styles.counterText}>
                    {draft.moodTags.length}/{JOURNAL_MAX_TAGS}
                  </Text>
                </View>
                <View style={styles.tagInputRow}>
                  <TextInput
                    value={tagInput}
                    onChangeText={handleTagInputChange}
                    onSubmitEditing={handleCommitTagInput}
                    returnKeyType="done"
                    blurOnSubmit={false}
                    placeholder="输入 #标签名，回车/空格或点 + 添加"
                    placeholderTextColor="#9C9182"
                    accessibilityLabel="添加自由标签"
                    style={[styles.input, styles.tagInput]}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="确认添加标签"
                    onPress={handleCommitTagInput}
                    style={styles.tagAddBtn}>
                    <Text style={styles.tagAddBtnText}>+</Text>
                  </Pressable>
                </View>
                <Text style={styles.tagHint}>
                  支持连打或粘贴 #银杏 #24号，自动按 # 拆分去重
                </Text>

                {draft.moodTags.length > 0 ? (
                  <View style={styles.wrapRow}>
                    {draft.moodTags.map(tag => (
                      <Pressable
                        key={tag}
                        accessibilityRole="button"
                        accessibilityLabel={`移除标签${tag}`}
                        onPress={() => removeTag(tag)}
                        style={[styles.pill, styles.pillActive]}>
                        <Text style={[styles.pillText, styles.pillTextActive]}>
                          #{tag} ×
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                <View style={styles.wrapRow}>
                  {JOURNAL_QUICK_TAGS.map(tag => {
                    const active = draft.moodTags.includes(tag);
                    return (
                      <Pressable
                        key={tag}
                        accessibilityRole="button"
                        accessibilityLabel={`推荐标签${tag}`}
                        accessibilityState={{ selected: active }}
                        onPress={() => toggleQuickTag(tag)}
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
              </ScrollView>
            ) : null}

            <View
              style={[
                styles.editorFooter,
                { paddingBottom: Math.max(insets.bottom, 12) + 2 },
              ]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="仅保存手记"
                style={styles.ghostBtnWide}
                onPress={() => handleSave(false)}>
                <Text style={styles.ghostBtnText}>仅保存</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="保存并去导出"
                style={styles.primaryBtn}
                onPress={() => handleSave(true)}>
                <Text style={styles.primaryBtnText}>保存并去导出 →</Text>
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* 删除确认弹窗 */}
      <Modal
        visible={deleteTarget !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteTarget(null)}>
        <Pressable
          style={[styles.confirmBackdrop, Platform.OS === 'web' && webBlur]}
          onPress={() => setDeleteTarget(null)}>
          <Pressable
            accessibilityViewIsModal
            style={styles.confirmCard}
            onPress={event => event.stopPropagation()}>
            <Text style={styles.confirmTitle}>确认删除手记？</Text>
            <Text style={styles.confirmBody}>
              删除{deleteTarget ? `《${getJournalAccessibleTitle(deleteTarget)}》` : '这篇手记'}后无法恢复，关联的配图记录将一并移除。
            </Text>
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="取消删除"
                style={styles.ghostBtnWide}
                onPress={() => setDeleteTarget(null)}>
                <Text style={styles.ghostBtnText}>取消</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="确认删除"
                style={styles.deleteConfirmBtn}
                onPress={confirmDelete}>
                <Text style={styles.primaryBtnText}>确认删除</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const webBlur = {
  backdropFilter: 'blur(7px)',
  WebkitBackdropFilter: 'blur(7px)',
} as import('react-native').ViewStyle;

const styles = StyleSheet.create({
  blurred: { filter: [{ blur: 6 }] },
  root: {
    flex: 1,
    backgroundColor: '#FCFBF7',
  },
  headerBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E6DECF',
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  headerIconBtn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E6DECF',
    borderWidth: 1,
    borderBottomWidth: 2,
    borderBottomColor: '#DDD3C2',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E6DECF',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DECF',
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
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 13,
    backgroundColor: COLORS.vermilion,
    borderWidth: 1,
    borderColor: COLORS.vermilionDeep,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
  addBtnPressed: {
    transform: [{ translateY: 1.5 }, { scale: 0.96 }],
    borderBottomWidth: 1.5,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 12,
    gap: 12,
  },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyTape: {
    position: 'absolute',
    top: -7,
    alignSelf: 'center',
  },
  searchBar: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6DECF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.walnut,
    paddingVertical: 0,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.vermilion,
  },
  emptyBox: {
    marginVertical: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.4,
    borderColor: '#DDD3C2',
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    gap: 10,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  emptyStickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 2,
  },
  emptyPrimaryBtn: {
    marginTop: 4,
    paddingHorizontal: 24,
    paddingVertical: 11,
    borderRadius: 20,
    backgroundColor: COLORS.vermilion,
    borderWidth: 1,
    borderColor: COLORS.vermilionDeep,
    borderBottomWidth: 3.5,
    borderBottomColor: COLORS.vermilionDeep,
    alignItems: 'center',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E6DECF',
    borderBottomWidth: 2.5,
    borderBottomColor: '#DDD3C2',
    padding: 14,
    gap: 9,
    position: 'relative',
    marginTop: 4,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  entryTape: {
    position: 'absolute',
    top: -6,
    left: 20,
    zIndex: 2,
  },
  entryTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  entryTextCol: {
    flex: 1,
    gap: 5,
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
  entryMetaLine: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  entryThumb: {
    width: 78,
    height: 104,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E6DECF',
    backgroundColor: '#FAF9F6',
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
    alignItems: 'center',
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
    backgroundColor: '#FAF9F6',
    borderWidth: 1,
    borderColor: '#EBE4D8',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  cardStickers: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginLeft: 'auto',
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
    borderColor: '#E6DECF',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#FAF9F6',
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
    borderColor: '#E6DECF',
    backgroundColor: '#FFFFFF',
  },
  ghostBtnWide: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E6DECF',
    backgroundColor: '#FFFFFF',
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
    color: '#FFFFFF',
  },
  editorScreen: {
    flex: 1,
    backgroundColor: '#FCFBF7',
  },
  editorFlex: {
    flex: 1,
  },
  editorHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE5D8',
  },
  editorHeadSide: {
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  editorHeadSideRight: {
    width: 44,
  },
  editorTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17.5,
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
    flex: 1,
  },
  editorBody: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  counterText: {
    fontSize: 11,
    color: COLORS.muted,
  },
  quickLink: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.vermilion,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E4DCCD',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: COLORS.walnut,
  },
  textArea: {
    minHeight: 128,
    textAlignVertical: 'top',
  },
  dateOptionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DECF',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginTop: 2,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#CFC5B4',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxChecked: {
    borderColor: COLORS.vermilion,
    backgroundColor: COLORS.vermilion,
  },
  checkboxTick: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
    lineHeight: 14,
  },
  checkboxTextWrap: {
    flex: 1,
    gap: 1,
  },
  tagInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagInput: {
    flex: 1,
  },
  tagAddBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: COLORS.vermilion,
    backgroundColor: COLORS.vermilion,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagAddBtnText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
    lineHeight: 20,
  },
  tagHint: {
    fontSize: 11,
    color: COLORS.muted,
    marginTop: -4,
  },
  errorText: {
    fontSize: 12,
    color: COLORS.vermilion,
    fontWeight: '600',
  },
  photoCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6DECF',
    borderRadius: 14,
    padding: 12,
    gap: 9,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  photoPreviewWrap: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E6DECF',
    backgroundColor: '#FAF9F6',
  },
  photoPreview: {
    width: '100%',
    height: 180,
  },
  photoEmptyBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D6CCBB',
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FAF9F6',
  },
  photoEmptyText: {
    fontSize: 11.5,
    lineHeight: 17,
    color: COLORS.muted,
    textAlign: 'center',
  },
  photoBrokenBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E4C3BC',
    backgroundColor: '#FBEAE6',
    padding: 12,
    alignItems: 'center',
  },
  photoBrokenText: {
    fontSize: 12,
    color: COLORS.vermilion,
  },
  photoBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  photoBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.slateRoof,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  photoBtnSecondary: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2D9C9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBtnSecondaryText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  photoRemoveBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E4C3BC',
    backgroundColor: '#FBEAE6',
  },
  photoRemoveText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  btnDisabled: {
    opacity: 0.6,
  },
  privacyHint: {
    fontSize: 11,
    color: COLORS.muted,
    lineHeight: 16,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  colHalf: {
    flex: 1,
    gap: 6,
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
    borderColor: '#E4DCCD',
    backgroundColor: '#FFFFFF',
  },
  spotPickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E6DECF',
    backgroundColor: '#FFFFFF',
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
    color: '#FFFFFF',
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
    borderWidth: 1,
    borderColor: '#E6DECF',
    borderBottomWidth: 2,
    borderBottomColor: '#DDD3C2',
    backgroundColor: '#FAF9F6',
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
  templateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  templatePill: {
    flex: 1,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#E6DECF',
    borderBottomWidth: 2,
    borderBottomColor: '#DDD3C2',
    backgroundColor: '#FAF9F6',
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
  },
  templatePillActive: {
    borderColor: COLORS.vermilion,
    borderBottomColor: COLORS.vermilionDeep,
    backgroundColor: '#FBEAE6',
  },
  templatePillTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.brick,
  },
  templatePillTitleActive: {
    color: COLORS.vermilionDeep,
  },
  templatePillSub: {
    fontSize: 10.5,
    color: COLORS.muted,
  },
  templatePillSubActive: {
    color: COLORS.vermilion,
  },
  editorFooter: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#ECE5D8',
    backgroundColor: '#FFFFFF',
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
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(36, 30, 24, 0.48)',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  confirmCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E6DECF',
    padding: 20,
    gap: 12,
    shadowColor: '#2B2118',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  confirmBody: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.muted,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  deleteConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 18,
    backgroundColor: COLORS.vermilion,
    alignItems: 'center',
    borderBottomWidth: 3,
    borderBottomColor: COLORS.vermilionDeep,
  },
});

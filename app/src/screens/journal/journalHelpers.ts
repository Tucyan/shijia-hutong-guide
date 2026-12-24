import * as hutongPreviewData from '../../data/hutongPreviewData';
import type {
  ExportTemplateId,
  HutongSpot,
  JournalEntry,
  StickerId,
} from '../../types/models';

export const VERIFIED_DISPLAY_SPOT_IDS = [
  'H01-P001',
  'H01-P002',
  'H01-P003',
  'H01-P004',
  'H01-P006',
  'H01-P007',
  'H01-P011',
  'H01-P016',
  'H01-P012',
  'H01-P013',
  'H01-P017',
  'H01-P014',
  'H01-P018',
] as const;

const VERIFIED_SPOT_ID_SET = new Set<string>(VERIFIED_DISPLAY_SPOT_IDS);

type HutongPreviewWithDisplay = typeof hutongPreviewData & {
  DISPLAY_SPOTS?: HutongSpot[];
  isDisplaySpot?: (id: string) => boolean;
};

export interface JournalPhotoMeta {
  uri: string;
  source: 'camera' | 'album';
  caption?: string;
  poiId?: string | null;
}

/**
 * 手记局部兼容扩展接口（不修改 src/types/models.ts）。
 * 持久化集成建议（供 App 组对齐 journal_entries / journal_media）：
 * - photoUri?: string | null      主配图持久化本地 URI（映射 journal_media.photo_uri）
 * - photoUris?: string[]          多图扩展预留
 * - photos?: JournalPhotoMeta[]   配图来源与说明元数据（映射 journal_media 行）
 * - createdAt?: string            创建时间戳（映射 journal_entries.created_at）
 * - updatedAt?: string            更新时间戳（映射 journal_entries.updated_at）
 */
export interface JournalEntryExtended extends JournalEntry {
  photoUri?: string | null;
  photoUris?: string[];
  photos?: JournalPhotoMeta[];
  /** 是否记录并展示日期（默认 true；为 false 时通过保留标记隐藏日期，不改 SQLite 表结构） */
  showDate?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const JOURNAL_NO_TITLE_META = '__meta:no_title__';
export const JOURNAL_HIDE_DATE_META = '__meta:hide_date__';
export const JOURNAL_UNTITLED_FALLBACK = '无题手记';
export const JOURNAL_MAX_TAG_LENGTH = 16;
export const JOURNAL_MAX_TAGS = 12;

/** 少量常用推荐标签（合并心情与代表性核验地点，不含 42/50 等非展示点） */
export const JOURNAL_QUICK_TAGS = [
  '秋日胡同',
  '松弛感漫步',
  '砖瓦光影',
  '24号博物馆',
  '59号小学',
  '11号小楼',
] as const;

export function isJournalMetaTag(tag: string): boolean {
  return tag.startsWith('__meta:');
}

export function getVisibleJournalTags(entry: Pick<JournalEntry, 'moodTags'>): string[] {
  return (entry.moodTags ?? []).filter(
    tag => typeof tag === 'string' && tag.trim().length > 0 && !isJournalMetaTag(tag),
  );
}

export function shouldShowJournalDate(entry: Pick<JournalEntry, 'moodTags'>): boolean {
  const ext = entry as Partial<JournalEntryExtended>;
  if (typeof ext.showDate === 'boolean') {
    return ext.showDate;
  }
  return !(entry.moodTags ?? []).includes(JOURNAL_HIDE_DATE_META);
}

export function getJournalDisplayTitle(
  entry: Pick<JournalEntry, 'title' | 'moodTags'>,
): string {
  if ((entry.moodTags ?? []).includes(JOURNAL_NO_TITLE_META)) {
    return '';
  }
  return entry.title.trim();
}

export function getJournalAccessibleTitle(
  entry: Pick<JournalEntry, 'title' | 'moodTags' | 'visitDate'>,
): string {
  const title = getJournalDisplayTitle(entry);
  if (title) {
    return title;
  }
  if (shouldShowJournalDate(entry) && entry.visitDate) {
    return formatDateDot(entry.visitDate);
  }
  const firstTag = getVisibleJournalTags(entry)[0];
  if (firstTag) {
    return `#${firstTag}`;
  }
  return '这篇手记';
}

function cleanSingleTag(raw: string): string {
  const cleaned = raw.replace(/^#+/, '').trim().slice(0, JOURNAL_MAX_TAG_LENGTH);
  if (!cleaned || isJournalMetaTag(cleaned)) {
    return '';
  }
  return cleaned;
}

function mergeUniqueTags(existing: string[], incoming: string[]): string[] {
  const result: string[] = [];
  const seen = new Set<string>();
  for (const raw of [...existing, ...incoming]) {
    const clean = cleanSingleTag(raw);
    if (!clean || seen.has(clean)) {
      continue;
    }
    seen.add(clean);
    result.push(clean);
    if (result.length >= JOURNAL_MAX_TAGS) {
      break;
    }
  }
  return result;
}

/**
 * 解析并提交自由输入的 `#` 标签：
 * - 兼容 `#标签名` 按空格 / 逗号 / 换行 / 回车 / 点击「+」确认
 * - 兼容连打或粘贴 `#银杏 #24号`、`#银杏#24号` 自动拆分去重
 */
export function commitJournalTagInput(
  rawInput: string,
  existingTags: string[],
  options: { flushAll?: boolean } = {},
): { tags: string[]; remainingInput: string } {
  const flushAll = options.flushAll ?? true;
  if (!rawInput) {
    return { tags: mergeUniqueTags(existingTags, []), remainingInput: '' };
  }

  const endsWithDelimiter = /[\s,，、；;\n]$/.test(rawInput);
  if (flushAll || endsWithDelimiter) {
    const tokens = rawInput.split(/[\s#,，、；;\n]+/);
    return {
      tags: mergeUniqueTags(existingTags, tokens),
      remainingInput: '',
    };
  }

  // 未显式提交时：若输入了多个 `#`（如 `#银杏#` 或 `#银杏 #24`），自动把已完成的前段切成标签胶囊，保留末尾输入中的片段
  const parts = rawInput.split(/[\s,，、；;\n]+/).filter(Boolean);
  const completed: string[] = [];
  let remaining = '';

  const hashCount = (rawInput.match(/#/g) ?? []).length;
  if (hashCount >= 2) {
    const hashParts = rawInput.split('#');
    for (let i = 0; i < hashParts.length - 1; i += 1) {
      const piece = hashParts[i];
      if (!piece) continue;
      completed.push(...piece.split(/[\s,，、；;\n]+/));
    }
    const tail = hashParts[hashParts.length - 1] ?? '';
    remaining = `#${tail}`;
  } else if (parts.length > 1) {
    completed.push(...parts.slice(0, -1));
    remaining = parts[parts.length - 1];
  } else {
    remaining = rawInput;
  }

  return {
    tags: mergeUniqueTags(existingTags, completed),
    remainingInput: remaining,
  };
}

export type JournalTemplateId = 'editorial_paper' | 'polaroid_collage';

export const JOURNAL_TEMPLATE_OPTIONS: ReadonlyArray<{
  id: JournalTemplateId;
  label: string;
  subtitle: string;
}> = [
  { id: 'editorial_paper', label: '特刊报刊', subtitle: '东城卷 · 3:4' },
  { id: 'polaroid_collage', label: '拍立得手账', subtitle: '秋日碎片 · 3:4' },
];

export const WEATHER_OPTIONS = [
  '晴',
  '晴 · 微风',
  '多云',
  '微凉',
  '小雨',
  '晚霞',
] as const;

export const JOURNAL_MAX_TITLE_LENGTH = 40;
export const JOURNAL_MAX_BODY_LENGTH = 800;
export const JOURNAL_MAX_STICKERS = 3;
export const JOURNAL_EXPORT_ASPECT_RATIO = '3:4' as const;
export const JOURNAL_EXPORT_PX = '1080×1440';

// Keep both edges on whole device pixels before Android captures the view.
export function journalPosterSize(windowWidth: number, scale: number) {
  const available = Math.min(324, windowWidth - 28);
  const unit = Math.max(1, Math.floor((available * scale) / 3));
  return { width: (3 * unit) / scale, height: (4 * unit) / scale };
}
export const JOURNAL_CARD_SEAL_DISCLAIMER = 'App 原创电子纪念章 · 非官方实体章';
export const JOURNAL_PRIVACY_TIP = '拍摄请勿对准住户正门私密空间或小学生';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 优先复用图鉴组导出的 DISPLAY_SPOTS，集成前按 verified 10 点过滤 */
export function getDisplaySpots(): HutongSpot[] {
  const mod = hutongPreviewData as HutongPreviewWithDisplay;
  if (Array.isArray(mod.DISPLAY_SPOTS) && mod.DISPLAY_SPOTS.length > 0) {
    return mod.DISPLAY_SPOTS;
  }
  return hutongPreviewData.HUTONG_SPOTS.filter(spot =>
    VERIFIED_SPOT_ID_SET.has(spot.id),
  );
}

/** 优先复用图鉴组导出的 isDisplaySpot，集成前按 verified 10 点判定 */
export function isDisplaySpotId(id: string): boolean {
  const mod = hutongPreviewData as HutongPreviewWithDisplay;
  if (typeof mod.isDisplaySpot === 'function') {
    return mod.isDisplaySpot(id);
  }
  return VERIFIED_SPOT_ID_SET.has(id);
}

export function getDisplaySpotById(id: string): HutongSpot | undefined {
  if (!isDisplaySpotId(id)) {
    return undefined;
  }
  return getDisplaySpots().find(spot => spot.id === id);
}

export function filterDisplayPoiIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const id of ids) {
    if (isDisplaySpotId(id) && !seen.has(id)) {
      seen.add(id);
      result.push(id);
    }
  }
  return result;
}

export function normalizeTemplateId(id: ExportTemplateId): JournalTemplateId {
  return id === 'polaroid_collage' ? 'polaroid_collage' : 'editorial_paper';
}

export function getTodayDateString(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateDot(isoDate: string): string {
  return ISO_DATE_RE.test(isoDate) ? isoDate.replace(/-/g, '.') : isoDate;
}

export function getEntryPhotos(entry: JournalEntry): JournalPhotoMeta[] {
  const ext = entry as JournalEntryExtended;
  if (Array.isArray(ext.photos) && ext.photos.length > 0) {
    return ext.photos.filter(p => typeof p?.uri === 'string' && p.uri.trim());
  }
  if (Array.isArray(ext.photoUris) && ext.photoUris.length > 0) {
    return ext.photoUris
      .filter(uri => typeof uri === 'string' && uri.trim())
      .map(uri => ({ uri, source: 'album' as const }));
  }
  if (typeof ext.photoUri === 'string' && ext.photoUri.trim()) {
    return [{ uri: ext.photoUri.trim(), source: 'album' }];
  }
  return [];
}

export function getEntryPrimaryPhotoUri(entry: JournalEntry): string | null {
  const photos = getEntryPhotos(entry);
  return photos[0]?.uri ?? null;
}

export function withEntryPhoto(
  draft: JournalEntryExtended,
  uri: string | null,
  source: 'camera' | 'album' = 'album',
): JournalEntryExtended {
  const trimmed = uri?.trim() ?? '';
  if (!trimmed) {
    return {
      ...draft,
      photoUri: null,
      photoUris: [],
      photos: [],
    };
  }
  return {
    ...draft,
    photoUri: trimmed,
    photoUris: [trimmed],
    photos: [{ uri: trimmed, source }],
  };
}

export function createEmptyJournalDraft(
  stampedIds: string[],
  now: Date = new Date(),
): JournalEntryExtended {
  const today = getTodayDateString(now);
  const stamp = now.toISOString();
  void stampedIds;
  return {
    id: `entry-${now.getTime()}`,
    title: '',
    body: '',
    routeId: null,
    poiIds: [],
    moodTags: [],
    weatherTag: '',
    visitDate: today,
    showDate: true,
    templateId: 'editorial_paper',
    aspectRatio: JOURNAL_EXPORT_ASPECT_RATIO,
    stickers: [],
    photoUri: null,
    photoUris: [],
    photos: [],
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export function normalizeEntryForEdit(
  entry: JournalEntry,
): JournalEntryExtended {
  const ext = entry as JournalEntryExtended;
  const photos = getEntryPhotos(entry);
  const primaryUri = photos[0]?.uri ?? null;
  return {
    ...entry,
    title: getJournalDisplayTitle(entry),
    poiIds: filterDisplayPoiIds(entry.poiIds),
    moodTags: getVisibleJournalTags(entry),
    showDate: shouldShowJournalDate(entry),
    stickers: [...entry.stickers].slice(0, JOURNAL_MAX_STICKERS),
    templateId: normalizeTemplateId(entry.templateId),
    aspectRatio: JOURNAL_EXPORT_ASPECT_RATIO,
    photoUri: primaryUri,
    photoUris: photos.map(p => p.uri),
    photos: photos.map(p => ({ ...p })),
    createdAt: ext.createdAt,
    updatedAt: ext.updatedAt,
  };
}

export function toggleStickerSelection(
  current: StickerId[],
  id: StickerId,
  max: number = JOURNAL_MAX_STICKERS,
): StickerId[] {
  if (current.includes(id)) {
    return current.filter(item => item !== id);
  }
  if (current.length >= max) {
    return [...current.slice(current.length - max + 1), id];
  }
  return [...current, id];
}

export interface DraftValidationResult {
  ok: boolean;
  error?: string;
  entry?: JournalEntryExtended;
}

export function validateJournalDraft(
  draft: JournalEntryExtended,
  now: Date = new Date(),
): DraftValidationResult {
  const cleanTitle = draft.title.trim();
  if (cleanTitle.length > JOURNAL_MAX_TITLE_LENGTH) {
    return {
      ok: false,
      error: `标题请控制在 ${JOURNAL_MAX_TITLE_LENGTH} 字以内`,
    };
  }
  const cleanBody = draft.body.trim();
  if (cleanBody.length > JOURNAL_MAX_BODY_LENGTH) {
    return {
      ok: false,
      error: `正文请控制在 ${JOURNAL_MAX_BODY_LENGTH} 字以内`,
    };
  }

  const showDate = shouldShowJournalDate(draft);
  const rawDate = draft.visitDate.trim();
  if (showDate && !ISO_DATE_RE.test(rawDate)) {
    return { ok: false, error: '日期格式请使用 YYYY-MM-DD' };
  }
  const storedDate = ISO_DATE_RE.test(rawDate)
    ? rawDate
    : getTodayDateString(now);

  const visibleTags = mergeUniqueTags([], getVisibleJournalTags(draft));
  const persistedMoodTags = [...visibleTags];
  if (!cleanTitle) {
    persistedMoodTags.push(JOURNAL_NO_TITLE_META);
  }
  if (!showDate) {
    persistedMoodTags.push(JOURNAL_HIDE_DATE_META);
  }

  const stamp = now.toISOString();
  const photos = getEntryPhotos(draft);
  const primaryUri = photos[0]?.uri ?? null;

  return {
    ok: true,
    entry: {
      ...draft,
      title: cleanTitle || JOURNAL_UNTITLED_FALLBACK,
      body: cleanBody,
      poiIds: filterDisplayPoiIds(draft.poiIds),
      moodTags: persistedMoodTags,
      weatherTag: draft.weatherTag.trim(),
      visitDate: storedDate,
      showDate,
      templateId: normalizeTemplateId(draft.templateId),
      aspectRatio: JOURNAL_EXPORT_ASPECT_RATIO,
      stickers: [...draft.stickers].slice(0, JOURNAL_MAX_STICKERS),
      photoUri: primaryUri,
      photoUris: photos.map(p => p.uri),
      photos,
      isSample: false,
      createdAt: draft.createdAt ?? stamp,
      updatedAt: stamp,
    },
  };
}

export function buildJournalShareCopy(entry: JournalEntry): string {
  const displayTitle = getJournalDisplayTitle(entry);
  const cleanBody = entry.body.trim();
  const showDate = shouldShowJournalDate(entry);
  const stopNames = filterDisplayPoiIds(entry.poiIds)
    .map(id => getDisplaySpotById(id))
    .filter((spot): spot is HutongSpot => Boolean(spot))
    .map(spot =>
      spot.shortLabel.startsWith(spot.houseNumber)
        ? spot.shortLabel
        : `${spot.houseNumber}${spot.shortLabel}`,
    )
    .join(' · ');
  const tags = getVisibleJournalTags(entry)
    .map(tag => `#${tag}`)
    .join(' ');
  const dateLineParts = [
    showDate && entry.visitDate ? `日期：${entry.visitDate}` : '',
    entry.weatherTag?.trim() ?? '',
  ].filter(Boolean);
  const parts = [
    displayTitle ? `【${displayTitle}】` : '',
    cleanBody,
    stopNames ? `经过院落：${stopNames}` : '',
    dateLineParts.join('  '),
    `#史家胡同 #北京Citywalk ${tags}`.trim(),
  ].filter(Boolean);
  return parts.join('\n\n');
}

export function filterJournalEntries(
  entries: JournalEntry[],
  query: string,
): JournalEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return entries;
  }
  return entries.filter(entry => {
    const spotText = filterDisplayPoiIds(entry.poiIds)
      .map(id => getDisplaySpotById(id))
      .filter((spot): spot is HutongSpot => Boolean(spot))
      .map(spot => `${spot.houseNumber} ${spot.shortLabel} ${spot.name}`)
      .join(' ');
    const haystack = [
      getJournalDisplayTitle(entry),
      entry.body,
      shouldShowJournalDate(entry) ? entry.visitDate : '',
      entry.weatherTag,
      ...getVisibleJournalTags(entry),
      spotText,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

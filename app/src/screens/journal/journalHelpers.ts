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
  'H01-P012',
  'H01-P013',
  'H01-P014',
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
  createdAt?: string;
  updatedAt?: string;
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

export function getRouteDisplayStops(
  routeId: 'R01' | 'R02' | null,
): HutongSpot[] {
  if (!routeId) {
    return [];
  }
  const route = hutongPreviewData.HUTONG_ROUTES.find(r => r.id === routeId);
  if (!route) {
    return [];
  }
  return filterDisplayPoiIds(route.stopIds)
    .map(id => getDisplaySpotById(id))
    .filter((spot): spot is HutongSpot => Boolean(spot));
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
  const initialPois = filterDisplayPoiIds(stampedIds).slice(0, 3);
  return {
    id: `entry-${now.getTime()}`,
    title: '',
    body: '',
    routeId: 'R02',
    poiIds: initialPois,
    moodTags: ['秋日胡同'],
    weatherTag: '晴 · 微风',
    visitDate: today,
    templateId: 'editorial_paper',
    aspectRatio: JOURNAL_EXPORT_ASPECT_RATIO,
    stickers: ['ginkgo', 'seal'],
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
    poiIds: filterDisplayPoiIds(entry.poiIds),
    moodTags: [...entry.moodTags],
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
  if (!cleanTitle) {
    return { ok: false, error: '请先填写手记标题' };
  }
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
  const cleanDate = draft.visitDate.trim();
  if (!ISO_DATE_RE.test(cleanDate)) {
    return { ok: false, error: '日期格式请使用 YYYY-MM-DD' };
  }

  const stamp = now.toISOString();
  const photos = getEntryPhotos(draft);
  const primaryUri = photos[0]?.uri ?? null;

  return {
    ok: true,
    entry: {
      ...draft,
      title: cleanTitle,
      body: cleanBody || '在史家胡同慢慢走过一程。',
      poiIds: filterDisplayPoiIds(draft.poiIds),
      moodTags: [...draft.moodTags],
      weatherTag: draft.weatherTag.trim() || '晴',
      visitDate: cleanDate,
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
  const stopNames = filterDisplayPoiIds(entry.poiIds)
    .map(id => getDisplaySpotById(id))
    .filter((spot): spot is HutongSpot => Boolean(spot))
    .map(spot => `${spot.houseNumber}${spot.shortLabel}`)
    .join(' · ');
  const routeTitle = entry.routeId
    ? hutongPreviewData.HUTONG_ROUTES.find(r => r.id === entry.routeId)?.title
    : '';
  const tags = entry.moodTags.map(tag => `#${tag}`).join(' ');
  const parts = [
    `【${entry.title.trim()}】`,
    entry.body.trim(),
    routeTitle ? `漫游路线：${routeTitle}` : '',
    stopNames ? `经过院落：${stopNames}` : '',
    `日期：${entry.visitDate}${entry.weatherTag ? `  ${entry.weatherTag}` : ''}`,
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
      entry.title,
      entry.body,
      entry.visitDate,
      entry.weatherTag,
      ...entry.moodTags,
      spotText,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

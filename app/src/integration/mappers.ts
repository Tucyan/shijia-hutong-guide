import {
  DISPLAY_SPOT_IDS,
  DISPLAY_SPOTS,
  HUTONG_ROUTES,
  HUTONG_SPOTS,
  isDisplaySpot,
} from '../data/hutongPreviewData';
import type {
  JournalRecord,
  PoiRecord,
  RouteRecord,
  SaveJournalInput,
} from '../db/types';
import { isVerifiedDisplayPoiId } from '../db/types';
import { isPhotoMediaUri } from '../db/sqlHelpers';
import type {
  AspectRatioId,
  ExportTemplateId,
  HutongRoute,
  HutongSpot,
  JournalEntry,
  JournalPhotoMeta,
  RouteId,
  StampColor,
  StampSource,
  StickerId,
} from '../types/models';

const DISPLAY_STREET_ORDER = new Map<string, number>(
  DISPLAY_SPOT_IDS.map((id, idx) => [id, idx + 1]),
);

const STAMP_COLOR_BY_ID: Record<string, StampColor> = {
  'stamp-p001': 'indigo',
  'stamp-p002': 'vermilion',
  'stamp-p003': 'pine',
  'stamp-p004': 'vermilion',
  'stamp-p006': 'indigo',
  'stamp-p007': 'pine',
  'stamp-p011': 'vermilion',
  'stamp-p012': 'vermilion',
  'stamp-p013': 'pine',
  'stamp-p014': 'indigo',
};

const VALID_MOTIFS: ReadonlySet<HutongSpot['motif']> = new Set([
  'school',
  'mansion',
  'garden',
  'redgate',
  'residence',
  'arch',
  'wall',
  'church',
  'museum',
  'craft',
  'theater',
  'villa',
]);

const ROUTE_BADGE_LABELS: Record<'R01' | 'R02', string> = {
  R01: '宅院章',
  R02: '京声章',
};

const referenceSpotMap = new Map<string, HutongSpot>(
  HUTONG_SPOTS.map(spot => [spot.id, spot]),
);

const previewRouteMap = new Map<string, HutongRoute>(
  HUTONG_ROUTES.map(route => [route.id, route]),
);

/**
 * 统一判断点位是否属于调研表 fact_status = 'verified' 的 10 处唯一图鉴及交互集合
 * （优先复用图鉴组导出的 isDisplaySpot，并叠加数据层白名单校验）
 */
export function isDisplaySpotId(id: string): boolean {
  if (!id) {
    return false;
  }
  const byPreview =
    typeof isDisplaySpot === 'function'
      ? isDisplaySpot(id)
      : isVerifiedDisplayPoiId(id);
  return byPreview && isVerifiedDisplayPoiId(id);
}

/** 过滤并去重，严格保留 verified 10 点 ID */
export function filterDisplaySpotIds(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (isDisplaySpotId(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/** 获取地图参照用 15 条全量点位映射表 */
export function getReferenceSpotById(id: string): HutongSpot | undefined {
  return referenceSpotMap.get(id);
}

/** 取得预览层兜底的 verified 10 点列表 */
export function getPreviewDisplaySpots(): HutongSpot[] {
  return DISPLAY_SPOTS.filter(spot => isDisplaySpotId(spot.id));
}

function splitStoryPages(story: string, fallbackPages?: string[]): string[] {
  const cleaned = story.trim();
  if (!cleaned) {
    return fallbackPages && fallbackPages.length > 0 ? [...fallbackPages] : [];
  }
  if (fallbackPages && fallbackPages.length > 1) {
    return [...fallbackPages];
  }
  const paragraphs = cleaned
    .split(/\n+/)
    .map(p => p.trim())
    .filter(Boolean);
  if (paragraphs.length > 1) {
    return paragraphs;
  }
  // 单段长文按句号粗略分页（仅当超过 78 字时拆分，避免阅读拥挤）
  if (cleaned.length > 78) {
    const sentences = cleaned.match(/[^。！？]+[。！？]?/g) ?? [cleaned];
    if (sentences.length >= 2) {
      const mid = Math.ceil(sentences.length / 2);
      const p1 = sentences.slice(0, mid).join('').trim();
      const p2 = sentences.slice(mid).join('').trim();
      if (p1 && p2) {
        return [p1, p2];
      }
    }
  }
  return [cleaned];
}

function resolveMotif(
  fallbackSvgId: string,
  template?: HutongSpot,
): HutongSpot['motif'] {
  if (template) {
    return template.motif;
  }
  if (VALID_MOTIFS.has(fallbackSvgId as HutongSpot['motif'])) {
    return fallbackSvgId as HutongSpot['motif'];
  }
  return 'residence';
}

function resolveShortLabel(poi: PoiRecord, template?: HutongSpot): string {
  if (template?.shortLabel) {
    return template.shortLabel;
  }
  const stripped = poi.name.replace(/^史家胡同\s*/, '').trim();
  return stripped.length > 6 ? poi.houseNumber : stripped || poi.houseNumber;
}

/**
 * 将 SQLite PoiRecord 映射为 UI 通用的 HutongSpot：
 * - 文本与核验元数据以 SQLite 为权威源
 * - 视觉示意属性（motif / stampColor / shortLabel）沿用 H01 15 条参照表
 * - 坐标严禁伪造：仅当 coordStatus 为 osm_node / osm_centroid 时才带出 mapNode；range_pending 强制 undefined
 * - 严格禁止无真实音频路径时置 hasAudio = true
 */
export function mapPoiRecordToHutongSpot(poi: PoiRecord): HutongSpot {
  const template = referenceSpotMap.get(poi.id);
  const stampColor: StampColor =
    template?.stampColor ?? STAMP_COLOR_BY_ID[poi.stampDesignId] ?? 'vermilion';
  const hasRealAudio = Boolean(
    poi.audioPath &&
      poi.audioPath.trim().length > 0 &&
      poi.audioKind === 'recorded_audio',
  );
  const storyPages = splitStoryPages(poi.story, template?.storyPages);
  const visitTip = poi.openingNote.trim() || template?.visitTip || undefined;
  const hasOsmCoords =
    poi.coordStatus === 'osm_node' || poi.coordStatus === 'osm_centroid';
  const verifiedDisplay = poi.factStatus === 'verified' && isDisplaySpotId(poi.id);

  return {
    id: poi.id,
    houseNumber: poi.houseNumber,
    shortLabel: resolveShortLabel(poi, template),
    name: poi.name,
    tagline: template?.tagline ?? poi.summary,
    storyPages: storyPages.length > 0 ? storyPages : [poi.summary],
    audioScript: poi.audioScript ?? template?.audioScript ?? '',
    hasAudio: hasRealAudio,
    audioPath: hasRealAudio ? poi.audioPath : null,
    stampColor,
    stampWord: poi.stampTagline ?? template?.stampWord ?? '史家',
    motif: resolveMotif(poi.fallbackSvgId, template),
    mapNode: hasOsmCoords ? template?.mapNode : undefined,
    visitTip,
    category: poi.category,
    aliasNames: poi.aliases,
    factStatus: poi.factStatus,
    coordStatus: poi.coordStatus,
    hasOsmCoords,
    streetOrder: verifiedDisplay ? DISPLAY_STREET_ORDER.get(poi.id) : undefined,
    protectionTier: poi.protectionTier,
    architecture: poi.architecture,
    openingNote: poi.openingNote,
    correctionNote: poi.correctionNote,
    sourceIds: poi.sourceIds,
    soundTag: poi.soundTag,
    stampTagline: poi.stampTagline,
    isDisplaySpot: verifiedDisplay,
  };
}

/**
 * 将 SQLite RouteRecord 映射为 UI 通用的 HutongRoute，仅保留 verified 十点站点
 * @deprecated 当前已暂停推荐路线，对外不再注入旧路线；仅保留函数签名兼容历史测试
 */
export function mapRouteRecordToHutongRoute(route: RouteRecord): HutongRoute | null {
  if (route.id !== 'R01' && route.id !== 'R02') {
    return null;
  }
  const preview = previewRouteMap.get(route.id);
  const stopIds = filterDisplaySpotIds(route.stops.map(s => s.poiId));
  const stopTips: Record<string, string> = {};
  for (const stop of route.stops) {
    if (isDisplaySpotId(stop.poiId) && stop.tip && stop.tip.trim()) {
      stopTips[stop.poiId] = stop.tip.trim();
    }
  }
  return {
    id: route.id,
    title: preview?.title ?? route.title,
    subtitle: preview?.subtitle ?? route.theme,
    badgeLabel: preview?.badgeLabel ?? ROUTE_BADGE_LABELS[route.id],
    stopIds,
    alongTip: route.highlightNote || preview?.alongTip,
    distanceM: route.distanceM,
    estimatedWalkMin: route.estimatedWalkMin,
    estimatedVisitMin: route.estimatedVisitMin,
    stopTips,
  };
}

/**
 * 将 SQLite JournalRecord 映射为 UI 通用 JournalEntry
 */
export function mapJournalRecordToEntry(record: JournalRecord): JournalEntry {
  const realPhotos: JournalPhotoMeta[] = record.media
    .filter(item => item.isPhoto && isPhotoMediaUri(item.photoUri))
    .map(item => ({
      uri: item.photoUri,
      caption: item.caption || undefined,
      poiId: item.poiId && isDisplaySpotId(item.poiId) ? item.poiId : null,
    }));
  const photoUris = realPhotos.map(p => p.uri);
  const routeId: 'R01' | 'R02' | null =
    record.routeId === 'R01' || record.routeId === 'R02' ? record.routeId : null;

  return {
    id: record.id,
    title: record.title,
    body: record.body,
    routeId,
    poiIds: filterDisplaySpotIds(record.poiIds),
    moodTags: [...record.moodTags],
    weatherTag: record.weatherTag ?? '晴',
    visitDate: record.visitDate,
    templateId: normalizeExportTemplateId(record.templateId),
    aspectRatio: normalizeAspectRatioId(record.aspectRatio),
    stickers: [...record.stickers] as StickerId[],
    isSample: false,
    photoUri: photoUris[0] ?? null,
    photoUris,
    photos: realPhotos,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function normalizeExportTemplateId(id: string): ExportTemplateId {
  if (
    id === 'editorial_paper' ||
    id === 'polaroid_collage' ||
    id === 'minimal_cinema'
  ) {
    return id;
  }
  return 'editorial_paper';
}

function normalizeAspectRatioId(id: string): AspectRatioId {
  if (id === '3:4' || id === '1:1' || id === '9:16') {
    return id;
  }
  return '3:4';
}

export interface MapSaveJournalOptions {
  /** 是否保留入参自带的历史 routeId（默认 false：禁止为新手记注入旧路线） */
  preserveInputRouteId?: boolean;
  /** 更新历史记录时透传数据库原有的 route_id，避免擦除历史 */
  existingRouteId?: string | null;
}

/**
 * 将 UI JournalEntry 转换为 SQLite SaveJournalInput：
 * - 严格过滤非 verified 10 点 poiIds
 * - 过滤伪造或空白 photoUri
 * - 默认不注入旧路线 routeId（新建一律写 NULL）；编辑已有历史手记时可透传 existingRouteId 保留历史
 */
export function mapEntryToSaveJournalInput(
  entry: JournalEntry,
  options: MapSaveJournalOptions = {},
): SaveJournalInput {
  const cleanTitle = entry.title.trim();
  if (!cleanTitle) {
    throw new Error('手记标题不能为空');
  }
  const cleanPoiIds = filterDisplaySpotIds(entry.poiIds);

  const photos: Array<{
    poiId?: string | null;
    photoUri: string;
    caption?: string;
  }> = [];
  const seenUris = new Set<string>();

  const pushPhoto = (
    uri: string | null | undefined,
    poiId?: string | null,
    caption?: string,
  ) => {
    const trimmed = typeof uri === 'string' ? uri.trim() : '';
    if (!trimmed || !isPhotoMediaUri(trimmed) || seenUris.has(trimmed)) {
      return;
    }
    seenUris.add(trimmed);
    const validPoiId = poiId && isDisplaySpotId(poiId) ? poiId : null;
    photos.push({
      poiId: validPoiId,
      photoUri: trimmed,
      caption: caption ?? '',
    });
  };

  if (Array.isArray(entry.photos) && entry.photos.length > 0) {
    for (const p of entry.photos) {
      pushPhoto(p?.uri, p?.poiId, p?.caption);
    }
  } else if (Array.isArray(entry.photoUris) && entry.photoUris.length > 0) {
    for (const uri of entry.photoUris) {
      pushPhoto(uri, cleanPoiIds[0] ?? null);
    }
  } else if (entry.photoUri) {
    pushPhoto(entry.photoUri, cleanPoiIds[0] ?? null);
  }

  let resolvedRouteId: RouteId | null = null;
  if (options.existingRouteId === 'R01' || options.existingRouteId === 'R02') {
    resolvedRouteId = options.existingRouteId;
  } else if (
    options.preserveInputRouteId &&
    (entry.routeId === 'R01' || entry.routeId === 'R02')
  ) {
    resolvedRouteId = entry.routeId;
  }

  return {
    id: entry.id,
    title: cleanTitle,
    body: entry.body,
    routeId: resolvedRouteId,
    moodTags: [...entry.moodTags],
    weatherTag: entry.weatherTag?.trim() ? entry.weatherTag.trim() : null,
    templateId: normalizeExportTemplateId(entry.templateId),
    aspectRatio: normalizeAspectRatioId(entry.aspectRatio),
    visitDate: entry.visitDate.trim(),
    poiIds: cleanPoiIds,
    photos,
    stickers: [...entry.stickers],
  };
}

export function resolveStampSourceLabel(source: StampSource): string {
  switch (source) {
    case 'camera':
      return '拍照打卡';
    case 'album':
      return '相册选图';
    case 'skip':
    default:
      return '无图打卡';
  }
}

export function formatSpotLabel(spot: Pick<HutongSpot, 'houseNumber' | 'shortLabel' | 'name'>): string {
  return `${spot.houseNumber} · ${spot.shortLabel || spot.name}`;
}

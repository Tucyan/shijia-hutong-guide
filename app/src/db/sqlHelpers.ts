import type {
  AccessStatus,
  AccessType,
  AudioKind,
  CoordStatus,
  FactStatus,
  GeoSource,
  HutongBounds,
  HutongOverviewRecord,
  HutongTransitItem,
  ImageKind,
  JournalMediaItem,
  PoiRecord,
  RouteRecord,
  SqlRow,
  StampRecord,
  UserMarkRecord,
} from './types';
import { isVerifiedDisplayPoiId } from './types';
import type { StampColor } from '../types/models';

export const POI_REF_URI_PREFIX = 'poi-ref://';

export function isPhotoMediaUri(uri: string): boolean {
  return Boolean(uri) && !uri.startsWith(POI_REF_URI_PREFIX);
}

export function makePoiRefUri(poiId: string): string {
  return `${POI_REF_URI_PREFIX}${poiId}`;
}

export function parsePoiRefUri(uri: string): string | null {
  if (!uri.startsWith(POI_REF_URI_PREFIX)) {
    return null;
  }
  const id = uri.slice(POI_REF_URI_PREFIX.length).trim();
  return id || null;
}

/**
 * 转义 SQL LIKE 通配符，防止用户输入 % / _ / \ 引发误匹配
 */
export function escapeLikePattern(query: string): string {
  const escaped = query
    .trim()
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');
  return `%${escaped}%`;
}

/**
 * 安全拆分 SQL 脚本为单条可执行语句：
 * 正确处理单引号字符串（含 '' 转义）、行注释 `--` 与块注释。
 */
export function splitSqlStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  let inSingleQuote = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    const next = i + 1 < sql.length ? sql[i + 1] : '';

    if (inLineComment) {
      if (ch === '\n') {
        inLineComment = false;
        current += ch;
      }
      continue;
    }

    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }

    if (inSingleQuote) {
      current += ch;
      if (ch === "'" && next === "'") {
        current += next;
        i += 1;
      } else if (ch === "'") {
        inSingleQuote = false;
      }
      continue;
    }

    if (ch === '-' && next === '-') {
      inLineComment = true;
      i += 1;
      continue;
    }

    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }

    if (ch === "'") {
      inSingleQuote = true;
      current += ch;
      continue;
    }

    if (ch === ';') {
      const trimmed = current.trim();
      if (trimmed) {
        statements.push(trimmed);
      }
      current = '';
      continue;
    }

    current += ch;
  }

  const tail = current.trim();
  if (tail) {
    statements.push(tail);
  }
  return statements;
}

export function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function nowIsoTimestamp(): string {
  return new Date().toISOString();
}

export function todayDateString(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function asNullableStr(v: unknown): string | null {
  return typeof v === 'string' ? v : null;
}

function asNum(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function asNullableNum(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

export function mapHutongRow(row: SqlRow): HutongOverviewRecord {
  return {
    id: asStr(row.id),
    name: asStr(row.name),
    englishName: asStr(row.english_name),
    district: asStr(row.district),
    subdistrict: asStr(row.subdistrict),
    lengthOfficialM: asNum(row.length_official_m),
    lengthOsmM: asNum(row.length_osm_m),
    numberingRule: asStr(row.numbering_rule),
    originNote: asStr(row.origin_note),
    bounds: safeParseJson<HutongBounds>(row.bounds_json, {
      westEnd: { lat: 0, lng: 0, street: '' },
      eastEnd: { lat: 0, lng: 0, street: '' },
    }),
    transit: safeParseJson<HutongTransitItem[]>(row.transit_json, []),
    etiquette: safeParseJson<string[]>(row.etiquette_json, []),
    soundThemes: safeParseJson<string[]>(row.sound_themes_json, []),
    lastVerifiedDate: asStr(row.last_verified_date),
  };
}

export function mapPoiRow(row: SqlRow): PoiRecord {
  const id = asStr(row.id);
  const factStatus = asStr(row.fact_status, 'partial') as FactStatus;
  return {
    id,
    hutongId: asStr(row.hutong_id),
    name: asStr(row.name),
    aliases: safeParseJson<string[]>(row.aliases_json, []),
    houseNumber: asStr(row.house_number),
    oldHouseNumber: asNullableStr(row.old_house_number),
    side: asStr(row.side, 'north') === 'south' ? 'south' : 'north',
    category: asStr(row.category),
    lat: asNullableNum(row.lat),
    lng: asNullableNum(row.lng),
    xFromWestM: asNullableNum(row.x_from_west_m),
    yFromWestM: asNullableNum(row.y_from_west_m),
    coordStatus: asStr(row.coord_status, 'range_pending') as CoordStatus,
    protectionTier: asNullableStr(row.protection_tier),
    accessType: asStr(row.access_type, 'exterior_only') as AccessType,
    accessStatus: asStr(row.access_status, 'unknown') as AccessStatus,
    openingNote: asStr(row.opening_note),
    summary: asStr(row.summary),
    story: asStr(row.story),
    architecture: asNullableStr(row.architecture),
    soundTag: asNullableStr(row.sound_tag),
    correctionNote: asNullableStr(row.correction_note),
    factStatus,
    sourceIds: safeParseJson<string[]>(row.source_ids_json, []),
    imagePath: asNullableStr(row.image_path),
    imageKind: asStr(row.image_kind, 'schematic_svg') as ImageKind,
    fallbackSvgId: asStr(row.fallback_svg_id),
    imageCredit: asNullableStr(row.image_credit),
    licenseStatus: asStr(row.license_status),
    audioScript: asNullableStr(row.audio_script),
    audioPath: asNullableStr(row.audio_path),
    audioKind: asStr(row.audio_kind, 'recorded_audio') as AudioKind,
    audioCredit: asNullableStr(row.audio_credit),
    audioDurationSec: asNullableNum(row.audio_duration_sec),
    voxelAssetId: asNullableStr(row.voxel_asset_id),
    stampDesignId: asStr(row.stamp_design_id),
    stampTagline: asNullableStr(row.stamp_tagline),
    lastVerifiedDate: asStr(row.last_verified_date),
    isDisplaySpot: factStatus === 'verified' && isVerifiedDisplayPoiId(id),
  };
}

export function normalizePhotoUriList(input: unknown): string[] {
  if (!Array.isArray(input)) {
    return [];
  }
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') {
      continue;
    }
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

export function mapUserMarkRow(row: SqlRow): UserMarkRecord {
  const parsedPhotos = safeParseJson<unknown>(row.photo_uris_json, []);
  return {
    poiId: asStr(row.poi_id),
    isFavorite: asNum(row.is_favorite) === 1,
    isVisited: asNum(row.is_visited) === 1,
    note: asStr(row.note),
    photoUris: normalizePhotoUriList(parsedPhotos),
    updatedAt: asStr(row.updated_at),
  };
}

export function mapStampRow(row: SqlRow): StampRecord {
  return {
    id: asStr(row.id),
    poiId: asStr(row.poi_id),
    photoUri: asNullableStr(row.photo_uri),
    caption: asStr(row.caption),
    stampColor: asStr(row.stamp_color, 'vermilion') as StampColor,
    stampedAt: asStr(row.stamped_at),
    lat: asNullableNum(row.lat),
    lng: asNullableNum(row.lng),
    geoSource: asStr(row.geo_source, 'none') as GeoSource,
  };
}

export function mapJournalMediaRow(row: SqlRow): JournalMediaItem {
  const photoUri = asStr(row.photo_uri);
  return {
    id: asStr(row.id),
    entryId: asStr(row.entry_id),
    poiId: asNullableStr(row.poi_id),
    photoUri,
    caption: asStr(row.caption),
    sortOrder: asNum(row.sort_order),
    isPhoto: isPhotoMediaUri(photoUri),
  };
}

export function mapRouteRow(row: SqlRow): Omit<RouteRecord, 'stops'> {
  return {
    id: asStr(row.id),
    hutongId: asStr(row.hutong_id),
    title: asStr(row.title),
    theme: asStr(row.theme),
    distanceM: asNullableNum(row.distance_m),
    estimatedWalkMin: asNullableNum(row.estimated_walk_min),
    estimatedVisitMin: asNullableNum(row.estimated_visit_min),
    highlightNote: asStr(row.highlight_note),
    routeBadgeStampId: asNullableStr(row.route_badge_stamp_id),
  };
}

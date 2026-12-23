import type {
  AspectRatioId,
  ExportTemplateId,
  StampColor,
  StickerId,
} from '../types/models';

export type FactStatus = 'verified' | 'partial' | 'conflict';
export type AccessStatus = 'verified' | 'partial' | 'conflict' | 'unknown';
export type AccessType =
  | 'open_free'
  | 'open_commercial'
  | 'exterior_only'
  | 'conflict_pending';
export type CoordStatus = 'osm_node' | 'osm_centroid' | 'range_pending';
export type AudioKind = 'tts_script' | 'recorded_audio' | 'soundscape_clip' | 'none';
export type ImageKind = 'photo' | 'schematic_svg';
export type GeoSource = 'none' | 'device_gps' | 'manual_poi';

/**
 * 调研表已核验并对外展示的 13 处点位（唯一图鉴及交互数据集合，按体素模型西→东街序）
 * 无实测坐标点位仍保持 range_pending，不伪造经纬度
 */
export const VERIFIED_DISPLAY_POI_IDS = [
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

const VERIFIED_SET = new Set<string>(VERIFIED_DISPLAY_POI_IDS);

export function isVerifiedDisplayPoiId(id: string): boolean {
  return VERIFIED_SET.has(id);
}

export interface HutongTransitItem {
  station: string;
  distanceToWestM?: number;
  distanceToMuseumM?: number;
  note?: string;
}

export interface HutongBounds {
  westEnd: { lat: number; lng: number; street: string };
  eastEnd: { lat: number; lng: number; street: string };
  approxWidthM?: number;
}

export interface HutongOverviewRecord {
  id: string;
  name: string;
  englishName: string;
  district: string;
  subdistrict: string;
  lengthOfficialM: number;
  lengthOsmM: number;
  numberingRule: string;
  originNote: string;
  bounds: HutongBounds;
  transit: HutongTransitItem[];
  etiquette: string[];
  soundThemes: string[];
  lastVerifiedDate: string;
}

export interface PoiRecord {
  id: string;
  hutongId: string;
  name: string;
  aliases: string[];
  houseNumber: string;
  oldHouseNumber: string | null;
  side: 'north' | 'south';
  category: string;
  lat: number | null;
  lng: number | null;
  xFromWestM: number | null;
  yFromWestM: number | null;
  coordStatus: CoordStatus;
  protectionTier: string | null;
  accessType: AccessType;
  accessStatus: AccessStatus;
  openingNote: string;
  summary: string;
  story: string;
  architecture: string | null;
  soundTag: string | null;
  correctionNote: string | null;
  factStatus: FactStatus;
  sourceIds: string[];
  imagePath: string | null;
  imageKind: ImageKind;
  fallbackSvgId: string;
  imageCredit: string | null;
  licenseStatus: string;
  audioScript: string | null;
  audioPath: string | null;
  audioKind: AudioKind;
  audioCredit: string | null;
  audioDurationSec: number | null;
  voxelAssetId: string | null;
  stampDesignId: string;
  stampTagline: string | null;
  lastVerifiedDate: string;
  isDisplaySpot: boolean;
}

export interface UserMarkRecord {
  poiId: string;
  isFavorite: boolean;
  isVisited: boolean;
  note: string;
  /** 图鉴多照片相册（按用户排序，首张为封面；独立持久化，删除后不复活） */
  photoUris: string[];
  updatedAt: string;
}

export interface StampRecord {
  id: string;
  poiId: string;
  photoUri: string | null;
  caption: string;
  stampColor: StampColor;
  stampedAt: string;
  lat: number | null;
  lng: number | null;
  geoSource: GeoSource;
}

export interface RouteStopRecord {
  routeId: string;
  stopOrder: number;
  poiId: string;
  tip: string | null;
  poiName?: string;
  houseNumber?: string;
  factStatus?: FactStatus;
}

export interface RouteRecord {
  id: string;
  hutongId: string;
  title: string;
  theme: string;
  distanceM: number | null;
  estimatedWalkMin: number | null;
  estimatedVisitMin: number | null;
  highlightNote: string;
  routeBadgeStampId: string | null;
  stops: RouteStopRecord[];
}

export interface JournalMediaItem {
  id: string;
  entryId: string;
  poiId: string | null;
  photoUri: string;
  caption: string;
  sortOrder: number;
  isPhoto: boolean;
}

export interface JournalRecord {
  id: string;
  title: string;
  body: string;
  routeId: string | null;
  moodTags: string[];
  weatherTag: string | null;
  templateId: ExportTemplateId;
  aspectRatio: AspectRatioId;
  visitDate: string;
  createdAt: string;
  updatedAt: string;
  poiIds: string[];
  media: JournalMediaItem[];
  stickers: StickerId[];
}

export interface PoiQueryFilter {
  q?: string;
  category?: string;
  accessType?: AccessType;
  side?: 'north' | 'south';
  coordStatus?: CoordStatus;
  factStatus?: FactStatus;
  favoriteOnly?: boolean;
  visitedOnly?: boolean;
  /** 默认 false：仅返回 verified 10 个图鉴/交互点位；传 true 可查全量 15 条供地图参照 */
  includeUnverified?: boolean;
}

export interface PoiDetailResult {
  poi: PoiRecord;
  mark: UserMarkRecord | null;
  stamps: StampRecord[];
  routes: Array<{
    routeId: string;
    title: string;
    stopOrder: number;
    tip: string | null;
    prevPoiId: string | null;
    nextPoiId: string | null;
  }>;
}

export interface RecordStampInput {
  id?: string;
  poiId: string;
  photoUri?: string | null;
  caption?: string;
  stampColor: StampColor;
  stampedAt?: string;
  lat?: number | null;
  lng?: number | null;
  geoSource?: GeoSource;
}

export interface SaveJournalInput {
  id?: string;
  title: string;
  body: string;
  routeId?: string | null;
  moodTags?: string[];
  weatherTag?: string | null;
  templateId?: ExportTemplateId;
  aspectRatio?: AspectRatioId;
  visitDate?: string;
  poiIds?: string[];
  photos?: Array<{
    poiId?: string | null;
    photoUri: string;
    caption?: string;
  }>;
  stickers?: StickerId[];
}

export interface RepoStats {
  candidateTotal: number;
  verifiedCount: number;
  partialCount: number;
  conflictCount: number;
  withCoordsCount: number;
  rangePendingCount: number;
  displayStampedCount: number;
  favoriteCount: number;
  stampRecordCount: number;
  journalCount: number;
}

export interface RepoHealth {
  backend: 'android-sqlite' | 'web-fallback' | 'custom-sqlite';
  initialized: boolean;
  tableNames: string[];
  poiCount: number;
  verifiedPoiCount: number;
}

export type SqlParam = string | number | null;
export type SqlRow = Record<string, string | number | null>;

export interface SqliteExecutor {
  readonly backend: 'android-sqlite' | 'web-fallback' | 'custom-sqlite';
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlParam[]): Promise<{ changes: number }>;
  all<T extends SqlRow = SqlRow>(sql: string, params?: SqlParam[]): Promise<T[]>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
  getMeta?(key: string): Promise<string | null>;
  setMeta?(key: string, value: string): Promise<void>;
  removeMeta?(key: string): Promise<void>;
  close?(): Promise<void>;
}

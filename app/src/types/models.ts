export type AppScreen = 'home' | 'atlas' | 'journal' | 'roam' | 'export';

export type StampColor = 'vermilion' | 'indigo' | 'ochre' | 'pine';

export type ExportTemplateId =
  | 'editorial_paper'
  | 'polaroid_collage'
  | 'minimal_cinema';

export type AspectRatioId = '3:4' | '1:1' | '9:16';

export type StickerId = 'ginkgo' | 'persimmon' | 'gate' | 'cat' | 'seal';

export type StampSource = 'camera' | 'album' | 'skip';

export interface JournalPhotoMeta {
  uri: string;
  source?: 'camera' | 'album';
  caption?: string;
  poiId?: string | null;
}

export interface HutongSpot {
  id: string;
  houseNumber: string;
  shortLabel: string;
  name: string;
  tagline: string;
  storyPages: string[];
  /** 可读文字讲解稿（无随包录音或播放异常时作默认降级） */
  audioScript: string;
  /** 是否有已录制且核验授权的随包音频（当前均为 false，严禁虚构） */
  hasAudio: boolean;
  /** 随包录音本地资源路径（未录制前必须为 null） */
  audioPath?: string | null;
  stampColor: StampColor;
  stampWord: string;
  /** 对应原创 SVG 门楼/风物小徽章类型 */
  motif:
    | 'school'
    | 'mansion'
    | 'garden'
    | 'redgate'
    | 'residence'
    | 'arch'
    | 'wall'
    | 'church'
    | 'museum'
    | 'craft'
    | 'theater'
    | 'villa';
  /** 有 OSM 依据的地点在示意图中的中心及尺寸，非实测入口 */
  mapNode?: { x: number; y: number; side: 'north' | 'south'; width: number; height: number };
  /** 如有明确公开开放提示则显示，缺失则留空不渲染 */
  visitTip?: string;
  /** 以下为 SQLite 驱动的核验扩展字段（可选，保持向后兼容） */
  category?: string;
  aliasNames?: string[];
  factStatus?: 'verified' | 'partial' | 'conflict';
  coordStatus?: 'osm_node' | 'osm_centroid' | 'range_pending';
  protectionTier?: string | null;
  architecture?: string | null;
  openingNote?: string;
  correctionNote?: string | null;
  sourceIds?: string[];
  soundTag?: string | null;
  stampTagline?: string | null;
  isDisplaySpot?: boolean;
}

export interface HutongRoute {
  id: 'R01' | 'R02';
  title: string;
  subtitle: string;
  badgeLabel: string;
  stopIds: string[];
  /** 沿途微花园等提示（不建伪 POI） */
  alongTip?: string;
  /** 逐段距离与耗时未实测前诚实留空（NULL） */
  distanceM?: number | null;
  estimatedWalkMin?: number | null;
  estimatedVisitMin?: number | null;
  /** SQLite route_stops.tip 按 poiId 映射 */
  stopTips?: Record<string, string>;
}

export interface JournalEntry {
  id: string;
  title: string;
  body: string;
  routeId: 'R01' | 'R02' | null;
  poiIds: string[];
  moodTags: string[];
  weatherTag: string;
  visitDate: string;
  templateId: ExportTemplateId;
  aspectRatio: AspectRatioId;
  stickers: StickerId[];
  /** 标记是否为内置演示示例，不伪装成真实用户走访 */
  isSample?: boolean;
  /** 持久化配图字段（对齐 journal_media） */
  photoUri?: string | null;
  photoUris?: string[];
  photos?: JournalPhotoMeta[];
  createdAt?: string;
  updatedAt?: string;
}

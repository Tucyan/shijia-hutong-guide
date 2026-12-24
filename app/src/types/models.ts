export type AppScreen = 'home' | 'atlas' | 'journal' | 'roam' | 'export';

export type StampColor = 'vermilion' | 'indigo' | 'ochre' | 'pine';

/** 沿街自由漫游基准排布方向（西→东序，运行期允许西↔东自由前后移动） */
export type RoamDirection = 'west_to_east';

/** 当前漫游模式：无选线切换，沿街西↔东自由前后漫游（ADR-009） */
export type RoamMode = 'free_street';

/**
 * 历史路线编号（仅保留类型兼容与历史 SQLite 手记反序列化，对外不再提供推荐路线/路线章/路线筛选）
 * @deprecated 仅用于兼容历史 SQLite 数据
 */
export type RouteId = 'R01' | 'R02';

/** 沿街自由前后漫游运行状态（仅包含 verified 十点，到达两端停住不越界、不循环） */
export interface FreeRoamState {
  mode: RoamMode;
  direction: RoamDirection;
  /** 对应 verified 13 点ID 列表 */
  orderedSpotIds: string[];
  currentSpotId: string | null;
  currentIndex: number;
  /** 当前是否可向西退回上一站（非西端起点时为 true） */
  canStepPrev: boolean;
  canStepNext: boolean;
}

export type ExportTemplateId =
  | 'editorial_paper'
  | 'polaroid_collage'
  | 'minimal_cinema';

export type AspectRatioId = '3:4' | '1:1' | '9:16';

export type StickerId = 'ginkgo' | 'persimmon' | 'gate' | 'cat' | 'seal';

export type StampSource = 'camera' | 'album';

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
  /** 独立地点小传（方位、保护身份与格局，不复读 storyPages） */
  intro?: string;
  /** 门外三看：站在街边真正看得到的形制、材质与细节短句 */
  glimpse?: string[];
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
  /** 有 OSM 依据的地点在示意图中的中心及尺寸，非实测入口；range_pending 严禁伪造坐标 */
  mapNode?: { x: number; y: number; side: 'north' | 'south'; width: number; height: number };
  /** 如有明确公开开放提示则显示，缺失则留空不渲染 */
  visitTip?: string;
  /** 以下为 SQLite 驱动的核验扩展字段（可选，保持向后兼容） */
  category?: string;
  aliasNames?: string[];
  factStatus?: 'verified' | 'partial' | 'conflict';
  coordStatus?: 'osm_node' | 'osm_centroid' | 'range_pending';
  /** 是否具有真实 OSM 坐标（osm_node / osm_centroid），range_pending 必须为 false */
  hasOsmCoords?: boolean;
  /** 对应 verified 13 点按西→东沿街顺序的 1-based 序号 */
  streetOrder?: number;
  protectionTier?: string | null;
  architecture?: string | null;
  openingNote?: string;
  correctionNote?: string | null;
  sourceIds?: string[];
  soundTag?: string | null;
  stampTagline?: string | null;
  isDisplaySpot?: boolean;
}

/**
 * 历史推荐路线结构（保留类型兼容，当前对外不注入任何推荐路线、主题线、选线或成就）
 * @deprecated 仅保留给尚未改造的界面/测试做类型兼容
 */
export interface HutongRoute {
  id: RouteId;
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
  /** 仅用于兼容与保留历史 SQLite 手记的 route_id；新建手记不再注入旧路线 */
  routeId: RouteId | null;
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

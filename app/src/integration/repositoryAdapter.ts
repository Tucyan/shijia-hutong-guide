import { getDataRepository } from '../db/repository';
import type {
  HutongOverviewRecord,
  JournalRecord,
  PoiDetailResult,
  PoiQueryFilter,
  PoiRecord,
  RecordStampInput,
  RepoHealth,
  RepoStats,
  RouteRecord,
  SaveJournalInput,
  StampRecord,
  UserMarkRecord,
} from '../db/types';
import type {
  FreeRoamState,
  HutongRoute,
  HutongSpot,
  JournalEntry,
  RoamDirection,
} from '../types/models';
import {
  createFreeRoamState,
  orderSpotsForDirection,
  sortSpotsWestToEast,
} from './freeRoam';
import {
  filterDisplaySpotIds,
  isDisplaySpotId,
  mapJournalRecordToEntry,
  mapPoiRecordToHutongSpot,
} from './mappers';

/**
 * 与 app/src/db/repository.ts 中 DataRepository 实际签名逐一对应的抽象接口，
 * 便于 AppDataProvider 解耦并在集成测试中注入真实 node:sqlite DataRepository 或故障替身。
 */
export interface AppDataRepository {
  readonly backend: 'android-sqlite' | 'web-fallback' | 'custom-sqlite';
  init(): Promise<void>;
  getHealth(): Promise<RepoHealth>;
  getHutongOverview(hutongId?: string): Promise<HutongOverviewRecord | null>;
  listPois(filter?: PoiQueryFilter): Promise<PoiRecord[]>;
  getPoiDetail(
    id: string,
    options?: { includeUnverified?: boolean },
  ): Promise<PoiDetailResult | null>;
  listRoutes(options?: { includeUnverified?: boolean }): Promise<RouteRecord[]>;
  getStats(): Promise<RepoStats>;
  getUserMark(poiId: string): Promise<UserMarkRecord | null>;
  listUserMarks(): Promise<UserMarkRecord[]>;
  setFavorite(poiId: string, isFavorite: boolean): Promise<UserMarkRecord>;
  setVisited(poiId: string, isVisited: boolean): Promise<UserMarkRecord>;
  setPoiNote(poiId: string, note: string): Promise<UserMarkRecord>;
  setPoiPhotos(poiId: string, photoUris: string[]): Promise<UserMarkRecord>;
  recordStamp(input: RecordStampInput): Promise<StampRecord>;
  listStamps(poiId?: string): Promise<StampRecord[]>;
  getLatestStampByPoi(): Promise<Record<string, StampRecord>>;
  getStampedPoiIds(options?: { includeUnverified?: boolean }): Promise<string[]>;
  deleteStamp(id: string): Promise<boolean>;
  saveJournalEntry(input: SaveJournalInput): Promise<JournalRecord>;
  getJournalEntry(id: string): Promise<JournalRecord | null>;
  listJournalEntries(): Promise<JournalRecord[]>;
  deleteJournalEntry(id: string): Promise<boolean>;
}

export interface HydratedAppSnapshot {
  backend: 'android-sqlite' | 'web-fallback' | 'custom-sqlite';
  health: RepoHealth;
  overview: HutongOverviewRecord | null;
  /** 严格按西→东排列的 verified 10 点 */
  spots: HutongSpot[];
  /** 对外不再注入旧推荐路线，恒为空数组（保留字段兼容） */
  routes: HutongRoute[];
  overviewRoute: RouteRecord | null;
  /** 沿街自由前后漫游初始状态（西→东排布） */
  roamState: FreeRoamState;
  /** 历史手记中仍保留非空 route_id 的条数（只读兼容统计，不注入路线对象） */
  legacyRouteHistoryCount: number;
  stats: RepoStats;
  stampedIds: string[];
  stamps: StampRecord[];
  latestStampByPoi: Record<string, StampRecord>;
  favoriteIds: string[];
  marks: UserMarkRecord[];
  journalEntries: JournalEntry[];
}

export function createDefaultRepository(): AppDataRepository {
  return getDataRepository();
}

/**
 * 执行真实非破坏初始化并一次性读取首页/图鉴/搜索/自由漫游/手记所需的全部已核验数据快照。
 * - 不注入任何演示打卡、演示收藏、示例手记或旧推荐路线（routes 恒为空数组）
 * - 保留 SQLite 8 表结构与历史手记中的 route_id（仅只读保留，不向外注入路线配置）
 * - 所有互动/展示 ID 严格过滤至 verified 十点，并按西→东顺序输出
 */
export async function hydrateAppSnapshot(
  repo: AppDataRepository,
): Promise<HydratedAppSnapshot> {
  await repo.init();

  const [
    health,
    overview,
    poiRecords,
    stats,
    stampedIdsRaw,
    stamps,
    latestStampRaw,
    marks,
    journalRecords,
    guideRoutes,
  ] = await Promise.all([
    repo.getHealth(),
    repo.getHutongOverview('H01'),
    repo.listPois({ includeUnverified: false }),
    repo.getStats(),
    repo.getStampedPoiIds({ includeUnverified: false }),
    repo.listStamps(),
    repo.getLatestStampByPoi(),
    repo.listUserMarks(),
    repo.listJournalEntries(),
    repo.listRoutes({includeUnverified: false}),
  ]);

  const spots = sortSpotsWestToEast(
    poiRecords
      .filter(p => p.factStatus === 'verified' && isDisplaySpotId(p.id))
      .map(mapPoiRecordToHutongSpot),
  );

  const roamState = createFreeRoamState(spots, { direction: 'west_to_east' });

  const stampedIds = filterDisplaySpotIds(stampedIdsRaw);
  const filteredStamps = stamps.filter(s => isDisplaySpotId(s.poiId));
  const latestStampByPoi: Record<string, StampRecord> = {};
  for (const [poiId, record] of Object.entries(latestStampRaw)) {
    if (isDisplaySpotId(poiId)) {
      latestStampByPoi[poiId] = record;
    }
  }

  const favoriteIds = filterDisplaySpotIds(
    marks.filter(m => m.isFavorite).map(m => m.poiId),
  );
  const journalEntries = journalRecords.map(mapJournalRecordToEntry);
  const legacyRouteHistoryCount = journalEntries.filter(
    entry => entry.routeId !== null,
  ).length;

  return {
    backend: repo.backend,
    health,
    overview,
    spots,
    routes: [],
    // 仅概览读取六站推荐。旧主题线仍供历史手记引用。
    overviewRoute: guideRoutes.find(route =>
      route.id === 'R03' && route.stops.length === 6 &&
      route.stops.every(stop => spots.some(spot => spot.id === stop.poiId)),
    ) ?? null,
    roamState,
    legacyRouteHistoryCount,
    stats,
    stampedIds,
    stamps: filteredStamps,
    latestStampByPoi,
    favoriteIds,
    marks: marks.filter(m => isDisplaySpotId(m.poiId)),
    journalEntries,
  };
}

/**
 * SQLite 驱动的展示点位搜索：
 * - 关键词交由 repo.listPois({ q, includeUnverified: false }) 在 SQL 层执行（含 LIKE 转义）
 * - 可叠加 direction（默认西→东）、favoriteOnly / visitedOnly 过滤
 * - 兼容保留 routeId 参数签名，但不再注入或按旧主题路线过滤
 * - 始终保证只返回 verified 十点
 */
export async function searchDisplaySpotsFromRepo(
  repo: AppDataRepository,
  options: {
    q?: string;
    /** @deprecated 保留参数兼容；已暂停主题路线，不再按旧路线过滤 */
    routeId?: 'R01' | 'R02' | 'all';
    direction?: RoamDirection;
    favoriteOnly?: boolean;
    visitedOnly?: boolean;
  } = {},
): Promise<HutongSpot[]> {
  const query = options.q?.trim() ?? '';
  const poiRecords = await repo.listPois({
    q: query || undefined,
    favoriteOnly: options.favoriteOnly,
    visitedOnly: options.visitedOnly,
    includeUnverified: false,
  });

  const mapped = poiRecords
    .filter(p => p.factStatus === 'verified' && isDisplaySpotId(p.id))
    .map(mapPoiRecordToHutongSpot);

  return orderSpotsForDirection(mapped, 'west_to_east');
}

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
import type { HutongRoute, HutongSpot, JournalEntry } from '../types/models';
import {
  filterDisplaySpotIds,
  isDisplaySpotId,
  mapJournalRecordToEntry,
  mapPoiRecordToHutongSpot,
  mapRouteRecordToHutongRoute,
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
  spots: HutongSpot[];
  routes: HutongRoute[];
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
 * 执行真实非破坏初始化并一次性读取首页/图鉴/搜索/路线/手记所需的全部已核验数据快照。
 * - 不注入任何演示打卡、演示收藏或示例手记
 * - 所有互动/展示 ID 严格过滤至 verified 十点
 */
export async function hydrateAppSnapshot(
  repo: AppDataRepository,
): Promise<HydratedAppSnapshot> {
  await repo.init();

  const [
    health,
    overview,
    poiRecords,
    routeRecords,
    stats,
    stampedIdsRaw,
    stamps,
    latestStampRaw,
    marks,
    journalRecords,
  ] = await Promise.all([
    repo.getHealth(),
    repo.getHutongOverview('H01'),
    repo.listPois({ includeUnverified: false }),
    repo.listRoutes({ includeUnverified: false }),
    repo.getStats(),
    repo.getStampedPoiIds({ includeUnverified: false }),
    repo.listStamps(),
    repo.getLatestStampByPoi(),
    repo.listUserMarks(),
    repo.listJournalEntries(),
  ]);

  const spots = poiRecords
    .filter(p => p.factStatus === 'verified' && isDisplaySpotId(p.id))
    .map(mapPoiRecordToHutongSpot);

  const routes = routeRecords
    .map(mapRouteRecordToHutongRoute)
    .filter((r): r is HutongRoute => r !== null);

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

  return {
    backend: repo.backend,
    health,
    overview,
    spots,
    routes,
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
 * SQLite 驱动的展示点位搜索与路线筛选：
 * - 关键词交由 repo.listPois({ q, includeUnverified: false }) 在 SQL 层执行（含 LIKE 转义）
 * - 可叠加 routeId（R01/R02）、favoriteOnly / visitedOnly 过滤
 * - 始终保证只返回 verified 十点
 */
export async function searchDisplaySpotsFromRepo(
  repo: AppDataRepository,
  options: {
    q?: string;
    routeId?: 'R01' | 'R02' | 'all';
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

  let mapped = poiRecords
    .filter(p => p.factStatus === 'verified' && isDisplaySpotId(p.id))
    .map(mapPoiRecordToHutongSpot);

  if (options.routeId === 'R01' || options.routeId === 'R02') {
    const routes = await repo.listRoutes({ includeUnverified: false });
    const targetRoute = routes.find(r => r.id === options.routeId);
    const orderedIds = targetRoute
      ? filterDisplaySpotIds(targetRoute.stops.map(s => s.poiId))
      : [];
    const byId = new Map(mapped.map(s => [s.id, s]));
    mapped = orderedIds
      .map(id => byId.get(id))
      .filter((s): s is HutongSpot => Boolean(s));
  }

  return mapped;
}

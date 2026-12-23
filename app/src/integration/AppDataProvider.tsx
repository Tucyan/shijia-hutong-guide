import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  HutongOverviewRecord,
  PoiDetailResult,
  RepoHealth,
  RepoStats,
  RouteRecord,
  StampRecord,
  UserMarkRecord,
} from '../db/types';
import type {
  FreeRoamState,
  HutongRoute,
  HutongSpot,
  JournalEntry,
  RoamDirection,
  RoamMode,
  StampSource,
} from '../types/models';
import {
  createFreeRoamState,
  orderSpotsForDirection,
  selectFreeRoamSpot,
  stepFreeRoamState,
  type FreeRoamStep,
} from './freeRoam';
import {
  filterDisplaySpotIds,
  isDisplaySpotId,
  mapEntryToSaveJournalInput,
  mapJournalRecordToEntry,
} from './mappers';
import {
  createDefaultMediaAdapter,
  MediaAdapterError,
  type MediaAdapter,
} from './mediaAdapter';
import {
  createDefaultRepository,
  hydrateAppSnapshot,
  searchDisplaySpotsFromRepo,
  type AppDataRepository,
} from './repositoryAdapter';

export interface StampSpotResult {
  status: 'stamped' | 'cancelled';
  photoUsed: boolean;
  reason?: 'user_cancelled' | 'busy';
  record?: StampRecord;
}

export interface AddPoiPhotoResult {
  status: 'added' | 'cancelled';
  reason?: 'user_cancelled' | 'busy';
  photoUri?: string;
  photoUris?: string[];
}

export type PoiPhotoMoveDirection = 'left' | 'right' | 'cover';

export interface AppDataContextValue {
  loading: boolean;
  ready: boolean;
  error: string | null;
  backend: 'android-sqlite' | 'web-fallback' | 'custom-sqlite';
  health: RepoHealth | null;
  overview: HutongOverviewRecord | null;
  /** SQLite 驱动的 10 处 verified 图鉴/交互点位（严格西→东顺序） */
  spots: HutongSpot[];
  /** 对外不再注入任何旧路线，恒为空数组（保留字段兼容） */
  routes: HutongRoute[];
  overviewRoute: RouteRecord | null;
  /** 西↔东沿街自由前后漫游模式与状态（两端停住不越界、不循环；ADR-009） */
  roamMode: RoamMode;
  roamDirection: RoamDirection;
  /** 严格按西→东排列的 verified 全十点 */
  freeRoamSpots: HutongSpot[];
  roamState: FreeRoamState;
  /** 历史手记中仍保留非空 route_id 的条数（只读统计，不注入路线） */
  legacyRouteHistoryCount: number;
  stats: RepoStats | null;
  /** SQLite 持久化的已打卡 verified 点位 ID */
  stampedIds: string[];
  stamps: StampRecord[];
  latestStampByPoi: Record<string, StampRecord>;
  /** SQLite 持久化的收藏 verified 点位 ID */
  favoriteIds: string[];
  marks: UserMarkRecord[];
  /** SQLite / Web 持久化的各图鉴地点多照片列表（首张为封面） */
  photosByPoi: Record<string, string[]>;
  /** SQLite 持久化的用户手记（无演示示例） */
  journalEntries: JournalEntry[];
  /** 操作 */
  retryInit: () => Promise<void>;
  refreshAll: () => Promise<void>;
  selectRoamSpot: (spotId: string | null) => void;
  stepRoamSpot: (step: FreeRoamStep) => string | null;
  searchSpots: (
    query: string,
    /** @deprecated 保留签名兼容；已取消推荐路线与筛选 */
    routeId?: 'R01' | 'R02' | 'all',
  ) => Promise<HutongSpot[]>;
  getSpotDetail: (poiId: string) => Promise<PoiDetailResult | null>;
  toggleFavorite: (poiId: string) => Promise<boolean>;
  savePoiNote: (poiId: string, note: string) => Promise<UserMarkRecord>;
  savePoiPhotos: (poiId: string, photoUris: string[]) => Promise<UserMarkRecord>;
  addPoiPhoto: (
    poiId: string,
    source: 'camera' | 'album',
  ) => Promise<AddPoiPhotoResult>;
  deletePoiPhoto: (poiId: string, photoUri: string) => Promise<string[]>;
  movePoiPhoto: (
    poiId: string,
    index: number,
    direction: PoiPhotoMoveDirection,
  ) => Promise<string[]>;
  stampSpot: (
    spot: HutongSpot,
    source: StampSource,
    options?: { caption?: string; photoUri?: string | null },
  ) => Promise<StampSpotResult>;
  deleteStamp: (stampId: string) => Promise<boolean>;
  saveJournalEntry: (entry: JournalEntry) => Promise<JournalEntry>;
  deleteJournalEntry: (entryId: string) => Promise<boolean>;
  copyShareText: (text: string) => Promise<boolean>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export interface AppDataProviderProps {
  children: React.ReactNode;
  repository?: AppDataRepository;
  media?: MediaAdapter;
}

/**
 * 《史家胡同 · 漫游志》统一数据集成 Provider
 * - 负责 Offline-First SQLite 初始化（Web 自动回退 WebFallbackDataStore）
 * - 去掉所有演示初值，用户状态 100% 来自持久化仓库
 * - 所有写入先落库成功再更新 React 状态，失败抛出错误以便 UI 诚实提示与恢复
 */
export function AppDataProvider({
  children,
  repository,
  media,
}: AppDataProviderProps) {
  const repoRef = useRef<AppDataRepository>(
    repository ?? createDefaultRepository(),
  );
  const mediaRef = useRef<MediaAdapter>(media ?? createDefaultMediaAdapter());
  const mountedRef = useRef(true);
  const initSeqRef = useRef(0);
  const favBusyRef = useRef(new Set<string>());
  const photoBusyRef = useRef(new Set<string>());
  const stampBusyRef = useRef(false);

  useEffect(() => {
    if (repository) {
      repoRef.current = repository;
    }
  }, [repository]);

  useEffect(() => {
    if (media) {
      mediaRef.current = media;
    }
  }, [media]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backend, setBackend] = useState<
    'android-sqlite' | 'web-fallback' | 'custom-sqlite'
  >(repoRef.current.backend);
  const [health, setHealth] = useState<RepoHealth | null>(null);
  const [overview, setOverview] = useState<HutongOverviewRecord | null>(null);
  const [spots, setSpots] = useState<HutongSpot[]>([]);
  const [roamState, setRoamState] = useState<FreeRoamState>(() =>
    createFreeRoamState([], { direction: 'west_to_east' }),
  );
  const roamStateRef = useRef(roamState);
  roamStateRef.current = roamState;
  const [overviewRoute, setOverviewRoute] = useState<RouteRecord | null>(null);
  const [legacyRouteHistoryCount, setLegacyRouteHistoryCount] = useState(0);
  const [stats, setStats] = useState<RepoStats | null>(null);
  const [stampedIds, setStampedIds] = useState<string[]>([]);
  const [stamps, setStamps] = useState<StampRecord[]>([]);
  const [latestStampByPoi, setLatestStampByPoi] = useState<
    Record<string, StampRecord>
  >({});
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [marks, setMarks] = useState<UserMarkRecord[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);

  const applySnapshot = useCallback(
    (snapshot: Awaited<ReturnType<typeof hydrateAppSnapshot>>) => {
      if (!mountedRef.current) {
        return;
      }
      setBackend(snapshot.backend);
      setHealth(snapshot.health);
      setOverview(snapshot.overview);
      setOverviewRoute(snapshot.overviewRoute);
      setSpots(snapshot.spots);
      setRoamState(prev =>
        createFreeRoamState(snapshot.spots, {
          direction: 'west_to_east',
          initialSpotId: prev.currentSpotId ?? snapshot.roamState.currentSpotId,
        }),
      );
      setLegacyRouteHistoryCount(snapshot.legacyRouteHistoryCount);
      setStats(snapshot.stats);
      setStampedIds(snapshot.stampedIds);
      setStamps(snapshot.stamps);
      setLatestStampByPoi(snapshot.latestStampByPoi);
      setFavoriteIds(snapshot.favoriteIds);
      setMarks(snapshot.marks);
      setJournalEntries(snapshot.journalEntries);
      setReady(true);
      setError(null);
      setLoading(false);
    },
    [],
  );

  const runHydrate = useCallback(async () => {
    const seq = ++initSeqRef.current;
    if (mountedRef.current) {
      setLoading(true);
      setError(null);
    }
    try {
      const snapshot = await hydrateAppSnapshot(repoRef.current);
      if (seq !== initSeqRef.current) {
        return;
      }
      applySnapshot(snapshot);
    } catch (err) {
      if (seq !== initSeqRef.current || !mountedRef.current) {
        return;
      }
      const message =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : '本地数据库初始化失败，请重试';
      setError(message);
      setReady(false);
      setLoading(false);
    }
  }, [applySnapshot]);

  useEffect(() => {
    void runHydrate();
  }, [runHydrate]);

  const refreshStatsAndMarks = useCallback(async () => {
    const repo = repoRef.current;
    const [nextStats, nextMarks, nextStampedIds, nextStamps, nextLatest] =
      await Promise.all([
        repo.getStats(),
        repo.listUserMarks(),
        repo.getStampedPoiIds({ includeUnverified: false }),
        repo.listStamps(),
        repo.getLatestStampByPoi(),
      ]);
    if (!mountedRef.current) {
      return;
    }
    setStats(nextStats);
    setMarks(nextMarks.filter(m => isDisplaySpotId(m.poiId)));
    setFavoriteIds(
      filterDisplaySpotIds(nextMarks.filter(m => m.isFavorite).map(m => m.poiId)),
    );
    setStampedIds(filterDisplaySpotIds(nextStampedIds));
    setStamps(nextStamps.filter(s => isDisplaySpotId(s.poiId)));
    const filteredLatest: Record<string, StampRecord> = {};
    for (const [poiId, rec] of Object.entries(nextLatest)) {
      if (isDisplaySpotId(poiId)) {
        filteredLatest[poiId] = rec;
      }
    }
    setLatestStampByPoi(filteredLatest);
  }, []);

  const selectRoamSpot = useCallback((spotId: string | null) => {
    if (!spotId || !isDisplaySpotId(spotId)) {
      return;
    }
    setRoamState(prev => {
      const next = selectFreeRoamSpot(prev, spotId);
      roamStateRef.current = next;
      return next;
    });
  }, []);

  const stepRoamSpot = useCallback((step: FreeRoamStep): string | null => {
    const next = stepFreeRoamState(roamStateRef.current, step);
    roamStateRef.current = next;
    if (mountedRef.current) {
      setRoamState(next);
    }
    return next.currentSpotId;
  }, []);

  const searchSpots = useCallback(
    async (
      query: string,
      _routeId: 'R01' | 'R02' | 'all' = 'all',
    ): Promise<HutongSpot[]> => {
      return searchDisplaySpotsFromRepo(repoRef.current, {
        q: query,
        direction: 'west_to_east',
      });
    },
    [],
  );

  const getSpotDetail = useCallback(
    async (poiId: string): Promise<PoiDetailResult | null> => {
      if (!isDisplaySpotId(poiId)) {
        return null;
      }
      const detail = await repoRef.current.getPoiDetail(poiId, {
        includeUnverified: false,
      });
      if (!detail) {
        return null;
      }
      // 对外不注入旧路线，保留 PoiDetailResult 字段兼容
      return { ...detail, routes: [] };
    },
    [],
  );

  const toggleFavorite = useCallback(
    async (poiId: string): Promise<boolean> => {
      if (!isDisplaySpotId(poiId)) {
        throw new Error('该院落暂未纳入可收藏的核验图鉴范围');
      }
      if (favBusyRef.current.has(poiId)) {
        const current = await repoRef.current.getUserMark(poiId);
        return current?.isFavorite ?? false;
      }
      favBusyRef.current.add(poiId);
      try {
        const existing = await repoRef.current.getUserMark(poiId);
        const nextFav = !(existing?.isFavorite ?? false);
        const saved = await repoRef.current.setFavorite(poiId, nextFav);
        await refreshStatsAndMarks();
        return saved.isFavorite;
      } finally {
        favBusyRef.current.delete(poiId);
      }
    },
    [refreshStatsAndMarks],
  );

  const savePoiNote = useCallback(
    async (poiId: string, note: string): Promise<UserMarkRecord> => {
      if (!isDisplaySpotId(poiId)) {
        throw new Error('该院落暂未纳入可记录的核验图鉴范围');
      }
      const saved = await repoRef.current.setPoiNote(poiId, note);
      await refreshStatsAndMarks();
      return saved;
    },
    [refreshStatsAndMarks],
  );

  const savePoiPhotos = useCallback(
    async (poiId: string, photoUris: string[]): Promise<UserMarkRecord> => {
      if (!isDisplaySpotId(poiId)) {
        throw new Error('该院落暂未纳入可管理的核验图鉴范围');
      }
      const saved = await repoRef.current.setPoiPhotos(poiId, photoUris);
      await refreshStatsAndMarks();
      return saved;
    },
    [refreshStatsAndMarks],
  );

  const addPoiPhoto = useCallback(
    async (
      poiId: string,
      source: 'camera' | 'album',
    ): Promise<AddPoiPhotoResult> => {
      if (!isDisplaySpotId(poiId)) {
        throw new Error('该院落暂未纳入可管理的核验图鉴范围');
      }
      if (photoBusyRef.current.has(poiId)) {
        return { status: 'cancelled', reason: 'busy' };
      }
      photoBusyRef.current.add(poiId);
      try {
        const asset =
          source === 'camera'
            ? await mediaRef.current.capturePhoto()
            : await mediaRef.current.pickFromAlbum();
        if (!asset || !asset.uri || !asset.uri.trim()) {
          return { status: 'cancelled', reason: 'user_cancelled' };
        }
        let persistedUri = asset.uri.trim();
        if (/^blob:/i.test(persistedUri)) {
          const converted = await mediaRef.current.saveToSandbox(
            persistedUri,
            'atlas',
          );
          persistedUri = converted.uri.trim();
        }
        const existing = await repoRef.current.getUserMark(poiId);
        const currentPhotos = existing?.photoUris ?? [];
        const nextPhotos = currentPhotos.includes(persistedUri)
          ? currentPhotos
          : [...currentPhotos, persistedUri];
        const saved = await repoRef.current.setPoiPhotos(poiId, nextPhotos);
        await refreshStatsAndMarks();
        return {
          status: 'added',
          photoUri: persistedUri,
          photoUris: saved.photoUris,
        };
      } catch (err) {
        if (err instanceof MediaAdapterError) {
          throw err;
        }
        throw err instanceof Error
          ? err
          : new Error('添加照片失败，请稍后重试');
      } finally {
        photoBusyRef.current.delete(poiId);
      }
    },
    [refreshStatsAndMarks],
  );

  const deletePoiPhoto = useCallback(
    async (poiId: string, photoUri: string): Promise<string[]> => {
      if (!isDisplaySpotId(poiId)) {
        throw new Error('该院落暂未纳入可管理的核验图鉴范围');
      }
      const existing = await repoRef.current.getUserMark(poiId);
      const currentPhotos = existing?.photoUris ?? [];
      const nextPhotos = currentPhotos.filter(uri => uri !== photoUri);
      // 清空相册时仓库同步撤销该地点打卡，不删除手记及磁盘原件
      const saved = await repoRef.current.setPoiPhotos(poiId, nextPhotos);
      await refreshStatsAndMarks();
      return saved.photoUris;
    },
    [refreshStatsAndMarks],
  );

  const movePoiPhoto = useCallback(
    async (
      poiId: string,
      index: number,
      direction: PoiPhotoMoveDirection,
    ): Promise<string[]> => {
      if (!isDisplaySpotId(poiId)) {
        throw new Error('该院落暂未纳入可管理的核验图鉴范围');
      }
      const existing = await repoRef.current.getUserMark(poiId);
      const nextPhotos = [...(existing?.photoUris ?? [])];
      if (index < 0 || index >= nextPhotos.length) {
        return nextPhotos;
      }
      if (direction === 'left' && index > 0) {
        const tmp = nextPhotos[index - 1];
        nextPhotos[index - 1] = nextPhotos[index];
        nextPhotos[index] = tmp;
      } else if (direction === 'right' && index < nextPhotos.length - 1) {
        const tmp = nextPhotos[index + 1];
        nextPhotos[index + 1] = nextPhotos[index];
        nextPhotos[index] = tmp;
      } else if (direction === 'cover' && index > 0) {
        const [target] = nextPhotos.splice(index, 1);
        nextPhotos.unshift(target);
      } else {
        return nextPhotos;
      }
      const saved = await repoRef.current.setPoiPhotos(poiId, nextPhotos);
      await refreshStatsAndMarks();
      return saved.photoUris;
    },
    [refreshStatsAndMarks],
  );

  const stampSpot = useCallback(
    async (
      spot: HutongSpot,
      source: StampSource,
      options: { caption?: string; photoUri?: string | null } = {},
    ): Promise<StampSpotResult> => {
      if (!isDisplaySpotId(spot.id)) {
        throw new Error('该院落暂未纳入可打卡的核验图鉴范围');
      }
      if (stampBusyRef.current) {
        return { status: 'cancelled', photoUsed: false, reason: 'busy' };
      }
      stampBusyRef.current = true;
      try {
        let photoUri: string | null = null;
        if (options.photoUri && options.photoUri.trim()) {
          photoUri = options.photoUri.trim();
        } else {
          const asset =
            source === 'camera'
              ? await mediaRef.current.capturePhoto()
              : await mediaRef.current.pickFromAlbum();
          if (!asset || !asset.uri || !asset.uri.trim()) {
            return {
              status: 'cancelled',
              photoUsed: false,
              reason: 'user_cancelled',
            };
          }
          photoUri = asset.uri.trim();
        }
        if (photoUri && /^blob:/i.test(photoUri)) {
          const converted = await mediaRef.current.saveToSandbox(
            photoUri,
            'stamp',
          );
          photoUri = converted.uri.trim();
        }

        const record = await repoRef.current.recordStamp({
          poiId: spot.id,
          photoUri,
          caption: options.caption ?? '',
          stampColor: spot.stampColor,
          geoSource: 'none',
        });

        await refreshStatsAndMarks();
        return {
          status: 'stamped',
          photoUsed: Boolean(record.photoUri),
          record,
        };
      } catch (err) {
        if (err instanceof MediaAdapterError) {
          throw err;
        }
        throw err instanceof Error
          ? err
          : new Error('打卡写入失败，请稍后重试');
      } finally {
        stampBusyRef.current = false;
      }
    },
    [refreshStatsAndMarks],
  );

  const deleteStamp = useCallback(
    async (stampId: string): Promise<boolean> => {
      const deleted = await repoRef.current.deleteStamp(stampId);
      if (deleted) {
        await refreshStatsAndMarks();
      }
      return deleted;
    },
    [refreshStatsAndMarks],
  );

  const saveJournalEntry = useCallback(
    async (entry: JournalEntry): Promise<JournalEntry> => {
      // 保留历史手记已有 route_id；新建手记禁止注入任何旧路线（写 NULL）
      const existing = entry.id
        ? await repoRef.current.getJournalEntry(entry.id)
        : null;
      const input = mapEntryToSaveJournalInput(entry, {
        existingRouteId: existing?.routeId ?? null,
      });
      const savedRecord = await repoRef.current.saveJournalEntry(input);
      const mapped = mapJournalRecordToEntry(savedRecord);
      const [allRecords, nextStats] = await Promise.all([
        repoRef.current.listJournalEntries(),
        repoRef.current.getStats(),
      ]);
      if (mountedRef.current) {
        const nextEntries = allRecords.map(mapJournalRecordToEntry);
        setJournalEntries(nextEntries);
        setLegacyRouteHistoryCount(
          nextEntries.filter(item => item.routeId !== null).length,
        );
        setStats(nextStats);
      }
      return mapped;
    },
    [],
  );

  const deleteJournalEntry = useCallback(
    async (entryId: string): Promise<boolean> => {
      const deleted = await repoRef.current.deleteJournalEntry(entryId);
      if (deleted) {
        const [allRecords, nextStats] = await Promise.all([
          repoRef.current.listJournalEntries(),
          repoRef.current.getStats(),
        ]);
        if (mountedRef.current) {
          const nextEntries = allRecords.map(mapJournalRecordToEntry);
          setJournalEntries(nextEntries);
          setLegacyRouteHistoryCount(
            nextEntries.filter(item => item.routeId !== null).length,
          );
          setStats(nextStats);
        }
      }
      return deleted;
    },
    [],
  );

  const copyShareText = useCallback(async (text: string): Promise<boolean> => {
    return mediaRef.current.copyText(text);
  }, []);

  const freeRoamSpots = useMemo(
    () => orderSpotsForDirection(spots, 'west_to_east'),
    [spots],
  );

  const photosByPoi = useMemo<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const mark of marks) {
      if (isDisplaySpotId(mark.poiId) && Array.isArray(mark.photoUris) && mark.photoUris.length > 0) {
        map[mark.poiId] = mark.photoUris;
      }
    }
    return map;
  }, [marks]);

  const emptyRoutes = useMemo<HutongRoute[]>(() => [], []);

  const value = useMemo<AppDataContextValue>(
    () => ({
      loading,
      ready,
      error,
      backend,
      health,
      overview,
      spots,
      routes: emptyRoutes,
      overviewRoute,
      roamMode: roamState.mode,
      roamDirection: roamState.direction,
      freeRoamSpots,
      roamState,
      legacyRouteHistoryCount,
      stats,
      stampedIds,
      stamps,
      latestStampByPoi,
      favoriteIds,
      marks,
      photosByPoi,
      journalEntries,
      retryInit: runHydrate,
      refreshAll: runHydrate,
      selectRoamSpot,
      stepRoamSpot,
      searchSpots,
      getSpotDetail,
      toggleFavorite,
      savePoiNote,
      savePoiPhotos,
      addPoiPhoto,
      deletePoiPhoto,
      movePoiPhoto,
      stampSpot,
      deleteStamp,
      saveJournalEntry,
      deleteJournalEntry,
      copyShareText,
    }),
    [
      loading,
      ready,
      error,
      backend,
      health,
      overview,
      spots,
      emptyRoutes,
      overviewRoute,
      roamState,
      freeRoamSpots,
      legacyRouteHistoryCount,
      stats,
      stampedIds,
      stamps,
      latestStampByPoi,
      favoriteIds,
      marks,
      photosByPoi,
      journalEntries,
      runHydrate,
      selectRoamSpot,
      stepRoamSpot,
      searchSpots,
      getSpotDetail,
      toggleFavorite,
      savePoiNote,
      savePoiPhotos,
      addPoiPhoto,
      deletePoiPhoto,
      movePoiPhoto,
      stampSpot,
      deleteStamp,
      saveJournalEntry,
      deleteJournalEntry,
      copyShareText,
    ],
  );

  return (
    <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>
  );
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData 必须在 AppDataProvider 内调用');
  }
  return ctx;
}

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
  StampRecord,
  UserMarkRecord,
} from '../db/types';
import type {
  HutongRoute,
  HutongSpot,
  JournalEntry,
  StampSource,
} from '../types/models';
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
  record?: StampRecord;
}

export interface AppDataContextValue {
  loading: boolean;
  ready: boolean;
  error: string | null;
  backend: 'android-sqlite' | 'web-fallback' | 'custom-sqlite';
  health: RepoHealth | null;
  overview: HutongOverviewRecord | null;
  /** SQLite 驱动的 10 处 verified 图鉴/交互点位 */
  spots: HutongSpot[];
  /** SQLite 驱动的推荐路线（仅含 verified 站点） */
  routes: HutongRoute[];
  stats: RepoStats | null;
  /** SQLite 持久化的已打卡 verified 点位 ID */
  stampedIds: string[];
  stamps: StampRecord[];
  latestStampByPoi: Record<string, StampRecord>;
  /** SQLite 持久化的收藏 verified 点位 ID */
  favoriteIds: string[];
  marks: UserMarkRecord[];
  /** SQLite 持久化的用户手记（无演示示例） */
  journalEntries: JournalEntry[];
  /** 操作 */
  retryInit: () => Promise<void>;
  refreshAll: () => Promise<void>;
  searchSpots: (
    query: string,
    routeId?: 'R01' | 'R02' | 'all',
  ) => Promise<HutongSpot[]>;
  getSpotDetail: (poiId: string) => Promise<PoiDetailResult | null>;
  toggleFavorite: (poiId: string) => Promise<boolean>;
  savePoiNote: (poiId: string, note: string) => Promise<UserMarkRecord>;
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
  const [routes, setRoutes] = useState<HutongRoute[]>([]);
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
      setSpots(snapshot.spots);
      setRoutes(snapshot.routes);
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

  const searchSpots = useCallback(
    async (
      query: string,
      routeId: 'R01' | 'R02' | 'all' = 'all',
    ): Promise<HutongSpot[]> => {
      return searchDisplaySpotsFromRepo(repoRef.current, {
        q: query,
        routeId,
      });
    },
    [],
  );

  const getSpotDetail = useCallback(
    async (poiId: string): Promise<PoiDetailResult | null> => {
      if (!isDisplaySpotId(poiId)) {
        return null;
      }
      return repoRef.current.getPoiDetail(poiId, { includeUnverified: false });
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
        return { status: 'cancelled', photoUsed: false };
      }
      stampBusyRef.current = true;
      try {
        let photoUri: string | null = null;
        if (source === 'camera' || source === 'album') {
          if (options.photoUri && options.photoUri.trim()) {
            photoUri = options.photoUri.trim();
          } else {
            const asset =
              source === 'camera'
                ? await mediaRef.current.capturePhoto()
                : await mediaRef.current.pickFromAlbum();
            if (!asset || !asset.uri || !asset.uri.trim()) {
              return { status: 'cancelled', photoUsed: false };
            }
            photoUri = asset.uri.trim();
          }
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
      const input = mapEntryToSaveJournalInput(entry);
      const savedRecord = await repoRef.current.saveJournalEntry(input);
      const mapped = mapJournalRecordToEntry(savedRecord);
      const [allRecords, nextStats] = await Promise.all([
        repoRef.current.listJournalEntries(),
        repoRef.current.getStats(),
      ]);
      if (mountedRef.current) {
        setJournalEntries(allRecords.map(mapJournalRecordToEntry));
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
          setJournalEntries(allRecords.map(mapJournalRecordToEntry));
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

  const value = useMemo<AppDataContextValue>(
    () => ({
      loading,
      ready,
      error,
      backend,
      health,
      overview,
      spots,
      routes,
      stats,
      stampedIds,
      stamps,
      latestStampByPoi,
      favoriteIds,
      marks,
      journalEntries,
      retryInit: runHydrate,
      refreshAll: runHydrate,
      searchSpots,
      getSpotDetail,
      toggleFavorite,
      savePoiNote,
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
      routes,
      stats,
      stampedIds,
      stamps,
      latestStampByPoi,
      favoriteIds,
      marks,
      journalEntries,
      runHydrate,
      searchSpots,
      getSpotDetail,
      toggleFavorite,
      savePoiNote,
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

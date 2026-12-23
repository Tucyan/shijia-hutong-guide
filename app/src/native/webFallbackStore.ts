import {
  escapeLikePattern,
  generateId,
  isPhotoMediaUri,
  makePoiRefUri,
  mapHutongRow,
  mapJournalMediaRow,
  mapPoiRow,
  mapRouteRow,
  mapStampRow,
  mapUserMarkRow,
  normalizePhotoUriList,
  nowIsoTimestamp,
  parsePoiRefUri,
  safeParseJson,
  splitSqlStatements,
  todayDateString,
} from '../db/sqlHelpers';
import { SCHEMA_SQL, SEED_SQL } from '../db/sqlAssets';
import type {
  HutongOverviewRecord,
  JournalMediaItem,
  JournalRecord,
  PoiDetailResult,
  PoiQueryFilter,
  PoiRecord,
  RecordStampInput,
  RepoHealth,
  RepoStats,
  RouteRecord,
  SaveJournalInput,
  SqlRow,
  StampRecord,
  UserMarkRecord,
} from '../db/types';
import { isVerifiedDisplayPoiId } from '../db/types';
import type {
  AspectRatioId,
  ExportTemplateId,
  StickerId,
} from '../types/models';

const STORAGE_KEY = 'shijia_hutong_web_db_v1';
const IDB_NAME = 'shijia_hutong_web_db';
const IDB_STORE = 'kv';
const IDB_KEY = 'state_v1';

interface WebStorageShape {
  userMarks: Record<string, UserMarkRecord>;
  stampRecords: StampRecord[];
  journalEntries: Array<{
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
  }>;
  journalMedia: JournalMediaItem[];
  journalStickers: Record<string, StickerId[]>;
  /** 一次性旧打卡照片入册迁移标记；为 true 后永不重新回填，确保删除不复活 */
  atlasPhotoMigrated?: boolean;
}

function emptyUserState(): WebStorageShape {
  return {
    userMarks: {},
    stampRecords: [],
    journalEntries: [],
    journalMedia: [],
    journalStickers: {},
    atlasPhotoMigrated: true,
  };
}

function normalizeUserState(parsed: Partial<WebStorageShape> | null): WebStorageShape {
  if (!parsed || typeof parsed !== 'object') {
    return emptyUserState();
  }
  const rawMarks =
    parsed.userMarks && typeof parsed.userMarks === 'object'
      ? parsed.userMarks
      : {};
  const normalizedMarks: Record<string, UserMarkRecord> = {};
  for (const [poiId, mark] of Object.entries(rawMarks)) {
    if (!mark || typeof mark !== 'object') continue;
    normalizedMarks[poiId] = {
      poiId: typeof mark.poiId === 'string' && mark.poiId ? mark.poiId : poiId,
      isFavorite: Boolean(mark.isFavorite),
      isVisited: Boolean(mark.isVisited),
      note: typeof mark.note === 'string' ? mark.note : '',
      photoUris: normalizePhotoUriList(
        (mark as Partial<UserMarkRecord>).photoUris,
      ).filter(uri => !isBlobUri(uri)),
      updatedAt:
        typeof mark.updatedAt === 'string' && mark.updatedAt
          ? mark.updatedAt
          : nowIsoTimestamp(),
    };
  }
  return {
    userMarks: normalizedMarks,
    stampRecords: Array.isArray(parsed.stampRecords) ? parsed.stampRecords : [],
    journalEntries: Array.isArray(parsed.journalEntries)
      ? parsed.journalEntries
      : [],
    journalMedia: Array.isArray(parsed.journalMedia) ? parsed.journalMedia : [],
    journalStickers:
      parsed.journalStickers && typeof parsed.journalStickers === 'object'
        ? parsed.journalStickers
        : {},
    atlasPhotoMigrated: parsed.atlasPhotoMigrated === true,
  };
}

function isBlobUri(uri: string): boolean {
  return /^blob:/i.test(uri.trim());
}

function assertPersistableWebPhotoUri(uri: string): string {
  const trimmed = uri.trim();
  if (!trimmed) {
    throw new Error('图片地址不能为空');
  }
  if (isBlobUri(trimmed)) {
    throw new Error('临时 blob 图片链接刷新后会失效，请重新选择图片后再保存');
  }
  return trimmed;
}

function cloneUserState(state: WebStorageShape): WebStorageShape {
  return JSON.parse(JSON.stringify(state)) as WebStorageShape;
}

interface MinimalIdbRequest<T = unknown> {
  result: T;
  error: { message?: string; name?: string } | null;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface MinimalIdbOpenRequest extends MinimalIdbRequest<MinimalIdbDatabase> {
  onupgradeneeded: (() => void) | null;
}

interface MinimalIdbStore {
  get(key: string): MinimalIdbRequest<unknown>;
  put(value: unknown, key: string): MinimalIdbRequest<unknown>;
}

interface MinimalIdbTx {
  objectStore(name: string): MinimalIdbStore;
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: { message?: string; name?: string } | null;
}

interface MinimalIdbDatabase {
  objectStoreNames: { contains(name: string): boolean };
  createObjectStore(name: string): unknown;
  transaction(storeName: string, mode: 'readonly' | 'readwrite'): MinimalIdbTx;
  close(): void;
}

function getIndexedDbFactory(): { open(name: string, version?: number): MinimalIdbOpenRequest } | null {
  const idb = (
    globalThis as {
      indexedDB?: { open?(name: string, version?: number): MinimalIdbOpenRequest };
    }
  ).indexedDB;
  if (!idb || typeof idb.open !== 'function') {
    return null;
  }
  return idb as { open(name: string, version?: number): MinimalIdbOpenRequest };
}

function openWebIdb(): Promise<MinimalIdbDatabase> {
  const factory = getIndexedDbFactory();
  if (!factory) {
    return Promise.reject(new Error('IndexedDB unavailable'));
  }
  return new Promise((resolve, reject) => {
    let req: MinimalIdbOpenRequest;
    try {
      req = factory.open(IDB_NAME, 1);
    } catch (err) {
      reject(err);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () =>
      reject(new Error(req.error?.message || '无法打开浏览器本地存储'));
  });
}

async function readIndexedDbState(): Promise<{
  available: boolean;
  data: Partial<WebStorageShape> | null;
}> {
  if (!getIndexedDbFactory()) {
    return { available: false, data: null };
  }
  let db: MinimalIdbDatabase | null = null;
  try {
    db = await openWebIdb();
    const raw = await new Promise<unknown>((resolve, reject) => {
      const tx = db!.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () =>
        reject(new Error(req.error?.message || '读取本地存储失败'));
    });
    if (raw && typeof raw === 'object') {
      return { available: true, data: raw as Partial<WebStorageShape> };
    }
    return { available: true, data: null };
  } catch {
    return { available: false, data: null };
  } finally {
    try {
      db?.close();
    } catch {
      // ignore close error
    }
  }
}

async function writeIndexedDbState(state: WebStorageShape): Promise<void> {
  const db = await openWebIdb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => {
        const errName = tx.error?.name ?? '';
        const msg =
          errName === 'QuotaExceededError'
            ? '浏览器本地存储空间不足，照片未能保存，请删除部分照片后重试'
            : tx.error?.message || '浏览器本地存储写入失败，本次更改未保存';
        reject(new Error(msg));
      };
      tx.onabort = () => {
        const errName = tx.error?.name ?? '';
        const msg =
          errName === 'QuotaExceededError'
            ? '浏览器本地存储空间不足，照片未能保存，请删除部分照片后重试'
            : tx.error?.message || '浏览器本地存储写入中止，本次更改未保存';
        reject(new Error(msg));
      };
    });
  } finally {
    try {
      db.close();
    } catch {
      // ignore close error
    }
  }
}

function getLocalStorage(): {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
} | null {
  try {
    const ls = (
      globalThis as {
        localStorage?: {
          getItem(k: string): string | null;
          setItem(k: string, v: string): void;
        };
      }
    ).localStorage;
    if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') {
      return ls;
    }
  } catch {
    // ignore restricted storage access
  }
  return null;
}

function readLocalStorageRaw(): Partial<WebStorageShape> | null {
  const ls = getLocalStorage();
  if (!ls) {
    return null;
  }
  try {
    const raw = ls.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as Partial<WebStorageShape>;
  } catch {
    return null;
  }
}

function writeLocalStorageOrThrow(state: WebStorageShape): void {
  const ls = getLocalStorage();
  if (!ls) {
    return;
  }
  try {
    ls.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    const name =
      typeof err === 'object' && err !== null && 'name' in err
        ? String((err as { name?: unknown }).name ?? '')
        : '';
    if (/QuotaExceeded/i.test(name)) {
      throw new Error('浏览器本地存储空间不足，照片未能保存，请删除部分照片后重试');
    }
    throw new Error('浏览器本地存储写入失败，本次更改未保存');
  }
}

/**
 * 解析 seed.sql 中的 INSERT INTO ... VALUES (...) 行，
 * 确保 Web 回退模式与 Android SQLite 严格共享同一份 seed.sql 单一事实源。
 */
export function parseSeedInsertStatements(seedSql: string): {
  hutongs: SqlRow[];
  pois: SqlRow[];
  routes: SqlRow[];
  routeStops: SqlRow[];
} {
  const result = {
    hutongs: [] as SqlRow[],
    pois: [] as SqlRow[],
    routes: [] as SqlRow[],
    routeStops: [] as SqlRow[],
  };

  for (const stmt of splitSqlStatements(seedSql)) {
    const match = stmt.match(
      /^INSERT\s+INTO\s+(\w+)\s*\(([\s\S]*?)\)\s*VALUES\s*([\s\S]*?)(?:\s+ON\s+CONFLICT[\s\S]*)?$/i,
    );
    if (!match) {
      continue;
    }
    const table = match[1].toLowerCase();
    const columns = match[2].split(',').map(c => c.trim());
    const tuples = parseValueTuples(match[3].trim());
    const rows = tuples.map(values => {
      const row: SqlRow = {};
      columns.forEach((col, i) => {
        row[col] = i < values.length ? values[i] : null;
      });
      return row;
    });
    if (table === 'hutongs') result.hutongs.push(...rows);
    if (table === 'pois') result.pois.push(...rows);
    if (table === 'routes') result.routes.push(...rows);
    if (table === 'route_stops') result.routeStops.push(...rows);
  }
  return result;
}

function parseValueTuples(valuesSql: string): Array<Array<string | number | null>> {
  const tuples: Array<Array<string | number | null>> = [];
  let i = 0;
  const n = valuesSql.length;

  while (i < n) {
    while (i < n && /[\s,]/.test(valuesSql[i])) i += 1;
    if (i >= n || valuesSql[i] !== '(') break;
    i += 1; // skip '('

    const row: Array<string | number | null> = [];
    let token = '';
    let inString = false;

    while (i < n) {
      const ch = valuesSql[i];
      if (inString) {
        if (ch === "'" && valuesSql[i + 1] === "'") {
          token += "'";
          i += 2;
          continue;
        }
        if (ch === "'") {
          inString = false;
          i += 1;
          continue;
        }
        token += ch;
        i += 1;
        continue;
      }

      if (ch === "'") {
        inString = true;
        i += 1;
        continue;
      }

      if (ch === ',' || ch === ')') {
        row.push(decodeSqlLiteral(token));
        token = '';
        i += 1;
        if (ch === ')') break;
        continue;
      }

      token += ch;
      i += 1;
    }

    tuples.push(row);
  }
  return tuples;
}

function decodeSqlLiteral(raw: string): string | number | null {
  const trimmed = raw.trim();
  if (!trimmed || /^NULL$/i.test(trimmed)) {
    return null;
  }
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return trimmed;
}

/**
 * Web 预览 / 无原生 SQLite 环境回退数据仓库
 * - 字典表（hutongs/pois/routes/route_stops）直接解析自 seed.sql
 * - 用户数据（收藏、短笔记、打卡记录、手记及贴纸）持久化至 localStorage（无 localStorage 时驻留内存）
 */
export class WebFallbackDataStore {
  private initialized = false;
  private useIndexedDb = false;
  private hutongs: HutongOverviewRecord[] = [];
  private pois: PoiRecord[] = [];
  private routes: Array<Omit<RouteRecord, 'stops'>> = [];
  private routeStops: Array<{
    routeId: string;
    stopOrder: number;
    poiId: string;
    tip: string | null;
  }> = [];
  private userState: WebStorageShape = emptyUserState();

  readonly backend = 'web-fallback' as const;

  async init(): Promise<void> {
    const parsed = parseSeedInsertStatements(SEED_SQL);
    this.hutongs = parsed.hutongs.map(mapHutongRow);
    this.pois = parsed.pois.map(mapPoiRow);
    this.routes = parsed.routes.map(mapRouteRow);
    this.routeStops = parsed.routeStops.map(r => ({
      routeId: String(r.route_id ?? ''),
      stopOrder: Number(r.stop_order ?? 0),
      poiId: String(r.poi_id ?? ''),
      tip: typeof r.tip === 'string' ? r.tip : null,
    }));

    // 非破坏初始化：优先从 IndexedDB 读取，其次迁移旧 localStorage 数据
    if (!this.initialized) {
      const idbResult = await readIndexedDbState();
      this.useIndexedDb = idbResult.available;
      let loadedFromLegacyLs = false;
      let raw: Partial<WebStorageShape> | null = idbResult.data;
      if (!raw) {
        raw = readLocalStorageRaw();
        if (raw) {
          loadedFromLegacyLs = true;
        }
      }
      this.userState = normalizeUserState(raw);
      const migrated = this.migrateLegacyStampPhotosOnce();
      this.userState.stampRecords = this.userState.stampRecords.filter(
        stamp => stamp.photoUri?.trim() && this.userState.userMarks[stamp.poiId]?.photoUris.length,
      );
      this.initialized = true;
      if (migrated || (this.useIndexedDb && loadedFromLegacyLs)) {
        try {
          await this.persistState(this.userState);
        } catch {
          // 启动迁移持久化失败时不阻断页面加载，但保留内存状态供用户清理后保存
        }
      }
    }
  }

  /**
   * 一次性迁移旧版 Web 数据中的打卡照片到图鉴相册（排除失效 blob: URL）。
   * 完成后置 atlasPhotoMigrated=true，后续删除操作不会复活已删照片。
   */
  private migrateLegacyStampPhotosOnce(): boolean {
    if (this.userState.atlasPhotoMigrated) {
      return false;
    }
    const sortedStamps = [...this.userState.stampRecords].sort((a, b) =>
      b.stampedAt.localeCompare(a.stampedAt),
    );
    const now = nowIsoTimestamp();
    for (const stamp of sortedStamps) {
      const uri = stamp.photoUri?.trim() ?? '';
      if (!uri || isBlobUri(uri)) continue;
      if (!this.pois.some(p => p.id === stamp.poiId)) continue;
      const existing = this.userState.userMarks[stamp.poiId] ?? {
        poiId: stamp.poiId,
        isFavorite: false,
        isVisited: true,
        note: '',
        photoUris: [],
        updatedAt: now,
      };
      if (!existing.photoUris.includes(uri)) {
        existing.photoUris = [...existing.photoUris, uri];
      }
      existing.isVisited = true;
      this.userState.userMarks[stamp.poiId] = existing;
    }
    this.userState.atlasPhotoMigrated = true;
    return true;
  }

  private async persistState(state: WebStorageShape): Promise<void> {
    if (this.useIndexedDb) {
      await writeIndexedDbState(state);
      return;
    }
    writeLocalStorageOrThrow(state);
  }

  private async commitMutation<T>(mutate: () => T): Promise<T> {
    const prevSnapshot = cloneUserState(this.userState);
    let result: T;
    try {
      result = mutate();
      await this.persistState(this.userState);
      return result;
    } catch (err) {
      this.userState = prevSnapshot;
      throw err;
    }
  }

  async getHealth(): Promise<RepoHealth> {
    const tableNames = [
      ...SCHEMA_SQL.matchAll(/CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+(\w+)/gi),
    ].map(m => m[1]);
    return {
      backend: this.backend,
      initialized: this.initialized,
      tableNames,
      poiCount: this.pois.length,
      verifiedPoiCount: this.pois.filter(p => p.isDisplaySpot).length,
    };
  }

  async getHutongOverview(hutongId = 'H01'): Promise<HutongOverviewRecord | null> {
    return this.hutongs.find(h => h.id === hutongId) ?? null;
  }

  async listPois(filter: PoiQueryFilter = {}): Promise<PoiRecord[]> {
    const q = filter.q?.trim().toLowerCase() ?? '';
    const safeLike = q ? escapeLikePattern(q) : '';
    void safeLike; // kept for parity documentation

    return this.pois.filter(poi => {
      if (!filter.includeUnverified && !poi.isDisplaySpot) return false;
      if (filter.factStatus && poi.factStatus !== filter.factStatus) return false;
      if (filter.category && poi.category !== filter.category) return false;
      if (filter.accessType && poi.accessType !== filter.accessType) return false;
      if (filter.side && poi.side !== filter.side) return false;
      if (filter.coordStatus && poi.coordStatus !== filter.coordStatus) return false;

      const mark = this.userState.userMarks[poi.id];
      if (filter.favoriteOnly && !mark?.isFavorite) return false;
      if (filter.visitedOnly && !mark?.isVisited) return false;

      if (q) {
        const hay = [
          poi.name,
          poi.houseNumber,
          poi.oldHouseNumber ?? '',
          poi.category,
          poi.summary,
          poi.story,
          ...poi.aliases,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  async getPoiDetail(
    id: string,
    options: { includeUnverified?: boolean } = {},
  ): Promise<PoiDetailResult | null> {
    const poi = this.pois.find(p => p.id === id);
    if (!poi) return null;
    if (!options.includeUnverified && !poi.isDisplaySpot) return null;

    const mark = this.userState.userMarks[id] ?? null;
    const stamps = this.userState.stampRecords
      .filter(s => s.poiId === id)
      .sort((a, b) => b.stampedAt.localeCompare(a.stampedAt));

    const routes = (await this.listRoutes(options))
      .map(route => {
        const idx = route.stops.findIndex(st => st.poiId === id);
        if (idx === -1) return null;
        return {
          routeId: route.id,
          title: route.title,
          stopOrder: route.stops[idx].stopOrder,
          tip: route.stops[idx].tip,
          prevPoiId: idx > 0 ? route.stops[idx - 1].poiId : null,
          nextPoiId: idx < route.stops.length - 1 ? route.stops[idx + 1].poiId : null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { poi, mark, stamps, routes };
  }

  async listRoutes(
    options: { includeUnverified?: boolean } = {},
  ): Promise<RouteRecord[]> {
    const poiMap = new Map(this.pois.map(p => [p.id, p]));
    return this.routes.map(route => {
      const stops = this.routeStops
        .filter(st => st.routeId === route.id)
        .sort((a, b) => a.stopOrder - b.stopOrder)
        .filter(st => {
          if (options.includeUnverified) return true;
          return isVerifiedDisplayPoiId(st.poiId);
        })
        .map(st => {
          const poi = poiMap.get(st.poiId);
          return {
            routeId: st.routeId,
            stopOrder: st.stopOrder,
            poiId: st.poiId,
            tip: st.tip,
            poiName: poi?.name,
            houseNumber: poi?.houseNumber,
            factStatus: poi?.factStatus,
          };
        });
      return { ...route, stops };
    });
  }

  async getStats(): Promise<RepoStats> {
    const verified = this.pois.filter(p => p.factStatus === 'verified');
    const partial = this.pois.filter(p => p.factStatus === 'partial');
    const conflict = this.pois.filter(p => p.factStatus === 'conflict');
    const withCoords = this.pois.filter(
      p => p.coordStatus === 'osm_node' || p.coordStatus === 'osm_centroid',
    );
    const stampedDisplay = new Set(
      this.userState.stampRecords
        .map(s => s.poiId)
        .filter(id => isVerifiedDisplayPoiId(id)),
    );
    const favCount = Object.values(this.userState.userMarks).filter(
      m => m.isFavorite && isVerifiedDisplayPoiId(m.poiId),
    ).length;

    return {
      candidateTotal: this.pois.length,
      verifiedCount: verified.length,
      partialCount: partial.length,
      conflictCount: conflict.length,
      withCoordsCount: withCoords.length,
      rangePendingCount: this.pois.length - withCoords.length,
      displayStampedCount: stampedDisplay.size,
      favoriteCount: favCount,
      stampRecordCount: this.userState.stampRecords.length,
      journalCount: this.userState.journalEntries.length,
    };
  }

  async getUserMark(poiId: string): Promise<UserMarkRecord | null> {
    const mark = this.userState.userMarks[poiId];
    return mark ? { ...mark, photoUris: [...mark.photoUris] } : null;
  }

  async listUserMarks(): Promise<UserMarkRecord[]> {
    return Object.values(this.userState.userMarks).map(m => ({
      ...m,
      photoUris: [...m.photoUris],
    }));
  }

  private assertPoiExists(poiId: string): void {
    if (!this.pois.some(p => p.id === poiId)) {
      throw new Error(`FOREIGN KEY constraint failed: unknown poi_id ${poiId}`);
    }
  }

  private applyMarkPatch(
    poiId: string,
    patch: Partial<
      Pick<UserMarkRecord, 'isFavorite' | 'isVisited' | 'note' | 'photoUris'>
    >,
  ): UserMarkRecord {
    this.assertPoiExists(poiId);
    const prev = this.userState.userMarks[poiId] ?? {
      poiId,
      isFavorite: false,
      isVisited: false,
      note: '',
      photoUris: [],
      updatedAt: nowIsoTimestamp(),
    };
    const nextPhotoUris =
      patch.photoUris !== undefined
        ? normalizePhotoUriList(patch.photoUris).map(assertPersistableWebPhotoUri)
        : [...prev.photoUris];
    const next: UserMarkRecord = {
      ...prev,
      isFavorite: patch.isFavorite ?? prev.isFavorite,
      isVisited: patch.isVisited ?? prev.isVisited,
      note: patch.note ?? prev.note,
      photoUris: nextPhotoUris,
      updatedAt: nowIsoTimestamp(),
    };
    this.userState.userMarks[poiId] = next;
    return { ...next, photoUris: [...next.photoUris] };
  }

  async setFavorite(poiId: string, isFavorite: boolean): Promise<UserMarkRecord> {
    return this.commitMutation(() => this.applyMarkPatch(poiId, { isFavorite }));
  }

  async setVisited(poiId: string, isVisited: boolean): Promise<UserMarkRecord> {
    return this.commitMutation(() => this.applyMarkPatch(poiId, { isVisited }));
  }

  async setPoiNote(poiId: string, note: string): Promise<UserMarkRecord> {
    return this.commitMutation(() => this.applyMarkPatch(poiId, { note }));
  }

  async setPoiPhotos(
    poiId: string,
    photoUris: string[],
  ): Promise<UserMarkRecord> {
    return this.commitMutation(() => {
      const photos = normalizePhotoUriList(photoUris);
      if (photos.length) return this.applyMarkPatch(poiId, { photoUris: photos });
      this.userState.stampRecords = this.userState.stampRecords.filter(
        stamp => stamp.poiId !== poiId,
      );
      return this.applyMarkPatch(poiId, { photoUris: [], isVisited: false });
    });
  }

  async recordStamp(input: RecordStampInput): Promise<StampRecord> {
    this.assertPoiExists(input.poiId);
    const geoSource = input.geoSource ?? 'none';
    const hasCoords =
      geoSource !== 'none' &&
      typeof input.lat === 'number' &&
      typeof input.lng === 'number';
    if (geoSource === 'none' && (input.lat != null || input.lng != null)) {
      throw new Error('CHECK constraint failed: geo_source=none requires NULL lat/lng');
    }
    if (geoSource !== 'none' && !hasCoords) {
      throw new Error('CHECK constraint failed: lat/lng required when geo_source is set');
    }
    const cleanPhoto =
      input.photoUri && input.photoUri.trim().length > 0
        ? assertPersistableWebPhotoUri(input.photoUri)
        : null;
    return this.commitMutation(() => {
      if (!cleanPhoto) throw new Error('至少需要一张照片才能打卡');
      const record: StampRecord = {
        id: input.id ?? generateId('stamp'),
        poiId: input.poiId,
        photoUri: cleanPhoto,
        caption: input.caption ?? '',
        stampColor: input.stampColor,
        stampedAt: input.stampedAt ?? nowIsoTimestamp(),
        lat: hasCoords ? input.lat! : null,
        lng: hasCoords ? input.lng! : null,
        geoSource,
      };
      this.userState.stampRecords.push(record);
      const existingPhotos = this.userState.userMarks[input.poiId]?.photoUris ?? [];
      const nextPhotos = existingPhotos.includes(cleanPhoto)
        ? existingPhotos
        : [...existingPhotos, cleanPhoto];
      this.applyMarkPatch(input.poiId, {
        isVisited: true,
        photoUris: nextPhotos,
      });

      return record;
    });
  }

  async listStamps(poiId?: string): Promise<StampRecord[]> {
    const list = poiId
      ? this.userState.stampRecords.filter(s => s.poiId === poiId)
      : [...this.userState.stampRecords];
    return list.sort((a, b) => b.stampedAt.localeCompare(a.stampedAt));
  }

  async getLatestStampByPoi(): Promise<Record<string, StampRecord>> {
    const map: Record<string, StampRecord> = {};
    for (const st of await this.listStamps()) {
      if (!map[st.poiId]) {
        map[st.poiId] = st;
      }
    }
    return map;
  }

  async getStampedPoiIds(
    options: { includeUnverified?: boolean } = {},
  ): Promise<string[]> {
    const ids = new Set<string>();
    for (const st of this.userState.stampRecords) {
      if (options.includeUnverified || isVerifiedDisplayPoiId(st.poiId)) {
        ids.add(st.poiId);
      }
    }
    return [...ids];
  }

  async deleteStamp(id: string): Promise<boolean> {
    const exists = this.userState.stampRecords.some(s => s.id === id);
    if (!exists) return false;
    await this.commitMutation(() => {
      this.userState.stampRecords = this.userState.stampRecords.filter(
        s => s.id !== id,
      );
    });
    return true;
  }

  async saveJournalEntry(input: SaveJournalInput): Promise<JournalRecord> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new Error('CHECK constraint failed: journal title cannot be empty');
    }
    const now = nowIsoTimestamp();
    const id = input.id ?? generateId('journal');
    await this.commitMutation(() => {
      const existing = this.userState.journalEntries.find(e => e.id === id);
      const entry = {
        id,
        title: cleanTitle,
        body: input.body,
        routeId: input.routeId ?? null,
        moodTags: [...(input.moodTags ?? [])],
        weatherTag: input.weatherTag ?? null,
        templateId: input.templateId ?? 'editorial_paper',
        aspectRatio: input.aspectRatio ?? '3:4',
        visitDate: input.visitDate ?? todayDateString(),
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };

      if (existing) {
        this.userState.journalEntries = this.userState.journalEntries.map(e =>
          e.id === id ? entry : e,
        );
      } else {
        this.userState.journalEntries = [entry, ...this.userState.journalEntries];
      }

      // 重建关联媒体与无图点位引用
      this.userState.journalMedia = this.userState.journalMedia.filter(
        m => m.entryId !== id,
      );
      const newMedia: JournalMediaItem[] = [];
      let order = 1;
      const photoPoiSet = new Set<string>();
      for (const ph of input.photos ?? []) {
        const uri = ph.photoUri.trim();
        if (!uri) continue;
        if (ph.poiId) photoPoiSet.add(ph.poiId);
        newMedia.push({
          id: generateId('jmedia'),
          entryId: id,
          poiId: ph.poiId ?? null,
          photoUri: uri,
          caption: ph.caption ?? '',
          sortOrder: order,
          isPhoto: isPhotoMediaUri(uri),
        });
        order += 1;
      }
      for (const poiId of input.poiIds ?? []) {
        if (photoPoiSet.has(poiId)) continue;
        if (!this.pois.some(p => p.id === poiId)) continue;
        newMedia.push({
          id: generateId('jref'),
          entryId: id,
          poiId,
          photoUri: makePoiRefUri(poiId),
          caption: 'poi_link',
          sortOrder: order,
          isPhoto: false,
        });
        order += 1;
      }
      this.userState.journalMedia.push(...newMedia);

      if (input.stickers) {
        this.userState.journalStickers[id] = [...input.stickers];
      }
    });

    const saved = await this.getJournalEntry(id);
    if (!saved) {
      throw new Error('Failed to load saved journal entry');
    }
    return saved;
  }

  async getJournalEntry(id: string): Promise<JournalRecord | null> {
    const entry = this.userState.journalEntries.find(e => e.id === id);
    if (!entry) return null;
    const media = this.userState.journalMedia
      .filter(m => m.entryId === id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const poiIds = Array.from(
      new Set(
        media
          .map(m => m.poiId ?? parsePoiRefUri(m.photoUri))
          .filter((v): v is string => Boolean(v)),
      ),
    );
    return {
      ...entry,
      poiIds,
      media: media.filter(m => m.isPhoto),
      stickers: this.userState.journalStickers[id] ?? [],
    };
  }

  async listJournalEntries(): Promise<JournalRecord[]> {
    const sorted = [...this.userState.journalEntries].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    const out: JournalRecord[] = [];
    for (const entry of sorted) {
      const full = await this.getJournalEntry(entry.id);
      if (full) out.push(full);
    }
    return out;
  }

  async deleteJournalEntry(id: string): Promise<boolean> {
    const exists = this.userState.journalEntries.some(e => e.id === id);
    if (!exists) return false;
    await this.commitMutation(() => {
      this.userState.journalEntries = this.userState.journalEntries.filter(
        e => e.id !== id,
      );
      this.userState.journalMedia = this.userState.journalMedia.filter(
        m => m.entryId !== id,
      );
      delete this.userState.journalStickers[id];
    });
    return true;
  }

  /**
   * 仅供开发或单元测试使用的校验辅助（不导出给生产 UI）
   */
  _debugMapHelpers() {
    return { mapUserMarkRow, mapStampRow, mapJournalMediaRow, safeParseJson };
  }
}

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
}

function emptyUserState(): WebStorageShape {
  return {
    userMarks: {},
    stampRecords: [],
    journalEntries: [],
    journalMedia: [],
    journalStickers: {},
  };
}

function readLocalStorage(): WebStorageShape {
  try {
    const ls = (
      globalThis as { localStorage?: { getItem(k: string): string | null } }
    ).localStorage;
    if (!ls) {
      return emptyUserState();
    }
    const raw = ls.getItem(STORAGE_KEY);
    if (!raw) {
      return emptyUserState();
    }
    const parsed = JSON.parse(raw) as Partial<WebStorageShape>;
    return {
      userMarks: parsed.userMarks ?? {},
      stampRecords: Array.isArray(parsed.stampRecords) ? parsed.stampRecords : [],
      journalEntries: Array.isArray(parsed.journalEntries)
        ? parsed.journalEntries
        : [],
      journalMedia: Array.isArray(parsed.journalMedia) ? parsed.journalMedia : [],
      journalStickers: parsed.journalStickers ?? {},
    };
  } catch {
    return emptyUserState();
  }
}

function writeLocalStorage(state: WebStorageShape): void {
  try {
    const ls = (
      globalThis as { localStorage?: { setItem(k: string, v: string): void } }
    ).localStorage;
    if (ls) {
      ls.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // ignore storage quota errors in restricted web previews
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

    // 非破坏初始化：保留已存在的用户收藏/打卡/手记数据
    if (!this.initialized) {
      this.userState = readLocalStorage();
      this.initialized = true;
    }
  }

  private persist(): void {
    writeLocalStorage(this.userState);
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
    return this.userState.userMarks[poiId] ?? null;
  }

  async listUserMarks(): Promise<UserMarkRecord[]> {
    return Object.values(this.userState.userMarks);
  }

  private assertPoiExists(poiId: string): void {
    if (!this.pois.some(p => p.id === poiId)) {
      throw new Error(`FOREIGN KEY constraint failed: unknown poi_id ${poiId}`);
    }
  }

  private upsertMark(
    poiId: string,
    patch: Partial<Pick<UserMarkRecord, 'isFavorite' | 'isVisited' | 'note'>>,
  ): UserMarkRecord {
    this.assertPoiExists(poiId);
    const prev = this.userState.userMarks[poiId] ?? {
      poiId,
      isFavorite: false,
      isVisited: false,
      note: '',
      updatedAt: nowIsoTimestamp(),
    };
    const next: UserMarkRecord = {
      ...prev,
      ...patch,
      updatedAt: nowIsoTimestamp(),
    };
    this.userState.userMarks[poiId] = next;
    this.persist();
    return next;
  }

  async setFavorite(poiId: string, isFavorite: boolean): Promise<UserMarkRecord> {
    return this.upsertMark(poiId, { isFavorite });
  }

  async setVisited(poiId: string, isVisited: boolean): Promise<UserMarkRecord> {
    return this.upsertMark(poiId, { isVisited });
  }

  async setPoiNote(poiId: string, note: string): Promise<UserMarkRecord> {
    return this.upsertMark(poiId, { note });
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
        ? input.photoUri.trim()
        : null;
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
    this.upsertMark(input.poiId, { isVisited: true });
    this.persist();
    return record;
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
    const before = this.userState.stampRecords.length;
    this.userState.stampRecords = this.userState.stampRecords.filter(
      s => s.id !== id,
    );
    const changed = this.userState.stampRecords.length !== before;
    if (changed) this.persist();
    return changed;
  }

  async saveJournalEntry(input: SaveJournalInput): Promise<JournalRecord> {
    const cleanTitle = input.title.trim();
    if (!cleanTitle) {
      throw new Error('CHECK constraint failed: journal title cannot be empty');
    }
    const now = nowIsoTimestamp();
    const id = input.id ?? generateId('journal');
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
    this.persist();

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
    const before = this.userState.journalEntries.length;
    this.userState.journalEntries = this.userState.journalEntries.filter(
      e => e.id !== id,
    );
    this.userState.journalMedia = this.userState.journalMedia.filter(
      m => m.entryId !== id,
    );
    delete this.userState.journalStickers[id];
    const changed = this.userState.journalEntries.length !== before;
    if (changed) this.persist();
    return changed;
  }

  /**
   * 仅供开发或单元测试使用的校验辅助（不导出给生产 UI）
   */
  _debugMapHelpers() {
    return { mapUserMarkRow, mapStampRow, mapJournalMediaRow, safeParseJson };
  }
}

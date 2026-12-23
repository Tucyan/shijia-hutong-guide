import { createSqliteExecutor } from '../native/sqlite';
import { WebFallbackDataStore } from '../native/webFallbackStore';
import { SCHEMA_SQL, SEED_SQL } from './sqlAssets';
import {
  escapeLikePattern,
  generateId,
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
} from './sqlHelpers';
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
  SqlParam,
  SqlRow,
  SqliteExecutor,
  StampRecord,
  UserMarkRecord,
} from './types';
import { VERIFIED_DISPLAY_POI_IDS, isVerifiedDisplayPoiId } from './types';
import type {
  AspectRatioId,
  ExportTemplateId,
  StickerId,
} from '../types/models';

const STICKERS_META_PREFIX = 'journal_stickers:';

/**
 * 《史家胡同 · 漫游志》统一数据仓库（Offline-First）
 * - Android 端使用真实本地 SQLite（8 张物理表 + PRAGMA foreign_keys = ON + 事务内非破坏式 upsert）
 * - 测试环境可注入自定义 SqliteExecutor（如 Node 24 内置 node:sqlite）
 * - Web 预览或无原生模块环境自动回退到 WebFallbackDataStore（直接解析 seed.sql + localStorage）
 * - 图鉴及交互查询默认只返回调研表 fact_status = 'verified' 的 10 处点位
 */
export class DataRepository {
  private readonly executor: SqliteExecutor | null;
  private readonly webFallback: WebFallbackDataStore | null;
  private readonly memoryMeta = new Map<string, string>();
  private initialized = false;
  private initPromise: Promise<void> | null = null;

  constructor(executor?: SqliteExecutor | null) {
    if (executor === undefined) {
      this.executor = createSqliteExecutor();
    } else {
      this.executor = executor;
    }
    this.webFallback = this.executor ? null : new WebFallbackDataStore();
  }

  get backend(): 'android-sqlite' | 'web-fallback' | 'custom-sqlite' {
    return this.executor ? this.executor.backend : 'web-fallback';
  }

  /**
   * 幂等、非破坏式初始化：
   * - 建表使用 CREATE TABLE IF NOT EXISTS（8 张物理表）
   * - 种子导入在单事务内使用 ON CONFLICT DO UPDATE（绝不 DROP/DELETE/REPLACE pois）
   */
  async init(): Promise<void> {
    if (this.initialized) {
      return;
    }
    if (this.initPromise) {
      return this.initPromise;
    }
    this.initPromise = this.runInit().finally(() => {
      this.initPromise = null;
    });
    return this.initPromise;
  }

  private async runInit(): Promise<void> {
    if (this.webFallback) {
      await this.webFallback.init();
      this.initialized = true;
      return;
    }
    const db = this.executor!;
    await db.exec('PRAGMA foreign_keys = ON');

    for (const stmt of splitSqlStatements(SCHEMA_SQL)) {
      await db.exec(stmt);
    }

    await this.migrateUserMarksPhotoColumn(db);

    await db.transaction(async () => {
      for (const stmt of splitSqlStatements(SEED_SQL)) {
        if (/^PRAGMA\s+/i.test(stmt)) {
          continue;
        }
        await db.exec(stmt);
      }
    });

    this.initialized = true;
  }

  /**
   * 非破坏迁移：兼容旧版 8 表数据库（user_marks 尚无 photo_uris_json 字段）。
   * - 仅当列缺失时执行 ALTER TABLE，并一次性将已有 stamp_records 的有效照片按最新优先迁入相册。
   * - 后续启动检测到列已存在则跳过迁移，确保用户从图鉴删除过的打卡照片永不复活。
   */
  private async migrateUserMarksPhotoColumn(db: SqliteExecutor): Promise<void> {
    const columns = await db.all<SqlRow>('PRAGMA table_info(user_marks)');
    const hasColumn = columns.some(
      col => String(col.name ?? '') === 'photo_uris_json',
    );
    if (hasColumn) {
      return;
    }

    await db.transaction(async () => {
      await db.exec(
        "ALTER TABLE user_marks ADD COLUMN photo_uris_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(photo_uris_json) = 1)",
      );

      const stampRows = await db.all<SqlRow>(
        'SELECT poi_id, photo_uri FROM stamp_records WHERE photo_uri IS NOT NULL AND length(trim(photo_uri)) > 0 ORDER BY stamped_at DESC, id DESC',
      );
      const photosByPoi = new Map<string, string[]>();
      for (const row of stampRows) {
        const poiId = String(row.poi_id ?? '').trim();
        const uri = typeof row.photo_uri === 'string' ? row.photo_uri.trim() : '';
        if (!poiId || !uri) {
          continue;
        }
        const list = photosByPoi.get(poiId) ?? [];
        if (!list.includes(uri)) {
          list.push(uri);
          photosByPoi.set(poiId, list);
        }
      }

      const migratedAt = nowIsoTimestamp();
      for (const [poiId, uris] of photosByPoi.entries()) {
        await db.run(
          `
          INSERT INTO user_marks (poi_id, is_favorite, is_visited, note, photo_uris_json, updated_at)
          VALUES (?, 0, 1, '', ?, ?)
          ON CONFLICT(poi_id) DO UPDATE SET
            is_visited = 1,
            photo_uris_json = excluded.photo_uris_json
          `,
          [poiId, JSON.stringify(uris), migratedAt],
        );
      }
    });
  }

  /**
   * 允许在升级或调试时手动重新执行非破坏式 seed upsert，验证用户数据不被覆盖。
   */
  async reseedNonDestructive(): Promise<void> {
    await this.init();
    if (this.webFallback) {
      await this.webFallback.init();
      return;
    }
    const db = this.executor!;
    await db.exec('PRAGMA foreign_keys = ON');
    await this.migrateUserMarksPhotoColumn(db);
    await db.transaction(async () => {
      for (const stmt of splitSqlStatements(SEED_SQL)) {
        if (/^PRAGMA\s+/i.test(stmt)) {
          continue;
        }
        await db.exec(stmt);
      }
    });
  }

  private async ensureReady(): Promise<void> {
    if (!this.initialized) {
      await this.init();
    }
  }

  private async readStickers(entryId: string): Promise<StickerId[]> {
    const key = `${STICKERS_META_PREFIX}${entryId}`;
    const raw = this.executor?.getMeta
      ? await this.executor.getMeta(key)
      : this.memoryMeta.get(key) ?? null;
    const parsed = safeParseJson<unknown>(raw, []);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is StickerId => typeof x === 'string')
      : [];
  }

  private async writeStickers(
    entryId: string,
    stickers: StickerId[],
  ): Promise<void> {
    const key = `${STICKERS_META_PREFIX}${entryId}`;
    const value = JSON.stringify(stickers);
    if (this.executor?.setMeta) {
      await this.executor.setMeta(key, value);
    } else {
      this.memoryMeta.set(key, value);
    }
  }

  private async deleteStickers(entryId: string): Promise<void> {
    const key = `${STICKERS_META_PREFIX}${entryId}`;
    if (this.executor?.removeMeta) {
      await this.executor.removeMeta(key);
    } else {
      this.memoryMeta.delete(key);
    }
  }

  async getHealth(): Promise<RepoHealth> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getHealth();
    }
    const db = this.executor!;
    const tableRows = await db.all<SqlRow>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name != 'android_metadata' ORDER BY name",
    );
    const countRows = await db.all<SqlRow>('SELECT COUNT(*) AS cnt FROM pois');
    const placeholders = VERIFIED_DISPLAY_POI_IDS.map(() => '?').join(',');
    const verifiedRows = await db.all<SqlRow>(
      `SELECT COUNT(*) AS cnt FROM pois WHERE fact_status = 'verified' AND id IN (${placeholders})`,
      [...VERIFIED_DISPLAY_POI_IDS],
    );
    return {
      backend: db.backend,
      initialized: this.initialized,
      tableNames: tableRows.map(r => String(r.name ?? '')),
      poiCount: Number(countRows[0]?.cnt ?? 0),
      verifiedPoiCount: Number(verifiedRows[0]?.cnt ?? 0),
    };
  }

  async getHutongOverview(
    hutongId = 'H01',
  ): Promise<HutongOverviewRecord | null> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getHutongOverview(hutongId);
    }
    const rows = await this.executor!.all<SqlRow>(
      'SELECT * FROM hutongs WHERE id = ? LIMIT 1',
      [hutongId],
    );
    return rows.length > 0 ? mapHutongRow(rows[0]) : null;
  }

  async listPois(filter: PoiQueryFilter = {}): Promise<PoiRecord[]> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.listPois(filter);
    }

    const where: string[] = [];
    const params: SqlParam[] = [];
    const joins: string[] = [];

    if (filter.favoriteOnly || filter.visitedOnly) {
      joins.push('INNER JOIN user_marks um ON um.poi_id = p.id');
      if (filter.favoriteOnly) where.push('um.is_favorite = 1');
      if (filter.visitedOnly) where.push('um.is_visited = 1');
    }

    if (!filter.includeUnverified) {
      const placeholders = VERIFIED_DISPLAY_POI_IDS.map(() => '?').join(',');
      where.push(`p.fact_status = 'verified' AND p.id IN (${placeholders})`);
      params.push(...VERIFIED_DISPLAY_POI_IDS);
    }

    if (filter.factStatus) {
      where.push('p.fact_status = ?');
      params.push(filter.factStatus);
    }
    if (filter.category) {
      where.push('p.category = ?');
      params.push(filter.category);
    }
    if (filter.accessType) {
      where.push('p.access_type = ?');
      params.push(filter.accessType);
    }
    if (filter.side) {
      where.push('p.side = ?');
      params.push(filter.side);
    }
    if (filter.coordStatus) {
      where.push('p.coord_status = ?');
      params.push(filter.coordStatus);
    }

    if (filter.q && filter.q.trim()) {
      const pattern = escapeLikePattern(filter.q);
      where.push(
        "(p.name LIKE ? ESCAPE '\\' OR p.aliases_json LIKE ? ESCAPE '\\' OR p.house_number LIKE ? ESCAPE '\\' OR COALESCE(p.old_house_number, '') LIKE ? ESCAPE '\\' OR p.category LIKE ? ESCAPE '\\' OR p.summary LIKE ? ESCAPE '\\' OR p.story LIKE ? ESCAPE '\\')",
      );
      params.push(
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
        pattern,
      );
    }

    const sql = `
      SELECT p.*
      FROM pois p
      ${joins.join(' ')}
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY p.id ASC
    `;
    const rows = await this.executor!.all<SqlRow>(sql, params);
    return rows.map(mapPoiRow);
  }

  async getPoiDetail(
    id: string,
    options: { includeUnverified?: boolean } = {},
  ): Promise<PoiDetailResult | null> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getPoiDetail(id, options);
    }

    const rows = await this.executor!.all<SqlRow>(
      'SELECT * FROM pois WHERE id = ? LIMIT 1',
      [id],
    );
    if (rows.length === 0) return null;
    const poi = mapPoiRow(rows[0]);
    if (!options.includeUnverified && !poi.isDisplaySpot) {
      return null;
    }

    const mark = await this.getUserMark(id);
    const stamps = await this.listStamps(id);
    const allRoutes = await this.listRoutes(options);
    const routes = allRoutes
      .map(route => {
        const idx = route.stops.findIndex(st => st.poiId === id);
        if (idx === -1) return null;
        return {
          routeId: route.id,
          title: route.title,
          stopOrder: route.stops[idx].stopOrder,
          tip: route.stops[idx].tip,
          prevPoiId: idx > 0 ? route.stops[idx - 1].poiId : null,
          nextPoiId:
            idx < route.stops.length - 1 ? route.stops[idx + 1].poiId : null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    return { poi, mark, stamps, routes };
  }

  async listRoutes(
    options: { includeUnverified?: boolean } = {},
  ): Promise<RouteRecord[]> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.listRoutes(options);
    }
    const routeRows = await this.executor!.all<SqlRow>(
      'SELECT * FROM routes ORDER BY id ASC',
    );
    const stopRows = await this.executor!.all<SqlRow>(
      `
      SELECT rs.route_id, rs.stop_order, rs.poi_id, rs.tip,
             p.name AS poi_name, p.house_number, p.fact_status
      FROM route_stops rs
      INNER JOIN pois p ON p.id = rs.poi_id
      ORDER BY rs.route_id ASC, rs.stop_order ASC
      `,
    );

    return routeRows.map(r => {
      const base = mapRouteRow(r);
      const stops = stopRows
        .filter(sr => String(sr.route_id ?? '') === base.id)
        .filter(sr => {
          if (options.includeUnverified) return true;
          return (
            String(sr.fact_status ?? '') === 'verified' &&
            isVerifiedDisplayPoiId(String(sr.poi_id ?? ''))
          );
        })
        .map(sr => ({
          routeId: base.id,
          stopOrder: Number(sr.stop_order ?? 0),
          poiId: String(sr.poi_id ?? ''),
          tip: typeof sr.tip === 'string' ? sr.tip : null,
          poiName: typeof sr.poi_name === 'string' ? sr.poi_name : undefined,
          houseNumber:
            typeof sr.house_number === 'string' ? sr.house_number : undefined,
          factStatus:
            typeof sr.fact_status === 'string'
              ? (sr.fact_status as 'verified' | 'partial' | 'conflict')
              : undefined,
        }));
      return { ...base, stops };
    });
  }

  async getStats(): Promise<RepoStats> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getStats();
    }
    const db = this.executor!;
    const poiStatRows = await db.all<SqlRow>(`
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN fact_status = 'verified' THEN 1 ELSE 0 END) AS verified_cnt,
        SUM(CASE WHEN fact_status = 'partial' THEN 1 ELSE 0 END) AS partial_cnt,
        SUM(CASE WHEN fact_status = 'conflict' THEN 1 ELSE 0 END) AS conflict_cnt,
        SUM(CASE WHEN coord_status IN ('osm_node','osm_centroid') THEN 1 ELSE 0 END) AS coords_cnt,
        SUM(CASE WHEN coord_status = 'range_pending' THEN 1 ELSE 0 END) AS pending_cnt
      FROM pois
    `);
    const placeholders = VERIFIED_DISPLAY_POI_IDS.map(() => '?').join(',');
    const stampedRows = await db.all<SqlRow>(
      `SELECT COUNT(DISTINCT poi_id) AS cnt FROM stamp_records WHERE photo_uri IS NOT NULL AND poi_id IN (${placeholders})`,
      [...VERIFIED_DISPLAY_POI_IDS],
    );
    const favRows = await db.all<SqlRow>(
      `SELECT COUNT(*) AS cnt FROM user_marks WHERE is_favorite = 1 AND poi_id IN (${placeholders})`,
      [...VERIFIED_DISPLAY_POI_IDS],
    );
    const stampTotalRows = await db.all<SqlRow>(
      'SELECT COUNT(*) AS cnt FROM stamp_records WHERE photo_uri IS NOT NULL',
    );
    const journalRows = await db.all<SqlRow>(
      'SELECT COUNT(*) AS cnt FROM journal_entries',
    );
    const s = poiStatRows[0] ?? {};
    return {
      candidateTotal: Number(s.total ?? 0),
      verifiedCount: Number(s.verified_cnt ?? 0),
      partialCount: Number(s.partial_cnt ?? 0),
      conflictCount: Number(s.conflict_cnt ?? 0),
      withCoordsCount: Number(s.coords_cnt ?? 0),
      rangePendingCount: Number(s.pending_cnt ?? 0),
      displayStampedCount: Number(stampedRows[0]?.cnt ?? 0),
      favoriteCount: Number(favRows[0]?.cnt ?? 0),
      stampRecordCount: Number(stampTotalRows[0]?.cnt ?? 0),
      journalCount: Number(journalRows[0]?.cnt ?? 0),
    };
  }

  async getUserMark(poiId: string): Promise<UserMarkRecord | null> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getUserMark(poiId);
    }
    const rows = await this.executor!.all<SqlRow>(
      'SELECT * FROM user_marks WHERE poi_id = ? LIMIT 1',
      [poiId],
    );
    return rows.length > 0 ? mapUserMarkRow(rows[0]) : null;
  }

  async listUserMarks(): Promise<UserMarkRecord[]> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.listUserMarks();
    }
    const rows = await this.executor!.all<SqlRow>(
      'SELECT * FROM user_marks ORDER BY updated_at DESC',
    );
    return rows.map(mapUserMarkRow);
  }

  private async upsertUserMark(
    poiId: string,
    patch: Partial<
      Pick<UserMarkRecord, 'isFavorite' | 'isVisited' | 'note' | 'photoUris'>
    >,
  ): Promise<UserMarkRecord> {
    const db = this.executor!;
    const existingRows = await db.all<SqlRow>(
      'SELECT * FROM user_marks WHERE poi_id = ? LIMIT 1',
      [poiId],
    );
    const existing = existingRows.length > 0 ? mapUserMarkRow(existingRows[0]) : null;
    const isFavorite = patch.isFavorite ?? existing?.isFavorite ?? false;
    const isVisited = patch.isVisited ?? existing?.isVisited ?? false;
    const note = patch.note ?? existing?.note ?? '';
    const photoUris =
      patch.photoUris !== undefined
        ? normalizePhotoUriList(patch.photoUris)
        : existing?.photoUris ?? [];
    const updatedAt = nowIsoTimestamp();

    await db.run(
      `
      INSERT INTO user_marks (poi_id, is_favorite, is_visited, note, photo_uris_json, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(poi_id) DO UPDATE SET
        is_favorite = excluded.is_favorite,
        is_visited = excluded.is_visited,
        note = excluded.note,
        photo_uris_json = excluded.photo_uris_json,
        updated_at = excluded.updated_at
      `,
      [
        poiId,
        isFavorite ? 1 : 0,
        isVisited ? 1 : 0,
        note,
        JSON.stringify(photoUris),
        updatedAt,
      ],
    );
    return { poiId, isFavorite, isVisited, note, photoUris, updatedAt };
  }

  async setFavorite(poiId: string, isFavorite: boolean): Promise<UserMarkRecord> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.setFavorite(poiId, isFavorite);
    }
    return this.upsertUserMark(poiId, { isFavorite });
  }

  async setVisited(poiId: string, isVisited: boolean): Promise<UserMarkRecord> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.setVisited(poiId, isVisited);
    }
    return this.upsertUserMark(poiId, { isVisited });
  }

  async setPoiNote(poiId: string, note: string): Promise<UserMarkRecord> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.setPoiNote(poiId, note);
    }
    return this.upsertUserMark(poiId, { note });
  }

  async setPoiPhotos(
    poiId: string,
    photoUris: string[],
  ): Promise<UserMarkRecord> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.setPoiPhotos(poiId, photoUris);
    }
    const photos = normalizePhotoUriList(photoUris);
    if (photos.length) return this.upsertUserMark(poiId, { photoUris: photos });
    const db = this.executor!;
    return db.transaction(async () => {
      await db.run('DELETE FROM stamp_records WHERE poi_id = ?', [poiId]);
      return this.upsertUserMark(poiId, { photoUris: [], isVisited: false });
    });
  }

  async recordStamp(input: RecordStampInput): Promise<StampRecord> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.recordStamp(input);
    }
    const db = this.executor!;
    const id = input.id ?? generateId('stamp');
    const cleanPhoto =
      input.photoUri && input.photoUri.trim().length > 0
        ? input.photoUri.trim()
        : null;
    if (!cleanPhoto) throw new Error('至少需要一张照片才能打卡');
    const caption = input.caption ?? '';
    const stampedAt = input.stampedAt ?? nowIsoTimestamp();
    const geoSource = input.geoSource ?? 'none';
    const lat = geoSource === 'none' ? null : (input.lat ?? null);
    const lng = geoSource === 'none' ? null : (input.lng ?? null);

    await db.transaction(async () => {
      await db.run(
        `
        INSERT INTO stamp_records (
          id, poi_id, photo_uri, caption, stamp_color, stamped_at, lat, lng, geo_source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          id,
          input.poiId,
          cleanPhoto,
          caption,
          input.stampColor,
          stampedAt,
          lat,
          lng,
          geoSource,
        ],
      );
      // 打卡照片自动追加至该地点图鉴相册（保留已有顺序与封面；用户后续删除不会复活）
      const existingRows = await db.all<SqlRow>(
        'SELECT * FROM user_marks WHERE poi_id = ? LIMIT 1',
        [input.poiId],
      );
      const existingPhotos =
        existingRows.length > 0
          ? mapUserMarkRow(existingRows[0]).photoUris
          : [];
      const nextPhotos = existingPhotos.includes(cleanPhoto)
        ? existingPhotos
        : [...existingPhotos, cleanPhoto];
      await this.upsertUserMark(input.poiId, {
        isVisited: true,
        photoUris: nextPhotos,
      });

    });

    return {
      id,
      poiId: input.poiId,
      photoUri: cleanPhoto,
      caption,
      stampColor: input.stampColor,
      stampedAt,
      lat,
      lng,
      geoSource,
    };
  }

  async listStamps(poiId?: string): Promise<StampRecord[]> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.listStamps(poiId);
    }
    const rows = poiId
      ? await this.executor!.all<SqlRow>(
          'SELECT * FROM stamp_records WHERE photo_uri IS NOT NULL AND poi_id = ? ORDER BY stamped_at DESC',
          [poiId],
        )
      : await this.executor!.all<SqlRow>(
          'SELECT * FROM stamp_records WHERE photo_uri IS NOT NULL ORDER BY stamped_at DESC',
        );
    return rows.map(mapStampRow);
  }

  async getLatestStampByPoi(): Promise<Record<string, StampRecord>> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getLatestStampByPoi();
    }
    const list = await this.listStamps();
    const out: Record<string, StampRecord> = {};
    for (const st of list) {
      if (!out[st.poiId]) {
        out[st.poiId] = st;
      }
    }
    return out;
  }

  async getStampedPoiIds(
    options: { includeUnverified?: boolean } = {},
  ): Promise<string[]> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getStampedPoiIds(options);
    }
    const rows = await this.executor!.all<SqlRow>(
      'SELECT DISTINCT poi_id FROM stamp_records WHERE photo_uri IS NOT NULL ORDER BY poi_id ASC',
    );
    return rows
      .map(r => String(r.poi_id ?? ''))
      .filter(id => options.includeUnverified || isVerifiedDisplayPoiId(id));
  }

  async deleteStamp(id: string): Promise<boolean> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.deleteStamp(id);
    }
    const res = await this.executor!.run(
      'DELETE FROM stamp_records WHERE id = ?',
      [id],
    );
    return res.changes > 0;
  }

  async saveJournalEntry(input: SaveJournalInput): Promise<JournalRecord> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.saveJournalEntry(input);
    }

    const db = this.executor!;
    const cleanTitle = input.title.trim();
    const now = nowIsoTimestamp();
    const id = input.id ?? generateId('journal');
    const visitDate = input.visitDate ?? todayDateString();
    const moodJson = JSON.stringify(input.moodTags ?? []);
    const templateId: ExportTemplateId = input.templateId ?? 'editorial_paper';
    const aspectRatio: AspectRatioId = input.aspectRatio ?? '3:4';

    await db.transaction(async () => {
      await db.run(
        `
        INSERT INTO journal_entries (
          id, title, body, route_id, mood_tags_json, weather_tag,
          template_id, aspect_ratio, visit_date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          body = excluded.body,
          route_id = excluded.route_id,
          mood_tags_json = excluded.mood_tags_json,
          weather_tag = excluded.weather_tag,
          template_id = excluded.template_id,
          aspect_ratio = excluded.aspect_ratio,
          visit_date = excluded.visit_date,
          updated_at = excluded.updated_at
        `,
        [
          id,
          cleanTitle,
          input.body,
          input.routeId ?? null,
          moodJson,
          input.weatherTag ?? null,
          templateId,
          aspectRatio,
          visitDate,
          now,
          now,
        ],
      );

      await db.run('DELETE FROM journal_media WHERE entry_id = ?', [id]);

      let order = 1;
      const photoPoiSet = new Set<string>();
      for (const ph of input.photos ?? []) {
        const uri = ph.photoUri.trim();
        if (!uri) continue;
        if (ph.poiId) photoPoiSet.add(ph.poiId);
        await db.run(
          `
          INSERT INTO journal_media (id, entry_id, poi_id, photo_uri, caption, sort_order)
          VALUES (?, ?, ?, ?, ?, ?)
          `,
          [
            generateId('jmedia'),
            id,
            ph.poiId ?? null,
            uri,
            ph.caption ?? '',
            order,
          ],
        );
        order += 1;
      }

      for (const poiId of input.poiIds ?? []) {
        if (photoPoiSet.has(poiId)) continue;
        await db.run(
          `
          INSERT INTO journal_media (id, entry_id, poi_id, photo_uri, caption, sort_order)
          VALUES (?, ?, ?, ?, ?, ?)
          `,
          [generateId('jref'), id, poiId, makePoiRefUri(poiId), 'poi_link', order],
        );
        order += 1;
      }
    });

    if (input.stickers) {
      await this.writeStickers(id, input.stickers);
    }

    const saved = await this.getJournalEntry(id);
    if (!saved) {
      throw new Error('保存手记后未能读取记录');
    }
    return saved;
  }

  async getJournalEntry(id: string): Promise<JournalRecord | null> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.getJournalEntry(id);
    }
    const rows = await this.executor!.all<SqlRow>(
      'SELECT * FROM journal_entries WHERE id = ? LIMIT 1',
      [id],
    );
    if (rows.length === 0) return null;
    const r = rows[0];
    const mediaRows = await this.executor!.all<SqlRow>(
      'SELECT * FROM journal_media WHERE entry_id = ? ORDER BY sort_order ASC',
      [id],
    );
    const allMedia = mediaRows.map(mapJournalMediaRow);
    const poiIds = Array.from(
      new Set(
        allMedia
          .map(m => m.poiId ?? parsePoiRefUri(m.photoUri))
          .filter((v): v is string => Boolean(v)),
      ),
    );
    const stickers = await this.readStickers(id);

    return {
      id: String(r.id ?? ''),
      title: String(r.title ?? ''),
      body: String(r.body ?? ''),
      routeId: typeof r.route_id === 'string' ? r.route_id : null,
      moodTags: safeParseJson<string[]>(r.mood_tags_json, []),
      weatherTag: typeof r.weather_tag === 'string' ? r.weather_tag : null,
      templateId: String(r.template_id ?? 'editorial_paper') as ExportTemplateId,
      aspectRatio: String(r.aspect_ratio ?? '3:4') as AspectRatioId,
      visitDate: String(r.visit_date ?? ''),
      createdAt: String(r.created_at ?? ''),
      updatedAt: String(r.updated_at ?? ''),
      poiIds,
      media: allMedia.filter(m => m.isPhoto),
      stickers,
    };
  }

  async listJournalEntries(): Promise<JournalRecord[]> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.listJournalEntries();
    }
    const rows = await this.executor!.all<SqlRow>(
      'SELECT id FROM journal_entries ORDER BY updated_at DESC',
    );
    const entries: JournalRecord[] = [];
    for (const r of rows) {
      const full = await this.getJournalEntry(String(r.id ?? ''));
      if (full) entries.push(full);
    }
    return entries;
  }

  async deleteJournalEntry(id: string): Promise<boolean> {
    await this.ensureReady();
    if (this.webFallback) {
      return this.webFallback.deleteJournalEntry(id);
    }
    const res = await this.executor!.run(
      'DELETE FROM journal_entries WHERE id = ?',
      [id],
    );
    await this.deleteStickers(id);
    return res.changes > 0;
  }

  async close(): Promise<void> {
    if (this.executor?.close) {
      await this.executor.close();
    }
    this.initialized = false;
  }
}

let singletonRepo: DataRepository | null = null;

export function getDataRepository(): DataRepository {
  if (!singletonRepo) {
    singletonRepo = new DataRepository();
  }
  return singletonRepo;
}

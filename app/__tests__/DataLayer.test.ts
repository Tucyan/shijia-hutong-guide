declare function require(moduleName: string): unknown;
declare const __dirname: string;

interface NodeFs {
  readFileSync(filePath: string, encoding: string): string;
}
interface NodePath {
  join(...parts: string[]): string;
}
interface NodeSqliteStmt {
  run(...params: Array<string | number | null>): { changes?: number | bigint };
  all(...params: Array<string | number | null>): SqlRow[];
}
interface NodeSqliteDb {
  exec(sql: string): void;
  prepare(sql: string): NodeSqliteStmt;
  close(): void;
}
interface NodeSqliteModule {
  DatabaseSync: new (file: string) => NodeSqliteDb;
}

const fs = require('node:fs') as NodeFs;
const path = require('node:path') as NodePath;
const { DatabaseSync } = require('node:sqlite') as NodeSqliteModule;

import {
  DataRepository,
  SCHEMA_SQL,
  SEED_SQL,
  VERIFIED_DISPLAY_POI_IDS,
  isVerifiedDisplayPoiId,
  type SqlParam,
  type SqlRow,
  type SqliteExecutor,
} from '../src/db';
import { exportCard, pickPhoto } from '../src/native/media';
import { VoxelView } from '../src/native/VoxelView';
import { WebFallbackDataStore } from '../src/native/webFallbackStore';
import { DISPLAY_SPOTS } from '../src/data/hutongPreviewData';

function createNodeSqliteExecutor(options?: {
  enableForeignKeys?: boolean;
  existingDb?: NodeSqliteDb;
}): SqliteExecutor {
  const db = options?.existingDb ?? new DatabaseSync(':memory:');
  if (options?.enableForeignKeys !== false) {
    db.exec('PRAGMA foreign_keys = ON');
  }
  const meta = new Map<string, string>();
  const castParams = (params?: SqlParam[]): Array<string | number | null> =>
    (params ?? []).map(p => (p === undefined ? null : p));

  return {
    backend: 'custom-sqlite',
    async exec(sql: string) {
      db.exec(sql);
    },
    async run(sql: string, params?: SqlParam[]) {
      const stmt = db.prepare(sql);
      const info = stmt.run(...castParams(params));
      return { changes: Number(info.changes ?? 0) };
    },
    async all<T extends SqlRow = SqlRow>(sql: string, params?: SqlParam[]) {
      const stmt = db.prepare(sql);
      const rows = stmt.all(...castParams(params)) as unknown as T[];
      return rows;
    },
    async transaction<T>(fn: () => Promise<T>) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn();
        db.exec('COMMIT');
        return result;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    async getMeta(key: string) {
      return meta.get(key) ?? null;
    },
    async setMeta(key: string, value: string) {
      meta.set(key, value);
    },
    async removeMeta(key: string) {
      meta.delete(key);
    },
    async close() {
      db.close();
    },
  };
}

const EXPECTED_TABLES = [
  'hutongs',
  'journal_entries',
  'journal_media',
  'pois',
  'route_stops',
  'routes',
  'stamp_records',
  'user_marks',
];

const EXPECTED_VERIFIED = [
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
];

describe('离线 SQL 资源与导出契约', () => {
  test('sqlAssets.ts 与 schema.sql / seed.sql 逐字一致', () => {
    const schemaDisk = fs.readFileSync(
      path.join(__dirname, '../src/db/schema.sql'),
      'utf8',
    );
    const seedDisk = fs.readFileSync(
      path.join(__dirname, '../src/db/seed.sql'),
      'utf8',
    );
    // Git 在 Windows 上可能将工作区文本检出为 CRLF，内嵌 SQL 使用 LF。
    expect(SCHEMA_SQL).toBe(schemaDisk.replace(/\r\n/g, '\n'));
    expect(SEED_SQL).toBe(seedDisk.replace(/\r\n/g, '\n'));
  });

  test('导出 Verified 十点集合与原语接口签名完整', () => {
    expect([...VERIFIED_DISPLAY_POI_IDS]).toEqual(EXPECTED_VERIFIED);
    expect(isVerifiedDisplayPoiId('H01-P011')).toBe(true);
    expect(isVerifiedDisplayPoiId('H01-P010')).toBe(false);
    expect(typeof exportCard).toBe('function');
    expect(typeof pickPhoto).toBe('function');
    expect(typeof VoxelView).toBe('function');
  });
});

describe('SQLite 8 表 DataRepository（node:sqlite 实测）', () => {
  let repo: DataRepository;
  let exec: SqliteExecutor;

  beforeEach(async () => {
    exec = createNodeSqliteExecutor();
    repo = new DataRepository(exec);
    await repo.init();
  });

  afterEach(async () => {
    await repo.close();
  });

  test('建表刚好 8 张物理表且统计口径准确', async () => {
    const health = await repo.getHealth();
    expect(health.initialized).toBe(true);
    expect(health.tableNames).toEqual(EXPECTED_TABLES);
    expect(health.poiCount).toBe(18);
    expect(health.verifiedPoiCount).toBe(13);

    const stats = await repo.getStats();
    expect(stats.candidateTotal).toBe(18);
    expect(stats.verifiedCount).toBe(13);
    expect(stats.partialCount).toBe(4);
    expect(stats.conflictCount).toBe(1);
    expect(stats.withCoordsCount).toBe(8);
    expect(stats.rangePendingCount).toBe(10);
  });

  test('所有 range_pending 点位经纬度严格为 NULL，音频字段显式标为 recorded_audio 且无虚假路径', async () => {
    const all15 = await repo.listPois({ includeUnverified: true });
    expect(all15).toHaveLength(18);
    const pending = all15.filter(p => p.coordStatus === 'range_pending');
    expect(pending).toHaveLength(10);
    for (const p of pending) {
      expect(p.lat).toBeNull();
      expect(p.lng).toBeNull();
      expect(p.xFromWestM).toBeNull();
      expect(p.yFromWestM).toBeNull();
    }
    for (const p of all15) {
      expect(p.audioKind).toBe('recorded_audio');
      if (EXPECTED_VERIFIED.includes(p.id)) {
        expect(p.audioPath).toBe(`audio/${p.id.toLowerCase()}.m4a`);
        expect(p.audioDurationSec).toBeGreaterThan(0);
        expect(p.audioCredit).toContain('Edge TTS');
      } else {
        expect(p.audioPath).toBeNull();
        expect(p.audioDurationSec).toBeNull();
      }
    }
  });

  test('图鉴十处地点的预览文案与离线数据库一致', async () => {
    expect(DISPLAY_SPOTS.map(spot => spot.id)).toEqual(EXPECTED_VERIFIED);
    for (const spot of DISPLAY_SPOTS) {
      const detail = await repo.getPoiDetail(spot.id);
      expect(spot.storyPages).toHaveLength(3);
      expect(detail?.poi).toMatchObject({
        summary: spot.tagline,
        story: spot.storyPages.join(''),
        openingNote: spot.visitTip,
        audioScript: spot.audioScript,
      });
      expect(spot.hasAudio).toBe(false);
    }
  });

  test('默认查询与路线仅返回 verified 十点，搜索正确转义 LIKE 通配符', async () => {
    const displayPois = await repo.listPois();
    expect(displayPois.map(p => p.id).sort()).toEqual([...EXPECTED_VERIFIED].sort());

    const museumHits = await repo.listPois({ q: '史家胡同博物馆' });
    expect(museumHits.map(p => p.id)).toEqual(['H01-P011']);

    const storyHits = await repo.listPois({ q: '博物馆' });
    expect(storyHits.map(p => p.id).sort()).toEqual(['H01-P011', 'H01-P012', 'H01-P016']);

    const wildcardHits = await repo.listPois({ q: '%' });
    expect(wildcardHits).toHaveLength(0);

    expect(await repo.getPoiDetail('H01-P010')).toBeNull();
    const conflictRaw = await repo.getPoiDetail('H01-P010', {
      includeUnverified: true,
    });
    expect(conflictRaw?.poi.factStatus).toBe('conflict');

    const routes = await repo.listRoutes();
    expect(routes).toHaveLength(3);
    const walk = routes.find(route => route.id === 'R03')!;
    expect(walk.stops.map(stop => stop.poiId)).toEqual([
      'H01-P001', 'H01-P002', 'H01-P003', 'H01-P004', 'H01-P011', 'H01-P013',
    ]);
    expect(walk.stops.every(stop => stop.tip && stop.factStatus === 'verified')).toBe(true);
    expect(walk.routeBadgeStampId).toBeNull();
    expect(routes[0].stops.map(s => s.poiId)).toEqual([
      'H01-P001',
      'H01-P002',
      'H01-P003',
      'H01-P004',
      'H01-P006',
    ]);
    expect(routes[1].stops.map(s => s.poiId)).toEqual([
      'H01-P007',
      'H01-P011',
      'H01-P012',
      'H01-P013',
      'H01-P014',
    ]);
    expect(routes[1].stops[0].tip).toContain('微花园');
  });

  test('收藏、打卡、手记持久化且重复执行 seed 非破坏保留用户数据', async () => {
    await repo.setFavorite('H01-P011', true);
    await repo.setPoiNote('H01-P011', '声音展厅必听');
    const stamp = await repo.recordStamp({
      poiId: 'H01-P011',
      photoUri: 'file:///data/user/0/app/files/user-photos/test.jpg',
      caption: '门口打卡',
      stampColor: 'vermilion',
    });
    const journal = await repo.saveJournalEntry({
      title: '秋日慢游',
      body: '在 24 号听了老北京声音。',
      routeId: 'R02',
      moodTags: ['秋日胡同', '老城声景'],
      weatherTag: '晴',
      templateId: 'polaroid_collage',
      aspectRatio: '3:4',
      visitDate: '2026-12-22',
      poiIds: ['H01-P011', 'H01-P013'],
      photos: [
        {
          poiId: 'H01-P011',
          photoUri: 'file:///data/user/0/app/files/user-photos/test.jpg',
          caption: '朱门',
        },
      ],
      stickers: ['ginkgo', 'seal'],
    });

    // 模拟升级后重新执行非破坏式 seed upsert
    await repo.reseedNonDestructive();

    const mark = await repo.getUserMark('H01-P011');
    expect(mark?.isFavorite).toBe(true);
    expect(mark?.isVisited).toBe(true);
    expect(mark?.note).toBe('声音展厅必听');

    const stamps = await repo.listStamps('H01-P011');
    expect(stamps).toHaveLength(1);
    expect(stamps[0].id).toBe(stamp.id);

    const loaded = await repo.getJournalEntry(journal.id);
    expect(loaded?.title).toBe('秋日慢游');
    expect(loaded?.media).toHaveLength(1);
    expect(loaded?.poiIds.sort()).toEqual(['H01-P011', 'H01-P013']);
    expect(loaded?.stickers).toEqual(['ginkgo', 'seal']);

    // 验证外键 ON DELETE RESTRICT 保护被引用 POI
    await expect(
      exec.run('DELETE FROM pois WHERE id = ?', ['H01-P011']),
    ).rejects.toThrow();
  });

  test('IT-07/ST-03：PRAGMA foreign_keys 开启、非法外键与 CHECK 被拒、级联/置空/限制行为正确', async () => {
    const rawDb = new DatabaseSync(':memory:');
    const freshExec = createNodeSqliteExecutor({
      existingDb: rawDb,
      enableForeignKeys: false,
    });
    const freshRepo = new DataRepository(freshExec);
    try {
      await freshRepo.init();
      const fkRows = await freshExec.all<SqlRow>('PRAGMA foreign_keys');
      expect(Number(fkRows[0]?.foreign_keys ?? 0)).toBe(1);

      // ST-03 补齐：种子不含虚构路线距离/耗时或实拍图片路径；仅 13 处核验展示点位配备真实离线 AI 合成音频
      const nullImageRows = await freshExec.all<SqlRow>(
        'SELECT COUNT(*) AS cnt FROM pois WHERE image_path IS NOT NULL',
      );
      expect(Number(nullImageRows[0]?.cnt ?? -1)).toBe(0);
      const audioReadyRows = await freshExec.all<SqlRow>(
        "SELECT COUNT(*) AS cnt FROM pois WHERE fact_status = 'verified' AND audio_path IS NOT NULL AND audio_duration_sec > 0 AND audio_credit LIKE '%Edge TTS%'",
      );
      expect(Number(audioReadyRows[0]?.cnt ?? -1)).toBe(13);
      const nonVerifiedAudioRows = await freshExec.all<SqlRow>(
        "SELECT COUNT(*) AS cnt FROM pois WHERE fact_status <> 'verified' AND (audio_path IS NOT NULL OR audio_duration_sec IS NOT NULL)",
      );
      expect(Number(nonVerifiedAudioRows[0]?.cnt ?? -1)).toBe(0);
      const routeMetricRows = await freshExec.all<SqlRow>(
        'SELECT COUNT(*) AS cnt FROM routes WHERE distance_m IS NOT NULL OR estimated_walk_min IS NOT NULL OR estimated_visit_min IS NOT NULL',
      );
      expect(Number(routeMetricRows[0]?.cnt ?? -1)).toBe(0);
      const r03Stops = await freshExec.all<SqlRow>(
        `SELECT rs.stop_order, rs.poi_id, p.fact_status
         FROM route_stops rs
         INNER JOIN pois p ON p.id = rs.poi_id
         WHERE rs.route_id = 'R03'
         ORDER BY rs.stop_order ASC`,
      );
      expect(r03Stops.map(r => Number(r.stop_order))).toEqual([1, 2, 3, 4, 5, 6]);
      expect(r03Stops.map(r => String(r.poi_id))).toEqual([
        'H01-P001', 'H01-P002', 'H01-P003', 'H01-P004', 'H01-P011', 'H01-P013',
      ]);
      expect(r03Stops.every(r => r.fact_status === 'verified')).toBe(true);
      expect(r03Stops.every(r => isVerifiedDisplayPoiId(String(r.poi_id)))).toBe(true);

      // 非法外键引用被拒
      await expect(
        freshExec.run(
          "INSERT INTO user_marks (poi_id, is_favorite, is_visited, note, photo_uris_json, updated_at) VALUES ('H99-MISSING', 0, 0, '', '[]', '2026-12-23')",
        ),
      ).rejects.toThrow(/FOREIGN KEY/i);
      await expect(
        freshExec.run(
          "INSERT INTO stamp_records (id, poi_id, photo_uri, stamp_color, stamped_at) VALUES ('s-bad', 'H99-MISSING', 'file:///x.jpg', 'pine', '2026-12-23')",
        ),
      ).rejects.toThrow(/FOREIGN KEY/i);
      await expect(
        freshExec.run(
          "INSERT INTO route_stops (route_id, stop_order, poi_id) VALUES ('R99', 1, 'H01-P001')",
        ),
      ).rejects.toThrow(/FOREIGN KEY/i);
      await expect(
        freshExec.run(
          "INSERT INTO route_stops (route_id, stop_order, poi_id) VALUES ('R03', 99, 'H99-MISSING')",
        ),
      ).rejects.toThrow(/FOREIGN KEY/i);
      await expect(
        freshExec.run(
          "INSERT INTO journal_entries (id, title, body, route_id, mood_tags_json, template_id, aspect_ratio, visit_date, created_at, updated_at) VALUES ('j-bad', 't', 'b', 'R99', '[]', 'editorial_paper', '3:4', '2026-12-23', '2026-12-23', '2026-12-23')",
        ),
      ).rejects.toThrow(/FOREIGN KEY/i);
      await expect(
        freshExec.run(
          "INSERT INTO journal_media (id, entry_id, poi_id, photo_uri, caption, sort_order) VALUES ('jm-bad', 'j-missing', NULL, 'file:///x.jpg', '', 1)",
        ),
      ).rejects.toThrow(/FOREIGN KEY/i);

      // CHECK 约束被拒
      await expect(
        freshExec.run(
          "UPDATE pois SET lat = 39.91, lng = 116.41 WHERE id = 'H01-P006'",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "UPDATE pois SET lat = NULL WHERE id = 'H01-P001'",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "UPDATE pois SET audio_kind = 'invalid_kind' WHERE id = 'H01-P001'",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "UPDATE pois SET audio_duration_sec = -1 WHERE id = 'H01-P001'",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO stamp_records (id, poi_id, photo_uri, stamp_color, stamped_at) VALUES ('s-blank', 'H01-P001', '   ', 'pine', '2026-12-23')",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO stamp_records (id, poi_id, photo_uri, stamp_color, stamped_at) VALUES ('s-col', 'H01-P001', 'file:///x.jpg', 'purple', '2026-12-23')",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO stamp_records (id, poi_id, photo_uri, stamp_color, stamped_at, lat, lng, geo_source) VALUES ('s-geo', 'H01-P001', 'file:///x.jpg', 'pine', '2026-12-23', 39.9, 116.4, 'none')",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO user_marks (poi_id, photo_uris_json, updated_at) VALUES ('H01-P001', '{bad-json', '2026-12-23')",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO journal_entries (id, title, body, mood_tags_json, template_id, aspect_ratio, visit_date, created_at, updated_at) VALUES ('j-empty', '   ', 'b', '[]', 'editorial_paper', '3:4', '2026-12-23', '2026-12-23', '2026-12-23')",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO journal_entries (id, title, body, mood_tags_json, template_id, aspect_ratio, visit_date, created_at, updated_at) VALUES ('j-tpl', '标题', 'b', '[]', 'unknown_tpl', '3:4', '2026-12-23', '2026-12-23', '2026-12-23')",
        ),
      ).rejects.toThrow(/CHECK/i);
      await expect(
        freshExec.run(
          "INSERT INTO journal_entries (id, title, body, mood_tags_json, template_id, aspect_ratio, visit_date, created_at, updated_at) VALUES ('j-ar', '标题', 'b', '[]', 'editorial_paper', '4:3', '2026-12-23', '2026-12-23', '2026-12-23')",
        ),
      ).rejects.toThrow(/CHECK/i);

      // 隔离测试 ON DELETE RESTRICT（分别仅由 user_marks / stamp_records 引用）
      await freshRepo.setFavorite('H01-P003', true);
      await expect(
        freshExec.run("DELETE FROM pois WHERE id = 'H01-P003'"),
      ).rejects.toThrow(/FOREIGN KEY/i);

      await freshExec.run(
        "INSERT INTO stamp_records (id, poi_id, photo_uri, stamp_color, stamped_at) VALUES ('s-only', 'H01-P004', 'file:///only.jpg', 'pine', '2026-12-23')",
      );
      await expect(
        freshExec.run("DELETE FROM pois WHERE id = 'H01-P004'"),
      ).rejects.toThrow(/FOREIGN KEY/i);

      // 隔离测试 ON DELETE CASCADE 与 ON DELETE SET NULL
      await freshExec.run(
        `INSERT INTO pois (
          id, hutong_id, name, aliases_json, house_number, side, category,
          coord_status, access_type, access_status, opening_note, summary, story,
          fact_status, source_ids_json, image_kind, fallback_svg_id, license_status,
          audio_kind, stamp_design_id, last_verified_date
        ) VALUES (
          'H01-P999', 'H01', '临时合成测点', '[]', '999号', 'north', '测试',
          'range_pending', 'exterior_only', 'unknown', '', '', '',
          'partial', '[]', 'schematic_svg', 'wall', 'original_svg_cc0',
          'recorded_audio', 'stamp-temp', '2026-12-23'
        )`,
      );
      const entry = await freshRepo.saveJournalEntry({
        title: '关联测试手记',
        body: '验证外键级联与置空',
        routeId: 'R01',
        poiIds: ['H01-P999'],
        photos: [{ poiId: 'H01-P999', photoUri: 'file:///j.jpg', caption: '门' }],
      });
      await expect(
        freshExec.run(
          "INSERT INTO journal_media (id, entry_id, poi_id, photo_uri, caption, sort_order) VALUES ('jm-zero', ?, NULL, 'file:///z.jpg', '', 0)",
          [entry.id],
        ),
      ).rejects.toThrow(/CHECK/i);

      await expect(
        freshExec.run("DELETE FROM pois WHERE id = 'H01-P007'"),
      ).rejects.toThrow(/FOREIGN KEY/i);

      await freshExec.run("DELETE FROM pois WHERE id = 'H01-P999'");
      const afterPoiDelete = await freshExec.all<SqlRow>(
        'SELECT poi_id FROM journal_media WHERE entry_id = ?',
        [entry.id],
      );
      expect(afterPoiDelete).toEqual([{ poi_id: null }]);

      await freshExec.run("DELETE FROM routes WHERE id = 'R01'");
      const r01Stops = await freshExec.all<SqlRow>(
        "SELECT COUNT(*) AS cnt FROM route_stops WHERE route_id = 'R01'",
      );
      expect(Number(r01Stops[0]?.cnt ?? -1)).toBe(0);
      const entryRoute = await freshExec.all<SqlRow>(
        'SELECT route_id FROM journal_entries WHERE id = ?',
        [entry.id],
      );
      expect(entryRoute).toEqual([{ route_id: null }]);

      await freshExec.run('DELETE FROM journal_entries WHERE id = ?', [entry.id]);
      const mediaAfterEntryDelete = await freshExec.all<SqlRow>(
        'SELECT COUNT(*) AS cnt FROM journal_media WHERE entry_id = ?',
        [entry.id],
      );
      expect(Number(mediaAfterEntryDelete[0]?.cnt ?? -1)).toBe(0);
    } finally {
      await freshRepo.close();
    }
  });

  test('ST-04c：连续重复 init 与 reseedNonDestructive 后主键、内容、数量与照片顺序无丢失或重复', async () => {
    const rawDb = new DatabaseSync(':memory:');
    const sharedExec = createNodeSqliteExecutor({ existingDb: rawDb });
    const metaStore = new Map<string, string>();
    const withSharedMeta = (base: SqliteExecutor): SqliteExecutor => ({
      ...base,
      async getMeta(key: string) {
        return metaStore.get(key) ?? null;
      },
      async setMeta(key: string, value: string) {
        metaStore.set(key, value);
      },
      async removeMeta(key: string) {
        metaStore.delete(key);
      },
      async close() {
        // 测试内模拟重开仓库而不关闭底层连接
      },
    });

    const exec1 = withSharedMeta(sharedExec);
    const repo1 = new DataRepository(exec1);
    await repo1.init();

    await repo1.setFavorite('H01-P001', true);
    await repo1.setPoiNote('H01-P001', '保留短笔记');
    const st1 = await repo1.recordStamp({
      id: 'stamp-order-1',
      poiId: 'H01-P001',
      photoUri: 'file:///a.jpg',
      caption: 'A',
      stampColor: 'vermilion',
      stampedAt: '2026-12-23T01:00:00Z',
    });
    const st2 = await repo1.recordStamp({
      id: 'stamp-order-2',
      poiId: 'H01-P001',
      photoUri: 'file:///b.jpg',
      caption: 'B',
      stampColor: 'vermilion',
      stampedAt: '2026-12-23T02:00:00Z',
    });
    await repo1.setPoiPhotos('H01-P001', [
      'file:///c.jpg',
      'file:///a.jpg',
      'file:///b.jpg',
    ]);
    const journal = await repo1.saveJournalEntry({
      id: 'journal-repeat-1',
      title: '重复初始化手记',
      body: '验证主键、顺序、数量均不变',
      routeId: 'R02',
      moodTags: ['秋日'],
      weatherTag: '晴',
      templateId: 'editorial_paper',
      aspectRatio: '3:4',
      visitDate: '2026-12-23',
      poiIds: ['H01-P001', 'H01-P011'],
      photos: [
        { poiId: 'H01-P001', photoUri: 'file:///c.jpg', caption: '封面图' },
      ],
      stickers: ['ginkgo'],
    });

    const countAllTables = async () => {
      const counts: Record<string, number> = {};
      for (const tbl of EXPECTED_TABLES) {
        const rows = await sharedExec.all<SqlRow>(
          `SELECT COUNT(*) AS cnt FROM ${tbl}`,
        );
        counts[tbl] = Number(rows[0]?.cnt ?? -1);
      }
      return counts;
    };
    const countsBefore = await countAllTables();

    // 连续重开实例 init + 重复 reseedNonDestructive
    const repo2 = new DataRepository(withSharedMeta(sharedExec));
    await repo2.init();
    await repo2.reseedNonDestructive();
    const repo3 = new DataRepository(withSharedMeta(sharedExec));
    await repo3.init();
    await repo3.reseedNonDestructive();

    expect(await countAllTables()).toEqual(countsBefore);
    expect(await repo3.getUserMark('H01-P001')).toMatchObject({
      poiId: 'H01-P001',
      isFavorite: true,
      isVisited: true,
      note: '保留短笔记',
      photoUris: ['file:///c.jpg', 'file:///a.jpg', 'file:///b.jpg'],
    });
    const stampsAfter = await repo3.listStamps('H01-P001');
    expect(stampsAfter.map(s => s.id)).toEqual([st2.id, st1.id]);
    const journalAfter = await repo3.getJournalEntry(journal.id);
    expect(journalAfter).toMatchObject({
      id: 'journal-repeat-1',
      title: '重复初始化手记',
      body: '验证主键、顺序、数量均不变',
      routeId: 'R02',
      stickers: ['ginkgo'],
    });
    expect(journalAfter?.media.map(m => m.photoUri)).toEqual(['file:///c.jpg']);
    expect(journalAfter?.poiIds.sort()).toEqual(['H01-P001', 'H01-P011']);
    rawDb.close();
  });

  test('ST-04c：既有数据在一次初始化失败后重试，仍能进入并完整保留原有用户数据', async () => {
    const rawDb = new DatabaseSync(':memory:');
    const baseExec = createNodeSqliteExecutor({ existingDb: rawDb });
    const seedRepo = new DataRepository(baseExec);
    await seedRepo.init();
    await seedRepo.setFavorite('H01-P011', true);
    await seedRepo.setPoiNote('H01-P011', '重试保留');
    await seedRepo.recordStamp({
      id: 'stamp-flaky-1',
      poiId: 'H01-P011',
      photoUri: 'file:///keep.jpg',
      stampColor: 'vermilion',
    });
    await seedRepo.saveJournalEntry({
      id: 'journal-flaky-1',
      title: '故障恢复手记',
      body: '原有数据不能丢失',
      poiIds: ['H01-P011'],
    });

    let failOnce = true;
    const flakyExec: SqliteExecutor = {
      ...baseExec,
      async exec(sql: string) {
        if (failOnce && sql.includes('CREATE TABLE')) {
          failOnce = false;
          throw new Error('模拟临时初始化失败');
        }
        return baseExec.exec(sql);
      },
      async close() {},
    };

    const reopened = new DataRepository(flakyExec);
    await expect(reopened.init()).rejects.toThrow('模拟临时初始化失败');
    await reopened.init();

    expect(await reopened.getUserMark('H01-P011')).toMatchObject({
      isFavorite: true,
      isVisited: true,
      note: '重试保留',
      photoUris: ['file:///keep.jpg'],
    });
    expect((await reopened.listStamps('H01-P011')).map(s => s.id)).toEqual([
      'stamp-flaky-1',
    ]);
    expect((await reopened.getJournalEntry('journal-flaky-1'))?.title).toBe(
      '故障恢复手记',
    );
    rawDb.close();
  });
});

test('旧库升级保留有图打卡，忽略旧无图印章，删空后重开不复活', async () => {
  const db = createNodeSqliteExecutor();
  await db.exec(SCHEMA_SQL.replace(/^  photo_uris_json .+$/m, ''));
  await db.exec(SEED_SQL);
  const id = 'H01-P011';
  await db.exec(`
    INSERT INTO stamp_records(id,poi_id,photo_uri,stamp_color,stamped_at) VALUES
    ('first','H01-P011','file:///a.jpg','pine','2026-12-21'),
    ('next','H01-P011','file:///b.jpg','pine','2026-12-22'),
    ('skip','H01-P013',NULL,'pine','2026-12-22');
  `);
  const store = new DataRepository(db);
  await store.init();
  expect(await store.getStampedPoiIds()).toEqual([id]);
  expect((await store.getUserMark(id))?.photoUris).toEqual(['file:///b.jpg','file:///a.jpg']);
  await store.setPoiPhotos(id, []);
  const reopened = new DataRepository(db);
  await reopened.init();
  expect(await reopened.getStampedPoiIds()).toEqual([]);
  expect((await reopened.getUserMark(id))?.photoUris).toEqual([]);
});

test('ST-07a：六类旧库迁移场景（无列/有图/无图/重复图/多地点预存标记/已迁空相册）', async () => {
  const rawDb = new DatabaseSync(':memory:');
  const db = createNodeSqliteExecutor({ existingDb: rawDb });
  await db.exec(SCHEMA_SQL.replace(/^  photo_uris_json .+$/m, ''));
  await db.exec(SEED_SQL);

  // 1) 升级前列缺失
  const colsBefore = await db.all<SqlRow>('PRAGMA table_info(user_marks)');
  expect(colsBefore.some(c => c.name === 'photo_uris_json')).toBe(false);

  // 2) 多地点：P002 已有收藏与短笔记但 is_visited=0；P011 重复照片与前后空白；P013 仅无图旧打卡
  await db.exec(`
    INSERT INTO user_marks(poi_id, is_favorite, is_visited, note, updated_at) VALUES
    ('H01-P002', 1, 0, '旧短笔记', '2026-12-20');
    INSERT INTO stamp_records(id, poi_id, photo_uri, stamp_color, stamped_at) VALUES
    ('p2-old', 'H01-P002', 'file:///p2-old.jpg', 'pine', '2026-12-20'),
    ('p2-new', 'H01-P002', 'file:///p2-new.jpg', 'pine', '2026-12-22'),
    ('p11-1', 'H01-P011', 'file:///dup.jpg', 'vermilion', '2026-12-21'),
    ('p11-2', 'H01-P011', 'file:///other.jpg', 'vermilion', '2026-12-22'),
    ('p11-3', 'H01-P011', '  file:///dup.jpg  ', 'vermilion', '2026-12-23'),
    ('p13-null', 'H01-P013', NULL, 'indigo', '2026-12-22');
  `);

  const repo = new DataRepository(db);
  await repo.init();

  const colsAfter = await db.all<SqlRow>('PRAGMA table_info(user_marks)');
  expect(colsAfter.some(c => c.name === 'photo_uris_json')).toBe(true);

  // 有图迁入、去重、按最新优先且地点隔离
  expect(await repo.getStampedPoiIds()).toEqual(['H01-P002', 'H01-P011']);
  expect(await repo.getUserMark('H01-P002')).toMatchObject({
    poiId: 'H01-P002',
    isFavorite: true,
    isVisited: true,
    note: '旧短笔记',
    photoUris: ['file:///p2-new.jpg', 'file:///p2-old.jpg'],
  });
  expect(await repo.getUserMark('H01-P011')).toMatchObject({
    poiId: 'H01-P011',
    isFavorite: false,
    isVisited: true,
    photoUris: ['file:///dup.jpg', 'file:///other.jpg'],
  });
  // 无图旧打卡不亮、不建 user_marks
  expect(await repo.listStamps('H01-P013')).toEqual([]);
  expect(await repo.getUserMark('H01-P013')).toBeNull();

  // 调整排序后重复升级不被重置
  await repo.setPoiPhotos('H01-P002', ['file:///p2-old.jpg', 'file:///p2-new.jpg']);
  const reopened = new DataRepository({ ...db, async close() {} });
  await reopened.init();
  await reopened.reseedNonDestructive();
  expect((await reopened.getUserMark('H01-P002'))?.photoUris).toEqual([
    'file:///p2-old.jpg',
    'file:///p2-new.jpg',
  ]);

  // 已有空相册且残留 stamp_records 时，再次 init / reseed 不复活照片
  await db.run(
    "UPDATE user_marks SET photo_uris_json = '[]', is_visited = 0 WHERE poi_id = 'H01-P011'",
  );
  const reopenedAgain = new DataRepository({ ...db, async close() {} });
  await reopenedAgain.init();
  await reopenedAgain.reseedNonDestructive();
  expect((await reopenedAgain.getUserMark('H01-P011'))?.photoUris).toEqual([]);
  expect((await reopenedAgain.getUserMark('H01-P011'))?.isVisited).toBe(false);

  // 删空后再重开不复活
  await reopenedAgain.setPoiPhotos('H01-P002', []);
  const reopenedFinal = new DataRepository({ ...db, async close() {} });
  await reopenedFinal.init();
  expect(await reopenedFinal.getStampedPoiIds()).not.toContain('H01-P002');
  expect(await reopenedFinal.getUserMark('H01-P002')).toMatchObject({
    isFavorite: true,
    isVisited: false,
    note: '旧短笔记',
    photoUris: [],
  });
  rawDb.close();
});

describe('Web 回退存储与 SQLite 一致性校验', () => {
  test('WebFallbackDataStore 解析自同一份 seed.sql 且支持 CRUD', async () => {
    const sqlRepo = new DataRepository(createNodeSqliteExecutor());
    const webStore = new WebFallbackDataStore();
    await sqlRepo.init();
    await webStore.init();

    const sqlPois = await sqlRepo.listPois({ includeUnverified: true });
    const webPois = await webStore.listPois({ includeUnverified: true });
    expect(webPois.map(p => [p.id, p.name, p.factStatus, p.lat, p.lng])).toEqual(
      sqlPois.map(p => [p.id, p.name, p.factStatus, p.lat, p.lng]),
    );

    const sqlVerified = await sqlRepo.listPois();
    const webVerified = await webStore.listPois();
    expect(webVerified.map(p => p.id)).toEqual(sqlVerified.map(p => p.id));

    for (const store of [sqlRepo, webStore]) {
      const poiId = 'H01-P002';
      await expect(store.recordStamp({poiId, stampColor: 'pine', photoUri: ' '})).rejects.toThrow('照片');
      await store.setFavorite(poiId, true);
      await store.recordStamp({poiId, stampColor: 'pine', photoUri: 'file:///1.jpg'});
      await store.recordStamp({poiId, stampColor: 'pine', photoUri: 'file:///2.jpg'});
      await store.setPoiPhotos(poiId, ['file:///2.jpg', 'file:///1.jpg']);
      expect((await store.getUserMark(poiId))?.photoUris[0]).toBe('file:///2.jpg');
      await store.setPoiPhotos(poiId, ['file:///1.jpg']);
      expect(await store.getStampedPoiIds()).toContain(poiId);
      await store.setPoiPhotos(poiId, []);
      await store.init();
      expect(await store.getStampedPoiIds()).not.toContain(poiId);
      expect(await store.listStamps(poiId)).toHaveLength(0);
      expect(await store.getUserMark(poiId)).toMatchObject({isFavorite:true,isVisited:false,photoUris:[]});
    }
    await webStore.setFavorite('H01-P013', true);
    await webStore.recordStamp({
      poiId: 'H01-P013',
      stampColor: 'pine',
      caption: '海棠院儿',
      photoUri: 'file:///theater.jpg',
    });
    const entry = await webStore.saveJournalEntry({
      title: 'Web 预览手记',
      body: '测试回退持久化',
      poiIds: ['H01-P013'],
      stickers: ['cat'],
    });
    await webStore.init(); // 非破坏再次初始化

    expect((await webStore.getUserMark('H01-P013'))?.isFavorite).toBe(true);
    expect(await webStore.getStampedPoiIds()).toEqual(['H01-P013']);
    expect((await webStore.getJournalEntry(entry.id))?.stickers).toEqual(['cat']);
    expect(await webStore.deleteJournalEntry(entry.id)).toBe(true);
    await sqlRepo.close();
  });

  test('WebFallbackDataStore 旧版打卡照片一次性迁移保留收藏与笔记并置 isVisited=true', async () => {
    const lsMap = new Map<string, string>();
    const prevLs = (globalThis as { localStorage?: unknown }).localStorage;
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => lsMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        lsMap.set(k, v);
      },
    };
    try {
      lsMap.set(
        'shijia_hutong_web_db_v1',
        JSON.stringify({
          userMarks: {
            'H01-P002': {
              poiId: 'H01-P002',
              isFavorite: true,
              isVisited: false,
              note: '旧 Web 笔记',
              photoUris: [],
              updatedAt: '2026-12-20T00:00:00Z',
            },
          },
          stampRecords: [
            {
              id: 'w-old',
              poiId: 'H01-P002',
              photoUri: 'data:image/png;base64,OLD',
              caption: '',
              stampColor: 'pine',
              stampedAt: '2026-12-20T00:00:00Z',
              lat: null,
              lng: null,
              geoSource: 'none',
            },
            {
              id: 'w-new',
              poiId: 'H01-P002',
              photoUri: 'data:image/png;base64,NEW',
              caption: '',
              stampColor: 'pine',
              stampedAt: '2026-12-22T00:00:00Z',
              lat: null,
              lng: null,
              geoSource: 'none',
            },
            {
              id: 'w-blob',
              poiId: 'H01-P002',
              photoUri: 'blob:http://localhost/expired',
              caption: '',
              stampColor: 'pine',
              stampedAt: '2026-12-23T00:00:00Z',
              lat: null,
              lng: null,
              geoSource: 'none',
            },
            {
              id: 'w-null',
              poiId: 'H01-P013',
              photoUri: null,
              caption: '',
              stampColor: 'indigo',
              stampedAt: '2026-12-22T00:00:00Z',
              lat: null,
              lng: null,
              geoSource: 'none',
            },
          ],
          journalEntries: [],
          journalMedia: [],
          journalStickers: {},
          atlasPhotoMigrated: false,
        }),
      );
      const store = new WebFallbackDataStore();
      await store.init();
      expect(await store.getUserMark('H01-P002')).toMatchObject({
        isFavorite: true,
        isVisited: true,
        note: '旧 Web 笔记',
        photoUris: ['data:image/png;base64,NEW', 'data:image/png;base64,OLD'],
      });
      expect(await store.getStampedPoiIds()).toEqual(['H01-P002']);
      await store.setPoiPhotos('H01-P002', []);
      const reopened = new WebFallbackDataStore();
      await reopened.init();
      expect(await reopened.getStampedPoiIds()).toEqual([]);
      expect((await reopened.getUserMark('H01-P002'))?.photoUris).toEqual([]);
    } finally {
      (globalThis as { localStorage?: unknown }).localStorage = prevLs;
    }
  });
});

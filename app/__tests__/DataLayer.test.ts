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

function createNodeSqliteExecutor(): SqliteExecutor {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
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
  'H01-P012',
  'H01-P013',
  'H01-P014',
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
    expect(health.poiCount).toBe(15);
    expect(health.verifiedPoiCount).toBe(10);

    const stats = await repo.getStats();
    expect(stats.candidateTotal).toBe(15);
    expect(stats.verifiedCount).toBe(10);
    expect(stats.partialCount).toBe(4);
    expect(stats.conflictCount).toBe(1);
    expect(stats.withCoordsCount).toBe(8);
    expect(stats.rangePendingCount).toBe(7);
  });

  test('所有 range_pending 点位经纬度严格为 NULL，音频字段显式标为 recorded_audio 且无虚假路径', async () => {
    const all15 = await repo.listPois({ includeUnverified: true });
    expect(all15).toHaveLength(15);
    const pending = all15.filter(p => p.coordStatus === 'range_pending');
    expect(pending).toHaveLength(7);
    for (const p of pending) {
      expect(p.lat).toBeNull();
      expect(p.lng).toBeNull();
      expect(p.xFromWestM).toBeNull();
      expect(p.yFromWestM).toBeNull();
    }
    for (const p of all15) {
      expect(p.audioKind).toBe('recorded_audio');
      expect(p.audioPath).toBeNull();
    }
  });

  test('图鉴十处地点的预览文案与离线数据库一致', async () => {
    expect(DISPLAY_SPOTS.map(spot => spot.id)).toEqual(EXPECTED_VERIFIED);
    for (const spot of DISPLAY_SPOTS) {
      const detail = await repo.getPoiDetail(spot.id);
      expect(spot.storyPages).toHaveLength(2);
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
    expect(displayPois.map(p => p.id)).toEqual(EXPECTED_VERIFIED);

    const museumHits = await repo.listPois({ q: '史家胡同博物馆' });
    expect(museumHits.map(p => p.id)).toEqual(['H01-P011']);

    const storyHits = await repo.listPois({ q: '博物馆' });
    expect(storyHits.map(p => p.id)).toEqual(['H01-P011', 'H01-P012']);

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
});

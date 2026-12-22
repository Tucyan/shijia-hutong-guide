import React from 'react';
import { BackHandler, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

declare function require(moduleName: string): unknown;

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

const { DatabaseSync } = require('node:sqlite') as NodeSqliteModule;

import App from '../App';
import { DataRepository } from '../src/db/repository';
import type { SqlParam, SqlRow, SqliteExecutor } from '../src/db/types';
import {
  AppDataProvider,
  MediaAdapterError,
  isDisplaySpotId,
  mapEntryToSaveJournalInput,
  mapJournalRecordToEntry,
  mapPoiRecordToHutongSpot,
  mapRouteRecordToHutongRoute,
  useAppData,
  type AppDataContextValue,
  type AppDataRepository,
  type MediaAdapter,
} from '../src/integration';
import {
  DISPLAY_SPOTS,
  HUTONG_SPOTS,
} from '../src/data/hutongPreviewData';
import type { JournalEntry } from '../src/types/models';

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react') as typeof React;
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(ReactLib.Fragment, null, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

// 屏蔽 JournalScreen 既有未对齐导出（pickPhoto），确保 App 端到端集成测试不改并行组文件
jest.mock('../src/native/media', () => ({
  isMediaNativeAvailable: () => false,
  capturePhoto: jest.fn(),
  pickFromAlbum: jest.fn(),
  pickPhoto: jest.fn(),
  saveImageToLocalSandbox: jest.fn(),
  deleteLocalImage: jest.fn(),
  copyText: jest.fn().mockResolvedValue(true),
  exportCard: jest.fn().mockResolvedValue(undefined),
}));

const VERIFIED_TEN = [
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

const UNVERIFIED_FIVE = [
  'H01-P005',
  'H01-P008',
  'H01-P009',
  'H01-P010',
  'H01-P015',
];

function createNodeSqliteExecutor(): SqliteExecutor {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON');
  const meta = new Map<string, string>();
  const cast = (params?: SqlParam[]): Array<string | number | null> =>
    (params ?? []).map(p => (p === undefined ? null : p));

  return {
    backend: 'custom-sqlite',
    async exec(sql: string) {
      db.exec(sql);
    },
    async run(sql: string, params?: SqlParam[]) {
      const info = db.prepare(sql).run(...cast(params));
      return { changes: Number(info.changes ?? 0) };
    },
    async all<T extends SqlRow = SqlRow>(sql: string, params?: SqlParam[]) {
      return db.prepare(sql).all(...cast(params)) as unknown as T[];
    },
    async transaction<T>(fn: () => Promise<T>) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const res = await fn();
        db.exec('COMMIT');
        return res;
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

function createMockMedia(overrides: Partial<MediaAdapter> = {}): MediaAdapter {
  return {
    nativeAvailable: true,
    capturePhoto: jest.fn().mockResolvedValue({
      uri: 'file:///sandbox/user-photos/camera_001.jpg',
      mimeType: 'image/jpeg',
    }),
    pickFromAlbum: jest.fn().mockResolvedValue({
      uri: 'file:///sandbox/user-photos/album_001.jpg',
      mimeType: 'image/jpeg',
    }),
    saveToSandbox: jest.fn(),
    deleteFromSandbox: jest.fn().mockResolvedValue(true),
    copyText: jest.fn().mockResolvedValue(true),
    exportCard: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function collectText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
    .findAllByType(Text)
    .map(node => {
      const ch = node.props.children;
      if (Array.isArray(ch)) return ch.join('');
      return ch == null ? '' : String(ch);
    })
    .join('\n');
}

function findPressableByLabel(
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  const match = renderer.root.findAll(
    node =>
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  )[0];
  if (!match) {
    throw new Error(`未找到 accessibilityLabel="${label}" 的可点击节点`);
  }
  return match;
}

async function flushAsync() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  });
}

describe('integration mappers & verified-10 filtering', () => {
  test('严格只放行调研 verified 10 点，保留 15 条 HUTONG_SPOTS 参照', () => {
    expect(HUTONG_SPOTS).toHaveLength(15);
    expect(DISPLAY_SPOTS).toHaveLength(10);

    for (const id of VERIFIED_TEN) {
      expect(isDisplaySpotId(id)).toBe(true);
    }
    for (const id of UNVERIFIED_FIVE) {
      expect(isDisplaySpotId(id)).toBe(false);
    }
    expect(isDisplaySpotId('H01-P999')).toBe(false);
    expect(isDisplaySpotId('')).toBe(false);
  });

  test('SQLite PoiRecord / RouteRecord / JournalEntry 映射严守真实性与过滤规则', async () => {
    const repo = new DataRepository(createNodeSqliteExecutor());
    try {
      await repo.init();
      const pois = await repo.listPois({ includeUnverified: false });
      expect(pois.map(p => p.id)).toEqual(VERIFIED_TEN);

      const museum = mapPoiRecordToHutongSpot(
        pois.find(p => p.id === 'H01-P011')!,
      );
      expect(museum.hasAudio).toBe(false);
      expect(museum.audioPath).toBeNull();
      expect(museum.mapNode).toBeDefined();
      expect(museum.openingNote).toContain('09:30–16:30');
      expect(museum.isDisplaySpot).toBe(true);

      const routes = await repo.listRoutes({ includeUnverified: false });
      const mappedRoutes = routes
        .map(mapRouteRecordToHutongRoute)
        .filter((r): r is NonNullable<typeof r> => r !== null);
      expect(mappedRoutes).toHaveLength(2);
      for (const route of mappedRoutes) {
        expect(route.distanceM).toBeNull();
        expect(route.estimatedWalkMin).toBeNull();
        expect(route.stopIds.every(isDisplaySpotId)).toBe(true);
        for (const badId of UNVERIFIED_FIVE) {
          expect(route.stopIds).not.toContain(badId);
        }
      }

      const input = mapEntryToSaveJournalInput({
        id: 'j-map-1',
        title: '  史家漫步  ',
        body: '秋光安静',
        routeId: 'R02',
        poiIds: ['H01-P011', 'H01-P005', 'H01-P013', 'H01-P011'],
        moodTags: ['秋日胡同'],
        weatherTag: '晴',
        visitDate: '2026-12-22',
        templateId: 'editorial_paper',
        aspectRatio: '3:4',
        stickers: ['ginkgo'],
        photos: [
          { uri: 'file:///sandbox/a.jpg', poiId: 'H01-P011' },
          { uri: 'poi-ref://H01-P013', poiId: 'H01-P013' },
          { uri: 'file:///sandbox/a.jpg', poiId: 'H01-P011' },
        ],
      });
      expect(input.title).toBe('史家漫步');
      expect(input.poiIds).toEqual(['H01-P011', 'H01-P013']);
      expect(input.photos).toHaveLength(1);
      expect(input.photos?.[0].photoUri).toBe('file:///sandbox/a.jpg');

      const saved = await repo.saveJournalEntry(input);
      const mapped = mapJournalRecordToEntry(saved);
      expect(mapped.photoUri).toBe('file:///sandbox/a.jpg');
      expect(mapped.poiIds).toEqual(['H01-P011', 'H01-P013']);
      expect(mapped.stickers).toEqual(['ginkgo']);
      expect(mapped.isSample).toBe(false);
    } finally {
      await repo.close();
    }
  });
});

describe('AppDataProvider 真实 SQLite 持久化与异常边界', () => {
  test('无演示初值、SQLite 搜索与路线、收藏/打卡(有图/无图/取消/权限拒绝)、手记 CRUD 及重启恢复', async () => {
    const executor = createNodeSqliteExecutor();
    const repo = new DataRepository(executor);
    const media = createMockMedia();

    let latestCtx!: AppDataContextValue;
    function Probe() {
      latestCtx = useAppData();
      return null;
    }

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <AppDataProvider repository={repo} media={media}>
            <Probe />
          </AppDataProvider>,
        );
      });
      await flushAsync();

      // 真实初始化完成且无演示初值
      expect(latestCtx.ready).toBe(true);
      expect(latestCtx.error).toBeNull();
      expect(latestCtx.health?.tableNames).toHaveLength(8);
      expect(latestCtx.spots.map(s => s.id)).toEqual(VERIFIED_TEN);
      expect(latestCtx.stampedIds).toEqual([]);
      expect(latestCtx.favoriteIds).toEqual([]);
      expect(latestCtx.journalEntries).toEqual([]);

      // SQLite 驱动搜索 & 通配符转义 & 拒绝未核验点
      const hits = await latestCtx.searchSpots('好园');
      expect(hits.map(h => h.id)).toEqual(['H01-P003']);
      const r02Hits = await latestCtx.searchSpots('博物馆', 'R02');
      expect(r02Hits.map(h => h.id)).toContain('H01-P011');
      expect(r02Hits.every(h => isDisplaySpotId(h.id))).toBe(true);
      expect(await latestCtx.searchSpots('%')).toHaveLength(0);
      expect(await latestCtx.searchSpots('32号')).toHaveLength(0);
      expect(await latestCtx.getSpotDetail('H01-P010')).toBeNull();

      // 收藏持久化 & 拒绝非展示点
      let favResult = false;
      await act(async () => {
        favResult = await latestCtx.toggleFavorite('H01-P011');
      });
      expect(favResult).toBe(true);
      expect(latestCtx.favoriteIds).toEqual(['H01-P011']);
      await expect(latestCtx.toggleFavorite('H01-P010')).rejects.toThrow();

      const museum = latestCtx.spots.find(s => s.id === 'H01-P011')!;
      const theater = latestCtx.spots.find(s => s.id === 'H01-P013')!;

      // 无图打卡
      let skipRes!: Awaited<ReturnType<typeof latestCtx.stampSpot>>;
      await act(async () => {
        skipRes = await latestCtx.stampSpot(museum, 'skip');
      });
      expect(skipRes.status).toBe('stamped');
      expect(skipRes.photoUsed).toBe(false);
      expect(skipRes.record?.photoUri).toBeNull();

      // 拍照打卡
      let camRes!: Awaited<ReturnType<typeof latestCtx.stampSpot>>;
      await act(async () => {
        camRes = await latestCtx.stampSpot(theater, 'camera');
      });
      expect(camRes.status).toBe('stamped');
      expect(camRes.photoUsed).toBe(true);
      expect(camRes.record?.photoUri).toBe(
        'file:///sandbox/user-photos/camera_001.jpg',
      );
      expect(latestCtx.stampedIds.sort()).toEqual(['H01-P011', 'H01-P013']);

      // 用户取消相册选图不写伪记录
      (media.pickFromAlbum as jest.Mock).mockResolvedValueOnce(null);
      const countBeforeCancel = latestCtx.stamps.length;
      let cancelRes!: Awaited<ReturnType<typeof latestCtx.stampSpot>>;
      await act(async () => {
        cancelRes = await latestCtx.stampSpot(museum, 'album');
      });
      expect(cancelRes.status).toBe('cancelled');
      expect(latestCtx.stamps).toHaveLength(countBeforeCancel);

      // 权限拒绝抛出 honest error 且不写伪记录
      (media.capturePhoto as jest.Mock).mockRejectedValueOnce(
        new MediaAdapterError('未获得相机权限', 'permission_denied'),
      );
      await expect(latestCtx.stampSpot(museum, 'camera')).rejects.toThrow(
        '未获得相机权限',
      );
      expect(latestCtx.stamps).toHaveLength(countBeforeCancel);

      // 图文手记 CRUD
      const createdEntry: JournalEntry = {
        id: 'j-crud-1',
        title: '初冬胡同光影',
        body: '24 号院外阳光正好。',
        routeId: 'R02',
        poiIds: ['H01-P011', 'H01-P005'],
        moodTags: ['秋日胡同'],
        weatherTag: '晴 · 微风',
        visitDate: '2026-12-22',
        templateId: 'editorial_paper',
        aspectRatio: '3:4',
        stickers: ['ginkgo', 'seal'],
        photoUri: 'file:///sandbox/user-photos/camera_001.jpg',
      };
      await act(async () => {
        await latestCtx.saveJournalEntry(createdEntry);
      });
      expect(latestCtx.journalEntries).toHaveLength(1);
      expect(latestCtx.journalEntries[0].poiIds).toEqual(['H01-P011']);
      expect(latestCtx.journalEntries[0].photoUri).toBe(
        'file:///sandbox/user-photos/camera_001.jpg',
      );

      // 更新手记并移除配图
      await act(async () => {
        await latestCtx.saveJournalEntry({
          ...createdEntry,
          title: '初冬胡同光影（修订）',
          templateId: 'polaroid_collage',
          photoUri: null,
          photoUris: [],
          photos: [],
        });
      });
      expect(latestCtx.journalEntries[0].title).toBe('初冬胡同光影（修订）');
      expect(latestCtx.journalEntries[0].templateId).toBe('polaroid_collage');
      expect(latestCtx.journalEntries[0].photoUri).toBeNull();

      // 模拟 App 重启：新 DataRepository 实例复用同一底层 SQLite 连接
      act(() => renderer.unmount());
      const repo2 = new DataRepository(executor);
      act(() => {
        renderer = ReactTestRenderer.create(
          <AppDataProvider repository={repo2} media={media}>
            <Probe />
          </AppDataProvider>,
        );
      });
      await flushAsync();

      expect(latestCtx.favoriteIds).toEqual(['H01-P011']);
      expect(latestCtx.stampedIds.sort()).toEqual(['H01-P011', 'H01-P013']);
      expect(latestCtx.journalEntries).toHaveLength(1);
      expect(latestCtx.journalEntries[0].title).toBe('初冬胡同光影（修订）');
      expect(latestCtx.journalEntries[0].stickers).toEqual(['ginkgo', 'seal']);

      // 删除手记
      await act(async () => {
        await latestCtx.deleteJournalEntry('j-crud-1');
      });
      expect(latestCtx.journalEntries).toHaveLength(0);
    } finally {
      act(() => {
        renderer?.unmount?.();
      });
      await executor.close?.();
    }
  });
});

describe('App 外壳：初始化恢复与 Android 返回键', () => {
  test('初始化失败显示恢复界面，点击重试后正常进入主页且无演示进度', async () => {
    const executor = createNodeSqliteExecutor();
    const realRepo = new DataRepository(executor);
    let shouldFail = true;
    const flakyRepo: AppDataRepository = {
      backend: realRepo.backend,
      async init() {
        if (shouldFail) {
          throw new Error('模拟磁盘只读异常');
        }
        return realRepo.init();
      },
      getHealth: () => realRepo.getHealth(),
      getHutongOverview: id => realRepo.getHutongOverview(id),
      listPois: f => realRepo.listPois(f),
      getPoiDetail: (id, opt) => realRepo.getPoiDetail(id, opt),
      listRoutes: opt => realRepo.listRoutes(opt),
      getStats: () => realRepo.getStats(),
      getUserMark: id => realRepo.getUserMark(id),
      listUserMarks: () => realRepo.listUserMarks(),
      setFavorite: (id, fav) => realRepo.setFavorite(id, fav),
      setVisited: (id, vis) => realRepo.setVisited(id, vis),
      setPoiNote: (id, note) => realRepo.setPoiNote(id, note),
      recordStamp: input => realRepo.recordStamp(input),
      listStamps: id => realRepo.listStamps(id),
      getLatestStampByPoi: () => realRepo.getLatestStampByPoi(),
      getStampedPoiIds: opt => realRepo.getStampedPoiIds(opt),
      deleteStamp: id => realRepo.deleteStamp(id),
      saveJournalEntry: input => realRepo.saveJournalEntry(input),
      getJournalEntry: id => realRepo.getJournalEntry(id),
      listJournalEntries: () => realRepo.listJournalEntries(),
      deleteJournalEntry: id => realRepo.deleteJournalEntry(id),
    };

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <App repository={flakyRepo} media={createMockMedia()} />,
        );
      });
      await flushAsync();
      expect(collectText(renderer)).toContain('离线数据初始化失败');
      expect(collectText(renderer)).toContain('模拟磁盘只读异常');

      shouldFail = false;
      await act(async () => {
        findPressableByLabel(renderer, '重试初始化数据库').props.onPress();
      });
      await flushAsync();
      expect(collectText(renderer)).toContain('史家胡同');
      expect(
        renderer.root.findAll(
          n => n.props.accessibilityLabel === '打开胡同图鉴，当前进度 0/10',
        ).length,
      ).toBeGreaterThan(0);
    } finally {
      act(() => {
        renderer?.unmount?.();
      });
      await executor.close?.();
    }
  });

  test('Android BackHandler 优先关闭弹层，再退回主页，首页交还系统退出', async () => {
    let backCallback: (() => boolean) | null = null;
    const addSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_eventName, handler) => {
        backCallback = handler as () => boolean;
        return { remove: jest.fn() };
      });

    const executor = createNodeSqliteExecutor();
    const repo = new DataRepository(executor);
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <App repository={repo} media={createMockMedia()} />,
        );
      });
      await flushAsync();

      expect(backCallback).not.toBeNull();

      // 首页无弹层：返回 false 交给系统
      expect(backCallback!()).toBe(false);

      // 打开搜索弹层 -> 返回键关闭弹层
      act(() => {
        findPressableByLabel(renderer, '搜索院落').props.onPress();
      });
      act(() => {
        expect(backCallback!()).toBe(true);
      });

      // 进入图鉴 -> 返回键退回主页
      act(() => {
        findPressableByLabel(renderer, '打开胡同图鉴，当前进度 0/10').props.onPress();
      });
      expect(collectText(renderer)).toContain('胡同图鉴');
      expect(collectText(renderer)).toContain('已点亮 0 / 10');

      act(() => {
        expect(backCallback!()).toBe(true);
      });
      expect(collectText(renderer)).not.toContain('史家胡同集章志');
      expect(backCallback!()).toBe(false);
    } finally {
      addSpy.mockRestore();
      act(() => {
        renderer?.unmount?.();
      });
      await executor.close?.();
    }
  });
});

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
  createDefaultMediaAdapter,
  createFreeRoamState,
  hydrateAppSnapshot,
  isDisplaySpotId,
  mapEntryToSaveJournalInput,
  mapJournalRecordToEntry,
  mapPoiRecordToHutongSpot,
  selectFreeRoamSpot,
  setFreeRoamDirection,
  stepFreeRoamState,
  useAppData,
  type AppDataContextValue,
  type AppDataRepository,
  type MediaAdapter,
} from '../src/integration';
import {
  DISPLAY_SPOTS,
  FREE_ROAM_MODE,
  FREE_ROAM_SPOT_IDS,
  HUTONG_SPOTS,
  getOrderedDisplaySpots,
} from '../src/data/hutongPreviewData';
import type { JournalEntry } from '../src/types/models';

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react') as typeof React;
  const zeroInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaInsetsContext: ReactLib.createContext(zeroInsets),
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(ReactLib.Fragment, null, children),
    useSafeAreaInsets: () => zeroInsets,
  };
});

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

const VERIFIED_TEN_WEST_TO_EAST = [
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

const UNVERIFIED_FIVE = [
  'H01-P005',
  'H01-P008',
  'H01-P009', // 42号，明确排除
  'H01-P010',
  'H01-P015',
];

const RANGE_PENDING_IN_DISPLAY = ['H01-P006', 'H01-P007', 'H01-P016', 'H01-P017', 'H01-P014', 'H01-P018'];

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

describe('verified 十点、无伪造坐标与西→东自由漫游状态', () => {
  test('严格只放行 verified 十点（含47/45/11，不含42），保留15条HUTONG_SPOTS参照', () => {
    expect(HUTONG_SPOTS).toHaveLength(18);
    expect(DISPLAY_SPOTS).toHaveLength(13);
    expect(DISPLAY_SPOTS.map(s => s.id)).toEqual(VERIFIED_TEN_WEST_TO_EAST);
    expect([...FREE_ROAM_SPOT_IDS]).toEqual(VERIFIED_TEN_WEST_TO_EAST);
    expect(FREE_ROAM_MODE).toBe('free_street');
    expect(getOrderedDisplaySpots('west_to_east').map(s => s.id)).toEqual(
      VERIFIED_TEN_WEST_TO_EAST,
    );

    for (const id of VERIFIED_TEN_WEST_TO_EAST) {
      expect(isDisplaySpotId(id)).toBe(true);
    }
    for (const id of UNVERIFIED_FIVE) {
      expect(isDisplaySpotId(id)).toBe(false);
    }
    expect(isDisplaySpotId('H01-P999')).toBe(false);
    expect(isDisplaySpotId('')).toBe(false);
  });

  test('mapPoiRecordToHutongSpot 对 range_pending 绝不伪造坐标，且附带 streetOrder', async () => {
    const repo = new DataRepository(createNodeSqliteExecutor());
    try {
      await repo.init();
      const pois = await repo.listPois({ includeUnverified: false });
      const mapped = pois.map(mapPoiRecordToHutongSpot);

      expect(mapped.map(s => s.id).sort()).toEqual([...VERIFIED_TEN_WEST_TO_EAST].sort());
      expect(mapped.map(s => s.streetOrder).sort((a, b) => (a ?? 0) - (b ?? 0))).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13,
      ]);

      for (const spot of mapped) {
        expect(spot.hasAudio).toBe(true);
        expect(spot.audioPath).toBe(`audio/${spot.id.toLowerCase()}.m4a`);
        expect(spot.isDisplaySpot).toBe(true);
        if (RANGE_PENDING_IN_DISPLAY.includes(spot.id)) {
          expect(spot.hasOsmCoords).toBe(false);
          expect(spot.mapNode).toBeUndefined();
        } else {
          expect(spot.hasOsmCoords).toBe(true);
          expect(spot.mapNode).toBeDefined();
        }
      }
    } finally {
      await repo.close();
    }
  });

  test('freeRoam 状态机支持前后自由移动，两端停住不越界循环且忽略非展示点', () => {
    const initial = createFreeRoamState(DISPLAY_SPOTS, {
      direction: 'west_to_east',
    });
    expect(initial.mode).toBe('free_street');
    expect(initial.direction).toBe('west_to_east');
    expect(initial.orderedSpotIds).toEqual(VERIFIED_TEN_WEST_TO_EAST);
    expect(initial.currentSpotId).toBe('H01-P001');
    expect(initial.canStepPrev).toBe(false);
    expect(initial.canStepNext).toBe(true);

    // 在西端不能越界倒退
    expect(stepFreeRoamState(initial, 'west').currentSpotId).toBe('H01-P001');
    expect(stepFreeRoamState(initial, 'backward').currentSpotId).toBe(
      'H01-P001',
    );

    // 向东一步到 55 号，可向西退回 59 号
    const s2 = stepFreeRoamState(initial, 'forward');
    expect(s2.currentSpotId).toBe('H01-P002');
    expect(s2.canStepPrev).toBe(true);
    expect(stepFreeRoamState(s2, 'backward').currentSpotId).toBe('H01-P001');

    // 自由选中 45 号（range_pending），仍拒绝 42 号，支持自由退回 55 号
    const s45 = selectFreeRoamSpot(s2, 'H01-P007');
    expect(s45.currentSpotId).toBe('H01-P007');
    expect(selectFreeRoamSpot(s45, 'H01-P009').currentSpotId).toBe('H01-P007');
    expect(selectFreeRoamSpot(s45, 'H01-P002').currentSpotId).toBe('H01-P002');

    // 保持西→东展示顺序，支持向东前进
    const locked = setFreeRoamDirection(s45, 'west_to_east');
    expect(locked.direction).toBe('west_to_east');
    expect(locked.currentSpotId).toBe('H01-P007');
    expect(locked.orderedSpotIds).toEqual(VERIFIED_TEN_WEST_TO_EAST);
    expect(stepFreeRoamState(locked, 'east').currentSpotId).toBe('H01-P011');

    // 到达东端（13号）后不再循环或越界，但可向西退回
    const atEnd = selectFreeRoamSpot(locked, 'H01-P018');
    expect(atEnd.canStepNext).toBe(false);
    expect(atEnd.canStepPrev).toBe(true);
    expect(stepFreeRoamState(atEnd, 'forward').currentSpotId).toBe('H01-P018');
    expect(stepFreeRoamState(atEnd, 'east').currentSpotId).toBe('H01-P018');
    expect(stepFreeRoamState(atEnd, 'west').currentSpotId).toBe('H01-P014');
  });

  test('新建手记默认不注入旧路线；历史手记可保留 routeId', async () => {
    const repo = new DataRepository(createNodeSqliteExecutor());
    try {
      await repo.init();
      const inputNew = mapEntryToSaveJournalInput({
        id: 'j-new-1',
        title: '  史家自由漫步  ',
        body: '秋光安静',
        routeId: 'R02',
        poiIds: ['H01-P011', 'H01-P009', 'H01-P013', 'H01-P011'],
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
      expect(inputNew.title).toBe('史家自由漫步');
      expect(inputNew.routeId).toBeNull();
      expect(inputNew.poiIds).toEqual(['H01-P011', 'H01-P013']);
      expect(inputNew.photos).toHaveLength(1);

      // 模拟历史 SQLite 行仍带 route_id = 'R01'
      const inputHist = mapEntryToSaveJournalInput(
        {
          id: 'j-hist-1',
          title: '历史记录',
          body: '旧版记录',
          routeId: null,
          poiIds: ['H01-P001'],
          moodTags: [],
          weatherTag: '晴',
          visitDate: '2026-12-21',
          templateId: 'editorial_paper',
          aspectRatio: '3:4',
          stickers: [],
        },
        { existingRouteId: 'R01' },
      );
      expect(inputHist.routeId).toBe('R01');

      const saved = await repo.saveJournalEntry(inputHist);
      const mapped = mapJournalRecordToEntry(saved);
      expect(mapped.routeId).toBe('R01');
      expect(mapped.isSample).toBe(false);
    } finally {
      await repo.close();
    }
  });
});

describe('AppDataProvider：无旧路线注入、双向自由漫游、持久化与 Web 回退一致性', () => {
  test('8 表完整、routes 恒空、保留历史 route_id、支持双向漫游/搜索/收藏/打卡/手记 CRUD 及重启恢复', async () => {
    const executor = createNodeSqliteExecutor();
    const repo = new DataRepository(executor);
    const media = createMockMedia();

    // 预写入一条历史手记（带旧 route_id='R02'）以验证兼容保留
    await repo.init();
    await repo.saveJournalEntry({
      id: 'j-legacy-1',
      title: '历史漫游手记',
      body: '改版前记录',
      routeId: 'R02',
      poiIds: ['H01-P011', 'H01-P009'],
      moodTags: ['秋日胡同'],
      weatherTag: '晴',
      templateId: 'editorial_paper',
      aspectRatio: '3:4',
      visitDate: '2026-12-21',
      stickers: ['seal'],
    });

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

      expect(latestCtx.ready).toBe(true);
      expect(latestCtx.error).toBeNull();
      expect(latestCtx.health?.tableNames).toHaveLength(8);
      expect(latestCtx.spots.map(s => s.id)).toEqual(VERIFIED_TEN_WEST_TO_EAST);
      expect(latestCtx.routes).toEqual([]);
      expect(latestCtx.overviewRoute?.id).toBe('R03');
      expect(latestCtx.overviewRoute?.stops).toHaveLength(6);
      expect(latestCtx.roamMode).toBe('free_street');
      expect(latestCtx.roamDirection).toBe('west_to_east');
      expect(latestCtx.freeRoamSpots.map(s => s.id)).toEqual(
        VERIFIED_TEN_WEST_TO_EAST,
      );
      expect(latestCtx.stampedIds).toEqual([]);
      expect(latestCtx.favoriteIds).toEqual([]);
      expect(latestCtx.legacyRouteHistoryCount).toBe(1);
      expect(latestCtx.journalEntries[0].routeId).toBe('R02');
      expect(latestCtx.journalEntries[0].poiIds).toEqual(['H01-P011']);

      // getSpotDetail 对外不注入旧路线
      const detail = await latestCtx.getSpotDetail('H01-P011');
      expect(detail).not.toBeNull();
      expect(detail?.routes).toEqual([]);
      expect(await latestCtx.getSpotDetail('H01-P009')).toBeNull();

      // 搜索忽略旧 routeId，始终按西→东排序
      const hitsW2E = await latestCtx.searchSpots('博物馆', 'R01');
      expect(hitsW2E.map(h => h.id)).toEqual(['H01-P011', 'H01-P016', 'H01-P012']);
      expect(await latestCtx.searchSpots('%')).toHaveLength(0);
      expect(await latestCtx.searchSpots('42号')).toHaveLength(0);

      // 自由前后漫游控制：允许向西返回，两端不循环
      act(() => {
        latestCtx.selectRoamSpot('H01-P013');
      });
      expect(latestCtx.roamDirection).toBe('west_to_east');
      expect(latestCtx.roamState.currentSpotId).toBe('H01-P013');
      act(() => {
        latestCtx.selectRoamSpot('H01-P001'); // 允许向西回到 59 号
      });
      expect(latestCtx.roamState.currentSpotId).toBe('H01-P001');
      act(() => {
        latestCtx.selectRoamSpot('H01-P013');
      });
      let stepped: string | null = null;
      act(() => {
        stepped = latestCtx.stepRoamSpot('forward');
      });
      expect(stepped).toBe('H01-P017');
      act(() => {
        stepped = latestCtx.stepRoamSpot('east'); // 27 号向东到 11 号
      });
      expect(stepped).toBe('H01-P014');
      act(() => {
        stepped = latestCtx.stepRoamSpot('east'); // 11 号向东到 13 号
      });
      expect(stepped).toBe('H01-P018');
      act(() => {
        stepped = latestCtx.stepRoamSpot('east'); // 已到东端不循环
      });
      expect(stepped).toBe('H01-P018');
      act(() => {
        stepped = latestCtx.stepRoamSpot('west'); // 可向西退回
      });
      expect(stepped).toBe('H01-P014');

      // 收藏拒绝 42 号，接受 24 号
      await act(async () => {
        await latestCtx.toggleFavorite('H01-P011');
      });
      expect(latestCtx.favoriteIds).toEqual(['H01-P011']);
      await expect(latestCtx.toggleFavorite('H01-P009')).rejects.toThrow();

      // 打卡：多图、拍照、重复点击 busy 防抖、取消、权限拒绝
      const museum = latestCtx.spots.find(s => s.id === 'H01-P011')!;
      const theater = latestCtx.spots.find(s => s.id === 'H01-P013')!;

      await act(async () => {
        await latestCtx.stampSpot(museum, 'album', {photoUri: 'file:///a.jpg'});
        await latestCtx.stampSpot(museum, 'album', {photoUri: 'file:///b.jpg'});
      });
      expect(latestCtx.photosByPoi[museum.id]).toEqual(['file:///a.jpg','file:///b.jpg']);
      await act(async () => { await latestCtx.movePoiPhoto(museum.id, 1, 'cover'); });
      expect(latestCtx.photosByPoi[museum.id][0]).toBe('file:///b.jpg');
      await act(async () => { await latestCtx.deletePoiPhoto(museum.id, 'file:///b.jpg'); });
      expect(latestCtx.stampedIds).toContain(museum.id);
      expect(latestCtx.photosByPoi[museum.id]).toEqual(['file:///a.jpg']);
      await act(async () => { await latestCtx.deletePoiPhoto(museum.id, 'file:///a.jpg'); });
      expect(latestCtx.stampedIds).not.toContain(museum.id);
      expect(latestCtx.favoriteIds).toContain(museum.id);
      expect(latestCtx.latestStampByPoi[museum.id]).toBeUndefined();
      await act(async () => {
        await latestCtx.stampSpot(museum, 'album', {photoUri: 'file:///c.jpg'});
      });

      let camRes!: Awaited<ReturnType<typeof latestCtx.stampSpot>>;
      await act(async () => {
        camRes = await latestCtx.stampSpot(theater, 'camera');
      });
      expect(camRes.status).toBe('stamped');
      expect(camRes.photoUsed).toBe(true);

      // 并发双击触发 busy 保护且不误报 user_cancelled
      let resolveSlow!: (v: { uri: string; mimeType: string } | null) => void;
      (media.capturePhoto as jest.Mock).mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveSlow = resolve;
          }),
      );
      let secondRes!: Awaited<ReturnType<typeof latestCtx.stampSpot>>;
      let firstPromise!: Promise<Awaited<ReturnType<typeof latestCtx.stampSpot>>>;
      act(() => {
        firstPromise = latestCtx.stampSpot(museum, 'camera');
      });
      await act(async () => {
        secondRes = await latestCtx.stampSpot(museum, 'album');
      });
      expect(secondRes.status).toBe('cancelled');
      expect(secondRes.reason).toBe('busy');
      await act(async () => {
        resolveSlow(null);
        const firstRes = await firstPromise;
        expect(firstRes.status).toBe('cancelled');
        expect(firstRes.reason).toBe('user_cancelled');
      });

      // 权限拒绝不写伪记录
      const stampCountBefore = latestCtx.stamps.length;
      (media.capturePhoto as jest.Mock).mockRejectedValueOnce(
        new MediaAdapterError('未获得相机权限', 'permission_denied'),
      );
      await expect(latestCtx.stampSpot(museum, 'camera')).rejects.toThrow(
        '未获得相机权限',
      );
      expect(latestCtx.stamps).toHaveLength(stampCountBefore);

      // 新建手记即使入参带 R02，落库后仍为 routeId=null
      const createdEntry: JournalEntry = {
        id: 'j-new-no-route',
        title: '自由漫步新记录',
        body: '24 号院外阳光正好。',
        routeId: 'R02',
        poiIds: ['H01-P011', 'H01-P009'],
        moodTags: ['秋日胡同'],
        weatherTag: '晴 · 微风',
        visitDate: '2026-12-22',
        templateId: 'editorial_paper',
        aspectRatio: '3:4',
        stickers: ['ginkgo'],
        photoUri: 'file:///sandbox/user-photos/camera_001.jpg',
      };
      await act(async () => {
        await latestCtx.saveJournalEntry(createdEntry);
      });
      expect(
        latestCtx.journalEntries.find(e => e.id === 'j-new-no-route')?.routeId,
      ).toBeNull();

      // 编辑历史手记时保留其原有 route_id='R02'
      await act(async () => {
        await latestCtx.saveJournalEntry({
          ...latestCtx.journalEntries.find(e => e.id === 'j-legacy-1')!,
          title: '历史漫游手记（修订）',
        });
      });
      expect(
        latestCtx.journalEntries.find(e => e.id === 'j-legacy-1')?.routeId,
      ).toBe('R02');

      // 模拟重启恢复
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

      expect(latestCtx.routes).toEqual([]);
      expect(latestCtx.overviewRoute?.id).toBe('R03');
      expect(latestCtx.overviewRoute?.stops).toHaveLength(6);
      expect(latestCtx.favoriteIds).toEqual(['H01-P011']);
      expect(latestCtx.stampedIds.sort()).toEqual(['H01-P011', 'H01-P013']);
      expect(latestCtx.legacyRouteHistoryCount).toBe(1);
      expect(
        latestCtx.journalEntries.find(e => e.id === 'j-new-no-route')?.routeId,
      ).toBeNull();
      expect(
        latestCtx.journalEntries.find(e => e.id === 'j-legacy-1')?.title,
      ).toBe('历史漫游手记（修订）');

      await act(async () => {
        await latestCtx.deleteJournalEntry('j-new-no-route');
      });
      expect(
        latestCtx.journalEntries.find(e => e.id === 'j-new-no-route'),
      ).toBeUndefined();
    } finally {
      act(() => {
        renderer?.unmount?.();
      });
      await executor.close?.();
    }
  });

  test('WebFallbackDataStore 与 SQLite 快照一致且默认媒体适配器导出完整', async () => {
    const webRepo = new DataRepository(null);
    const snapshot = await hydrateAppSnapshot(webRepo);
    expect(snapshot.backend).toBe('web-fallback');
    expect(snapshot.health.tableNames).toHaveLength(8);
    expect(snapshot.routes).toEqual([]);
    expect(snapshot.spots.map(s => s.id)).toEqual(VERIFIED_TEN_WEST_TO_EAST);
    expect(snapshot.roamState.direction).toBe('west_to_east');
    expect(snapshot.roamState.orderedSpotIds).toEqual(VERIFIED_TEN_WEST_TO_EAST);

    for (const spot of snapshot.spots) {
      if (RANGE_PENDING_IN_DISPLAY.includes(spot.id)) {
        expect(spot.hasOsmCoords).toBe(false);
        expect(spot.mapNode).toBeUndefined();
      }
    }

    const defaultMedia = createDefaultMediaAdapter();
    expect(typeof defaultMedia.capturePhoto).toBe('function');
    expect(typeof defaultMedia.pickFromAlbum).toBe('function');
    expect(typeof defaultMedia.saveToSandbox).toBe('function');
    expect(typeof defaultMedia.deleteFromSandbox).toBe('function');
    expect(typeof defaultMedia.copyText).toBe('function');
    expect(typeof defaultMedia.exportCard).toBe('function');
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
      setPoiPhotos: (id, photoUris) => realRepo.setPoiPhotos(id, photoUris),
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
          n => n.props.accessibilityLabel === '打开胡同图鉴，当前进度 0/13',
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
      expect(backCallback!()).toBe(false);

      act(() => {
        findPressableByLabel(renderer, '搜索院落').props.onPress();
      });
      act(() => {
        expect(backCallback!()).toBe(true);
      });

      act(() => {
        findPressableByLabel(renderer, '打开胡同图鉴，当前进度 0/13').props.onPress();
      });
      expect(collectText(renderer)).toContain('胡同图鉴');
      expect(collectText(renderer)).toContain('已点亮 0 / 13');

      act(() => {
        expect(backCallback!()).toBe(true);
      });
      expect(collectText(renderer)).not.toContain('史家胡同集章志');

      // 直接从首页进入漫游（体素视图），从体素内打开「图鉴」→ 不可绕过拍照；BackHandler 先关图鉴/手记叠加层，再退回主页
      act(() => {
        findPressableByLabel(renderer, '进入漫游').props.onPress();
      });
      expect(collectText(renderer)).toContain('示意沙盘 · 非测绘复原');
      expect(collectText(renderer)).not.toContain('2.5D 等距降级视图');

      act(() => {
        findPressableByLabel(renderer, '打开图鉴').props.onPress();
      });
      expect(collectText(renderer)).toContain('回街景拍照打卡');
      expect(collectText(renderer)).not.toContain('无图先打卡');
      act(() => {
        expect(backCallback!()).toBe(true); // 先关闭体素内图鉴叠加层
      });
      expect(collectText(renderer)).toContain('示意沙盘 · 非测绘复原');

      act(() => {
        findPressableByLabel(renderer, '打开手记').props.onPress();
      });
      expect(collectText(renderer)).toContain('漫游手记');
      act(() => {
        expect(backCallback!()).toBe(true); // 先关闭体素内手记叠加层
      });
      expect(collectText(renderer)).toContain('示意沙盘 · 非测绘复原');

      act(() => {
        expect(backCallback!()).toBe(true); // 再从漫游退回首页
      });
      expect(
        renderer.root.findAll(
          n => n.props.accessibilityLabel === '进入漫游',
        ).length,
      ).toBeGreaterThan(0);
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

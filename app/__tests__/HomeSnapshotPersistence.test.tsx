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

let mockLastVoxelProps: {
  spotId: string;
  startProgress?: number;
  onProgress?: (progress: number) => void;
  onClose: () => void;
} | null = null;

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

jest.mock('../src/native/VoxelView', () => {
  const mockReact = require('react') as typeof React;
  const { View: MockView } = require('react-native') as {
    View: React.ComponentType<{ testID?: string }>;
  };
  return {
    VoxelView: (props: {
      spotId: string;
      startProgress?: number;
      onProgress?: (progress: number) => void;
      onClose: () => void;
    }) => {
      mockLastVoxelProps = props;
      return mockReact.createElement(MockView, { testID: 'mock-voxel-view' });
    },
  };
});

import App from '../App';
import { HutongVectorMap } from '../src/components/HutongVectorMap';
import { MapJoystick } from '../src/components/MapControls';
import { DISPLAY_SPOTS } from '../src/data/hutongPreviewData';
import { DataRepository } from '../src/db/repository';
import type { SqlParam, SqlRow, SqliteExecutor } from '../src/db/types';
import type { MediaAdapter } from '../src/integration';
import {
  DEFAULT_PLAYER_Y,
  FormalHomeScreen,
  playerYToRoamProgress,
  roamProgressToPlayerY,
  type HomeRoamSnapshot,
} from '../src/screens/FormalHomeScreen';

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

function createMockMedia(): MediaAdapter {
  return {
    nativeAvailable: true,
    capturePhoto: jest.fn().mockResolvedValue({
      uri: 'file:///sandbox/user-photos/home_snap_001.jpg',
      mimeType: 'image/jpeg',
    }),
    pickFromAlbum: jest.fn().mockResolvedValue({
      uri: 'file:///sandbox/user-photos/home_snap_album.jpg',
      mimeType: 'image/jpeg',
    }),
    saveToSandbox: jest.fn(),
    deleteFromSandbox: jest.fn().mockResolvedValue(true),
    copyText: jest.fn().mockResolvedValue(true),
    exportCard: jest.fn().mockResolvedValue(undefined),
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
      node.props?.accessibilityLabel === label &&
      typeof node.props?.onPress === 'function',
  )[0];
  if (!match) {
    throw new Error(`未找到 accessibilityLabel="${label}" 的可点击节点`);
  }
  return match;
}

function findPressableByText(
  renderer: ReactTestRenderer.ReactTestRenderer,
  label: string,
) {
  const matches = renderer.root.findAll(
    node =>
      typeof node.props?.onPress === 'function' &&
      node
        .findAllByType(Text)
        .some(t => String(t.props.children).includes(label)),
  );
  if (!matches.length) {
    throw new Error(`未找到包含文本 "${label}" 的可点击节点`);
  }
  return matches[matches.length - 1];
}

async function flushAsync() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await new Promise<void>(resolve => setTimeout(resolve, 0));
  });
}

function triggerHomeLayout(
  renderer: ReactTestRenderer.ReactTestRenderer,
  width = 390,
  height = 844,
) {
  const home = renderer.root.findByType(FormalHomeScreen);
  const rootView = home.findAll(
    node => typeof node.props?.onLayout === 'function',
  )[0];
  act(() => {
    rootView.props.onLayout({ nativeEvent: { layout: { width, height } } });
  });
}

function readMapState(renderer: ReactTestRenderer.ReactTestRenderer) {
  const map = renderer.root.findByType(HutongVectorMap);
  return {
    playerY: map.props.playerY as number,
    camX: map.props.camX as number,
    camY: map.props.camY as number,
    scale: map.props.scale as number,
    selectedSpotId: map.props.selectedSpotId as string | null,
  };
}

type RafCallback = (timestamp: number) => void;

interface GlobalRafHost {
  requestAnimationFrame?: (cb: RafCallback) => number;
  cancelAnimationFrame?: (id: number) => void;
}

describe('HomeSnapshotPersistence：图鉴/手记往返保留首页状态与漫游 ADR-009 同步', () => {
  const rafHost = globalThis as unknown as GlobalRafHost;
  let originalRaf: GlobalRafHost['requestAnimationFrame'];
  let originalCaf: GlobalRafHost['cancelAnimationFrame'];
  let rafCallbacks: Map<number, RafCallback>;
  let nextRafId: number;

  beforeEach(() => {
    mockLastVoxelProps = null;
    rafCallbacks = new Map();
    nextRafId = 1;
    originalRaf = rafHost.requestAnimationFrame;
    originalCaf = rafHost.cancelAnimationFrame;
    rafHost.requestAnimationFrame = (cb: RafCallback) => {
      const id = nextRafId++;
      rafCallbacks.set(id, cb);
      return id;
    };
    rafHost.cancelAnimationFrame = (id: number) => {
      rafCallbacks.delete(id);
    };
  });

  afterEach(() => {
    if (originalRaf) {
      rafHost.requestAnimationFrame = originalRaf;
    } else {
      delete rafHost.requestAnimationFrame;
    }
    if (originalCaf) {
      rafHost.cancelAnimationFrame = originalCaf;
    } else {
      delete rafHost.cancelAnimationFrame;
    }
  });

  function stepRaf(timestamps: number[]) {
    for (const ts of timestamps) {
      const pending = Array.from(rafCallbacks.values());
      rafCallbacks.clear();
      act(() => {
        for (const cb of pending) {
          cb(ts);
        }
      });
    }
  }

  test('经 App 真实流转：移动角色/视野/选中院落后，进图鉴（含打开故事与打卡）及手记返回均原样保留；退出漫游仍同步东西位置', async () => {
    let backCallback: (() => boolean) | null = null;
    const addSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_eventName, handler) => {
        backCallback = handler as () => boolean;
        return { remove: jest.fn() };
      });

    const executor = createNodeSqliteExecutor();
    const repo = new DataRepository(executor);
    const media = createMockMedia();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <App repository={repo} media={media} />,
        );
      });
      await flushAsync();
      triggerHomeLayout(renderer, 390, 844);

      // 1. 摇杆向东移动角色 + 拖动视野 + 放大 + 选中 24 号院（H01-P011）
      const joystick = renderer.root.findByType(MapJoystick);
      act(() => {
        joystick.props.onMove(0, -1);
      });
      stepRaf([16, 66, 116, 166, 216, 266]);
      act(() => {
        joystick.props.onMove(0, 0);
      });

      const mapBefore = renderer.root.findByType(HutongVectorMap);
      act(() => {
        mapBefore.props.onPanBy(45, -120);
      });
      act(() => {
        findPressableByLabel(renderer, '放大地图').props.onPress();
      });
      act(() => {
        renderer.root.findByType(HutongVectorMap).props.onSelectSpot('H01-P011');
      });

      const saved = readMapState(renderer);
      expect(saved.playerY).toBeLessThan(DEFAULT_PLAYER_Y);
      expect(saved.scale).toBeCloseTo(1.15, 3);
      expect(saved.selectedSpotId).toBe('H01-P011');

      // 2. 进入图鉴 -> 打开 24 号院故事并收起 -> 通过底栏「拍照点亮印章」打卡下一待打卡点（59号） -> 点击「返回主页」
      act(() => {
        findPressableByLabel(renderer, '打开胡同图鉴，当前进度 0/13').props.onPress();
      });
      expect(collectText(renderer)).toContain('胡同图鉴');

      const museum = DISPLAY_SPOTS.find(s => s.id === 'H01-P011')!;
      act(() => {
        findPressableByLabel(
          renderer,
          `${museum.houseNumber} ${museum.name} 未点亮`,
        ).props.onPress();
      });
      expect(JSON.stringify(renderer.toJSON())).toContain(museum.storyPages[0]);
      act(() => {
        findPressableByLabel(renderer, '关闭地点卡').props.onPress();
      });
      act(() => {
        findPressableByText(renderer, '拍照点亮印章').props.onPress();
      });
      await act(async () => {
        findPressableByText(renderer, '拍照并落章').props.onPress();
      });
      await flushAsync();
      act(() => {
        findPressableByLabel(renderer, '返回主页').props.onPress();
      });

      // 模拟重建后触发首帧布局，不得覆盖恢复的相机
      triggerHomeLayout(renderer, 390, 844);
      const afterAtlas = readMapState(renderer);
      expect(afterAtlas.playerY).toBeCloseTo(saved.playerY, 6);
      expect(afterAtlas.camX).toBeCloseTo(saved.camX, 6);
      expect(afterAtlas.camY).toBeCloseTo(saved.camY, 6);
      expect(afterAtlas.scale).toBeCloseTo(saved.scale, 6);
      expect(afterAtlas.selectedSpotId).toBe('H01-P011');
      expect(
        renderer.root.findAll(
          n => n.props?.accessibilityLabel === '打开胡同图鉴，当前进度 1/13',
        ).length,
      ).toBeGreaterThan(0);
      const afterAtlasText = collectText(renderer);
      expect(afterAtlasText).toContain('24号 · 史家胡同博物馆');
      expect(afterAtlasText).toContain('已点亮 59号');

      // 3. 进入图鉴后经 Android BackHandler 返回，状态仍不变
      act(() => {
        findPressableByLabel(renderer, '打开胡同图鉴，当前进度 1/13').props.onPress();
      });
      expect(collectText(renderer)).toContain('胡同图鉴');
      act(() => {
        expect(backCallback!()).toBe(true);
      });
      triggerHomeLayout(renderer, 390, 844);
      const afterAtlasBack = readMapState(renderer);
      expect(afterAtlasBack).toEqual(afterAtlas);

      // 4. 进入手记 -> 点击「返回主页」 -> 触发首帧布局，状态仍不变
      act(() => {
        findPressableByLabel(renderer, '打开漫游手记').props.onPress();
      });
      expect(collectText(renderer)).toContain('漫游手记');
      act(() => {
        findPressableByLabel(renderer, '返回主页').props.onPress();
      });
      triggerHomeLayout(renderer, 390, 844);
      const afterJournal = readMapState(renderer);
      expect(afterJournal.playerY).toBeCloseTo(saved.playerY, 6);
      expect(afterJournal.camX).toBeCloseTo(saved.camX, 6);
      expect(afterJournal.camY).toBeCloseTo(saved.camY, 6);
      expect(afterJournal.scale).toBeCloseTo(saved.scale, 6);
      expect(afterJournal.selectedSpotId).toBe('H01-P011');

      // 5. 进入漫游并在体素内推进进度到 0.65，退出时仍按 ADR-009 同步东西位置
      act(() => {
        findPressableByLabel(renderer, '进入漫游').props.onPress();
      });
      expect(mockLastVoxelProps).not.toBeNull();
      expect(mockLastVoxelProps!.startProgress).toBeCloseTo(
        playerYToRoamProgress(saved.playerY),
        6,
      );
      act(() => {
        mockLastVoxelProps!.onProgress?.(0.65);
      });
      act(() => {
        mockLastVoxelProps!.onClose();
      });
      triggerHomeLayout(renderer, 390, 844);

      const expectedPlayerY = roamProgressToPlayerY(0.65);
      const expectedCamY = saved.camY + (expectedPlayerY - saved.playerY);
      const afterRoam = readMapState(renderer);
      expect(afterRoam.playerY).toBeCloseTo(expectedPlayerY, 6);
      expect(afterRoam.camX).toBeCloseTo(saved.camX, 6);
      expect(afterRoam.camY).toBeCloseTo(expectedCamY, 6);
      expect(afterRoam.scale).toBeCloseTo(saved.scale, 6);
      expect(afterRoam.selectedSpotId).toBe('H01-P011');

      // 6. 漫游返回后再进图鉴并返回，仍保留漫游同步后的新位置与视野
      act(() => {
        findPressableByLabel(renderer, '打开胡同图鉴，当前进度 1/13').props.onPress();
      });
      act(() => {
        findPressableByLabel(renderer, '返回主页').props.onPress();
      });
      triggerHomeLayout(renderer, 390, 844);
      const afterPostRoamAtlas = readMapState(renderer);
      expect(afterPostRoamAtlas.playerY).toBeCloseTo(afterRoam.playerY, 6);
      expect(afterPostRoamAtlas.camX).toBeCloseTo(afterRoam.camX, 6);
      expect(afterPostRoamAtlas.camY).toBeCloseTo(afterRoam.camY, 6);
      expect(afterPostRoamAtlas.scale).toBeCloseTo(afterRoam.scale, 6);
      expect(afterPostRoamAtlas.selectedSpotId).toBe('H01-P011');
    } finally {
      addSpy.mockRestore();
      act(() => {
        renderer?.unmount?.();
      });
      await executor.close?.();
    }
  });

  test('同一 tick 内连续变更视野/选中项后立即切换图鉴或手记，快照拿到最新 ref 值而非过期闭包', () => {
    const onOpenAtlas = jest.fn<void, [HomeRoamSnapshot?]>();
    const onOpenJournal = jest.fn<void, [HomeRoamSnapshot?]>();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <FormalHomeScreen
          stampedIds={[]}
          initialPlayerY={1200}
          initialCamera={{ x: 50, y: 700, scale: 1.0 }}
          onOpenAtlas={onOpenAtlas}
          onOpenJournal={onOpenJournal}
          onOpenRoam={jest.fn()}
          onOpenOverview={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    triggerHomeLayout(renderer, 390, 844);

    act(() => {
      const map = renderer.root.findByType(HutongVectorMap);
      map.props.onPanBy(30, -80);
      map.props.onSelectSpot('H01-P013');
      findPressableByLabel(renderer, '打开胡同图鉴，当前进度 0/13').props.onPress();
    });

    expect(onOpenAtlas).toHaveBeenCalledTimes(1);
    const atlasSnap = onOpenAtlas.mock.calls[0][0];
    expect(atlasSnap).toEqual({
      playerY: 1200,
      camera: { x: 80, y: 620, scale: 1.0 },
      selectedSpotId: 'H01-P013',
    });

    act(() => {
      const map = renderer.root.findByType(HutongVectorMap);
      map.props.onPanBy(-20, 40);
      map.props.onSelectSpot('H01-P011');
      findPressableByLabel(renderer, '打开漫游手记').props.onPress();
    });

    expect(onOpenJournal).toHaveBeenCalledTimes(1);
    const journalSnap = onOpenJournal.mock.calls[0][0];
    expect(journalSnap).toEqual({
      playerY: 1200,
      camera: { x: 60, y: 660, scale: 1.0 },
      selectedSpotId: 'H01-P011',
    });

    act(() => {
      renderer.unmount();
    });
  });

  test('无效 initialCamera 不会污染视野状态，且无参 onOpenAtlas / onOpenJournal 调用方保持兼容', () => {
    let atlasCalled = false;
    let journalCalled = false;
    const zeroArgAtlas = () => {
      atlasCalled = true;
    };
    const zeroArgJournal = () => {
      journalCalled = true;
    };
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <FormalHomeScreen
          stampedIds={[]}
          initialCamera={{ x: Number.NaN, y: 500, scale: 0 }}
          onOpenAtlas={zeroArgAtlas}
          onOpenJournal={zeroArgJournal}
          onOpenRoam={jest.fn()}
          onOpenOverview={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    triggerHomeLayout(renderer, 390, 844);

    const state = readMapState(renderer);
    expect(Number.isFinite(state.camX)).toBe(true);
    expect(Number.isFinite(state.camY)).toBe(true);
    expect(Number.isFinite(state.scale)).toBe(true);
    expect(state.scale).toBeCloseTo(0.85, 3);

    act(() => {
      findPressableByLabel(renderer, '打开胡同图鉴，当前进度 0/13').props.onPress();
      findPressableByLabel(renderer, '打开漫游手记').props.onPress();
    });
    expect(atlasCalled).toBe(true);
    expect(journalCalled).toBe(true);

    act(() => {
      renderer.unmount();
    });
  });

  test('首页已打卡卡片显示「查看图鉴」并携带 snapshot 与 spotId 打开图鉴，未打卡仍触发打卡', () => {
    const onOpenAtlas = jest.fn();
    const onRequestCheckin = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      renderer = ReactTestRenderer.create(
        <FormalHomeScreen
          stampedIds={['H01-P007']}
          initialPlayerY={1200}
          initialCamera={{ x: 50, y: 700, scale: 1.0 }}
          initialSelectedSpotId="H01-P007"
          onOpenAtlas={onOpenAtlas}
          onOpenJournal={jest.fn()}
          onOpenRoam={jest.fn()}
          onOpenOverview={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={onRequestCheckin}
        />,
      );
    });
    triggerHomeLayout(renderer, 390, 844);

    act(() => {
      findPressableByLabel(renderer, '查看45号图鉴').props.onPress();
    });
    expect(onRequestCheckin).not.toHaveBeenCalled();
    expect(onOpenAtlas).toHaveBeenCalledWith(
      {
        playerY: 1200,
        camera: { x: 50, y: 700, scale: 1.0 },
        selectedSpotId: 'H01-P007',
      },
      'H01-P007',
    );

    act(() => {
      renderer.update(
        <FormalHomeScreen
          stampedIds={[]}
          initialPlayerY={1200}
          initialCamera={{ x: 50, y: 700, scale: 1.0 }}
          initialSelectedSpotId="H01-P007"
          onOpenAtlas={onOpenAtlas}
          onOpenJournal={jest.fn()}
          onOpenRoam={jest.fn()}
          onOpenOverview={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={onRequestCheckin}
        />,
      );
    });
    act(() => {
      findPressableByLabel(renderer, '打卡45号').props.onPress();
    });
    expect(onRequestCheckin).toHaveBeenCalledTimes(1);
    expect(onRequestCheckin.mock.calls[0][0].id).toBe('H01-P007');

    act(() => {
      renderer.unmount();
    });
  });

  test('AtlasScreen 收到 initialSpotId 自动展开对应地点并调用 onInitialSpotConsumed', () => {
    const { AtlasScreen } = require('../src/screens/AtlasScreen') as typeof import('../src/screens/AtlasScreen');
    const onConsumed = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <AtlasScreen
          stampedIds={['H01-P007']}
          favoriteIds={[]}
          initialSpotId="H01-P007"
          onInitialSpotConsumed={onConsumed}
          onBack={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
          onNotify={jest.fn()}
        />,
      );
    });
    expect(onConsumed).toHaveBeenCalledTimes(1);
    const renderedText = JSON.stringify(renderer.toJSON());
    expect(renderedText).toContain('45号');
    expect(renderedText).toContain('地点介绍');
    expect(renderedText).toContain('院落故事');
    act(() => {
      renderer.unmount();
    });
  });

  test('FormalHomeScreen 院落弹层支持「播放讲解 / 停止讲解」按钮并回调当前点位', () => {
    const onToggleGuideAudio = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <FormalHomeScreen
          stampedIds={[]}
          initialPlayerY={1200}
          initialCamera={{ x: 50, y: 700, scale: 1.0 }}
          initialSelectedSpotId="H01-P018"
          onOpenAtlas={jest.fn()}
          onOpenJournal={jest.fn()}
          onOpenRoam={jest.fn()}
          onOpenOverview={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
          playingAudioSpotId={null}
          onToggleGuideAudio={onToggleGuideAudio}
        />,
      );
    });

    const playBtn = findPressableByLabel(renderer, '播放13号讲解');
    expect(
      playBtn.findAllByProps({}).some(n => n.props?.children === '播放讲解'),
    ).toBe(true);
    act(() => {
      playBtn.props.onPress();
    });
    expect(onToggleGuideAudio).toHaveBeenCalledTimes(1);
    expect(onToggleGuideAudio.mock.calls[0][0].id).toBe('H01-P018');

    act(() => {
      renderer.update(
        <FormalHomeScreen
          stampedIds={['H01-P018']}
          initialPlayerY={1200}
          initialCamera={{ x: 50, y: 700, scale: 1.0 }}
          initialSelectedSpotId="H01-P018"
          onOpenAtlas={jest.fn()}
          onOpenJournal={jest.fn()}
          onOpenRoam={jest.fn()}
          onOpenOverview={jest.fn()}
          onOpenSearch={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
          playingAudioSpotId="H01-P018"
          onToggleGuideAudio={onToggleGuideAudio}
        />,
      );
    });

    const stopBtn = findPressableByLabel(renderer, '停止13号讲解');
    expect(
      stopBtn.findAllByProps({}).some(n => n.props?.children === '停止讲解'),
    ).toBe(true);
    expect(findPressableByLabel(renderer, '查看13号图鉴')).toBeDefined();

    act(() => {
      renderer.unmount();
    });
  });

  test('从横屏 3D 退出时忽略瞬时横屏 layout，避免首页缩放被错误钳制至 1.7x 并偏移 camera.x', () => {
    const rn = require('react-native') as typeof import('react-native');
    const origOS = rn.Platform.OS;
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      (rn.Platform as { OS: string }).OS = 'android';
      act(() => {
        renderer = ReactTestRenderer.create(
          <FormalHomeScreen
            stampedIds={[]}
            initialPlayerY={1200}
            initialCamera={{ x: 28, y: 760, scale: 0.85 }}
            initialSelectedSpotId={null}
            onOpenAtlas={jest.fn()}
            onOpenJournal={jest.fn()}
            onOpenRoam={jest.fn()}
            onOpenOverview={jest.fn()}
            onOpenSearch={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
          />,
        );
      });

      const rootView = renderer.root.find(
        n => typeof n.props?.onLayout === 'function' && n.props?.style?.flex === 1,
      );
      // 模拟退出横屏 3D 后先抵达的瞬时横屏尺寸（923×411）
      act(() => {
        rootView.props.onLayout({
          nativeEvent: { layout: { x: 0, y: 0, width: 923, height: 411 } },
        });
      });
      // 随后旋转完成抵达竖屏尺寸（411×923）
      act(() => {
        rootView.props.onLayout({
          nativeEvent: { layout: { x: 0, y: 0, width: 411, height: 923 } },
        });
      });

      const texts = renderer.root
        .findAllByType(require('react-native').Text)
        .map(t =>
          Array.isArray(t.props.children)
            ? t.props.children.join('')
            : String(t.props.children ?? ''),
        );
      // 缩放应保持 0.85x，而非被瞬时 923/540 钳制到 1.7x
      expect(texts.some(t => t.includes('1.7'))).toBe(false);
      expect(texts.some(t => t.includes('0.8') || t.includes('0.9'))).toBe(true);
    } finally {
      (rn.Platform as { OS: string }).OS = origOS;
      act(() => {
        renderer?.unmount();
      });
    }
  });
});

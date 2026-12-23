declare function require(moduleName: string): unknown;
declare const __dirname: string;

import React from 'react';
import { Platform, UIManager, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import {
  buildVoxelSourceUri,
  clampVoxelProgress,
  isAllowedVoxelOriginUrl,
  isValidVoxelDataUrl,
  parseVoxelBridgeMessage,
  progressToWorldMeters,
  worldMetersToProgress,
} from '../src/native/voxelProgress';
import { OFFLINE_VOXEL_URI, VoxelView } from '../src/native/VoxelView';
import { VoxelFallback2D } from '../src/native/VoxelFallback2D';

interface NodeFs {
  readFileSync(filePath: string, encoding: string): string;
}
interface NodePath {
  join(...parts: string[]): string;
}

const fs = require('node:fs') as NodeFs;
const path = require('node:path') as NodePath;

describe('voxelProgress 纵向里程换算与协议解析', () => {
  test('progress 在 [0,1] 范围内线性换算，非最近点吸附', () => {
    expect(clampVoxelProgress(-0.5)).toBe(0);
    expect(clampVoxelProgress(1.8)).toBe(1);
    expect(clampVoxelProgress(Number.NaN)).toBe(0);
    expect(clampVoxelProgress(undefined)).toBe(0);

    expect(progressToWorldMeters(0)).toBe(0);
    expect(progressToWorldMeters(0.5)).toBe(373);
    expect(progressToWorldMeters(1)).toBe(746);

    expect(worldMetersToProgress(0)).toBe(0);
    expect(worldMetersToProgress(373)).toBeCloseTo(0.5, 5);
    expect(worldMetersToProgress(746)).toBe(1);
    expect(worldMetersToProgress(900)).toBe(1);

    expect(buildVoxelSourceUri(OFFLINE_VOXEL_URI, 0.34567)).toBe(
      'file:///android_asset/web3d/index.html#embedded=1&progress=0.3457',
    );
  });

  test('parseVoxelBridgeMessage 正确解析并过滤非法载荷', () => {
    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'ready', progress: 0.2 }))).toEqual({
      type: 'ready',
      progress: 0.2,
    });
    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'progress', progress: 1.4 }))).toEqual({
      type: 'progress',
      progress: 1,
    });
    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'selectPoi', poiId: 'H01-P011' }))).toEqual({
      type: 'selectPoi',
      poiId: 'H01-P011',
    });
    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'fallback2D', reason: 'webgl' }))).toEqual({
      type: 'fallback2D',
      reason: 'webgl',
    });
    expect(parseVoxelBridgeMessage('not-json')).toBeNull();
    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'progress', progress: 'bad' }))).toBeNull();

    const validUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
    expect(isValidVoxelDataUrl(validUrl)).toBe(true);
    expect(isValidVoxelDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isAllowedVoxelOriginUrl('file:///android_asset/web3d/index.html#embedded=1')).toBe(true);
    expect(isAllowedVoxelOriginUrl('https://evil.example/x.html')).toBe(false);

    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'nearby', poiId: 'H01-P011' }))).toEqual({
      type: 'nearby',
      poiId: 'H01-P011',
    });
    expect(parseVoxelBridgeMessage(JSON.stringify({ type: 'nearby', poiId: null }))).toEqual({
      type: 'nearby',
      poiId: null,
    });
    expect(
      parseVoxelBridgeMessage(
        JSON.stringify({
          type: 'captureResult',
          requestId: 2,
          ok: true,
          dataUrl: validUrl,
          poiId: 'H01-P011',
        }),
      ),
    ).toEqual({
      type: 'captureResult',
      requestId: 2,
      ok: true,
      dataUrl: validUrl,
      poiId: 'H01-P011',
      reason: undefined,
    });
    // 非法 dataUrl 在协议层即被拒绝
    expect(
      parseVoxelBridgeMessage(
        JSON.stringify({
          type: 'captureResult',
          requestId: 3,
          ok: true,
          dataUrl: 'javascript:alert(1)',
          poiId: 'H01-P011',
        }),
      ),
    ).toEqual({
      type: 'captureResult',
      requestId: 3,
      ok: false,
      dataUrl: '',
      poiId: null,
      reason: 'invalid-image-payload',
    });
    // 超大载荷直接丢弃
    expect(parseVoxelBridgeMessage('a'.repeat(1_600_001))).toBeNull();
  });
});

describe('离线体素 HTML 契约校验（单向西→东 + 隐藏实验控件）', () => {
  test('assets/web3d/index.html 脚本语法正确且满足嵌入式单向契约', () => {
    const html = fs.readFileSync(
      path.join(__dirname, '../android/app/src/main/assets/web3d/index.html'),
      'utf8',
    );

    expect(html).toContain('body.embedded header,body.embedded nav,body.embedded #info,body.embedded #guide,body.embedded #lift,body.embedded footer{display:none!important}');
    expect(html).toContain('id="east-pad"');
    expect(html).toContain('sp.onpointerdown=');
    expect(html).toContain('_stickPid');
    expect(html).toContain('_lookPid');
    expect(html.lastIndexOf('@media(max-height:520px){body.embedded #stick')).toBeGreaterThan(
      html.indexOf('body.embedded #east-pad{position:fixed'),
    );
    expect(html).toContain('window.parent.postMessage');
    expect(html).toContain('t.type==="setProgress"');
    expect(html).toContain('t.type==="flushProgress"');
    expect(html).toContain('t.type==="capturePhoto"');
    expect(html).toContain('var _photoCore=(');
    expect(html).toContain('_emitNearby(');
    expect(html).toContain('maxCommandChars');

    // 验证 10 个 verified POI 白名单（含 47/45/11，不含 42）
    const verifiedMatch = html.match(/VERIFIED_POIS=new Set\(\[([^\]]+)\]\)/);
    expect(verifiedMatch).not.toBeNull();
    const ids = verifiedMatch![1];
    expect(ids).toContain('"H01-P006"');
    expect(ids).toContain('"H01-P007"');
    expect(ids).toContain('"H01-P014"');
    expect(ids).not.toContain('"H01-P009"');
    expect(ids).not.toContain('"H01-P005"');
    expect(ids).not.toContain('"H01-P008"');
    expect(ids).not.toContain('"H01-P010"');
    expect(ids).not.toContain('"H01-P015"');

    // 验证 focusPoi 分支不调用 je() 重置位置
    const focusBranch = html.match(/if\(t\.type==="focusPoi"\)\{([\s\S]*?)return\}/);
    expect(focusBranch).not.toBeNull();
    expect(focusBranch![1]).not.toContain('je(');

    // 验证内联 script 语法
    const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/g;
    let match: RegExpExecArray | null;
    let scriptCount = 0;
    while ((match = scriptRegex.exec(html)) !== null) {
      scriptCount += 1;
      expect(() => new Function(match![1])).not.toThrow();
    }
    expect(scriptCount).toBe(2);
  });
});

describe('VoxelView Android 桥接行为', () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    jest.restoreAllMocks();
  });

  test('首次加载传递 startProgress、禁止 focusPoi、移动单调回传、过滤 42 号、返回同步及降级', () => {
    jest.useFakeTimers();
    const dispatched: Array<{ command: string; args: unknown[] }> = [];

    jest.isolateModules(() => {
      const IsoReact = require('react') as typeof import('react');
      const isoRenderer = require('react-test-renderer') as typeof import('react-test-renderer');
      const rn = require('react-native') as typeof import('react-native');
      Object.defineProperty(rn.Platform, 'OS', { value: 'android', configurable: true });
      jest.spyOn(rn.UIManager, 'getViewManagerConfig').mockReturnValue({} as never);
      jest
        .spyOn(rn.UIManager, 'dispatchViewManagerCommand')
        .mockImplementation((_node, command, args) => {
          dispatched.push({ command: String(command), args: args ?? [] });
        });
      jest.spyOn(rn, 'findNodeHandle').mockReturnValue(99);
      jest.spyOn(rn, 'requireNativeComponent').mockReturnValue(
        ((props: Record<string, unknown>) =>
          IsoReact.createElement('ShijiaVoxelWebViewMock', props)) as never,
      );

      const { VoxelView: AndroidVoxelView } =
        require('../src/native/VoxelView') as typeof import('../src/native/VoxelView');
      const { VoxelFallback2D: FallbackComp } =
        require('../src/native/VoxelFallback2D') as typeof import('../src/native/VoxelFallback2D');

      const onProgress = jest.fn();
      const onSelectSpot = jest.fn();
      const onClose = jest.fn();

      let tree!: renderer.ReactTestRenderer;
      isoRenderer.act(() => {
        tree = isoRenderer.create(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P001',
            startProgress: 0.28,
            onProgress,
            onSelectSpot,
            onClose,
          }),
        );
      });

      const webView = tree.root.findByType('ShijiaVoxelWebViewMock' as never);
      expect(webView.props.sourceUri).toBe(
        'file:///android_asset/web3d/index.html#embedded=1&progress=0.2800',
      );

      // 首次加载就绪 -> 发送 setProgress，不发送 focusPoi
      isoRenderer.act(() => {
        webView.props.onLoadReady({ nativeEvent: { url: webView.props.sourceUri } });
      });
      expect(onProgress).toHaveBeenCalledWith(0.28);
      const sentPayloads = () =>
        dispatched.map(d => JSON.parse(String(d.args[0])) as Record<string, unknown>);
      expect(sentPayloads()).toContainEqual({
        type: 'setProgress',
        progress: 0.28,
        resetMin: true,
      });
      expect(sentPayloads().some(p => p.type === 'focusPoi')).toBe(false);

      // 外部切换 spotId 禁止触发 focusPoi
      isoRenderer.act(() => {
        tree.update(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P011',
            startProgress: 0.28,
            onProgress,
            onSelectSpot,
            onClose,
          }),
        );
      });
      expect(sentPayloads().some(p => p.type === 'focusPoi')).toBe(false);

      // 向东移动回传
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'progress', progress: 0.62 }) },
        });
      });
      expect(onProgress).toHaveBeenLastCalledWith(0.62);

      // 向西移动回传 -> 正常同步
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'progress', progress: 0.12 }) },
        });
      });
      expect(onProgress).toHaveBeenLastCalledWith(0.12);

      // 过滤 42 号（H01-P009），放行 47 号（H01-P006）
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'selectPoi', poiId: 'H01-P009' }) },
        });
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'selectPoi', poiId: 'H01-P006' }) },
        });
      });
      expect(onSelectSpot).toHaveBeenCalledTimes(1);
      expect(onSelectSpot).toHaveBeenCalledWith('H01-P006');

      // 点击关闭 -> 发送 flushProgress 并回传最新进度再关闭
      const closeBtn = tree.root.findByProps({ accessibilityLabel: '关闭体素沙盘' });
      isoRenderer.act(() => {
        closeBtn.props.onPress();
      });
      expect(sentPayloads().some(p => p.type === 'flushProgress')).toBe(true);
      expect(onProgress).toHaveBeenLastCalledWith(0.12);
      expect(onClose).toHaveBeenCalledTimes(1);

      // 收到 fallback2D -> 切换 2.5D 降级并保留 progress
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'fallback2D', reason: 'webgl-unavailable' }) },
        });
      });
      const fallback = tree.root.findByType(FallbackComp);
      expect(fallback.props.progress).toBe(0.12);
      expect(fallback.props.reason).toContain('webgl-unavailable');

      isoRenderer.act(() => {
        tree.unmount();
      });
    });

    jest.useRealTimers();
  });

  test('无原生 WebView 时自动降级 2.5D 并保留 startProgress', () => {
    jest.spyOn(UIManager, 'getViewManagerConfig').mockReturnValue(undefined as never);
    const onCapture = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <View>
          <VoxelView
            spotId="H01-P007"
            startProgress={0.44}
            captureRequest={0}
            onCapture={onCapture}
            onClose={() => {}}
          />
        </View>,
      );
    });
    const fallback = tree.root.findByType(VoxelFallback2D);
    expect(fallback.props.progress).toBe(0.44);
    expect(typeof VoxelView).toBe('function');

    // 降级状态下递增 captureRequest 不伪造截图，直接返回 webgl-unavailable
    act(() => {
      tree.update(
        <View>
          <VoxelView
            spotId="H01-P007"
            startProgress={0.44}
            captureRequest={1}
            onCapture={onCapture}
            onClose={() => {}}
          />
        </View>,
      );
    });
    expect(onCapture).toHaveBeenCalledWith({
      uri: '',
      poiId: null,
      reason: 'webgl-unavailable',
    });

    act(() => {
      tree.unmount();
    });
  });

  test('Android 虚拟拍照桥接：onNearbyChange 过滤、captureRequest 递增触发、私有文件持久 URI 与超时保护', async () => {
    jest.useFakeTimers();
    const dispatched: Array<{ command: string; args: unknown[] }> = [];
    const saveBase64Mock = jest.fn(async (_url: string, prefix: string | null) => ({
      uri: `file:///data/user/0/com.shijiahutong.guide/files/user-photos/${prefix}_1.jpg`,
      mimeType: 'image/jpeg',
    }));

    const validUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';

    await jest.isolateModulesAsync(async () => {
      const IsoReact = require('react') as typeof import('react');
      const isoRenderer = require('react-test-renderer') as typeof import('react-test-renderer');
      const rn = require('react-native') as typeof import('react-native');
      Object.defineProperty(rn.Platform, 'OS', { value: 'android', configurable: true });
      (rn.NativeModules as Record<string, unknown>).ShijiaMedia = {
        capturePhoto: jest.fn(),
        pickFromAlbum: jest.fn(),
        saveToSandbox: jest.fn(),
        saveBase64ImageToSandbox: saveBase64Mock,
        deleteFromSandbox: jest.fn(),
        copyText: jest.fn(),
        captureAndExportView: jest.fn(),
      };
      jest.spyOn(rn.UIManager, 'getViewManagerConfig').mockReturnValue({} as never);
      jest
        .spyOn(rn.UIManager, 'dispatchViewManagerCommand')
        .mockImplementation((_node, command, args) => {
          dispatched.push({ command: String(command), args: args ?? [] });
        });
      jest.spyOn(rn, 'findNodeHandle').mockReturnValue(77);
      jest.spyOn(rn, 'requireNativeComponent').mockReturnValue(
        ((props: Record<string, unknown>) =>
          IsoReact.createElement('ShijiaVoxelWebViewMock', props)) as never,
      );

      const { VoxelView: AndroidVoxelView } =
        require('../src/native/VoxelView') as typeof import('../src/native/VoxelView');

      const onNearbyChange = jest.fn();
      const onCapture = jest.fn();

      let tree!: renderer.ReactTestRenderer;
      isoRenderer.act(() => {
        tree = isoRenderer.create(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P001',
            startProgress: 0.5,
            captureRequest: 0,
            onNearbyChange,
            onCapture,
            onClose: () => {},
          }),
        );
      });

      const webView = tree.root.findByType('ShijiaVoxelWebViewMock' as never);
      isoRenderer.act(() => {
        webView.props.onLoadReady({
          nativeEvent: { url: 'file:///android_asset/web3d/index.html#embedded=1&progress=0.5000' },
        });
      });

      // 初始 captureRequest=0 不触发拍照
      const sentPayloads = () =>
        dispatched.map(d => JSON.parse(String(d.args[0])) as Record<string, unknown>);
      expect(sentPayloads().some(p => p.type === 'capturePhoto')).toBe(false);

      // onNearbyChange 放行 24 号、去重、过滤 42 号
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'nearby', poiId: 'H01-P011' }) },
        });
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'nearby', poiId: 'H01-P011' }) },
        });
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'nearby', poiId: 'H01-P009' }) },
        });
      });
      expect(onNearbyChange.mock.calls).toEqual([['H01-P011'], [null]]);

      // captureRequest 递增 0 -> 1 触发一次
      isoRenderer.act(() => {
        tree.update(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P001',
            startProgress: 0.5,
            captureRequest: 1,
            onNearbyChange,
            onCapture,
            onClose: () => {},
          }),
        );
      });
      expect(sentPayloads().filter(p => p.type === 'capturePhoto')).toEqual([
        { type: 'capturePhoto', requestId: 1 },
      ]);

      // 重复传入相同 captureRequest=1 不再次触发
      isoRenderer.act(() => {
        tree.update(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P001',
            startProgress: 0.5,
            captureRequest: 1,
            onNearbyChange,
            onCapture,
            onClose: () => {},
          }),
        );
      });
      expect(sentPayloads().filter(p => p.type === 'capturePhoto').length).toBe(1);

      // 回传合法成片与白名单目标 -> 写入私有沙盒并返回 file:// URI
      await isoRenderer.act(async () => {
        webView.props.onWebMessage({
          nativeEvent: {
            data: JSON.stringify({
              type: 'captureResult',
              requestId: 1,
              ok: true,
              dataUrl: validUrl,
              poiId: 'H01-P011',
            }),
          },
        });
        await Promise.resolve();
      });
      expect(saveBase64Mock).toHaveBeenCalledWith(validUrl, 'H01-P011');
      expect(onCapture).toHaveBeenLastCalledWith({
        uri: 'file:///data/user/0/com.shijiahutong.guide/files/user-photos/H01-P011_1.jpg',
        poiId: 'H01-P011',
      });

      // 第二次拍照：无目标/背对但仍保存照片
      isoRenderer.act(() => {
        tree.update(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P001',
            startProgress: 0.5,
            captureRequest: 2,
            onNearbyChange,
            onCapture,
            onClose: () => {},
          }),
        );
      });
      await isoRenderer.act(async () => {
        webView.props.onWebMessage({
          nativeEvent: {
            data: JSON.stringify({
              type: 'captureResult',
              requestId: 2,
              ok: true,
              dataUrl: validUrl,
              poiId: 'H01-P009', // 伪造/未核验 42 号将被剥离为 null
              reason: 'facing_away',
            }),
          },
        });
        await Promise.resolve();
      });
      expect(onCapture).toHaveBeenLastCalledWith({
        uri: 'file:///data/user/0/com.shijiahutong.guide/files/user-photos/scenic_1.jpg',
        poiId: null,
        reason: 'facing_away',
      });

      // 第三次拍照：超时保护（先提交 effect 注册定时器，再推进时钟）
      isoRenderer.act(() => {
        tree.update(
          IsoReact.createElement(AndroidVoxelView, {
            spotId: 'H01-P001',
            startProgress: 0.5,
            captureRequest: 3,
            onNearbyChange,
            onCapture,
            onClose: () => {},
          }),
        );
      });
      isoRenderer.act(() => {
        jest.advanceTimersByTime(5100);
      });
      expect(onCapture).toHaveBeenLastCalledWith({
        uri: '',
        poiId: null,
        reason: 'capture-timeout',
      });

      isoRenderer.act(() => {
        tree.unmount();
      });
    });

    jest.useRealTimers();
  });

  test('Web VoxelView.web 严格校验 iframe 来源并兼容持久 Data URL 拍照结果', () => {
    const validUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQ==';
    const listeners = new Map<string, (e: { data: unknown; source?: unknown }) => void>();
    const g = globalThis as unknown as {
      addEventListener?: (t: string, cb: (e: { data: unknown; source?: unknown }) => void) => void;
      removeEventListener?: (t: string, cb: (e: { data: unknown; source?: unknown }) => void) => void;
    };
    const origAdd = g.addEventListener;
    const origRemove = g.removeEventListener;
    g.addEventListener = (t, cb) => listeners.set(t, cb);
    g.removeEventListener = t => listeners.delete(t);

    try {
      jest.isolateModules(() => {
        const IsoReact = require('react') as typeof import('react');
        const isoRenderer = require('react-test-renderer') as typeof import('react-test-renderer');
        jest.doMock('../android/app/src/main/assets/web3d/index.html?url', () => '/assets/web3d.html', {
          virtual: true,
        });
        const { VoxelView: WebVoxelView } =
          require('../src/native/VoxelView.web') as typeof import('../src/native/VoxelView.web');
        const onNearbyChange = jest.fn();
        const onCapture = jest.fn();
        const fakeFrameWin = { postMessage: jest.fn() };

        let tree!: renderer.ReactTestRenderer;
        isoRenderer.act(() => {
          tree = isoRenderer.create(
            IsoReact.createElement(WebVoxelView, {
              spotId: 'H01-P001',
              startProgress: 0.5,
              captureRequest: 0,
              onNearbyChange,
              onCapture,
              onClose: () => {},
            }),
            {
              createNodeMock: element =>
                element.type === 'iframe' ? { contentWindow: fakeFrameWin } : null,
            },
          );
        });

        const iframe = tree.root.findByType('iframe' as never);
        isoRenderer.act(() => {
          iframe.props.onLoad();
        });

        const msgHandler = listeners.get('message');
        expect(msgHandler).toBeDefined();

        // 非本 iframe 来源的消息必须被丢弃
        isoRenderer.act(() => {
          msgHandler!({
            data: JSON.stringify({ type: 'nearby', poiId: 'H01-P011' }),
            source: { postMessage: jest.fn() },
          });
        });
        expect(onNearbyChange).not.toHaveBeenCalled();

        // 来自本 iframe 的 nearby 消息正常放行
        isoRenderer.act(() => {
          msgHandler!({
            data: JSON.stringify({ type: 'nearby', poiId: 'H01-P011' }),
            source: fakeFrameWin,
          });
        });
        expect(onNearbyChange).toHaveBeenCalledWith('H01-P011');

        // captureRequest 递增触发并接受合法持久 Data URL
        isoRenderer.act(() => {
          tree.update(
            IsoReact.createElement(WebVoxelView, {
              spotId: 'H01-P001',
              startProgress: 0.5,
              captureRequest: 1,
              onNearbyChange,
              onCapture,
              onClose: () => {},
            }),
          );
        });
        expect(fakeFrameWin.postMessage).toHaveBeenCalledWith(
          JSON.stringify({ type: 'capturePhoto', requestId: 1 }),
          '*',
        );

        isoRenderer.act(() => {
          msgHandler!({
            data: JSON.stringify({
              type: 'captureResult',
              requestId: 1,
              ok: true,
              dataUrl: validUrl,
              poiId: 'H01-P011',
            }),
            source: fakeFrameWin,
          });
        });
        expect(onCapture).toHaveBeenCalledWith({
          uri: validUrl,
          poiId: 'H01-P011',
        });

        isoRenderer.act(() => {
          tree.unmount();
        });
      });
    } finally {
      g.addEventListener = origAdd;
      g.removeEventListener = origRemove;
    }
  });
});

describe('VoxelFloatingControls 悬浮视觉与交互契约', () => {
  test('独立悬浮、box-none 不挡手势、保留免责声明、安全区适配与降级隐藏罗盘', () => {
    const { SafeAreaProvider } =
      require('react-native-safe-area-context') as typeof import('react-native-safe-area-context');
    const { VoxelFloatingControls } =
      require('../src/components/VoxelFloatingControls') as typeof import('../src/components/VoxelFloatingControls');
    const { Text } = require('react-native') as typeof import('react-native');

    const onClose = jest.fn();
    const onAlignEast = jest.fn();

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 32, left: 0, right: 0, bottom: 20 },
          }}>
          <VoxelFloatingControls
            disclaimerText="示意沙盘 · 非测绘复原"
            useFallback={false}
            headingDeg={0}
            onClose={onClose}
            onAlignEast={onAlignEast}
          />
        </SafeAreaProvider>,
      );
    });

    // 外层与容器 row 均须为 pointerEvents="box-none" 且使用 safeArea top inset
    const boxNoneViews = tree.root.findAll(
      n => n.props?.pointerEvents === 'box-none',
    );
    expect(boxNoneViews.length).toBeGreaterThanOrEqual(2);
    const rootStyleFlat = Array.isArray(boxNoneViews[0].props.style)
      ? Object.assign({}, ...boxNoneViews[0].props.style.filter(Boolean))
      : boxNoneViews[0].props.style;
    expect(rootStyleFlat.paddingTop).toBe(38);
    expect(rootStyleFlat.backgroundColor).toBeUndefined();

    // 免责声明低干扰小字存在，且右上角已移除手动 2.5D 切换按钮
    const texts = tree.root
      .findAllByType(Text)
      .map(t => String(t.props.children));
    expect(texts).toContain('示意沙盘 · 非测绘复原');
    expect(texts).not.toContain('2.5D');
    expect(
      tree.root.findAllByProps({ accessibilityLabel: '切换 3D 与 2.5D 视图' }),
    ).toHaveLength(0);

    // 返回与实时罗盘（朝东）均可点击
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '关闭体素沙盘' }).props.onPress();
      tree.root
        .findByProps({ accessibilityLabel: '当前朝向东，点击朝向正东' })
        .props.onPress();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onAlignEast).toHaveBeenCalledTimes(1);

    // 旋转镜头至南向（headingDeg = -90）时，罗盘标签实时变为「南」并旋转指针
    act(() => {
      tree.update(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 32, left: 0, right: 0, bottom: 20 },
          }}>
          <VoxelFloatingControls
            disclaimerText="示意沙盘 · 非测绘复原"
            useFallback={false}
            headingDeg={-90}
            onClose={onClose}
            onAlignEast={onAlignEast}
          />
        </SafeAreaProvider>,
      );
    });
    expect(
      tree.root.findByProps({ accessibilityLabel: '当前朝向南，点击朝向正东' }),
    ).toBeDefined();

    // 切到自动降级态时隐藏罗盘，且不显示 3D 手动切回按钮
    act(() => {
      tree.update(
        <SafeAreaProvider
          initialMetrics={{
            frame: { x: 0, y: 0, width: 390, height: 844 },
            insets: { top: 32, left: 0, right: 0, bottom: 20 },
          }}>
          <VoxelFloatingControls
            disclaimerText="示意沙盘 · 非测绘复原"
            useFallback
            headingDeg={-90}
            onClose={onClose}
            onAlignEast={onAlignEast}
          />
        </SafeAreaProvider>,
      );
    });
    expect(
      tree.root.findAllByProps({ accessibilityLabel: '当前朝向南，点击朝向正东' }),
    ).toHaveLength(0);
    const fallbackTexts = tree.root
      .findAllByType(Text)
      .map(t => String(t.props.children));
    expect(fallbackTexts).not.toContain('3D');

    act(() => {
      tree.unmount();
    });
  });
});

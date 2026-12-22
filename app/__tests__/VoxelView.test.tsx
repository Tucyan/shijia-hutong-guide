declare function require(moduleName: string): unknown;
declare const __dirname: string;

import React from 'react';
import { Platform, UIManager, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import {
  buildVoxelSourceUri,
  clampVoxelProgress,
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
    expect(html).toContain('window.parent.postMessage');
    expect(html).toContain('t.type==="setProgress"');
    expect(html).toContain('t.type==="flushProgress"');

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

      // 企图倒退回传 -> 被拦截
      const callsBeforeReverse = onProgress.mock.calls.length;
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'progress', progress: 0.12 }) },
        });
      });
      expect(onProgress.mock.calls.length).toBe(callsBeforeReverse);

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
      expect(onProgress).toHaveBeenLastCalledWith(0.62);
      expect(onClose).toHaveBeenCalledTimes(1);

      // 收到 fallback2D -> 切换 2.5D 降级并保留 progress
      isoRenderer.act(() => {
        webView.props.onWebMessage({
          nativeEvent: { data: JSON.stringify({ type: 'fallback2D', reason: 'webgl-unavailable' }) },
        });
      });
      const fallback = tree.root.findByType(FallbackComp);
      expect(fallback.props.progress).toBe(0.62);
      expect(fallback.props.reason).toContain('webgl-unavailable');

      isoRenderer.act(() => {
        tree.unmount();
      });
    });

    jest.useRealTimers();
  });

  test('无原生 WebView 时自动降级 2.5D 并保留 startProgress', () => {
    jest.spyOn(UIManager, 'getViewManagerConfig').mockReturnValue(undefined as never);
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <View>
          <VoxelView spotId="H01-P007" startProgress={0.44} onClose={() => {}} />
        </View>,
      );
    });
    const fallback = tree.root.findByType(VoxelFallback2D);
    expect(fallback.props.progress).toBe(0.44);
    expect(typeof VoxelView).toBe('function');
    act(() => {
      tree.unmount();
    });
  });
});

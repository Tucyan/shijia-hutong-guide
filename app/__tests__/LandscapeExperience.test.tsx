import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

const mockSetScreenOrientation = jest.fn().mockResolvedValue(true);
const mockGetLandscapePromptSuppressed = jest.fn().mockResolvedValue(false);
const mockSetLandscapePromptSuppressed = jest.fn().mockResolvedValue(undefined);

jest.mock('react-native-safe-area-context', () => {
  const ReactLib = require('react') as typeof React;
  return {
    SafeAreaProvider: ({ children }: { children: React.ReactNode }) =>
      ReactLib.createElement(ReactLib.Fragment, null, children),
    SafeAreaInsetsContext: ReactLib.createContext({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    }),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

jest.mock('../src/native/orientation', () => ({
  setScreenOrientation: (...args: unknown[]) => mockSetScreenOrientation(...args),
  getLandscapePromptSuppressed: (...args: unknown[]) =>
    mockGetLandscapePromptSuppressed(...args),
  setLandscapePromptSuppressed: (...args: unknown[]) =>
    mockSetLandscapePromptSuppressed(...args),
}));

jest.mock('../src/native/VoxelView', () => {
  const ReactLib = require('react') as typeof React;
  const { View } = require('react-native') as typeof import('react-native');
  return {
    VoxelView: (props: {
      isLandscape?: boolean;
      onToggleOrientation?: () => void;
    }) =>
      ReactLib.createElement(View, {
        testID: 'mock-voxel',
        ...props,
      } as object),
  };
});

import { VoxelFloatingControls } from '../src/components/VoxelFloatingControls';
import { RoamScreen } from '../src/screens/RoamScreen';

function collectText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
    .findAllByType(Text)
    .map(n =>
      Array.isArray(n.props.children)
        ? n.props.children.join('')
        : String(n.props.children ?? ''),
    )
    .join('\n');
}

async function flushAsync() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('体素横屏体验与默认提示弹窗', () => {
  beforeEach(() => {
    mockSetScreenOrientation.mockClear();
    mockGetLandscapePromptSuppressed.mockReset();
    mockGetLandscapePromptSuppressed.mockResolvedValue(false);
    mockSetLandscapePromptSuppressed.mockClear();
  });

  test('进入体素默认弹出横屏提示，勾选不再提示后确认直接切横屏，退出恢复竖屏', async () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <RoamScreen
          initialSpotId="H01-P001"
          startProgress={0.1}
          stampedIds={[]}
          onBack={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    await flushAsync();

    expect(collectText(renderer)).toContain('横屏体验更佳');
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: '不再提示' }).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: '切换横屏' }).props.onPress();
    });

    expect(mockSetLandscapePromptSuppressed).toHaveBeenCalledWith(true);
    expect(mockSetScreenOrientation).toHaveBeenCalledWith('landscape');
    expect(collectText(renderer)).not.toContain('横屏体验更佳');

    act(() => {
      renderer.unmount();
    });
    expect(mockSetScreenOrientation).toHaveBeenLastCalledWith('portrait');
  });

  test('已勾选不再提示时不再弹出默认弹窗，但仍可点击右上角横/竖屏切换按钮', async () => {
    mockGetLandscapePromptSuppressed.mockResolvedValue(true);
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <RoamScreen
          initialSpotId="H01-P001"
          startProgress={0.1}
          stampedIds={[]}
          onBack={jest.fn()}
          onOpenStory={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    await flushAsync();

    expect(collectText(renderer)).not.toContain('横屏体验更佳');

    const mockVoxel = renderer.root.findByProps({ testID: 'mock-voxel' });
    act(() => {
      mockVoxel.props.onToggleOrientation();
    });
    expect(mockSetScreenOrientation).toHaveBeenCalledWith('landscape');

    act(() => {
      renderer.unmount();
    });
  });

  test('VoxelFloatingControls 横/竖屏切换按钮文案与回调正确', () => {
    const onToggleOrientation = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <VoxelFloatingControls
          disclaimerText="示意沙盘 · 非测绘复原"
          useFallback={false}
          isLandscape={false}
          onToggleOrientation={onToggleOrientation}
          onClose={jest.fn()}
          onAlignEast={jest.fn()}
        />,
      );
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: '切换横屏' }).props.onPress();
    });
    expect(onToggleOrientation).toHaveBeenCalledTimes(1);

    act(() => {
      renderer.update(
        <VoxelFloatingControls
          disclaimerText="示意沙盘 · 非测绘复原"
          useFallback={false}
          isLandscape
          onToggleOrientation={onToggleOrientation}
          onClose={jest.fn()}
          onAlignEast={jest.fn()}
        />,
      );
    });
    expect(
      renderer.root.findByProps({ accessibilityLabel: '切换竖屏' }),
    ).toBeDefined();

    act(() => {
      renderer.unmount();
    });
  });

  test('横屏下将图鉴和手记移至与返回键同行，并保留拍照打卡在原位', () => {
    const rn = require('react-native') as typeof import('react-native');
    const dimSpy = jest
      .spyOn(rn, 'useWindowDimensions')
      .mockReturnValue({ width: 914, height: 411, scale: 3.5, fontScale: 1 });
    const onOpenAtlas = jest.fn();
    const onOpenJournal = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <RoamScreen
            initialSpotId="H01-P001"
            startProgress={0.1}
            stampedIds={[]}
            onBack={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
            onOpenAtlas={onOpenAtlas}
            onOpenJournal={onOpenJournal}
          />,
        );
      });

      const topTools = renderer.root.findByProps({ testID: 'voxel-top-left-tools' });
      expect(topTools.findByProps({ accessibilityLabel: '打开图鉴' })).toBeDefined();
      expect(topTools.findByProps({ accessibilityLabel: '打开手记' })).toBeDefined();
      act(() => {
        topTools.findByProps({ accessibilityLabel: '打开图鉴' }).props.onPress();
        topTools.findByProps({ accessibilityLabel: '打开手记' }).props.onPress();
      });
      expect(onOpenAtlas).toHaveBeenCalledTimes(1);
      expect(onOpenJournal).toHaveBeenCalledTimes(1);

      const dock = renderer.root.findByProps({ testID: 'voxel-tool-dock' });
      expect(dock.findAllByProps({ accessibilityLabel: '打开图鉴' })).toHaveLength(0);
      expect(dock.findAllByProps({ accessibilityLabel: '打开手记' })).toHaveLength(0);
      expect(dock.findByProps({ accessibilityLabel: '拍照打卡' })).toBeDefined();

      act(() => {
        renderer.unmount();
      });
    } finally {
      dimSpy.mockRestore();
    }
  });
});

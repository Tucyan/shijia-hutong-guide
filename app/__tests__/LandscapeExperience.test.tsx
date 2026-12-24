import React from 'react';
import { Modal, StyleSheet, Text } from 'react-native';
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
import { SpotPhotoManager } from '../src/components/SpotPhotoGallery';
import { VisitTipsModal } from '../src/components/VisitTipsModal';
import { DISPLAY_SPOTS } from '../src/data/hutongPreviewData';
import { AtlasScreen } from '../src/screens/AtlasScreen';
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

  test('横屏图鉴使用单行紧凑顶栏与 4 列网格，并将详情弹窗切为左右双栏且启用全屏透明状态/导航栏', () => {
    const rn = require('react-native') as typeof import('react-native');
    const dimSpy = jest
      .spyOn(rn, 'useWindowDimensions')
      .mockReturnValue({ width: 923, height: 411, scale: 2.625, fontScale: 1 });
    const onBack = jest.fn();
    const onOpenSearch = jest.fn();
    const onRequestCheckin = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <AtlasScreen
            stampedIds={[DISPLAY_SPOTS[0].id]}
            favoriteIds={[DISPLAY_SPOTS[0].id]}
            requireVoxelPhoto
            onBack={onBack}
            onOpenSearch={onOpenSearch}
            onOpenStory={jest.fn()}
            onRequestCheckin={onRequestCheckin}
            onNotify={jest.fn()}
          />,
        );
      });

      const toolbar = renderer.root.findByProps({
        testID: 'atlas-landscape-toolbar',
      });
      expect(toolbar).toBeDefined();
      expect(collectText(renderer)).toContain('已点亮 1/13');
      expect(collectText(renderer)).toContain('收藏 1');

      act(() => {
        toolbar.findByProps({ accessibilityLabel: '返回主页' }).props.onPress();
        toolbar.findByProps({ accessibilityLabel: '搜索院落' }).props.onPress();
      });
      expect(onBack).toHaveBeenCalledTimes(1);
      expect(onOpenSearch).toHaveBeenCalledTimes(1);

      const grid = renderer.root.findByProps({ testID: 'atlas-spot-grid' });
      expect(StyleSheet.flatten(grid.props.style)).toMatchObject({
        justifyContent: 'flex-start',
        gap: 8,
        rowGap: 7,
      });

      // 所有 13 张地点卡片在横屏 4 列网格中可点击打开双栏详情弹窗
      const firstSpot = DISPLAY_SPOTS[0];
      act(() => {
        renderer.root
          .findByProps({
            accessibilityLabel: `${firstSpot.houseNumber} ${firstSpot.name} 已点亮`,
          })
          .props.onPress();
      });

      const detailBody = renderer.root.findByProps({
        testID: 'atlas-detail-landscape-body',
      });
      expect(detailBody).toBeDefined();
      expect(
        renderer.root.findByProps({ testID: 'atlas-detail-intro' }),
      ).toBeDefined();
      expect(
        renderer.root.findByProps({ testID: 'atlas-detail-story' }),
      ).toBeDefined();
      expect(
        renderer.root.findByProps({ testID: 'atlas-visit-tips-btn' }),
      ).toBeDefined();

      const photoManager = renderer.root.findByType(SpotPhotoManager);
      expect(photoManager.props.compactLandscape).toBe(true);

      const detailModal = renderer.root
        .findAllByType(Modal)
        .find(m => m.props.presentationStyle === 'fullScreen');
      expect(detailModal).toBeDefined();
      expect(detailModal!.props.statusBarTranslucent).toBe(true);
      expect(detailModal!.props.navigationBarTranslucent).toBe(true);
      expect(detailModal!.props.supportedOrientations).toEqual([
        'portrait',
        'landscape',
      ]);

      // 打开参观贴士弹窗，校验 VisitTipsModal 横屏模态配置
      act(() => {
        renderer.root
          .findByProps({ testID: 'atlas-visit-tips-btn' })
          .props.onPress();
      });
      const tipsModal = renderer.root.findByType(VisitTipsModal);
      expect(tipsModal.props.visible).toBe(true);
      const tipsInnerModal = tipsModal.findByType(Modal);
      expect(tipsInnerModal.props.statusBarTranslucent).toBe(true);
      expect(tipsInnerModal.props.navigationBarTranslucent).toBe(true);
      expect(tipsInnerModal.props.supportedOrientations).toEqual([
        'portrait',
        'landscape',
      ]);

      // 关闭贴士与详情页，打开海报弹窗校验横屏模态属性与海报画布
      act(() => {
        tipsModal.props.onClose();
      });
      act(() => {
        renderer.root
          .findByProps({ accessibilityLabel: '关闭地点卡' })
          .props.onPress();
      });
      act(() => {
        renderer.root
          .findByProps({ accessibilityLabel: '分享图鉴' })
          .props.onPress();
      });
      const posterModal = renderer.root
        .findAllByType(Modal)
        .find(m => m.props.transparent === true && m.props.visible === true);
      expect(posterModal).toBeDefined();
      expect(posterModal!.props.statusBarTranslucent).toBe(true);
      expect(posterModal!.props.navigationBarTranslucent).toBe(true);
      expect(posterModal!.props.supportedOrientations).toEqual([
        'portrait',
        'landscape',
      ]);
      expect(
        renderer.root.findByProps({ testID: 'atlas-poster-canvas' }),
      ).toBeDefined();
    } finally {
      if (renderer) {
        act(() => {
          renderer.unmount();
        });
      }
      dimSpy.mockRestore();
    }
  });

  test('SpotPhotoManager 在横屏紧凑模式下降低空占位高度并配置支持横竖屏的全屏灯箱', () => {
    const rn = require('react-native') as typeof import('react-native');
    const dimSpy = jest
      .spyOn(rn, 'useWindowDimensions')
      .mockReturnValue({ width: 923, height: 411, scale: 2.625, fontScale: 1 });
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    try {
      act(() => {
        renderer = ReactTestRenderer.create(
          <SpotPhotoManager
            mode="browse"
            setMode={jest.fn()}
            spotId={DISPLAY_SPOTS[0].id}
            spotTitle={DISPLAY_SPOTS[0].name}
            placeholderColor="#B8AE9E"
            photos={[]}
            isStamped={false}
            compactLandscape
            onAddPhoto={jest.fn()}
            onDeletePhoto={jest.fn()}
            onMovePhoto={jest.fn()}
          />,
        );
      });

      const placeholder = renderer.root.findByProps({
        testID: 'atlas-modal-placeholder',
      });
      expect(placeholder.props.height).toBe(124);

      const viewerModal = renderer.root
        .findAllByType(Modal)
        .find(m => m.props.transparent === false);
      expect(viewerModal).toBeDefined();
      expect(viewerModal!.props.navigationBarTranslucent).toBe(true);
      expect(viewerModal!.props.supportedOrientations).toEqual([
        'portrait',
        'landscape',
      ]);
    } finally {
      if (renderer) {
        act(() => {
          renderer.unmount();
        });
      }
      dimSpy.mockRestore();
    }
  });
});

import React from 'react';
import { Image, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

let mockLastVoxelProps: {
  spotId: string;
  startProgress?: number;
  onProgress?: (progress: number) => void;
  onSelectSpot?: (spotId: string) => void;
  onNearbyChange?: (id: string | null) => void;
  captureRequest?: number;
  onCapture?: (result: {
    uri: string;
    poiId: string | null;
    reason?: string;
  }) => void;
  onClose: () => void;
} | null = null;

jest.mock('../src/native/VoxelView', () => {
  const mockReact = require('react');
  const { View: MockView } = require('react-native');
  return {
    VoxelView: (props: typeof mockLastVoxelProps) => {
      mockLastVoxelProps = props;
      return mockReact.createElement(MockView, { testID: 'mock-voxel-view' });
    },
  };
});

jest.mock('../src/native/media', () => ({
  exportCard: jest.fn(() => Promise.resolve()),
  pickPhoto: jest.fn(() => Promise.resolve(null)),
}));

import { SpotStoryModal } from '../src/components/SpotStoryModal';
import { DISPLAY_SPOTS, INITIAL_STAMPED_IDS } from '../src/data/hutongPreviewData';
import { AtlasScreen } from '../src/screens/AtlasScreen';
import { RoamScreen } from '../src/screens/RoamScreen';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
};

function wrapSafe(node: React.ReactElement) {
  return (
    <SafeAreaProvider initialMetrics={INITIAL_METRICS}>{node}</SafeAreaProvider>
  );
}

function collectText(tree: ReactTestRenderer.ReactTestRenderer): string {
  return tree.root
    .findAllByType(Text)
    .map(n => {
      const ch = n.props.children;
      return Array.isArray(ch)
        ? ch
            .flat(Infinity)
            .filter(c => typeof c === 'string' || typeof c === 'number')
            .join('')
        : typeof ch === 'string' || typeof ch === 'number'
        ? String(ch)
        : '';
    })
    .filter(Boolean)
    .join(' ');
}

function countHostTestId(
  tree: ReactTestRenderer.ReactTestRenderer,
  testID: string,
): number {
  return tree.root.findAll(
    n => typeof n.type === 'string' && n.props?.testID === testID,
  ).length;
}

beforeEach(() => {
  mockLastVoxelProps = null;
});

describe('体素漫游最新交互上层契约', () => {
  test('附近有模型建筑支持查看介绍与预留「播放讲解」（只提示录音待提供，绝不播放或TTS），离开隐藏且不吸附', () => {
    const onOpenStory = jest.fn();
    const onNotify = jest.fn();
    const onProgress = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        wrapSafe(
          <RoamScreen
            initialSpotId={null}
            startProgress={0.33}
            stampedIds={[]}
            onBack={jest.fn()}
            onOpenStory={onOpenStory}
            onRequestCheckin={jest.fn()}
            onProgress={onProgress}
            onNotify={onNotify}
          />,
        ),
      );
    });

    // 无附近建筑时不显示建筑交互卡，不吸附位置
    expect(countHostTestId(tree, 'voxel-nearby-card')).toBe(0);
    expect(mockLastVoxelProps!.startProgress).toBeCloseTo(0.33, 6);

    // 收到 42 号（非核验点位）应忽略
    act(() => {
      mockLastVoxelProps!.onNearbyChange?.('H01-P009');
    });
    expect(countHostTestId(tree, 'voxel-nearby-card')).toBe(0);

    // 靠近 45 号院（有模型 verified）：标题不得重复门牌，且位于右中对齐行而非顶部
    act(() => {
      mockLastVoxelProps!.onNearbyChange?.('H01-P007');
    });
    expect(countHostTestId(tree, 'voxel-nearby-card')).toBe(1);
    const topHud = tree.root.findByProps({ testID: 'voxel-top-hud' });
    expect(
      topHud.findAll(
        n => typeof n.type === 'string' && n.props?.testID === 'voxel-nearby-card',
      ),
    ).toHaveLength(0);
    const nearbyNode = tree.root.find(
      n => typeof n.type === 'string' && n.props?.testID === 'voxel-nearby-card',
    );
    const nearbyText = nearbyNode
      .findAllByType(Text)
      .map(n => {
        const ch = n.props.children;
        return typeof ch === 'string' || typeof ch === 'number' ? String(ch) : '';
      })
      .join(' ');
    expect(nearbyText).toContain('45号院');
    expect(nearbyText).not.toContain('45号 · 45号院');
    expect(nearbyText).not.toContain('45号 45号院');

    // 靠近 11 号（H01-P014）：同样不重复门牌
    act(() => {
      mockLastVoxelProps!.onNearbyChange?.('H01-P014');
    });
    const nearby11Node = tree.root.find(
      n => typeof n.type === 'string' && n.props?.testID === 'voxel-nearby-card',
    );
    const nearby11Text = nearby11Node
      .findAllByType(Text)
      .map(n => {
        const ch = n.props.children;
        return typeof ch === 'string' || typeof ch === 'number' ? String(ch) : '';
      })
      .join(' ');
    expect(nearby11Text).toContain('11号');
    expect(nearby11Text).not.toContain('11号 11号');
    expect(nearby11Text).not.toContain('11号 · 11号');

    // 靠近 24 号博物馆（有模型 verified）
    act(() => {
      mockLastVoxelProps!.onNearbyChange?.('H01-P011');
    });
    expect(countHostTestId(tree, 'voxel-nearby-card')).toBe(1);
    expect(collectText(tree)).toContain('24号');
    expect(collectText(tree)).toContain('博物馆');
    expect(onProgress).not.toHaveBeenCalled(); // 不吸附建筑、不改写位置

    // 点击「播放讲解」仅提示「录音待提供」
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '播放讲解' }).props.onPress();
    });
    expect(onNotify).toHaveBeenCalledWith('录音待提供');

    // 点击「介绍」透传体素来源与预留讲解标记
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '查看介绍' }).props.onPress();
    });
    expect(onOpenStory).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'H01-P011' }),
      expect.objectContaining({ fromVoxel: true, showAudioPlaceholder: true }),
    );

    // 离开范围后隐藏建筑卡
    act(() => {
      mockLastVoxelProps!.onNearbyChange?.(null);
    });
    expect(countHostTestId(tree, 'voxel-nearby-card')).toBe(0);

    act(() => {
      tree.unmount();
    });
  });

  test('拍照预览真实成片：命中可确认打卡与写入手记；未命中显示原因且禁用确认打卡', async () => {
    const onConfirmVoxelStamp = jest.fn(() => Promise.resolve());
    const onWriteCaptureToJournal = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        wrapSafe(
          <RoamScreen
            initialSpotId={null}
            startProgress={0.5}
            stampedIds={[]}
            onBack={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
            onConfirmVoxelStamp={onConfirmVoxelStamp}
            onWriteCaptureToJournal={onWriteCaptureToJournal}
          />,
        ),
      );
    });

    // 触发拍照（captureRequest 递增）
    expect(mockLastVoxelProps!.captureRequest).toBe(0);
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '拍照打卡' }).props.onPress();
    });
    expect(mockLastVoxelProps!.captureRequest).toBe(1);

    // 未命中：展示真实成片 + reason，禁用确认打卡，仍可写入手记
    act(() => {
      mockLastVoxelProps!.onCapture?.({
        uri: 'data:image/jpeg;base64,/9j/miss',
        poiId: null,
        reason: '距离过远，未覆盖建筑正门',
      });
    });
    expect(
      tree.root.findByProps({ testID: 'voxel-capture-image' }).props.source,
    ).toEqual({ uri: 'data:image/jpeg;base64,/9j/miss' });
    expect(countHostTestId(tree, 'voxel-capture-miss-box')).toBe(1);
    expect(collectText(tree)).toContain('距离过远，未覆盖建筑正门');

    const disabledConfirm = tree.root.findByProps({
      accessibilityLabel: '确认打卡',
    });
    expect(disabledConfirm.props.disabled).toBe(true);
    act(() => {
      disabledConfirm.props.onPress?.();
    });
    expect(onConfirmVoxelStamp).not.toHaveBeenCalled();

    // 未命中仍可将真实成片写入手记
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '写入手记' }).props.onPress();
    });
    expect(onWriteCaptureToJournal).toHaveBeenCalledWith(
      'data:image/jpeg;base64,/9j/miss',
      null,
    );

    // 再次拍照命中 47 号（H01-P006）
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '拍照打卡' }).props.onPress();
    });
    expect(mockLastVoxelProps!.captureRequest).toBe(2);
    act(() => {
      mockLastVoxelProps!.onCapture?.({
        uri: 'data:image/jpeg;base64,/9j/hit47',
        poiId: 'H01-P006',
      });
    });
    expect(countHostTestId(tree, 'voxel-capture-hit-box')).toBe(1);
    expect(collectText(tree)).toContain('47号');

    const enabledConfirm = tree.root.findByProps({
      accessibilityLabel: '确认打卡',
    });
    expect(enabledConfirm.props.disabled).toBe(false);
    await act(async () => {
      enabledConfirm.props.onPress();
    });
    expect(onConfirmVoxelStamp).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'H01-P006' }),
      'data:image/jpeg;base64,/9j/hit47',
    );

    act(() => {
      tree.unmount();
    });
  });

  test('从体素内图鉴指定目标发起拍照验证时，拍到其他建筑不可确认打卡（防止绕过）', () => {
    const onConfirmVoxelStamp = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        wrapSafe(
          <RoamScreen
            initialSpotId={null}
            startProgress={0.1}
            stampedIds={[]}
            onBack={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
            onConfirmVoxelStamp={onConfirmVoxelStamp}
            captureTrigger={{ key: 1, targetSpotId: 'H01-P011' }}
          />,
        ),
      );
    });

    expect(mockLastVoxelProps!.captureRequest).toBe(1);
    act(() => {
      mockLastVoxelProps!.onCapture?.({
        uri: 'data:image/jpeg;base64,/9j/wrong',
        poiId: 'H01-P001',
      });
    });
    expect(collectText(tree)).toContain('未命中目标24号');
    expect(
      tree.root.findByProps({ accessibilityLabel: '确认打卡' }).props.disabled,
    ).toBe(true);
    expect(onConfirmVoxelStamp).not.toHaveBeenCalled();

    // 确认无图片时两个写按钮均禁用
    act(() => {
      tree.root.findByProps({ accessibilityLabel: '重拍' }).props.onPress();
    });
    expect(mockLastVoxelProps!.captureRequest).toBe(2);
    act(() => {
      mockLastVoxelProps!.onCapture?.({
        uri: '',
        poiId: 'H01-P011',
      });
    });
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
    expect(
      tree.root.findByProps({ accessibilityLabel: '确认打卡' }).props.disabled,
    ).toBe(true);
    expect(
      tree.root.findByProps({ accessibilityLabel: '写入手记' }).props.disabled,
    ).toBe(true);

    act(() => {
      tree.unmount();
    });
  });

  test('SpotStoryModal 与 AtlasScreen 在体素模式下提示拍照验证与预留讲解，普通模式保持原样', () => {
    const spot = DISPLAY_SPOTS.find(s => s.id === 'H01-P011')!;
    const onPlayGuidePlaceholder = jest.fn();
    let storyTree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      storyTree = ReactTestRenderer.create(
        <SpotStoryModal
          visible
          spot={spot}
          isFavorite={false}
          isStamped={false}
          showAudioPlaceholder
          onPlayGuidePlaceholder={onPlayGuidePlaceholder}
          requireVoxelPhoto
          onClose={jest.fn()}
          onToggleFavorite={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    expect(collectText(storyTree)).toContain('录音待提供');
    expect(collectText(storyTree)).toContain('拍照验证');
    act(() => {
      storyTree.root
        .findByProps({ accessibilityLabel: '播放讲解' })
        .props.onPress();
    });
    expect(onPlayGuidePlaceholder).toHaveBeenCalledTimes(1);
    act(() => {
      storyTree.unmount();
    });

    // AtlasScreen 体素模式显示回街景拍照提示
    let atlasTree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      atlasTree = ReactTestRenderer.create(
        wrapSafe(
          <AtlasScreen
            stampedIds={INITIAL_STAMPED_IDS}
            favoriteIds={[]}
            requireVoxelPhoto
            onBack={jest.fn()}
            onOpenSearch={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
            onNotify={jest.fn()}
          />,
        ),
      );
    });
    expect(collectText(atlasTree)).toContain('回街景拍照打卡');
    act(() => {
      atlasTree.unmount();
    });
  });

  test('体素 HUD 外层 pointerEvents 为 box-none（不挡手势）且含图鉴/手记/拍照直达入口', () => {
    const onOpenAtlas = jest.fn();
    const onOpenJournal = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        wrapSafe(
          <RoamScreen
            initialSpotId={null}
            startProgress={0.2}
            stampedIds={[]}
            onBack={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
            onOpenAtlas={onOpenAtlas}
            onOpenJournal={onOpenJournal}
          />,
        ),
      );
    });

    const boxNoneViews = tree.root.findAll(
      n => n.props?.pointerEvents === 'box-none',
    );
    expect(boxNoneViews.length).toBeGreaterThanOrEqual(2);

    // 验证左侧工具组与右侧双层地点栏位于同一对齐行，且仅附近出现右侧地点组
    const midRow = tree.root.find(
      n => typeof n.type === 'string' && n.props?.testID === 'voxel-mid-hud-row',
    );
    expect(midRow.props.pointerEvents).toBe('box-none');
    expect(midRow.props.style).toEqual(
      expect.objectContaining({
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
      }),
    );
    expect(
      midRow.findAll(
        n => typeof n.type === 'string' && n.props?.testID === 'voxel-tool-dock',
      ),
    ).toHaveLength(1);
    expect(countHostTestId(tree, 'voxel-nearby-card')).toBe(0);

    act(() => {
      mockLastVoxelProps!.onNearbyChange?.('H01-P007');
    });
    const hostChildren = midRow.children.filter(
      c => typeof c !== 'string',
    ) as ReactTestRenderer.ReactTestInstance[];
    expect(hostChildren[0].props.testID).toBe('voxel-tool-dock');
    expect(hostChildren[1].props.testID).toBe('voxel-nearby-card');
    const card = midRow.find(
      n => typeof n.type === 'string' && n.props?.testID === 'voxel-nearby-card',
    );
    const [title, actions] = card.children as ReactTestRenderer.ReactTestInstance[];
    expect(title.findAllByType(Text).some(t => t.props.children === '45号院')).toBe(true);
    expect(
      title
        .findAllByType(Text)
        .some(t => t.props.testID === 'voxel-artistic-note'),
    ).toBe(true);
    expect(actions.props.style.flexDirection).toBe('row');
    expect(actions.findAllByType(Text).map(label => label.props.children)).toEqual([
      '介绍',
      '播放讲解',
    ]);

    act(() => {
      tree.root.findByProps({ accessibilityLabel: '打开图鉴' }).props.onPress();
      tree.root.findByProps({ accessibilityLabel: '打开手记' }).props.onPress();
    });
    expect(onOpenAtlas).toHaveBeenCalledTimes(1);
    expect(onOpenJournal).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });
});

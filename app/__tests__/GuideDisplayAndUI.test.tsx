import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const mockExportCard = jest.fn<Promise<void>, [unknown, 'share' | 'save']>(() =>
  Promise.resolve(),
);
let mockShouldVoxelThrow = false;
let mockLastVoxelProps: { spotId: string; onClose: () => void } | null = null;

jest.mock('../src/native/media', () => ({
  exportCard: (target: unknown, mode: 'share' | 'save') =>
    mockExportCard(target, mode),
}));

jest.mock('../src/native/VoxelView', () => {
  const mockReact = require('react');
  const { View: MockView } = require('react-native');
  return {
    VoxelView: (props: { spotId: string; onClose: () => void }) => {
      mockLastVoxelProps = props;
      if (mockShouldVoxelThrow) {
        throw new Error('WebGL unavailable');
      }
      return mockReact.createElement(MockView, { testID: 'mock-voxel-view' });
    },
  };
});

import {
  DISPLAY_SPOTS,
  HUTONG_ROUTES,
  HUTONG_SPOTS,
  INITIAL_STAMPED_IDS,
  SPOT_PLACEHOLDER_COLORS,
  generateShareCopy,
  isDisplaySpot,
} from '../src/data/hutongPreviewData';
import { SpotEmblemIcon } from '../src/components/icons/HutongIcons';
import { SpotPhotoPlaceholder } from '../src/components/SpotPhotoPlaceholder';
import { SpotStoryModal } from '../src/components/SpotStoryModal';
import { SpotSearchModal, CheckinPrivacyModal } from '../src/components/HomeUtilityModals';
import { AtlasScreen } from '../src/screens/AtlasScreen';
import { FormalHomeScreen } from '../src/screens/FormalHomeScreen';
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

function collectText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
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
  return matches[matches.length - 1];
}

beforeEach(() => {
  mockExportCard.mockReset();
  mockExportCard.mockResolvedValue(undefined);
  mockShouldVoxelThrow = false;
  mockLastVoxelProps = null;
});

describe('verified 10-spot data contract', () => {
  test('DISPLAY_SPOTS matches verified 10 IDs and preserves 15 HUTONG_SPOTS', () => {
    expect(HUTONG_SPOTS).toHaveLength(15);
    expect(DISPLAY_SPOTS.map(s => s.id)).toEqual([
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
    ]);
    for (const hiddenId of [
      'H01-P005',
      'H01-P008',
      'H01-P009',
      'H01-P010',
      'H01-P015',
    ]) {
      expect(isDisplaySpot(hiddenId)).toBe(false);
    }
    for (const route of HUTONG_ROUTES) {
      expect(route.stopIds.every(isDisplaySpot)).toBe(true);
    }
    expect(INITIAL_STAMPED_IDS.every(isDisplaySpot)).toBe(true);
  });

  test('generateShareCopy excludes non-display spot IDs', () => {
    const copy = generateShareCopy({
      id: 'j1',
      title: '测试',
      body: '正文',
      routeId: 'R02',
      poiIds: ['H01-P011', 'H01-P010', 'H01-P013'],
      moodTags: [],
      weatherTag: '晴',
      visitDate: '2026-12-22',
      templateId: 'editorial_paper',
      aspectRatio: '3:4',
      stickers: [],
    });
    expect(copy).toContain('24号博物馆');
    expect(copy).toContain('20号人艺');
    expect(copy).not.toContain('32号');
  });
});

describe('10 distinct emblems & solid-color photo placeholders', () => {
  test('every display spot has a unique vector emblem in both lit and unlit states', () => {
    const litSerialized = new Set<string>();
    const unlitSerialized = new Set<string>();
    for (const spot of DISPLAY_SPOTS) {
      let litTree!: ReactTestRenderer.ReactTestRenderer;
      let unlitTree!: ReactTestRenderer.ReactTestRenderer;
      act(() => {
        litTree = ReactTestRenderer.create(
          <SpotEmblemIcon
            spotId={spot.id}
            motif={spot.motif}
            color={spot.stampColor}
            lit
          />,
        );
        unlitTree = ReactTestRenderer.create(
          <SpotEmblemIcon
            spotId={spot.id}
            motif={spot.motif}
            color={spot.stampColor}
            lit={false}
          />,
        );
      });
      const l = JSON.stringify(litTree.toJSON());
      const u = JSON.stringify(unlitTree.toJSON());
      expect(l).not.toEqual(u);
      litSerialized.add(l);
      unlitSerialized.add(u);
      expect(SPOT_PLACEHOLDER_COLORS[spot.id]).toMatch(/^#[0-9A-Fa-f]{6}$/);
    }
    expect(litSerialized.size).toBe(10);
    expect(unlitSerialized.size).toBe(10);
  });

  test('SpotPhotoPlaceholder renders no text inside rectangle and zooms on tap', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <SpotPhotoPlaceholder
          color="#C06E5B"
          spotTitle="24号 · 史家胡同博物馆"
          testID="ph-test"
        />,
      );
    });
    const rect = renderer.root.findByProps({
      accessibilityLabel: '24号 · 史家胡同博物馆纯色占位图',
    });
    expect(rect.findAllByType(Text)).toHaveLength(0);

    const openBtn = renderer.root.findAll(
      n =>
        n.props?.testID === 'ph-test' && typeof n.props?.onPress === 'function',
    )[0];
    act(() => {
      openBtn.props.onPress();
    });
    const zoomed = renderer.root.findByProps({ testID: 'ph-test-zoomed' });
    expect(zoomed.findAllByType(Text)).toHaveLength(0);
    expect(zoomed.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ transform: [{ scale: 1 }] }),
      ]),
    );

    const twoX = renderer.root.findAll(
      n =>
        n.props?.accessibilityLabel === '缩放至2倍' &&
        typeof n.props?.onPress === 'function',
    )[0];
    act(() => {
      twoX.props.onPress();
    });
    const zoomedAfter = renderer.root.findByProps({
      testID: 'ph-test-zoomed',
    });
    expect(zoomedAfter.props.style).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ transform: [{ scale: 2 }] }),
      ]),
    );
  });
});

describe('AtlasScreen, SpotStoryModal, SpotSearchModal, RoamScreen, FormalHomeScreen', () => {
  test('AtlasScreen shows locations only (no achievement badges), expands scrollable story inline without check-in, and exports non-collapsable poster', async () => {
    const onNotify = jest.fn();
    const onRequestCheckin = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        wrapSafe(
          <AtlasScreen
            stampedIds={[...INITIAL_STAMPED_IDS, 'H01-P010']}
            favoriteIds={['H01-P011', 'H01-P009']}
            onBack={jest.fn()}
            onOpenSearch={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={onRequestCheckin}
            onNotify={onNotify}
          />,
        ),
        { createNodeMock: el => el },
      );
    });
    const text = collectText(renderer);
    expect(text).toContain(`全部 ${DISPLAY_SPOTS.length}`);
    expect(text).toContain(`已点亮 5 / ${DISPLAY_SPOTS.length}`);
    expect(text).toContain('收藏 1');
    // 纯地点图鉴：不显示路线成就章或其它收藏品
    expect(text).not.toContain('宅院章');
    expect(text).not.toContain('京声章');
    expect(text).not.toContain('32号');
    expect(text).not.toContain('42号');

    // 点开未点亮地点（55号院 H01-P002），无需打卡即可原地展开完整可滚动故事并收起
    const unlitSpot = DISPLAY_SPOTS.find(s => s.id === 'H01-P002')!;
    const unlitBtn = renderer.root.findByProps({
      accessibilityLabel: `${unlitSpot.houseNumber} ${unlitSpot.name} 未点亮`,
    });
    act(() => {
      unlitBtn.props.onPress();
    });
    const modalPlaceholderHost = renderer.root.findByProps({
      testID: 'atlas-modal-placeholder',
    });
    const modalSolidRect = modalPlaceholderHost.findByProps({
      accessibilityLabel: `${unlitSpot.houseNumber} · ${unlitSpot.name}纯色占位图`,
    });
    expect(modalSolidRect.findAllByType(Text)).toHaveLength(0);
    expect(
      renderer.root.findAllByProps({ testID: 'atlas-inline-story-scroll' }),
    ).toHaveLength(0);

    const expandBtn = renderer.root.findByProps({
      testID: 'atlas-toggle-story-btn',
    });
    expect(expandBtn.props.accessibilityLabel).toBe('展开故事');
    act(() => {
      expandBtn.props.onPress();
    });
    const storyScroll = renderer.root.findByProps({
      testID: 'atlas-inline-story-scroll',
    });
    expect(storyScroll).toBeDefined();
    const expandedText = collectText(renderer);
    for (const para of unlitSpot.storyPages) {
      expect(expandedText).toContain(para);
    }
    expect(
      renderer.root.findByProps({ testID: 'atlas-toggle-story-btn' }).props
        .accessibilityLabel,
    ).toBe('收起故事');

    // 收起故事
    act(() => {
      renderer.root
        .findByProps({ testID: 'atlas-toggle-story-btn' })
        .props.onPress();
    });
    expect(
      renderer.root.findAllByProps({ testID: 'atlas-inline-story-scroll' }),
    ).toHaveLength(0);
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: '关闭地点卡' })
        .props.onPress();
    });

    // 打开海报并检查 collapsable={false} + exportCard 调用
    const shareOpen = findPressableByText(renderer, '分享图鉴');
    act(() => {
      shareOpen.props.onPress();
    });
    const posterView = renderer.root.findByProps({
      testID: 'atlas-poster-canvas',
    });
    expect(posterView.props.collapsable).toBe(false);

    const shareBtn = findPressableByText(renderer, '分享海报');
    await act(async () => {
      shareBtn.props.onPress();
    });
    expect(mockExportCard).toHaveBeenCalledWith(expect.anything(), 'share');
    expect(onNotify).toHaveBeenCalledWith('已调起图鉴海报分享');

    mockExportCard.mockRejectedValueOnce(new Error('权限不足'));
    const saveBtn = findPressableByText(renderer, '保存海报');
    await act(async () => {
      saveBtn.props.onPress();
    });
    expect(mockExportCard).toHaveBeenCalledWith(expect.anything(), 'save');
    expect(onNotify).toHaveBeenCalledWith('保存失败：权限不足');

    // 保留原 onRequestCheckin
    const checkinBtn = findPressableByText(renderer, '拍照点亮印章');
    act(() => {
      checkinBtn.props.onPress();
    });
    expect(onRequestCheckin).toHaveBeenCalledTimes(1);
    expect(isDisplaySpot(onRequestCheckin.mock.calls[0][0].id)).toBe(true);
    act(() => {
      renderer.unmount();
    });
  });

  test('CheckinPrivacyModal uses real capture/album/skip copy without mock wording', () => {
    const spot = DISPLAY_SPOTS[0];
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <CheckinPrivacyModal
          visible
          spot={spot}
          isStamped={false}
          onClose={jest.fn()}
          onConfirmStamp={jest.fn()}
        />,
      );
    });
    const text = collectText(renderer);
    expect(text).toContain('拍照并落章');
    expect(text).toContain('从相册选图');
    expect(text).toContain('无图先打卡');
    expect(text).not.toContain('模拟拍照');
    expect(text).not.toContain('原型预览模式');
  });

  test('SpotStoryModal omits audio buttons and shows visitTip & privacy notice', () => {
    const museum = DISPLAY_SPOTS.find(s => s.id === 'H01-P011')!;
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <SpotStoryModal
          visible
          spot={museum}
          isFavorite={false}
          isStamped
          onClose={jest.fn()}
          onToggleFavorite={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    const text = collectText(renderer);
    expect(text).toContain('参观提示');
    expect(text).toContain('无午休');
    expect(text).toContain('拍照礼仪');
    expect(text).not.toContain('语音稿');
    expect(text).not.toContain('听讲解');
    expect(text).not.toContain('录音播报');
    act(() => {
      renderer.unmount();
    });
  });

  test('SpotSearchModal searches only 10 verified spots', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <SpotSearchModal
          visible
          stampedIds={INITIAL_STAMPED_IDS}
          onClose={jest.fn()}
          onSelectSpot={jest.fn()}
        />,
      );
    });
    expect(collectText(renderer)).toContain('共找到 10 处展示院落');
    const input = renderer.root.findByProps({
      placeholder: '搜门牌、院名、人物或提示',
    });

    act(() => {
      input.props.onChangeText('32号');
    });
    expect(collectText(renderer)).toContain('共找到 0 处展示院落');

    act(() => {
      input.props.onChangeText('荣毅仁');
    });
    expect(collectText(renderer)).toContain('47号');
    expect(collectText(renderer)).toContain('共找到 1 处展示院落');
  });

  test('RoamScreen is west-to-east one-way only, removes routes/audio, stops at east end, and falls back on 3D error', () => {
    const errorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        wrapSafe(
          <RoamScreen
            initialSpotId="H01-P010"
            stampedIds={INITIAL_STAMPED_IDS}
            onBack={jest.fn()}
            onOpenStory={jest.fn()}
            onRequestCheckin={jest.fn()}
          />,
        ),
      );
    });
    const text = collectText(renderer);
    expect(text).not.toContain('录音播报');
    expect(text).not.toContain('播放录音');
    expect(text).not.toContain('路线探索进度');
    expect(text).not.toContain('名人宅院线');
    expect(text).not.toContain('声音更新线');
    expect(text).not.toContain('上一站');
    expect(text).toContain('示意沙盘');
    expect(text).toContain('西→东单向漫游');
    expect(text).toContain('东段资料不全');
    expect(text).toContain('59号');

    // 单向向东推进至第 2 站（55号），第 1 站（59号）不可倒退
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: '向东下一站' })
        .props.onPress();
    });
    expect(collectText(renderer)).toContain('已选中：55号');
    expect(
      renderer.root.findByProps({
        accessibilityLabel: '1.59号（已走过，不可倒退）',
      }).props.disabled,
    ).toBe(true);

    // 推进至东端 11 号后停住并显示诚实提示（不循环）
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: '10.11号' })
        .props.onPress();
    });
    const endText = collectText(renderer);
    expect(endText).toContain('已选中：11号');
    expect(endText).toContain('已至核验东端');
    expect(endText).toContain('东段资料不全，待后续补充');

    // 打开 3D 沙盘入口
    const open3D = renderer.root.findByProps({
      accessibilityLabel: '打开离线 3D 沙盘',
    });
    act(() => {
      open3D.props.onPress();
    });
    expect(mockLastVoxelProps).not.toBeNull();
    expect(isDisplaySpot(mockLastVoxelProps!.spotId)).toBe(true);

    // 正常关闭回到 2.5D
    act(() => {
      mockLastVoxelProps!.onClose();
    });
    expect(
      renderer.root.findAllByProps({ testID: 'mock-voxel-view' }),
    ).toHaveLength(0);

    // 异常时触发 ErrorBoundary 降级
    mockShouldVoxelThrow = true;
    act(() => {
      open3D.props.onPress();
    });
    expect(collectText(renderer)).toContain('离线 3D 沙盘暂不可用');
    act(() => {
      renderer.unmount();
    });
    errorSpy.mockRestore();
  });

  test('FormalHomeScreen counts 10 display spots, removes route toggle, and focuses 47 schematic map spot', () => {
    const onOpenStory = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        wrapSafe(
          <FormalHomeScreen
            stampedIds={[...INITIAL_STAMPED_IDS, 'H01-P009']}
            focusedSpotId="H01-P006"
            onFocusHandled={jest.fn()}
            onOpenAtlas={jest.fn()}
            onOpenJournal={jest.fn()}
            onOpenRoam={jest.fn()}
            onOpenOverview={jest.fn()}
            onOpenSearch={jest.fn()}
            onOpenStory={onOpenStory}
            onRequestCheckin={jest.fn()}
          />,
        ),
      );
    });
    const atlasBtn = renderer.root.findByProps({
      accessibilityLabel: '打开胡同图鉴，当前进度 5/10',
    });
    expect(atlasBtn).toBeDefined();
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: '切换路线高亮' }),
    ).toHaveLength(0);
    const homeText = collectText(renderer);
    expect(homeText).toContain('47 号');
    expect(homeText).toContain('荣毅仁故居');
    expect(homeText).toContain('相对位置示意');
    expect(homeText).not.toContain('路线');
  });
});

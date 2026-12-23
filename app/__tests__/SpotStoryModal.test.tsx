import React from 'react';
import { Platform, ScrollView, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SpotStoryModal } from '../src/components/SpotStoryModal';
import { DISPLAY_SPOTS, HUTONG_SPOTS } from '../src/data/hutongPreviewData';
import type { HutongSpot } from '../src/types/models';

const SPOT_51 = DISPLAY_SPOTS.find(s => s.id === 'H01-P004')!;
const SPOT_24 = DISPLAY_SPOTS.find(s => s.id === 'H01-P011')!;
const SPOT_42_SINGLE = HUTONG_SPOTS.find(s => s.id === 'H01-P009')!;

const SPOT_THREE_PAGES: HutongSpot = {
  ...SPOT_51,
  id: 'H01-TEST-3P',
  storyPages: ['第一页内容', '第二页内容', '第三页内容'],
};

function triggerLayout(
  renderer: ReactTestRenderer.ReactTestRenderer,
  width: number,
) {
  const viewport = renderer.root.findByProps({ testID: 'story-pager-viewport' });
  act(() => {
    viewport.props.onLayout({ nativeEvent: { layout: { width, height: 120 } } });
  });
}

function getPager(renderer: ReactTestRenderer.ReactTestRenderer) {
  return renderer.root.findByProps({ testID: 'story-pager-scroll' });
}

function getButtonLabel(renderer: ReactTestRenderer.ReactTestRenderer): string {
  const buttons = renderer.root.findAll(
    node =>
      node.props?.accessibilityRole === 'button' &&
      (node.props?.accessibilityLabel === '下一页 →' ||
        node.props?.accessibilityLabel === '读完返回'),
  );
  return buttons[0]?.props.accessibilityLabel ?? '';
}

function isDotSelected(
  renderer: ReactTestRenderer.ReactTestRenderer,
  index: number,
): boolean {
  const dot = renderer.root.findByProps({ testID: `story-page-dot-${index}` });
  return Boolean(dot.props.accessibilityState?.selected);
}

describe('SpotStoryModal native horizontal paging', () => {
  let scrollToSpy: jest.SpyInstance;
  const scrollToMock = jest.fn();

  beforeEach(() => {
    scrollToMock.mockClear();
    scrollToSpy = jest
      .spyOn(ScrollView.prototype, 'scrollTo')
      .mockImplementation(scrollToMock);
  });

  afterEach(() => {
    scrollToSpy.mockRestore();
  });

  function renderModal(overrides?: Partial<React.ComponentProps<typeof SpotStoryModal>>) {
    const props: React.ComponentProps<typeof SpotStoryModal> = {
      visible: true,
      spot: SPOT_51,
      isFavorite: false,
      isStamped: false,
      onClose: jest.fn(),
      onToggleFavorite: jest.fn(),
      onRequestCheckin: jest.fn(),
      ...overrides,
    };
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(<SpotStoryModal {...props} />);
    });
    return { renderer, props };
  }

  test('renders initial page 1 with native horizontal paging ScrollView and mounts all pages after layout', () => {
    const { renderer } = renderModal();
    const initialText = renderer.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' ');
    expect(initialText).toContain(SPOT_51.storyPages[0]);
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(isDotSelected(renderer, 1)).toBe(false);
    expect(getButtonLabel(renderer)).toBe('下一页 →');

    const pagerBefore = getPager(renderer);
    expect(pagerBefore.props.horizontal).toBe(true);
    expect(pagerBefore.props.pagingEnabled).toBe(true);
    expect(pagerBefore.props.nestedScrollEnabled).toBe(true);
    expect(pagerBefore.props.showsHorizontalScrollIndicator).toBe(false);
    expect(pagerBefore.props.directionalLockEnabled).toBe(true);
    expect(pagerBefore.props.scrollEnabled).toBe(false);

    triggerLayout(renderer, 320);

    const pagerAfter = getPager(renderer);
    expect(pagerAfter.props.scrollEnabled).toBe(true);
    const allText = renderer.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' ');
    expect(allText).toContain(SPOT_51.storyPages[0]);
    expect(allText).toContain(SPOT_51.storyPages[1]);
    expect(scrollToMock).toHaveBeenCalledWith({ x: 0, animated: false });

    act(() => {
      renderer.unmount();
    });
  });

  test('syncs page state from momentum end, slow drag end, and clamps out-of-range offsets', () => {
    const { renderer } = renderModal({ spot: SPOT_THREE_PAGES });
    triggerLayout(renderer, 300);
    const pager = getPager(renderer);

    // 正常左滑惯性停在第 2 页
    act(() => {
      pager.props.onMomentumScrollEnd({
        nativeEvent: { contentOffset: { x: 300, y: 0 } },
      });
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('下一页 →');

    // 低速拖动停在第 3 页（无惯性速度时直接同步）
    act(() => {
      pager.props.onScrollEndDrag({
        nativeEvent: { contentOffset: { x: 590, y: 0 }, velocity: { x: 0, y: 0 } },
      });
    });
    expect(isDotSelected(renderer, 2)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('读完返回');

    // 有明显速度的拖动等待 onMomentumScrollEnd，不提前跳页
    const prevOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'android', configurable: true });
    try {
      act(() => {
        pager.props.onScrollEndDrag({
          nativeEvent: { contentOffset: { x: 100, y: 0 }, velocity: { x: -1.4, y: 0 } },
        });
      });
      expect(isDotSelected(renderer, 2)).toBe(true);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: prevOS, configurable: true });
    }

    // 越界偏移被钳制到合法页码范围（不越界、不循环）
    act(() => {
      pager.props.onMomentumScrollEnd({
        nativeEvent: { contentOffset: { x: 1800, y: 0 } },
      });
    });
    expect(isDotSelected(renderer, 2)).toBe(true);
    act(() => {
      pager.props.onMomentumScrollEnd({
        nativeEvent: { contentOffset: { x: -240, y: 0 } },
      });
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('下一页 →');

    act(() => {
      renderer.unmount();
    });
  });

  test('disables horizontal paging on single-page spots', () => {
    const { renderer } = renderModal({ spot: SPOT_42_SINGLE });
    triggerLayout(renderer, 320);

    expect(getButtonLabel(renderer)).toBe('读完返回');
    expect(getPager(renderer).props.scrollEnabled).toBe(false);

    act(() => {
      renderer.unmount();
    });
  });

  test('keeps dot/button clicks synced with scrollTo and resets on spot switch or reopen', () => {
    const { renderer, props } = renderModal({
      showAudioPlaceholder: true,
      onPlayGuidePlaceholder: jest.fn(),
    });
    triggerLayout(renderer, 320);
    scrollToMock.mockClear();

    // 点击圆点 2
    act(() => {
      renderer.root.findByProps({ testID: 'story-page-dot-1' }).props.onPress();
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(scrollToMock).toHaveBeenLastCalledWith({ x: 320, animated: true });

    // 点击圆点 1
    act(() => {
      renderer.root.findByProps({ testID: 'story-page-dot-0' }).props.onPress();
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(scrollToMock).toHaveBeenLastCalledWith({ x: 0, animated: true });

    // 点击「下一页 →」
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: '下一页 →' })
        .props.onPress();
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('读完返回');
    expect(scrollToMock).toHaveBeenLastCalledWith({ x: 320, animated: true });

    // 切换 spot 复位到第 1 页且 scrollTo(0)
    scrollToMock.mockClear();
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} />);
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('下一页 →');
    expect(scrollToMock).toHaveBeenCalledWith({ x: 0, animated: false });

    // 翻到第 2 页后关闭再重开，复位到第 1 页
    act(() => {
      getPager(renderer).props.onMomentumScrollEnd({
        nativeEvent: { contentOffset: { x: 320, y: 0 } },
      });
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    scrollToMock.mockClear();
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} visible={false} />);
    });
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} visible />);
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(scrollToMock).toHaveBeenCalledWith({ x: 0, animated: false });

    // 顶部按钮与「播放讲解」仍可正常触发
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: '收藏院落' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '去打卡' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '播放讲解' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '关闭故事卡' }).props.onPress();
    });
    expect(props.onToggleFavorite).toHaveBeenCalledWith(SPOT_24);
    expect(props.onRequestCheckin).toHaveBeenCalledWith(SPOT_24);
    expect(props.onPlayGuidePlaceholder).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(1);

    // 第 2 页点击「读完返回」调用 onClose
    act(() => {
      renderer.root.findByProps({ testID: 'story-page-dot-1' }).props.onPress();
    });
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: '读完返回' }).props.onPress();
    });
    expect(props.onClose).toHaveBeenCalledTimes(2);

    act(() => {
      renderer.unmount();
    });
  });

  test('provides a direct atlas entry on stamped, unstamped, and voxel story cards', () => {
    const onOpenAtlas = jest.fn();
    const { renderer, props } = renderModal({
      spot: SPOT_24,
      isStamped: true,
      onOpenAtlas,
    });

    const stampedAtlasBtn = renderer.root.findByProps({
      accessibilityLabel: `查看${SPOT_24.houseNumber}图鉴`,
    });
    expect(
      renderer.root.findAllByProps({ accessibilityLabel: '已打卡' }),
    ).toHaveLength(0);
    act(() => {
      stampedAtlasBtn.props.onPress();
    });
    expect(onOpenAtlas).toHaveBeenCalledTimes(1);
    expect(onOpenAtlas).toHaveBeenLastCalledWith(SPOT_24);

    act(() => {
      renderer.update(
        <SpotStoryModal {...props} spot={SPOT_24} isStamped={false} onOpenAtlas={onOpenAtlas} />,
      );
    });
    expect(
      renderer.root.findByProps({ accessibilityLabel: '去打卡' }),
    ).toBeDefined();
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: `查看${SPOT_24.houseNumber}图鉴` })
        .props.onPress();
    });
    expect(onOpenAtlas).toHaveBeenCalledTimes(2);

    act(() => {
      renderer.update(
        <SpotStoryModal
          {...props}
          spot={SPOT_24}
          isStamped
          requireVoxelPhoto
          onOpenAtlas={onOpenAtlas}
        />,
      );
    });
    expect(
      renderer.root.findByProps({ accessibilityLabel: '去拍照打卡' }),
    ).toBeDefined();
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: `查看${SPOT_24.houseNumber}图鉴` })
        .props.onPress();
    });
    expect(onOpenAtlas).toHaveBeenCalledTimes(3);

    act(() => {
      renderer.unmount();
    });
  });
});

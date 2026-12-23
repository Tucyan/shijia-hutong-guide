import React from 'react';
import {
  Animated,
  GestureResponderEvent,
  PanResponder,
  PanResponderCallbacks,
  PanResponderGestureState,
  Text,
} from 'react-native';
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

const EMPTY_EVENT = { nativeEvent: {} } as GestureResponderEvent;

function makeGesture(
  dx: number,
  dy = 0,
  vx = 0,
  vy = 0,
): PanResponderGestureState {
  return {
    stateID: 1,
    moveX: 200 + dx,
    moveY: 400 + dy,
    x0: 200,
    y0: 400,
    dx,
    dy,
    vx,
    vy,
    numberActiveTouches: 1,
    _accountsForMovesUpTo: 0,
  };
}

function getTranslateX(renderer: ReactTestRenderer.ReactTestRenderer): number {
  const track = renderer.root.findByProps({ testID: 'story-pager-track' });
  const styles = Array.isArray(track.props.style)
    ? track.props.style
    : [track.props.style];
  const transformEntry = styles.find(
    (s: Record<string, unknown> | undefined) => s && Array.isArray(s.transform),
  ) as { transform: Array<{ translateX?: Animated.Value | number }> } | undefined;
  const tx = transformEntry?.transform?.[0]?.translateX;
  if (typeof tx === 'number') {
    return tx;
  }
  if (tx && typeof (tx as { __getValue?: () => number }).__getValue === 'function') {
    return (tx as unknown as { __getValue: () => number }).__getValue();
  }
  return Number.NaN;
}

function triggerLayout(
  renderer: ReactTestRenderer.ReactTestRenderer,
  width: number,
) {
  const viewport = renderer.root.findByProps({ testID: 'story-pager-viewport' });
  act(() => {
    viewport.props.onLayout({ nativeEvent: { layout: { width, height: 120 } } });
  });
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

describe('SpotStoryModal swipe paging', () => {
  let capturedCallbacks: PanResponderCallbacks | null = null;
  let createSpy: jest.SpyInstance;
  let springSpy: jest.SpyInstance;
  let springTargets: number[] = [];

  beforeEach(() => {
    capturedCallbacks = null;
    springTargets = [];
    const realCreate = PanResponder.create.bind(PanResponder);
    createSpy = jest
      .spyOn(PanResponder, 'create')
      .mockImplementation((config: PanResponderCallbacks) => {
        capturedCallbacks = config;
        return realCreate(config);
      });
    springSpy = jest
      .spyOn(Animated, 'spring')
      .mockImplementation((value, config) => {
        const toValue = typeof config.toValue === 'number' ? config.toValue : 0;
        springTargets.push(toValue);
        const stop = jest.fn();
        return {
          start: (cb?: Animated.EndCallback) => {
            (value as Animated.Value).setValue(toValue);
            cb?.({ finished: true });
          },
          stop,
          reset: jest.fn(),
        };
      });
  });

  afterEach(() => {
    createSpy.mockRestore();
    springSpy.mockRestore();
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

  test('renders initial page 1, syncs track width on layout, and attaches responder handlers', () => {
    const { renderer } = renderModal();
    const text = renderer.root
      .findAllByType(Text)
      .map(n => n.props.children)
      .join(' ');
    expect(text).toContain(SPOT_51.storyPages[0]);
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(isDotSelected(renderer, 1)).toBe(false);
    expect(getButtonLabel(renderer)).toBe('下一页 →');
    expect(getTranslateX(renderer)).toBe(0);

    const swipeArea = renderer.root.findByProps({ testID: 'story-swipe-area' });
    expect(typeof swipeArea.props.onMoveShouldSetResponder).toBe('function');
    expect(typeof swipeArea.props.onMoveShouldSetResponderCapture).toBe('function');
    expect(capturedCallbacks).not.toBeNull();

    triggerLayout(renderer, 320);
    const track = renderer.root.findByProps({ testID: 'story-pager-track' });
    expect(track.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({ width: 640 })]),
    );
    expect(getTranslateX(renderer)).toBe(0);

    act(() => {
      renderer.unmount();
    });
  });

  test('swipes left to page 2, swipes right back to page 1, and clamps at both boundaries', () => {
    const { renderer } = renderModal();
    triggerLayout(renderer, 320);
    const cb = capturedCallbacks!;

    // 首页右滑：施加阻尼，不越界、不循环
    act(() => {
      cb.onPanResponderGrant?.(EMPTY_EVENT, makeGesture(0));
      cb.onPanResponderMove?.(EMPTY_EVENT, makeGesture(200, 0));
    });
    expect(getTranslateX(renderer)).toBe(40);
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(120, 0));
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('下一页 →');
    expect(getTranslateX(renderer)).toBe(0);

    // 左滑过阈值：翻到第 2 页
    act(() => {
      expect(cb.onMoveShouldSetPanResponder?.(EMPTY_EVENT, makeGesture(-30, 4))).toBe(true);
      cb.onPanResponderGrant?.(EMPTY_EVENT, makeGesture(0));
      cb.onPanResponderMove?.(EMPTY_EVENT, makeGesture(-90, 2));
    });
    expect(getTranslateX(renderer)).toBe(-90);
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-90, 2));
    });
    expect(isDotSelected(renderer, 0)).toBe(false);
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('读完返回');
    expect(getTranslateX(renderer)).toBe(-320);

    // 尾页继续左滑：施加阻尼，不越界、不循环
    act(() => {
      cb.onPanResponderGrant?.(EMPTY_EVENT, makeGesture(0));
      cb.onPanResponderMove?.(EMPTY_EVENT, makeGesture(-200, 0));
    });
    expect(getTranslateX(renderer)).toBe(-360);
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-140, 0));
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('读完返回');
    expect(getTranslateX(renderer)).toBe(-320);

    // 右滑过阈值：翻回第 1 页
    act(() => {
      cb.onPanResponderGrant?.(EMPTY_EVENT, makeGesture(0));
      cb.onPanResponderMove?.(EMPTY_EVENT, makeGesture(100, 0));
    });
    expect(getTranslateX(renderer)).toBe(-220);
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(100, 0));
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(isDotSelected(renderer, 1)).toBe(false);
    expect(getButtonLabel(renderer)).toBe('下一页 →');
    expect(getTranslateX(renderer)).toBe(0);

    act(() => {
      renderer.unmount();
    });
  });

  test('rejects small jitter and vertical scrolls while supporting fast horizontal flicks', () => {
    const { renderer } = renderModal();
    triggerLayout(renderer, 320);
    const cb = capturedCallbacks!;

    // 不抢占起始点击
    expect(cb.onStartShouldSetPanResponder?.(EMPTY_EVENT, makeGesture(0))).toBe(false);
    // 小幅抖动不接管
    expect(cb.onMoveShouldSetPanResponder?.(EMPTY_EVENT, makeGesture(-8, 1))).toBe(false);
    expect(cb.onMoveShouldSetPanResponderCapture?.(EMPTY_EVENT, makeGesture(10, 2))).toBe(false);
    // 明显纵向滑动或斜向偏纵滑动不接管
    expect(cb.onMoveShouldSetPanResponder?.(EMPTY_EVENT, makeGesture(0, -40))).toBe(false);
    expect(cb.onMoveShouldSetPanResponder?.(EMPTY_EVENT, makeGesture(-16, -30))).toBe(false);
    expect(cb.onMoveShouldSetPanResponderCapture?.(EMPTY_EVENT, makeGesture(20, 20))).toBe(false);

    // 即使进入 release，幅度不足或偏纵向也不翻页
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-35, 2, -0.1));
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-60, -70, -0.8));
    });
    expect(isDotSelected(renderer, 0)).toBe(true);

    // 横向快速轻甩（vx 足够且 |dx| >= 20）可翻页
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-26, 2, -0.6));
    });
    expect(isDotSelected(renderer, 1)).toBe(true);

    // 横向拖动中拒绝被抢占，若被系统终止则回弹复位
    expect(cb.onPanResponderTerminationRequest?.(EMPTY_EVENT, makeGesture(30, 4))).toBe(false);
    act(() => {
      cb.onPanResponderMove?.(EMPTY_EVENT, makeGesture(60, 0));
    });
    expect(getTranslateX(renderer)).toBe(-260);
    act(() => {
      cb.onPanResponderTerminate?.(EMPTY_EVENT, makeGesture(60, 0));
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getTranslateX(renderer)).toBe(-320);

    act(() => {
      renderer.unmount();
    });
  });

  test('supports pre-layout swiping, multi-page spots, and disables swipe on single-page spots', () => {
    const { renderer: preLayoutRenderer } = renderModal({ spot: SPOT_THREE_PAGES });
    const cb = capturedCallbacks!;

    // 未触发 onLayout 时也能通过左滑翻页并同步页码
    act(() => {
      cb.onPanResponderMove?.(EMPTY_EVENT, makeGesture(-100, 0));
    });
    expect(getTranslateX(preLayoutRenderer)).toBe(-45);
    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-60, 0));
    });
    expect(isDotSelected(preLayoutRenderer, 1)).toBe(true);
    expect(getTranslateX(preLayoutRenderer)).toBe(0);

    // 布局测量后应按当前页 idx = 1 对齐偏移
    triggerLayout(preLayoutRenderer, 300);
    expect(getTranslateX(preLayoutRenderer)).toBe(-300);

    act(() => {
      cb.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-80, 0));
    });
    expect(isDotSelected(preLayoutRenderer, 2)).toBe(true);
    expect(getButtonLabel(preLayoutRenderer)).toBe('读完返回');
    expect(getTranslateX(preLayoutRenderer)).toBe(-600);

    act(() => {
      preLayoutRenderer.unmount();
    });

    // 单页院落不接管横向滑动手势，直接显示「读完返回」
    const { renderer: singleRenderer } = renderModal({ spot: SPOT_42_SINGLE });
    expect(getButtonLabel(singleRenderer)).toBe('读完返回');
    expect(
      capturedCallbacks!.onMoveShouldSetPanResponder?.(
        EMPTY_EVENT,
        makeGesture(-80, 0),
      ),
    ).toBe(false);
    act(() => {
      singleRenderer.unmount();
    });
  });

  test('keeps dot/button clicks and header actions working, and resets page on spot switch or reopen', () => {
    const { renderer, props } = renderModal({
      showAudioPlaceholder: true,
      onPlayGuidePlaceholder: jest.fn(),
    });
    triggerLayout(renderer, 320);

    // 点击圆点 2
    act(() => {
      renderer.root.findByProps({ testID: 'story-page-dot-1' }).props.onPress();
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getTranslateX(renderer)).toBe(-320);

    // 点击圆点 1
    act(() => {
      renderer.root.findByProps({ testID: 'story-page-dot-0' }).props.onPress();
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(getTranslateX(renderer)).toBe(0);

    // 点击「下一页 →」再到「读完返回」
    act(() => {
      renderer.root
        .findByProps({ accessibilityLabel: '下一页 →' })
        .props.onPress();
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('读完返回');

    // 切换 spot 后复位到第 1 页且无残留偏移
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} />);
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(getButtonLabel(renderer)).toBe('下一页 →');
    expect(getTranslateX(renderer)).toBe(0);

    // 滑到第 2 页后关闭再重开，也复位到第 1 页
    act(() => {
      capturedCallbacks!.onPanResponderRelease?.(EMPTY_EVENT, makeGesture(-90, 0));
    });
    expect(isDotSelected(renderer, 1)).toBe(true);
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} visible={false} />);
    });
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} visible />);
    });
    expect(isDotSelected(renderer, 0)).toBe(true);
    expect(getTranslateX(renderer)).toBe(0);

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
    expect(springTargets.length).toBeGreaterThan(0);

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

    // 已打卡非体素态：原「已打卡」按钮改为「查看图鉴」并跳转该地点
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

    // 未打卡非体素态：保留「去打卡」并提供「查看图鉴」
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

    // 体素态：保留「拍照打卡」校验入口，同时提供「查看图鉴」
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

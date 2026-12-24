import React from 'react';
import { ScrollView, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SpotStoryModal } from '../src/components/SpotStoryModal';
import { VisitTipsModal } from '../src/components/VisitTipsModal';
import {
  DISPLAY_SPOTS,
  HUTONG_SPOTS,
  PHOTO_PRIVACY_TIP,
} from '../src/data/hutongPreviewData';
import type { HutongSpot } from '../src/types/models';

const SPOT_51 = DISPLAY_SPOTS.find(s => s.id === 'H01-P004')!;
const SPOT_24 = DISPLAY_SPOTS.find(s => s.id === 'H01-P011')!;
const SPOT_42_SINGLE = HUTONG_SPOTS.find(s => s.id === 'H01-P009')!;

function collectText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
    .findAllByType(Text)
    .map(n => {
      const ch = n.props.children;
      return Array.isArray(ch) ? ch.join('') : String(ch ?? '');
    })
    .join(' ');
}

describe('SpotStoryModal vertical full content & VisitTipsModal', () => {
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

  test.each([
    ['H01-P003', '风格化插画 · AI生成'],
    ['H01-P013', '待补充'],
    ['H01-P017', '待补充'],
    ['H01-P018', '待补充'],
  ])('shows the hero label for %s', (id, label) => {
    const spot = HUTONG_SPOTS.find(s => s.id === id)!;
    const { renderer } = renderModal({ spot });
    expect(collectText(renderer)).toContain(label);
    act(() => renderer.unmount());
  });

  test('横屏故事页铺满窗口，左侧保留操作，右侧独立阅读，转回竖屏恢复单栏', () => {
    const rn = require('react-native') as typeof import('react-native');
    const dimensions = jest.spyOn(rn, 'useWindowDimensions').mockReturnValue({
      width: 923, height: 411, scale: 2.625, fontScale: 1,
    });
    const { renderer, props } = renderModal({
      requireVoxelPhoto: true,
      onOpenAtlas: jest.fn(),
      showAudioPlaceholder: true,
    });
    try {
      const modal = renderer.root.findAllByType(rn.Modal)[0];
      expect(modal.props.statusBarTranslucent).toBe(true);
      expect(modal.props.navigationBarTranslucent).toBe(true);
      expect(modal.props.supportedOrientations).toContain('landscape');
      const left = renderer.root.findByProps({ testID: 'story-landscape-left' });
      const right = renderer.root.findByProps({ testID: 'story-body-scroll' });
      expect(left.findByProps({ testID: 'story-visit-tips-btn' })).toBeDefined();
      expect(right.findByProps({ testID: 'story-intro-section' })).toBeDefined();
      expect(right.findByProps({ testID: 'story-narrative-section' })).toBeDefined();
      act(() => left.findByProps({ accessibilityLabel: '去拍照打卡' }).props.onPress());
      expect(props.onRequestCheckin).toHaveBeenCalledWith(SPOT_51);
      dimensions.mockReturnValue({ width: 411, height: 923, scale: 2.625, fontScale: 1 });
      act(() => { renderer.update(<SpotStoryModal {...props} />); });
      expect(renderer.root.findAllByProps({ testID: 'story-landscape-left' })).toHaveLength(0);
      expect(collectText(renderer)).toContain(SPOT_51.tagline);
    } finally {
      act(() => renderer.unmount());
      dimensions.mockRestore();
    }
  });

  test('renders both intro and all story pages vertically without hiding page 2', () => {
    const { renderer } = renderModal();
    const intro = renderer.root.findByProps({ testID: 'story-intro-section' });
    const narrative = renderer.root.findByProps({ testID: 'story-narrative-section' });
    expect(intro).toBeDefined();
    expect(narrative).toBeDefined();

    const text = collectText(renderer);
    expect(text).toContain('地点介绍');
    expect(text).toContain(SPOT_51.tagline);
    expect(text).toContain('院落故事');
    for (const para of SPOT_51.storyPages) {
      expect(text).toContain(para);
    }

    // 参观提示和拍照礼仪不再直接铺开在正文里
    expect(text).not.toContain(PHOTO_PRIVACY_TIP);

    act(() => {
      renderer.unmount();
    });
  });

  test('opens VisitTipsModal when tapping 参观贴士 and resets on spot switch or reopen', () => {
    const { renderer, props } = renderModal({
      spot: SPOT_24,
      showAudioPlaceholder: true,
      onPlayGuidePlaceholder: jest.fn(),
    });

    const tipsModalBefore = renderer.root.findByType(VisitTipsModal);
    expect(tipsModalBefore.props.visible).toBe(false);

    act(() => {
      renderer.root.findByProps({ testID: 'story-visit-tips-btn' }).props.onPress();
    });
    const tipsModalOpen = renderer.root.findByType(VisitTipsModal);
    expect(tipsModalOpen.props.visible).toBe(true);
    expect(tipsModalOpen.props.spotTitle).toContain(SPOT_24.houseNumber);
    expect(tipsModalOpen.props.visitTip).toContain('馆方最新公告');

    // 切换 spot 重置贴士弹窗并复位滚动条
    scrollToMock.mockClear();
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_42_SINGLE} />);
    });
    expect(renderer.root.findByType(VisitTipsModal).props.visible).toBe(false);
    expect(scrollToMock).toHaveBeenCalledWith({ y: 0, animated: false });

    // 关闭再重开触发滚动复位
    scrollToMock.mockClear();
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} visible={false} />);
    });
    act(() => {
      renderer.update(<SpotStoryModal {...props} spot={SPOT_24} visible />);
    });
    expect(scrollToMock).toHaveBeenCalledWith({ y: 0, animated: false });

    // 顶部按钮与底部返回回调
    act(() => {
      renderer.root.findByProps({ accessibilityLabel: '收藏院落' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '去打卡' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '播放讲解' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '关闭故事卡' }).props.onPress();
      renderer.root.findByProps({ accessibilityLabel: '读完返回' }).props.onPress();
    });
    expect(props.onToggleFavorite).toHaveBeenCalledWith(SPOT_24);
    expect(props.onRequestCheckin).toHaveBeenCalledWith(SPOT_24);
    expect(props.onPlayGuidePlaceholder).toHaveBeenCalledTimes(1);
    expect(props.onClose).toHaveBeenCalledTimes(2);

    act(() => {
      renderer.unmount();
    });
  });

  test('does not repeat audioScript inside intro and renders glimpse plus collapsible 史料小辨析', () => {
    const distinctSpot: HutongSpot = {
      ...SPOT_51,
      id: 'H01-TEST-THREE-LAYER',
      intro: '独立的地点小传。',
      glimpse: ['看点一。', '看点二。', '看点三。'],
      audioScript: '这是一段不应在正文区重复出现的朗读备稿。',
      storyPages: ['这是正文第一段。', '这是正文第二段。', '这是正文第三段。'],
      correctionNote: '这里是待核边界说明。',
    };
    const { renderer } = renderModal({ spot: distinctSpot });
    const initialText = collectText(renderer);
    expect(initialText).toContain('独立的地点小传。');
    expect(initialText).toContain('门外三看');
    expect(initialText).toContain('看点一。');
    expect(initialText).not.toContain('这是一段不应在正文区重复出现的朗读备稿。');
    // 史料小辨析默认折叠
    expect(
      renderer.root.findAllByProps({ testID: 'story-historical-note-body' }),
    ).toHaveLength(0);

    act(() => {
      renderer.root
        .findByProps({ testID: 'story-historical-note-toggle' })
        .props.onPress();
    });
    expect(
      renderer.root.findByProps({ testID: 'story-historical-note-body' }),
    ).toBeDefined();
    expect(collectText(renderer)).toContain('这里是待核边界说明。');

    // 切换地点后自动重新折叠
    act(() => {
      renderer.update(
        <SpotStoryModal
          visible
          spot={SPOT_24}
          isFavorite={false}
          isStamped={false}
          onClose={jest.fn()}
          onToggleFavorite={jest.fn()}
          onRequestCheckin={jest.fn()}
        />,
      );
    });
    expect(
      renderer.root.findAllByProps({ testID: 'story-historical-note-body' }),
    ).toHaveLength(0);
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

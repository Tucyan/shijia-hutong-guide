import React from 'react';
import { Image, Modal, StyleSheet, Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import {
  CAPTURE_REASON_MESSAGES,
  DEFAULT_CAPTURE_FAIL_REASON,
  DEFAULT_MISS_REASON,
  VoxelCaptureModal,
  computePreviewFrameSize,
  resolveCaptureReasonText,
} from '../src/components/VoxelCaptureModal';
import { DISPLAY_SPOTS } from '../src/data/hutongPreviewData';

const HAS_CJK_RE = /[\u4e00-\u9fff]/;
const TECH_TERM_RE =
  /\b(webgl|canvas|dataurl|base64|payload|timeout|raycast|ndc|http|https|err|error|exception|null|undefined|nan|uri|url)\b/i;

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

const VOXEL_PHOTO_REASON_CODES = [
  'canvas-unavailable',
  'capture-failed',
  'edge_only',
  'empty-image',
  'encode-failed',
  'facing_away',
  'invalid-image-format',
  'no_target',
  'occluded',
  'overview-mode',
  'payload-too-large',
  'too_far',
  'webgl-unavailable',
] as const;

const BRIDGE_REASON_CODES = [
  'capture-timeout',
  'context-lost',
  'invalid-image-payload',
  'save-failed',
] as const;

const SPOT_24 = DISPLAY_SPOTS.find(s => s.id === 'H01-P011')!;

describe('VoxelCaptureModal 原因码映射与去技术化', () => {
  test('覆盖 voxelPhoto.js 源码内全部内部原因码及桥接错误码', () => {
    const allCodes = Array.from(
      new Set([...VOXEL_PHOTO_REASON_CODES, ...BRIDGE_REASON_CODES]),
    );
    for (const code of allCodes) {
      expect(CAPTURE_REASON_MESSAGES).toHaveProperty(code);
      const mapped = resolveCaptureReasonText(code);
      expect(HAS_CJK_RE.test(mapped)).toBe(true);
      expect(mapped).not.toContain(code);
      expect(mapped).not.toContain('_');
      expect(TECH_TERM_RE.test(mapped)).toBe(false);
      expect(mapped.length).toBeLessThanOrEqual(28);
    }
  });

  test('支持大小写及连字符/下划线归一化，拦截未知技术码并保留自然中文', () => {
    const edge = resolveCaptureReasonText('edge_only');
    expect(edge).toBe(CAPTURE_REASON_MESSAGES.edge_only);
    expect(edge).not.toContain('edge_only');
    expect(resolveCaptureReasonText('EDGE-ONLY')).toBe(edge);
    expect(resolveCaptureReasonText('TOO-FAR')).toBe(
      CAPTURE_REASON_MESSAGES.too_far,
    );

    expect(resolveCaptureReasonText('mystery_internal_code')).toBe(
      DEFAULT_MISS_REASON,
    );
    expect(
      resolveCaptureReasonText('ERR_999', DEFAULT_CAPTURE_FAIL_REASON),
    ).toBe(DEFAULT_CAPTURE_FAIL_REASON);
    expect(resolveCaptureReasonText('WebGL 上下文失败')).toBe(
      DEFAULT_MISS_REASON,
    );

    // 已有自然中文业务提示完整保留
    expect(resolveCaptureReasonText('当前拍到的是59号，未命中目标24号')).toBe(
      '当前拍到的是59号，未命中目标24号',
    );
  });
});

describe('VoxelCaptureModal 竖图/横图等比完整展示', () => {
  test('computePreviewFrameSize 按真实宽高比适配且不超出屏幕高度', () => {
    // 竖图 9:20（类似手机实测成片）
    const portrait = computePreviewFrameSize(390, 844, {
      width: 432,
      height: 960,
    });
    expect(portrait.height).toBeGreaterThan(portrait.width);
    expect(portrait.height).toBeLessThanOrEqual(Math.floor(844 * 0.45));
    expect(
      Math.abs(portrait.width / portrait.height - 432 / 960),
    ).toBeLessThan(0.015);

    // 竖图 3:4
    const portrait34 = computePreviewFrameSize(390, 844, {
      width: 720,
      height: 960,
    });
    expect(portrait34.height).toBeGreaterThan(portrait34.width);
    expect(
      Math.abs(portrait34.width / portrait34.height - 720 / 960),
    ).toBeLessThan(0.015);

    // 横图 16:9
    const landscape = computePreviewFrameSize(390, 844, {
      width: 960,
      height: 540,
    });
    expect(landscape.width).toBeGreaterThan(landscape.height);
    expect(
      Math.abs(landscape.width / landscape.height - 960 / 540),
    ).toBeLessThan(0.015);

    // 正方形 1:1
    const square = computePreviewFrameSize(390, 844, {
      width: 600,
      height: 600,
    });
    expect(Math.abs(square.width - square.height)).toBeLessThanOrEqual(1);

    // 尺寸未知时安全近方形容器
    const unknown = computePreviewFrameSize(390, 844, null);
    expect(unknown.width).toBeGreaterThan(0);
    expect(unknown.height).toBeGreaterThan(0);

    // 极端长图不小于可读保底宽度
    const ultraTall = computePreviewFrameSize(390, 844, {
      width: 100,
      height: 1000,
    });
    expect(ultraTall.width).toBeGreaterThanOrEqual(88);
  });

  test('成片预览使用 resizeMode="contain" 且随 onLoad 原图比例自适应，绝不裁切竖图', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <VoxelCaptureModal
          visible
          photoUri="data:image/jpeg;base64,/9j/portrait"
          matchedSpot={null}
          missReason="edge_only"
          onClose={jest.fn()}
          onRetake={jest.fn()}
          onConfirmCheckin={jest.fn()}
          onWriteJournal={jest.fn()}
        />,
      );
    });

    const modal = tree.root.findByType(Modal);
    expect(modal.props.statusBarTranslucent).toBe(true);
    expect(modal.props.navigationBarTranslucent).toBe(true);
    expect(modal.props.supportedOrientations).toEqual(['portrait', 'landscape']);
    const img = tree.root.findByProps({ testID: 'voxel-capture-image' });
    expect(img.props.resizeMode).toBe('contain');
    expect(img.props.source).toEqual({
      uri: 'data:image/jpeg;base64,/9j/portrait',
    });

    // 模拟真实竖图加载（432x960）
    act(() => {
      img.props.onLoad({ nativeEvent: { source: { width: 432, height: 960 } } });
    });

    const portraitFrame = StyleSheet.flatten(
      tree.root.findByProps({ testID: 'voxel-capture-frame' }).props.style,
    );
    expect(portraitFrame.height).toBeGreaterThan(portraitFrame.width);
    expect(
      Math.abs(portraitFrame.width / portraitFrame.height - 432 / 960),
    ).toBeLessThan(0.02);

    // 模拟横图加载（960x540）
    act(() => {
      img.props.onLoad({ nativeEvent: { source: { width: 960, height: 540 } } });
    });
    const landscapeFrame = StyleSheet.flatten(
      tree.root.findByProps({ testID: 'voxel-capture-frame' }).props.style,
    );
    expect(landscapeFrame.width).toBeGreaterThan(landscapeFrame.height);
    expect(
      Math.abs(landscapeFrame.width / landscapeFrame.height - 960 / 540),
    ).toBeLessThan(0.02);

    // 文本中绝不出现原始 edge_only
    const txt = collectText(tree);
    expect(txt).not.toContain('edge_only');
    expect(txt).toContain(CAPTURE_REASON_MESSAGES.edge_only);

    act(() => {
      tree.unmount();
    });
  });
});

describe('VoxelCaptureModal 交互与异常状态', () => {
  test('未命中状态禁用确认打卡，但保留写入手记与重拍，且无左右彩条', () => {
    const onConfirm = jest.fn();
    const onWriteJournal = jest.fn();
    const onRetake = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <VoxelCaptureModal
          visible
          photoUri="file:///data/user/0/app/files/cap.jpg"
          matchedSpot={null}
          missReason="edge_only"
          onClose={jest.fn()}
          onRetake={onRetake}
          onConfirmCheckin={onConfirm}
          onWriteJournal={onWriteJournal}
        />,
      );
    });

    const missBox = tree.root.findByProps({ testID: 'voxel-capture-miss-box' });
    const missStyle = StyleSheet.flatten(missBox.props.style);
    expect(missStyle.borderLeftWidth ?? missStyle.borderWidth ?? 0).toBeLessThanOrEqual(2);
    expect(missStyle.borderRightWidth ?? missStyle.borderWidth ?? 0).toBeLessThanOrEqual(2);

    const confirmBtn = tree.root.findByProps({ accessibilityLabel: '确认打卡' });
    expect(confirmBtn.props.disabled).toBe(true);
    act(() => {
      confirmBtn.props.onPress?.();
    });
    expect(onConfirm).not.toHaveBeenCalled();

    act(() => {
      tree.root.findByProps({ accessibilityLabel: '写入手记' }).props.onPress();
      tree.root.findByProps({ accessibilityLabel: '重拍' }).props.onPress();
    });
    expect(onWriteJournal).toHaveBeenCalledWith(
      'file:///data/user/0/app/files/cap.jpg',
      null,
    );
    expect(onRetake).toHaveBeenCalledTimes(1);

    act(() => {
      tree.unmount();
    });
  });

  test('拍照失败与图片解码异常展示友好文案，禁用写操作，重拍后可恢复', () => {
    const onRetake = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <VoxelCaptureModal
          visible
          photoUri=""
          matchedSpot={null}
          missReason="capture-timeout"
          onClose={jest.fn()}
          onRetake={onRetake}
          onConfirmCheckin={jest.fn()}
          onWriteJournal={jest.fn()}
        />,
      );
    });

    expect(tree.root.findAllByType(Image)).toHaveLength(0);
    expect(tree.root.findByProps({ testID: 'voxel-capture-empty' })).toBeTruthy();
    const failTxt = collectText(tree);
    expect(failTxt).not.toContain('capture-timeout');
    expect(failTxt).toContain(CAPTURE_REASON_MESSAGES['capture-timeout']);
    expect(
      tree.root.findByProps({ accessibilityLabel: '确认打卡' }).props.disabled,
    ).toBe(true);
    expect(
      tree.root.findByProps({ accessibilityLabel: '写入手记' }).props.disabled,
    ).toBe(true);
    expect(
      tree.root.findByProps({ accessibilityLabel: '重拍' }).props.disabled,
    ).toBe(false);

    // 切换为有效 URI 后模拟解码失败
    act(() => {
      tree.update(
        <VoxelCaptureModal
          visible
          photoUri="file:///broken.jpg"
          matchedSpot={SPOT_24}
          onClose={jest.fn()}
          onRetake={onRetake}
          onConfirmCheckin={jest.fn()}
          onWriteJournal={jest.fn()}
        />,
      );
    });
    const img = tree.root.findByProps({ testID: 'voxel-capture-image' });
    act(() => {
      img.props.onError();
    });
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
    expect(collectText(tree)).toContain('照片没能打开');
    expect(
      tree.root.findByProps({ accessibilityLabel: '确认打卡' }).props.disabled,
    ).toBe(true);
    expect(
      tree.root.findByProps({ accessibilityLabel: '写入手记' }).props.disabled,
    ).toBe(true);

    // 换用新成片后自动重置错误状态并恢复命中打卡
    const onConfirm = jest.fn();
    act(() => {
      tree.update(
        <VoxelCaptureModal
          visible
          photoUri="file:///ok.jpg"
          matchedSpot={SPOT_24}
          onClose={jest.fn()}
          onRetake={onRetake}
          onConfirmCheckin={onConfirm}
          onWriteJournal={jest.fn()}
        />,
      );
    });
    expect(
      tree.root
        .findAllByType(Image)
        .filter(img => img.props.source?.uri === 'file:///ok.jpg'),
    ).toHaveLength(1);
    const confirmEnabled = tree.root.findByProps({
      accessibilityLabel: '确认打卡',
    });
    expect(confirmEnabled.props.disabled).toBe(false);
    act(() => {
      confirmEnabled.props.onPress();
    });
    expect(onConfirm).toHaveBeenCalledWith(SPOT_24, 'file:///ok.jpg');

    act(() => {
      tree.unmount();
    });
  });

  test('submitting 状态禁用全部按钮并提示保存中，visible=false 不渲染', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <VoxelCaptureModal
          visible
          submitting
          photoUri="file:///ok.jpg"
          matchedSpot={SPOT_24}
          onClose={jest.fn()}
          onRetake={jest.fn()}
          onConfirmCheckin={jest.fn()}
          onWriteJournal={jest.fn()}
        />,
      );
    });
    expect(collectText(tree)).toContain('打卡保存中…');
    expect(
      tree.root.findByProps({ accessibilityLabel: '确认打卡' }).props.disabled,
    ).toBe(true);
    expect(
      tree.root.findByProps({ accessibilityLabel: '写入手记' }).props.disabled,
    ).toBe(true);
    expect(
      tree.root.findByProps({ accessibilityLabel: '重拍' }).props.disabled,
    ).toBe(true);

    act(() => {
      tree.update(
        <VoxelCaptureModal
          visible={false}
          photoUri="file:///ok.jpg"
          matchedSpot={SPOT_24}
          onClose={jest.fn()}
          onRetake={jest.fn()}
          onConfirmCheckin={jest.fn()}
          onWriteJournal={jest.fn()}
        />,
      );
    });
    expect(tree.toJSON()).toBeNull();

    act(() => {
      tree.unmount();
    });
  });
});

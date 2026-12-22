import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GameButton, WashiTapeStrip } from './GamePrimitives';
import { CameraIcon, SpotEmblemIcon } from './icons/HutongIcons';
import { STAMP_DISCLAIMER_TEXT } from '../data/hutongPreviewData';
import type { HutongSpot } from '../types/models';
import {
  COLORS,
  RADII,
  SERIF_FONT,
  SHADOWS,
  STAMP_COLOR_MAP,
} from '../theme/tokens';

export interface VoxelCaptureModalProps {
  visible: boolean;
  /** 底层返回的真实成片 URI（非占位图） */
  photoUri: string | null;
  /** 命中并校验通过的目标核验院落；未命中或目标不符时必须为 null */
  matchedSpot: HutongSpot | null;
  /** 未命中原因（优先展示底层返回的 reason） */
  missReason?: string | null;
  /** 是否正在保存打卡 */
  submitting?: boolean;
  onClose: () => void;
  onRetake: () => void;
  onConfirmCheckin: (spot: HutongSpot, photoUri: string) => void;
  onWriteJournal: (photoUri: string, spot: HutongSpot | null) => void;
}

/**
 * 体素街景拍照成片预览弹窗
 * - 展示真实渲染成片（非纯色占位）
 * - 支持将真实成片写入手记
 * - 仅命中目标核验 POI 时方可确认打卡；未命中必须显示原因并禁用确认打卡
 * - 简洁小游戏风，无左右彩条提示
 */
export function VoxelCaptureModal({
  visible,
  photoUri,
  matchedSpot,
  missReason,
  submitting = false,
  onClose,
  onRetake,
  onConfirmCheckin,
  onWriteJournal,
}: VoxelCaptureModalProps) {
  const [imageBroken, setImageBroken] = useState(false);

  useEffect(() => {
    setImageBroken(false);
  }, [photoUri, visible]);

  if (!visible) {
    return null;
  }

  const trimmedUri = photoUri?.trim() ?? '';
  const hasValidPhoto = Boolean(trimmedUri) && !imageBroken;
  const canConfirmCheckin = hasValidPhoto && matchedSpot !== null && !submitting;
  const canWriteJournal = hasValidPhoto && !submitting;
  const accent = matchedSpot
    ? STAMP_COLOR_MAP[matchedSpot.stampColor]
    : COLORS.slateRoof;
  const resolvedMissReason =
    missReason?.trim() || '画面未命中已核验建筑，请对准建筑正脸重试';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => {}}>
          <WashiTapeStrip
            color={matchedSpot ? COLORS.washiSage : COLORS.washiGold}
            width={52}
            rotate="-4deg"
            style={styles.tape}
          />
          <View style={styles.headRow}>
            <Text style={styles.title}>街景成片预览</Text>
            <Pressable
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="关闭拍照预览"
              onPress={onClose}>
              <Text style={styles.close}>×</Text>
            </Pressable>
          </View>

          <View style={styles.previewFrame}>
            {hasValidPhoto ? (
              <Image
                source={{ uri: trimmedUri }}
                resizeMode="cover"
                testID="voxel-capture-image"
                accessibilityLabel="体素街景真实拍照成片"
                onError={() => setImageBroken(true)}
                style={styles.previewImage}
              />
            ) : (
              <View
                testID="voxel-capture-empty"
                style={styles.previewFallback}>
                <CameraIcon size={28} color={COLORS.muted} />
                <Text style={styles.previewFallbackText}>
                  {imageBroken
                    ? '成片加载失败，请重拍重试'
                    : '未获取到有效成片，请重拍重试'}
                </Text>
              </View>
            )}
          </View>

          {matchedSpot && hasValidPhoto ? (
            <View
              testID="voxel-capture-hit-box"
              style={[styles.resultBox, { borderColor: accent }]}>
              <SpotEmblemIcon
                spotId={matchedSpot.id}
                motif={matchedSpot.motif}
                color={matchedSpot.stampColor}
                size={40}
                lit
              />
              <View style={styles.resultMeta}>
                <Text style={[styles.resultTitle, { color: COLORS.pine }]}>
                  已命中：{matchedSpot.houseNumber} · {matchedSpot.shortLabel}
                </Text>
                <Text style={styles.resultDesc} numberOfLines={1}>
                  {matchedSpot.name}
                </Text>
              </View>
            </View>
          ) : (
            <View
              testID="voxel-capture-miss-box"
              style={styles.missBox}>
              <Text style={styles.missTitle}>未命中可打卡建筑</Text>
              <Text style={styles.missReason}>
                {hasValidPhoto
                  ? resolvedMissReason
                  : '缺少有效成片，暂不可确认打卡'}
              </Text>
            </View>
          )}

          <GameButton
            label={submitting ? '打卡保存中…' : '确认打卡'}
            variant={canConfirmCheckin ? 'vermilion' : 'paper'}
            disabled={!canConfirmCheckin}
            accessibilityLabel="确认打卡"
            onPress={() => {
              if (canConfirmCheckin && matchedSpot) {
                onConfirmCheckin(matchedSpot, trimmedUri);
              }
            }}
          />

          <View style={styles.secondaryRow}>
            <GameButton
              label="写入手记"
              variant="paper"
              compact
              disabled={!canWriteJournal}
              accessibilityLabel="写入手记"
              onPress={() => {
                if (canWriteJournal) {
                  onWriteJournal(trimmedUri, matchedSpot);
                }
              }}
              style={styles.flexBtn}
            />
            <GameButton
              label="重拍"
              variant="paper"
              compact
              disabled={submitting}
              accessibilityLabel="重拍"
              onPress={onRetake}
              style={styles.flexBtn}
            />
          </View>

          <Text style={styles.disclaimer}>{STAMP_DISCLAIMER_TEXT}</Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 22, 17, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.cream,
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    borderBottomWidth: 5,
    borderBottomColor: COLORS.wood,
    padding: 15,
    gap: 10,
    position: 'relative',
    ...SHADOWS.floating,
  },
  tape: {
    position: 'absolute',
    top: -7,
    left: 24,
    zIndex: 2,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  close: {
    fontSize: 23,
    lineHeight: 23,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  previewFrame: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#EAE2D2',
    borderWidth: 1.5,
    borderColor: COLORS.paperEdge,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 18,
  },
  previewFallbackText: {
    fontSize: 12,
    color: COLORS.muted,
    textAlign: 'center',
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#EEF6F0',
    borderWidth: 1.4,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  resultMeta: {
    flex: 1,
    gap: 2,
  },
  resultTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  resultDesc: {
    fontSize: 11.5,
    color: COLORS.muted,
  },
  missBox: {
    backgroundColor: '#F6F0E4',
    borderWidth: 1.2,
    borderColor: COLORS.paperEdge,
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    gap: 3,
  },
  missTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  missReason: {
    fontSize: 12,
    lineHeight: 17.5,
    color: COLORS.muted,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
  disclaimer: {
    fontSize: 10.5,
    color: '#8D8377',
    textAlign: 'center',
  },
});

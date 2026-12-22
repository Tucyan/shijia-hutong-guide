import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { AddPoiPhotoResult, PoiPhotoMoveDirection } from '../integration';
import { COLORS, RADII, SERIF_FONT, SHADOWS } from '../theme/tokens';
import { GameButton } from './GamePrimitives';
import { CameraIcon } from './icons/HutongIcons';
import { SpotPhotoPlaceholder } from './SpotPhotoPlaceholder';

interface SpotCoverThumbnailProps {
  coverUri: string | null;
  photoCount: number;
  placeholderColor: string;
  spotTitle: string;
  height?: number;
  borderRadius?: number;
  testID?: string;
  onPress?: () => void;
}

/**
 * 图鉴列表封面组件：
 * - 无照片时回退渲染现有无字纯色占位 SpotPhotoPlaceholder
 * - 有照片时显示用户相册首张（封面）真实图片，多张时右上角显示张数角标
 */
export function SpotCoverThumbnail({
  coverUri,
  photoCount,
  placeholderColor,
  spotTitle,
  height = 40,
  borderRadius = 8,
  testID,
  onPress,
}: SpotCoverThumbnailProps) {
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    setLoadFailed(false);
  }, [coverUri]);

  if (!coverUri) {
    return (
      <SpotPhotoPlaceholder
        color={placeholderColor}
        spotTitle={spotTitle}
        height={height}
        borderRadius={borderRadius}
        testID={testID}
      />
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`查看${spotTitle}封面照片`}
      onPress={onPress}
      testID={testID ? `${testID}-cover` : undefined}
      style={({ pressed }) => [
        styles.coverWrap,
        { height, borderRadius },
        pressed && styles.pressed,
      ]}>
      {loadFailed ? (
        <View style={styles.coverErrorBox}>
          <Text style={styles.coverErrorText}>照片读取失败</Text>
        </View>
      ) : (
        <Image
          source={{ uri: coverUri }}
          resizeMode="cover"
          accessibilityLabel={`${spotTitle}封面图`}
          onError={() => setLoadFailed(true)}
          style={[styles.coverImage, { borderRadius: Math.max(0, borderRadius - 1) }]}
        />
      )}
      {photoCount > 1 ? (
        <View style={styles.coverCountBadge}>
          <Text style={styles.coverCountText}>{photoCount}张</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

interface SpotPhotoManagerProps {
  spotId: string;
  spotTitle: string;
  placeholderColor: string;
  photos: string[];
  isStamped: boolean;
  requireVoxelPhoto?: boolean;
  onAddPhoto: (source: 'camera' | 'album') => Promise<AddPoiPhotoResult>;
  onDeletePhoto: (photoUri: string) => Promise<void>;
  onMovePhoto: (index: number, direction: PoiPhotoMoveDirection) => Promise<void>;
}

/**
 * 图鉴地点多照片管理区（纸面小游戏风，禁侧边彩条）：
 * - 未打卡亦可自由添加、排序、设封面、删除
 * - 第一张始终为封面；删光后恢复原有无字纯色占位 SpotPhotoPlaceholder
 * - 点击缩略图可查看大图预览并左右切换
 * - 删除必须经过二次确认，移除最后一张时取消打卡，不影响收藏/手记和原照片文件
 */
export function SpotPhotoManager({
  spotId,
  spotTitle,
  placeholderColor,
  photos,
  isStamped,
  requireVoxelPhoto = false,
  onAddPhoto,
  onDeletePhoto,
  onMovePhoto,
}: SpotPhotoManagerProps) {
  const [busy, setBusy] = useState<'album' | 'camera' | 'delete' | 'move' | null>(
    null,
  );
  const [feedback, setFeedback] = useState<{
    kind: 'info' | 'error';
    text: string;
  } | null>(null);
  const [confirmDeleteUri, setConfirmDeleteUri] = useState<string | null>(null);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [failedUris, setFailedUris] = useState<Record<string, true>>({});

  useEffect(() => {
    setFeedback(null);
    setConfirmDeleteUri(null);
    setViewerIndex(null);
    setFailedUris({});
  }, [spotId]);

  useEffect(() => {
    if (viewerIndex === null) {
      return;
    }
    if (photos.length === 0) {
      setViewerIndex(null);
    } else if (viewerIndex >= photos.length) {
      setViewerIndex(photos.length - 1);
    }
  }, [photos.length, viewerIndex]);

  const handleAdd = async (source: 'album' | 'camera') => {
    if (busy !== null) {
      return;
    }
    setBusy(source);
    setFeedback(null);
    try {
      const res = await onAddPhoto(source);
      if (res.status === 'cancelled') {
        if (res.reason !== 'busy') {
          setFeedback({ kind: 'info', text: '已取消添加照片' });
        }
        return;
      }
      setFeedback({
        kind: 'info',
        text:
          (res.photoUris?.length ?? photos.length + 1) === 1
            ? requireVoxelPhoto ? '已添加封面，打卡需拍到街景建筑' : '已设为封面并点亮印章'
            : '已添加到地点相册，可继续添加或排序',
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : source === 'camera'
          ? '拍照失败，请改用相册添加'
          : '添加照片失败，请重试';
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setBusy(null);
    }
  };

  const handleMove = async (index: number, direction: PoiPhotoMoveDirection) => {
    if (busy !== null) {
      return;
    }
    setBusy('move');
    setFeedback(null);
    try {
      await onMovePhoto(index, direction);
      if (direction === 'cover') {
        setFeedback({ kind: 'info', text: '已设为封面照片' });
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : '调整顺序失败，请重试';
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setBusy(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteUri || busy !== null) {
      return;
    }
    const targetUri = confirmDeleteUri;
    setBusy('delete');
    setFeedback(null);
    try {
      await onDeletePhoto(targetUri);
      setConfirmDeleteUri(null);
      setFeedback({
        kind: 'info',
        text:
          photos.length <= 1
            ? '已移除最后一张照片，当前未打卡'
            : '已从此处图鉴相册移除（原照片与记录不受影响）',
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : '删除照片失败，请重试';
      setFeedback({ kind: 'error', text: msg });
    } finally {
      setBusy(null);
    }
  };

  const activeViewerUri =
    viewerIndex !== null && viewerIndex >= 0 && viewerIndex < photos.length
      ? photos[viewerIndex]
      : null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerTitleWrap}>
          <Text style={styles.sectionTitle}>地点相册</Text>
          <View style={styles.countChip}>
            <Text style={styles.countChipText}>
              {photos.length > 0 ? `${photos.length} 张` : '暂无'}
            </Text>
          </View>
        </View>
        <Text style={styles.headerHint}>
          {photos.length > 0
            ? '首张为封面 · 点图放大'
            : isStamped
            ? '可自由补拍或选图'
            : requireVoxelPhoto ? '打卡需拍到街景建筑' : '添加首张照片即打卡'}
        </Text>
      </View>

      {photos.length === 0 ? (
        <SpotPhotoPlaceholder
          color={placeholderColor}
          spotTitle={spotTitle}
          height={92}
          showCaption
          borderRadius={10}
          testID="atlas-modal-placeholder"
        />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stripContent}
          testID="atlas-photo-strip">
          {photos.map((uri, idx) => {
            const isCover = idx === 0;
            const isFirst = idx === 0;
            const isLast = idx === photos.length - 1;
            const broken = Boolean(failedUris[uri]);
            return (
              <View
                key={`${uri}-${idx}`}
                testID={`atlas-photo-card-${idx}`}
                style={[styles.photoCard, isCover && styles.photoCardCover]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`放大查看第${idx + 1}张照片${
                    isCover ? '（封面）' : ''
                  }`}
                  onPress={() => setViewerIndex(idx)}
                  style={({ pressed }) => [
                    styles.thumbPress,
                    pressed && styles.pressed,
                  ]}>
                  {broken ? (
                    <View style={styles.thumbBrokenBox}>
                      <Text style={styles.thumbBrokenText}>无法加载</Text>
                    </View>
                  ) : (
                    <Image
                      source={{ uri }}
                      resizeMode="cover"
                      accessibilityLabel={`${spotTitle}第${idx + 1}张照片`}
                      onError={() =>
                        setFailedUris(prev => ({ ...prev, [uri]: true }))
                      }
                      style={styles.thumbImage}
                    />
                  )}
                  <View
                    style={[
                      styles.indexTag,
                      isCover ? styles.indexTagCover : styles.indexTagNormal,
                    ]}>
                    <Text
                      style={[
                        styles.indexTagText,
                        isCover && styles.indexTagTextCover,
                      ]}>
                      {isCover ? '封面' : `#${idx + 1}`}
                    </Text>
                  </View>
                </Pressable>

                <View style={styles.cardCtrlRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`第${idx + 1}张左移`}
                    disabled={isFirst || busy !== null}
                    onPress={() => {
                      void handleMove(idx, 'left');
                    }}
                    style={[
                      styles.miniBtn,
                      (isFirst || busy !== null) && styles.miniBtnDisabled,
                    ]}>
                    <Text style={styles.miniBtnText}>←</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`第${idx + 1}张右移`}
                    disabled={isLast || busy !== null}
                    onPress={() => {
                      void handleMove(idx, 'right');
                    }}
                    style={[
                      styles.miniBtn,
                      (isLast || busy !== null) && styles.miniBtnDisabled,
                    ]}>
                    <Text style={styles.miniBtnText}>→</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`删除第${idx + 1}张照片`}
                    disabled={busy !== null}
                    onPress={() => {
                      setFeedback(null);
                      setConfirmDeleteUri(uri);
                    }}
                    style={[
                      styles.miniBtn,
                      styles.miniBtnDanger,
                      busy !== null && styles.miniBtnDisabled,
                    ]}>
                    <Text style={styles.miniBtnDangerText}>删</Text>
                  </Pressable>
                </View>

                {isCover ? (
                  <View style={styles.coverLabelBar}>
                    <Text style={styles.coverLabelText}>当前封面</Text>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`将第${idx + 1}张设为封面`}
                    disabled={busy !== null}
                    onPress={() => {
                      void handleMove(idx, 'cover');
                    }}
                    style={[
                      styles.setCoverBtn,
                      busy !== null && styles.miniBtnDisabled,
                    ]}>
                    <Text style={styles.setCoverText}>设为封面</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}

      {confirmDeleteUri ? (
        <View testID="atlas-photo-delete-confirm" style={styles.confirmBox}>
          <Text style={styles.confirmTitle}>确定移除这张照片？</Text>
          <Text style={styles.confirmBody}>
            {photos.length === 1 && isStamped
              ? '这是最后一张照片。移除后将取消此处打卡，印章熄灭。收藏、手记与原照片保留。'
              : '仅从地点相册移除，保留收藏、手记与原照片。'}
          </Text>
          <View style={styles.confirmActions}>
            <GameButton
              label="取消"
              variant="paper"
              compact
              disabled={busy === 'delete'}
              onPress={() => setConfirmDeleteUri(null)}
              style={styles.flexBtn}
            />
            <GameButton
              label={busy === 'delete' ? '移除中…' : '确认移除'}
              variant="vermilion"
              compact
              disabled={busy === 'delete'}
              onPress={() => {
                void handleConfirmDelete();
              }}
              style={styles.flexBtn}
            />
          </View>
        </View>
      ) : null}

      <View style={styles.addRow}>
        <GameButton
          label={busy === 'album' ? '选取中…' : '相册添加'}
          variant="slate"
          compact
          disabled={busy !== null}
          onPress={() => {
            void handleAdd('album');
          }}
          style={styles.flexBtn}
        />
        <GameButton
          label={busy === 'camera' ? '拍摄中…' : '拍照添加'}
          variant="gold"
          compact
          disabled={busy !== null}
          icon={<CameraIcon size={14} color={COLORS.walnut} />}
          onPress={() => {
            void handleAdd('camera');
          }}
          style={styles.flexBtn}
        />
      </View>

      {feedback ? (
        <View
          testID="atlas-photo-feedback"
          style={[
            styles.feedbackBox,
            feedback.kind === 'error'
              ? styles.feedbackError
              : styles.feedbackInfo,
          ]}>
          <Text
            style={[
              styles.feedbackText,
              feedback.kind === 'error' && styles.feedbackErrorText,
            ]}>
            {feedback.text}
          </Text>
        </View>
      ) : null}

      {/* 全屏大图预览弹窗 */}
      <Modal
        visible={activeViewerUri !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerIndex(null)}>
        <Pressable
          style={styles.viewerBackdrop}
          onPress={() => setViewerIndex(null)}>
          <Pressable style={styles.viewerCard} onPress={() => {}}>
            <View style={styles.viewerHeader}>
              <View style={styles.viewerTitleWrap}>
                <Text style={styles.viewerTitle} numberOfLines={1}>
                  {spotTitle}
                </Text>
                <View style={styles.viewerMetaRow}>
                  <Text style={styles.viewerCounter}>
                    {(viewerIndex ?? 0) + 1} / {photos.length}
                  </Text>
                  {viewerIndex === 0 ? (
                    <View style={styles.viewerCoverBadge}>
                      <Text style={styles.viewerCoverBadgeText}>封面</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="关闭大图预览"
                hitSlop={10}
                onPress={() => setViewerIndex(null)}>
                <Text style={styles.viewerClose}>×</Text>
              </Pressable>
            </View>

            <View style={styles.viewerStage}>
              {activeViewerUri ? (
                failedUris[activeViewerUri] ? (
                  <Text style={styles.viewerBrokenText}>
                    图片暂无法加载，可在相册中移除后重新添加
                  </Text>
                ) : (
                  <Image
                    source={{ uri: activeViewerUri }}
                    resizeMode="contain"
                    testID="atlas-viewer-image"
                    onError={() =>
                      setFailedUris(prev => ({
                        ...prev,
                        [activeViewerUri]: true,
                      }))
                    }
                    style={styles.viewerImage}
                  />
                )
              ) : null}
            </View>

            <View style={styles.viewerControls}>
              <GameButton
                label="上一张"
                variant="paper"
                compact
                disabled={viewerIndex === null || viewerIndex <= 0}
                onPress={() =>
                  setViewerIndex(i => (i !== null && i > 0 ? i - 1 : i))
                }
                style={styles.flexBtn}
              />
              <GameButton
                label="下一张"
                variant="paper"
                compact
                disabled={
                  viewerIndex === null || viewerIndex >= photos.length - 1
                }
                onPress={() =>
                  setViewerIndex(i =>
                    i !== null && i < photos.length - 1 ? i + 1 : i,
                  )
                }
                style={styles.flexBtn}
              />
              <GameButton
                label="关闭"
                variant="vermilion"
                compact
                onPress={() => setViewerIndex(null)}
                style={styles.flexBtn}
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: {
    opacity: 0.86,
  },
  coverWrap: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: 'rgba(51, 40, 32, 0.16)',
    borderBottomWidth: 2.5,
    borderBottomColor: 'rgba(51, 40, 32, 0.24)',
    backgroundColor: COLORS.paperWarm,
    overflow: 'hidden',
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  coverCountBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: 'rgba(36, 44, 44, 0.72)',
  },
  coverCountText: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.cream,
  },
  coverErrorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EFE6D5',
  },
  coverErrorText: {
    fontSize: 9.5,
    fontWeight: '600',
    color: COLORS.muted,
  },
  section: {
    backgroundColor: COLORS.paperWarm,
    borderRadius: RADII.slot,
    borderWidth: 1.4,
    borderColor: COLORS.paperEdge,
    padding: 10,
    gap: 9,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  countChip: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 8,
    backgroundColor: COLORS.parchment,
    borderWidth: 1,
    borderColor: COLORS.line,
  },
  countChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.slateRoof,
  },
  headerHint: {
    fontSize: 10,
    color: COLORS.muted,
  },
  stripContent: {
    gap: 8,
    paddingVertical: 2,
  },
  photoCard: {
    width: 118,
    backgroundColor: COLORS.cream,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: COLORS.line,
    borderBottomWidth: 3,
    borderBottomColor: '#CDBFA3',
    padding: 5,
    gap: 5,
  },
  photoCardCover: {
    borderColor: COLORS.gold,
    borderBottomColor: COLORS.goldDeep,
    backgroundColor: '#FFFDF5',
  },
  thumbPress: {
    width: '100%',
    height: 82,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: COLORS.parchment,
    position: 'relative',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  thumbBrokenBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EAE1CE',
  },
  thumbBrokenText: {
    fontSize: 10.5,
    color: COLORS.muted,
    fontWeight: '600',
  },
  indexTag: {
    position: 'absolute',
    top: 4,
    left: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  indexTagCover: {
    backgroundColor: COLORS.vermilion,
  },
  indexTagNormal: {
    backgroundColor: 'rgba(36, 44, 44, 0.72)',
  },
  indexTagText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  indexTagTextCover: {
    color: COLORS.cream,
  },
  cardCtrlRow: {
    flexDirection: 'row',
    gap: 4,
  },
  miniBtn: {
    flex: 1,
    height: 24,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBtnDanger: {
    backgroundColor: '#FBEAE6',
    borderColor: '#E3B4A9',
  },
  miniBtnDisabled: {
    opacity: 0.42,
  },
  miniBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.brick,
  },
  miniBtnDangerText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.vermilion,
  },
  coverLabelBar: {
    height: 22,
    borderRadius: 7,
    backgroundColor: '#FBF1DA',
    borderWidth: 1,
    borderColor: '#E5CA8E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  coverLabelText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.ochre,
  },
  setCoverBtn: {
    height: 22,
    borderRadius: 7,
    backgroundColor: COLORS.parchment,
    borderWidth: 1,
    borderColor: COLORS.woodLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  setCoverText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.brick,
  },
  confirmBox: {
    backgroundColor: '#FFF5F1',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.vermilion,
    padding: 10,
    gap: 6,
  },
  confirmTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.vermilionDeep,
  },
  confirmBody: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.inkSoft,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  addRow: {
    flexDirection: 'row',
    gap: 8,
  },
  flexBtn: {
    flex: 1,
  },
  feedbackBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  feedbackInfo: {
    backgroundColor: '#EDF4EE',
    borderColor: '#BDD1C2',
  },
  feedbackError: {
    backgroundColor: '#FCEEEB',
    borderColor: '#E2B2A7',
  },
  feedbackText: {
    fontSize: 11,
    lineHeight: 16,
    color: COLORS.pine,
    fontWeight: '600',
  },
  feedbackErrorText: {
    color: COLORS.vermilionDeep,
  },
  viewerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(28, 24, 20, 0.86)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  viewerCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.cream,
    borderRadius: RADII.panel,
    borderWidth: 2,
    borderColor: COLORS.woodLight,
    padding: 14,
    gap: 10,
    ...SHADOWS.floating,
  },
  viewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  viewerTitleWrap: {
    flex: 1,
    gap: 2,
  },
  viewerTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  viewerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  viewerCounter: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.muted,
  },
  viewerCoverBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: COLORS.vermilion,
  },
  viewerCoverBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.cream,
  },
  viewerClose: {
    fontSize: 26,
    lineHeight: 26,
    color: COLORS.muted,
    paddingHorizontal: 4,
  },
  viewerStage: {
    width: '100%',
    height: 360,
    borderRadius: 12,
    backgroundColor: '#231E1A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  viewerImage: {
    width: '100%',
    height: '100%',
  },
  viewerBrokenText: {
    color: '#E7DEC9',
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  viewerControls: {
    flexDirection: 'row',
    gap: 8,
  },
});

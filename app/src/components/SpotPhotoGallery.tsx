import React, { useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { AddPoiPhotoResult, PoiPhotoMoveDirection } from '../integration';
import { PHOTO_PRIVACY_TIP } from '../data/hutongPreviewData';
import { COLORS, RADII, SERIF_FONT, SHADOWS } from '../theme/tokens';
import { GameButton } from './GamePrimitives';
import { CameraIcon } from './icons/HutongIcons';
import { SpotPhotoPlaceholder } from './SpotPhotoPlaceholder';
import { SouvenirCard, getSouvenir } from './SouvenirCard';
import type { StampRecord } from '../db/types';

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
      ]}
    >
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
          style={[
            styles.coverImage,
            { borderRadius: Math.max(0, borderRadius - 1) },
          ]}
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

export type PhotoMode = 'browse' | 'manage' | 'add' | 'delete';

interface SpotPhotoManagerProps {
  mode: PhotoMode;
  setMode: (mode: PhotoMode) => void;
  spotId: string;
  spotTitle: string;
  placeholderColor: string;
  photos: string[];
  isStamped: boolean;
  latestStamp?: StampRecord;
  requireVoxelPhoto?: boolean;
  onAddPhoto: (source: 'camera' | 'album') => Promise<AddPoiPhotoResult>;
  onDeletePhoto: (photoUri: string) => Promise<void>;
  onMovePhoto: (
    index: number,
    direction: PoiPhotoMoveDirection,
  ) => Promise<void>;
}

/**
 * 图鉴地点多照片管理区（纸面小游戏风，禁侧边彩条）：
 * - 未打卡亦可自由添加、排序、设封面、删除
 * - 第一张始终为封面；删光后恢复原有无字纯色占位 SpotPhotoPlaceholder
 * - 点击缩略图可查看大图预览并左右切换
 * - 删除必须经过二次确认，移除最后一张时取消打卡，不影响收藏/手记和原照片文件
 */
export function SpotPhotoManager({
  mode,
  setMode,
  spotId,
  spotTitle,
  placeholderColor,
  photos,
  isStamped,
  latestStamp,
  requireVoxelPhoto = false,
  onAddPhoto,
  onDeletePhoto,
  onMovePhoto,
}: SpotPhotoManagerProps) {
  const [busy, setBusy] = useState<
    'album' | 'camera' | 'delete' | 'move' | null
  >(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const index = Math.max(0, photos.indexOf(selected ?? ''));
  const current = photos[index];
  const managing = mode === 'manage' || mode === 'delete';
  const removing = mode === 'delete';
  const lastStamp = photos.length === 1 && isStamped;

  const change = (next: PhotoMode) => {
    if (busy) return;
    setError('');
    setMode(next);
  };
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [failedUris, setFailedUris] = useState<Record<string, true>>({});

  useEffect(() => {
    setError('');
    setSelected(null);
    setViewerIndex(null);
    setPreviewUri(null);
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

  const run = async (
    action: NonNullable<typeof busy>,
    work: () => Promise<void>,
  ) => {
    if (busy) return;
    setBusy(action);
    setError('');
    try {
      await work();
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setBusy(null);
    }
  };

  const add = (source: 'camera' | 'album') =>
    run(source, async () => {
      const result = await onAddPhoto(source);
      if (result.status === 'added') setMode('browse');
    });

  const move = (direction: PoiPhotoMoveDirection) =>
    run('move', async () => {
      setSelected(current);
      await onMovePhoto(index, direction);
    });

  const remove = () =>
    run('delete', async () => {
      await onDeletePhoto(current);
      setSelected(null);
      setMode(photos.length === 1 ? 'browse' : 'manage');
    });

  const action = (label: string, press: () => void, danger = false) => (
    <Pressable
      accessibilityRole="button"
      disabled={!!busy}
      onPress={press}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <Text style={[styles.actionText, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );

  const activeViewerUri =
    viewerIndex !== null && viewerIndex >= 0 && viewerIndex < photos.length
      ? photos[viewerIndex]
      : null;
  const souvenir =
    activeViewerUri && isStamped && !failedUris[activeViewerUri]
      ? getSouvenir(spotId, latestStamp, activeViewerUri)
      : null;
  const previewing = !!souvenir && previewUri === activeViewerUri;
  const closeViewer = () => {
    setPreviewUri(null);
    if (!previewing) setViewerIndex(null);
  };

  return (
    <View style={styles.section}>
      {mode === 'add' ? (
        <>
          <View style={styles.line}>
            <Text style={styles.meta}>
              {requireVoxelPhoto
                ? '仅添加照片，打卡需回街景验证'
                : isStamped
                ? '添加照片'
                : '添加首张照片即可打卡'}
            </Text>
            {action('取消', () => change('browse'))}
          </View>
          <View style={styles.row}>
            <GameButton
              label={busy === 'album' ? '选取中…' : '从相册选择'}
              variant="paper"
              compact
              disabled={!!busy}
              onPress={() => void add('album')}
              style={styles.flexBtn}
            />
            <GameButton
              label={busy === 'camera' ? '拍摄中…' : '拍照'}
              variant="slate"
              compact
              icon={<CameraIcon size={15} color={COLORS.cream} />}
              disabled={!!busy}
              onPress={() => void add('camera')}
              style={styles.flexBtn}
            />
          </View>
          <Text style={styles.meta}>{PHOTO_PRIVACY_TIP}</Text>
        </>
      ) : (
        <>
          {!photos.length ? (
            <SpotPhotoPlaceholder
              color={placeholderColor}
              spotTitle={spotTitle}
              height={88}
              borderRadius={10}
              testID="atlas-modal-placeholder"
            />
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.strip}
              testID="atlas-photo-strip"
            >
              {photos.map((uri, i) => (
                <Pressable
                  key={uri}
                  testID={`atlas-photo-card-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${managing ? '选择' : '放大查看'}第${
                    i + 1
                  }张照片`}
                  accessibilityState={
                    managing ? { selected: index === i } : undefined
                  }
                  disabled={!!busy}
                  onPress={() =>
                    managing ? setSelected(uri) : setViewerIndex(i)
                  }
                  style={[
                    styles.tile,
                    photos.length === 1 && styles.single,
                    managing &&
                      index === i &&
                      photos.length > 1 &&
                      styles.selected,
                  ]}
                >
                  {failedUris[uri] ? (
                    <Text style={styles.meta}>图片无法加载</Text>
                  ) : (
                    <Image
                      source={{ uri }}
                      resizeMode="cover"
                      style={styles.photo}
                      onError={() =>
                        setFailedUris(prev => ({ ...prev, [uri]: true }))
                      }
                    />
                  )}
                  {i === 0 && photos.length > 1 && (
                    <Text style={styles.badge}>封面</Text>
                  )}
                </Pressable>
              ))}
            </ScrollView>
          )}
          {managing ? (
            <View style={styles.line}>
              {index > 0 && action('左移', () => void move('left'))}
              {index < photos.length - 1 &&
                action('右移', () => void move('right'))}
              {index > 0 && action('设为封面', () => void move('cover'))}
              {action('移除', () => change('delete'), true)}
              {action('完成', () => change('browse'))}
            </View>
          ) : (
            <View style={styles.line}>
              <Text style={styles.meta}>
                {photos.length
                  ? `${photos.length} 张照片`
                  : requireVoxelPhoto
                  ? '地点相册'
                  : '添加首张照片即可打卡'}
              </Text>
              {!!photos.length &&
                action('管理', () => {
                  setSelected(photos[0]);
                  change('manage');
                })}
              {action('＋ 添加照片', () => change('add'))}
            </View>
          )}
        </>
      )}
      {!!error && !removing && <Text style={styles.danger}>{error}</Text>}

      {removing && (
        <Modal
          visible
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => change('manage')}
        >
          <View style={[styles.scrim, Platform.OS === 'web' && webBlur]}>
            <View
              accessibilityViewIsModal
              style={styles.dialog}
              testID="atlas-photo-delete-confirm"
            >
              <Text style={styles.question}>
                {lastStamp ? '移除最后一张照片？' : '移除这张照片？'}
              </Text>
              <Text style={styles.body}>
                {lastStamp
                  ? '移除后将取消此处打卡，原照片和手记仍会保留。'
                  : index === 0 && photos.length > 1
                  ? '下一张照片将成为封面，原照片仍会保留。'
                  : '仅从此地点移除，原照片仍会保留。'}
              </Text>
              {!!error && <Text style={styles.danger}>{error}</Text>}
              <View style={styles.row}>
                <GameButton
                  label="取消"
                  variant="paper"
                  disabled={!!busy}
                  onPress={() => change('manage')}
                  style={styles.flexBtn}
                />
                <GameButton
                  label={busy ? '移除中…' : '确认移除'}
                  variant="vermilion"
                  disabled={!!busy}
                  onPress={() => void remove()}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* 全屏大图预览弹窗 */}
      <Modal
        visible={activeViewerUri !== null}
        transparent
        animationType="fade"
        onRequestClose={closeViewer}
      >
        <Pressable style={styles.viewerBackdrop} onPress={closeViewer}>
          <ScrollView
            style={styles.viewerCard}
            contentContainerStyle={styles.viewerContent}
          >
            {previewing && souvenir ? (
              <SouvenirCard
                key={souvenir.uri}
                {...souvenir}
                onBack={closeViewer}
              />
            ) : (
              <>
                <View style={styles.viewerHeader}>
                  <View style={styles.viewerTitleWrap}>
                    <Text style={styles.viewerTitle} numberOfLines={1}>
                      {spotTitle}
                    </Text>
                    {photos.length > 1 && (
                      <View style={styles.viewerMetaRow}>
                        <Text style={styles.viewerCounter}>
                          {(viewerIndex ?? 0) + 1} / {photos.length}
                        </Text>
                        {viewerIndex === 0 ? (
                          <View style={styles.viewerCoverBadge}>
                            <Text style={styles.viewerCoverBadgeText}>
                              封面
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="关闭大图预览"
                    hitSlop={10}
                    onPress={() => setViewerIndex(null)}
                  >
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

                {photos.length > 1 && (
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
                  </View>
                )}
                {souvenir && (
                  <GameButton
                    label="制作纪念照"
                    compact
                    testID="atlas-souvenir"
                    onPress={() => setPreviewUri(souvenir.uri)}
                  />
                )}
              </>
            )}
          </ScrollView>
        </Pressable>
      </Modal>
    </View>
  );
}

const webBlur = {
  backdropFilter: 'blur(7px)',
  WebkitBackdropFilter: 'blur(7px)',
} as import('react-native').ViewStyle;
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
  section: { gap: 4 },
  strip: { flexGrow: 1, gap: 8 },
  tile: {
    width: 134,
    height: 113,
    overflow: 'hidden',
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.parchment,
  },
  single: { flex: 1, height: 152 },
  selected: { borderWidth: 3, borderColor: COLORS.ochre },
  photo: { width: '100%', height: '100%' },
  badge: {
    position: 'absolute',
    top: 6,
    left: 6,
    color: COLORS.cream,
    backgroundColor: COLORS.slateRoof,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 11,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  action: { minHeight: 38, paddingHorizontal: 6, justifyContent: 'center' },
  actionText: { fontSize: 13, color: COLORS.slateRoof, fontWeight: '700' },
  danger: { color: COLORS.vermilionDeep },
  meta: { fontSize: 12, lineHeight: 18, color: COLORS.muted, flexShrink: 1 },
  row: { flexDirection: 'row', gap: 10, marginVertical: 6 },
  flexBtn: { flex: 1 },
  scrim: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30,25,18,0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 310,
    padding: 20,
    gap: 12,
    borderRadius: 20,
    backgroundColor: COLORS.cream,
    ...SHADOWS.floating,
  },
  question: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.brick,
    fontFamily: SERIF_FONT,
  },
  body: { fontSize: 14, lineHeight: 22, color: COLORS.inkSoft },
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
    flexGrow: 0,
    ...SHADOWS.floating,
  },
  viewerContent: {
    padding: 14,
    gap: 10,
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

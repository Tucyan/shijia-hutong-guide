import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { GameButton } from '../src/components/GamePrimitives';
import { SpotCoverThumbnail, SpotPhotoManager } from '../src/components/SpotPhotoGallery';
import { getSouvenir } from '../src/components/SouvenirCard';
import { SpotEmblemIcon } from '../src/components/icons/HutongIcons';
import { DISPLAY_SPOTS } from '../src/data/hutongPreviewData';
import type { StampRecord } from '../src/db/types';
import { exportCard } from '../src/native/media';

jest.mock('../src/native/media', () => ({ exportCard: jest.fn() }));

const spot = DISPLAY_SPOTS[0];
const base = 'file:///data/files/user-photos/';
const photo = base + 'album_selected.jpg';
const stamp: StampRecord = {
  id: 's1',
  poiId: spot.id,
  photoUri: base + 'camera_first.jpg',
  caption: '',
  stampColor: spot.stampColor,
  stampedAt: new Date(2025, 1, 3, 10).toISOString(),
  lat: null,
  lng: null,
  geoSource: 'none',
};

test('EXT-05 excludes voxel captures, missing dates, unknown sources and unrelated stamps', () => {
  for (const file of [
    spot.id + '_capture.jpg',
    'scenic_x.jpg',
    'voxel_x.jpg',
    'other.jpg',
  ]) {
    expect(getSouvenir(spot.id, stamp, base + file)).toBeNull();
  }
  expect(getSouvenir(spot.id, undefined, photo)).toBeNull();
  expect(
    getSouvenir(spot.id, { ...stamp, stampedAt: 'bad' }, photo),
  ).toBeNull();
  expect(
    getSouvenir(spot.id, { ...stamp, poiId: 'different' }, photo),
  ).toBeNull();
  expect(getSouvenir(spot.id, stamp, stamp.photoUri!)).toMatchObject({
    date: '2025.02.03',
  });
});

test('EXT-05 exports only the selected photo with the matching emblem and recorded date after loading', async () => {
  let ui!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    ui = ReactTestRenderer.create(
      <SpotPhotoManager
        mode="browse"
        setMode={jest.fn()}
        spotId={spot.id}
        spotTitle={spot.name}
        placeholderColor="#fff"
        photos={[base + 'scenic_x.jpg', photo]}
        isStamped
        latestStamp={stamp}
        onAddPhoto={jest.fn()}
        onDeletePhoto={jest.fn()}
        onMovePhoto={jest.fn()}
      />,
    );
  });
  const button = (label: string) =>
    ui.root.findAllByType(GameButton).find(b => b.props.label === label);
  expect(button('制作纪念照')).toBeUndefined();
  act(() =>
    ui.root.findByProps({ testID: 'atlas-photo-card-0' }).props.onPress(),
  );
  expect(button('制作纪念照')).toBeUndefined();
  act(() => button('下一张')!.props.onPress());
  act(() => button('制作纪念照')!.props.onPress());
  const image = ui.root.findByProps({ testID: 'souvenir-photo' });
  expect(image.props.source.uri).toBe(photo);
  expect(ui.root.findByType(SpotEmblemIcon).props.spotId).toBe(spot.id);
  const output = JSON.stringify(ui.toJSON());
  expect(output).toContain('2025.02.03');
  expect(output).toContain('App 原创 · 非官方实体章');
  expect(button('保存')!.props.disabled).toBe(true);
  expect(button('分享')!.props.disabled).toBe(true);
  act(() => image.props.onLoad());
  await act(async () => {
    await button('保存')!.props.onPress();
  });
  await act(async () => {
    await button('分享')!.props.onPress();
  });
  expect(exportCard).toHaveBeenCalledWith(expect.anything(), 'save');
  expect(exportCard).toHaveBeenCalledWith(expect.anything(), 'share');
  act(() => button('返回')!.props.onPress());
  expect(button('制作纪念照')).toBeDefined();
  act(() => ui.unmount());
});

test('单图只显示可用的纪念照入口和右上角关闭', () => {
  let ui!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    ui = ReactTestRenderer.create(
      <SpotPhotoManager
        mode="browse"
        setMode={jest.fn()}
        spotId={spot.id}
        spotTitle={spot.name}
        placeholderColor="#fff"
        photos={[photo]}
        isStamped
        latestStamp={stamp}
        onAddPhoto={jest.fn()}
        onDeletePhoto={jest.fn()}
        onMovePhoto={jest.fn()}
      />,
    );
  });
  const button = (label: string) =>
    ui.root.findAllByType(GameButton).find(b => b.props.label === label);
  expect(button('制作纪念照')).toBeUndefined();
  act(() =>
    ui.root.findByProps({ testID: 'atlas-photo-card-0' }).props.onPress(),
  );
  expect(button('制作纪念照')).toBeDefined();
  expect(button('上一张')).toBeUndefined();
  expect(button('下一张')).toBeUndefined();
  expect(button('关闭')).toBeUndefined();
  expect(
    ui.root.findByProps({ accessibilityLabel: '关闭大图预览' }),
  ).toBeDefined();
  act(() => ui.unmount());
});

test('多图管理支持选定非首图设为封面，移除末张弹出取消打卡确认且可取消', async () => {
  const first = base + 'camera_first.jpg';
  const onDeletePhoto = jest.fn();
  const onMovePhoto = jest.fn();

  function Harness() {
    const [mode, setMode] = React.useState<
      'browse' | 'manage' | 'add' | 'delete'
    >('browse');
    const [photos, setPhotos] = React.useState<string[]>([first, photo]);

    const handleMove = async (
      index: number,
      direction: 'left' | 'right' | 'cover',
    ) => {
      onMovePhoto(index, direction);
      if (direction === 'cover') {
        setPhotos(prev => [prev[index], ...prev.filter((_, i) => i !== index)]);
      }
    };

    const handleDelete = async (uri: string) => {
      onDeletePhoto(uri);
      setPhotos(prev => prev.filter(item => item !== uri));
    };

    return (
      <SpotPhotoManager
        mode={mode}
        setMode={setMode}
        spotId={spot.id}
        spotTitle={spot.name}
        placeholderColor="#fff"
        photos={photos}
        isStamped
        latestStamp={stamp}
        onAddPhoto={jest.fn()}
        onDeletePhoto={handleDelete}
        onMovePhoto={handleMove}
      />
    );
  }

  let ui!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    ui = ReactTestRenderer.create(<Harness />);
  });

  const action = (label: string) =>
    ui.root.findAll(
      node =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.onPress === 'function' &&
        node.findAll(child => child.props.children === label).length > 0,
    )[0];
  const button = (label: string) =>
    ui.root.findAllByType(GameButton).find(b => b.props.label === label);
  const card = (i: number) =>
    ui.root.findByProps({ testID: `atlas-photo-card-${i}` });

  act(() => action('管理')!.props.onPress());
  expect(card(0).props.accessibilityState).toEqual({ selected: true });
  expect(card(1).props.accessibilityState).toEqual({ selected: false });
  expect(action('左移')).toBeUndefined();
  expect(action('设为封面')).toBeUndefined();
  expect(action('右移')).toBeDefined();

  act(() => card(1).props.onPress());
  expect(card(1).props.accessibilityState).toEqual({ selected: true });
  expect(action('左移')).toBeDefined();
  expect(action('设为封面')).toBeDefined();
  expect(action('右移')).toBeUndefined();

  await act(async () => {
    await action('设为封面')!.props.onPress();
  });
  expect(onMovePhoto).toHaveBeenCalledWith(1, 'cover');
  expect(card(0).props.accessibilityState).toEqual({ selected: true });
  expect(action('设为封面')).toBeUndefined();
  expect(action('右移')).toBeDefined();

  act(() => action('移除')!.props.onPress());
  expect(JSON.stringify(ui.toJSON())).toContain(
    '下一张照片将成为封面，原照片仍会保留。',
  );
  await act(async () => {
    await button('确认移除')!.props.onPress();
  });
  expect(onDeletePhoto).toHaveBeenCalledTimes(1);
  expect(onDeletePhoto).toHaveBeenCalledWith(photo);

  act(() => action('移除')!.props.onPress());
  const lastDialog = JSON.stringify(ui.toJSON());
  expect(lastDialog).toContain('移除最后一张照片？');
  expect(lastDialog).toContain('移除后将取消此处打卡，原照片和手记仍会保留。');

  act(() => button('取消')!.props.onPress());
  expect(
    ui.root.findAllByProps({ testID: 'atlas-photo-delete-confirm' }),
  ).toHaveLength(0);
  expect(onDeletePhoto).toHaveBeenCalledTimes(1);

  act(() => action('移除')!.props.onPress());
  await act(async () => {
    await button('确认移除')!.props.onPress();
  });
  expect(onDeletePhoto).toHaveBeenCalledTimes(2);
  expect(onDeletePhoto).toHaveBeenLastCalledWith(first);
  expect(
    ui.root.findByProps({ testID: 'atlas-modal-placeholder' }),
  ).toBeDefined();

  act(() => ui.unmount());
});

test('ST-04c：选图取消不误点亮且可返回，坏图在封面与预览优雅降级并可换图', async () => {
  const broken = base + 'missing.jpg';
  const onAddPhoto = jest.fn().mockResolvedValue({
    status: 'cancelled',
    reason: 'user_cancelled',
  });

  function Harness() {
    const [mode, setMode] = React.useState<'browse' | 'manage' | 'add' | 'delete'>('add');
    return (
      <>
        <SpotCoverThumbnail
          coverUri={broken}
          photoCount={1}
          placeholderColor="#ddd"
          spotTitle={spot.name}
          testID="broken-cover"
        />
        <SpotPhotoManager
          mode={mode}
          setMode={setMode}
          spotId={spot.id}
          spotTitle={spot.name}
          placeholderColor="#ddd"
          photos={[broken]}
          isStamped
          latestStamp={{ ...stamp, photoUri: broken }}
          onAddPhoto={onAddPhoto}
          onDeletePhoto={jest.fn()}
          onMovePhoto={jest.fn()}
        />
      </>
    );
  }

  let ui!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    ui = ReactTestRenderer.create(<Harness />);
  });
  const button = (label: string) =>
    ui.root.findAllByType(GameButton).find(b => b.props.label === label);
  const action = (label: string) =>
    ui.root.findAll(
      node =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.onPress === 'function' &&
        node.findAll(child => child.props.children === label).length > 0,
    )[0];

  // 取消选图留在 add 模式，不误触发点亮，点取消可返回 browse
  await act(async () => {
    await button('从相册选择')!.props.onPress();
  });
  expect(onAddPhoto).toHaveBeenCalledWith('album');
  expect(button('从相册选择')).toBeDefined();
  act(() => action('取消')!.props.onPress());
  expect(button('从相册选择')).toBeUndefined();

  // 封面图读取失败回退提示
  const coverImg = ui.root.find(
    n => String(n.type) === 'Image' && n.props.accessibilityLabel === `${spot.name}封面图`,
  );
  act(() => coverImg.props.onError());
  expect(JSON.stringify(ui.toJSON())).toContain('照片读取失败');

  // 缩略图与大图预览读取失败回退提示并隐藏纪念照入口
  const stripImg = ui.root.find(
    n => String(n.type) === 'Image' && n.props.source?.uri === broken,
  );
  act(() => stripImg.props.onError());
  expect(JSON.stringify(ui.toJSON())).toContain('图片无法加载');
  act(() => ui.root.findByProps({ testID: 'atlas-photo-card-0' }).props.onPress());
  expect(JSON.stringify(ui.toJSON())).toContain(
    '图片暂无法加载，可在相册中移除后重新添加',
  );
  expect(button('制作纪念照')).toBeUndefined();

  act(() => ui.unmount());
});

import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { GameButton } from '../src/components/GamePrimitives';
import { SpotPhotoManager } from '../src/components/SpotPhotoGallery';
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

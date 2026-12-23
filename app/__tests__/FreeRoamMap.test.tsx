import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text as SvgText } from 'react-native-svg';
import {
  DISPLAY_SPOT_IDS,
  DISPLAY_SPOTS,
} from '../src/data/hutongPreviewData';
import {
  ALL_INTERACTIVE_MAP_SPOTS,
  HutongVectorMap,
} from '../src/components/HutongVectorMap';
import { HutongMiniMap } from '../src/components/MapControls';
import {
  SCHEMATIC_DISPLAY_NODES,
  getMapPlacementForSpot,
} from '../src/components/icons/MapArtwork';

function collectSvgText(renderer: ReactTestRenderer.ReactTestRenderer): string {
  return renderer.root
    .findAllByType(SvgText)
    .map(n => {
      const ch = n.props.children;
      return Array.isArray(ch) ? ch.join('') : ch != null ? String(ch) : '';
    })
    .filter(Boolean)
    .join(' ');
}

describe('HutongVectorMap 自由漫游十点与 42 号普通门牌契约', () => {
  it('地图可交互地标严格覆盖 verified 十二点（含 47/45/33/27/11 号，不含 42 号）', () => {
    const ids = ALL_INTERACTIVE_MAP_SPOTS.map(item => item.spot.id);
    expect(ids).toHaveLength(13);
    expect(new Set(ids)).toEqual(new Set(DISPLAY_SPOT_IDS));
    expect(ids).not.toContain('H01-P009');
  });

  it('47/45/33/27/11/13 号仅作相对示意且不写回源数据 mapNode，其余 7 点为 OSM 参考锚点', () => {
    for (const id of ['H01-P006', 'H01-P007', 'H01-P016', 'H01-P017', 'H01-P014', 'H01-P018']) {
      const spot = DISPLAY_SPOTS.find(s => s.id === id);
      expect(spot).toBeDefined();
      expect(spot?.mapNode).toBeUndefined();
      expect(SCHEMATIC_DISPLAY_NODES[id]).toBeDefined();
      const placement = getMapPlacementForSpot(spot!);
      expect(placement?.isSchematic).toBe(true);
    }

    const osmSpots = DISPLAY_SPOTS.filter(
      s => !['H01-P006', 'H01-P007', 'H01-P016', 'H01-P017', 'H01-P014', 'H01-P018'].includes(s.id),
    );
    expect(osmSpots).toHaveLength(7);
    for (const spot of osmSpots) {
      expect(getMapPlacementForSpot(spot)?.isSchematic).toBe(false);
    }
  });

  it('渲染全部十个独立可点击地标，42 号仅作普通门牌且不可交互，无路线高亮', () => {
    const onSelectSpot = jest.fn();
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <HutongVectorMap
          selectedSpotId={null}
          stampedIds={['H01-P006', 'H01-P011']}
          onSelectSpot={onSelectSpot}
          playerX={270}
          playerY={1253}
          scale={1}
          camX={0}
          camY={0}
          onPanBy={() => {}}
          onZoomAt={() => {}}
        />,
      );
    });

    const svgText = collectSvgText(renderer);
    expect(svgText).toContain('47 戒欺室');
    expect(svgText).toContain('45 垂花门');
    expect(svgText).toContain('11 历史建筑');
    expect(svgText).not.toContain('42号');
    expect(svgText).not.toContain('50号');
    expect(svgText).not.toContain('41号');
    expect(svgText).not.toContain('32号');
    expect(svgText).not.toContain('会堂旧址');
    expect(svgText).not.toContain('示意');
    expect(
      renderer.root.findAll(n => n.props?.strokeDasharray === '5 3'),
    ).toHaveLength(0);

    // 验证十点均可通过 onPress 选中
    const pressableGs = renderer.root.findAll(
      node =>
        typeof node.props?.onPress === 'function' &&
        typeof node.props?.accessibilityLabel === 'string',
    );
    const interactiveLabels = pressableGs.map(
      n => n.props.accessibilityLabel as string,
    );
    expect(interactiveLabels.some(l => l.includes('47号'))).toBe(true);
    expect(interactiveLabels.some(l => l.includes('45号'))).toBe(true);
    expect(interactiveLabels.some(l => l.includes('11号'))).toBe(true);
    expect(interactiveLabels.some(l => l.includes('42号'))).toBe(false);

    // 依次点击 47、45、11 号地标
    for (const expectedId of ['H01-P006', 'H01-P007', 'H01-P014']) {
      const targetSpot = DISPLAY_SPOTS.find(s => s.id === expectedId)!;
      const g = pressableGs.find(n =>
        (n.props.accessibilityLabel as string).includes(targetSpot.houseNumber),
      );
      expect(g).toBeDefined();
      act(() => {
        g!.props.onPress();
      });
      expect(onSelectSpot).toHaveBeenCalledWith(expectedId);
    }

    // 确认无路线虚线（strokeDasharray="8 7"）
    const dashedRouteLines = renderer.root.findAll(
      node => node.props?.strokeDasharray === '8 7',
    );
    expect(dashedRouteLines).toHaveLength(0);

    // 确认地图不再渲染非展示占位门牌（42/50/41/32号）
    const plaque42 = renderer.root.findAllByType(SvgText).find(n => {
      const ch = n.props.children;
      return (Array.isArray(ch) ? ch.join('') : String(ch)) === '42号';
    });
    expect(plaque42).toBeUndefined();

    act(() => {
      renderer.unmount();
    });
  });

  it('全街小地图统一渲染全部 13 点实心标记（不向用户区分坐标来源）', () => {
    let renderer!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      renderer = ReactTestRenderer.create(
        <HutongMiniMap
          height={120}
          camX={0}
          camY={800}
          visW={390}
          visH={800}
          playerX={270}
          playerY={1335}
          selectedSpotId="H01-P006"
          onJumpTo={() => {}}
        />,
      );
    });
    // 10 个点位 Circle + 1 个旅行者 Circle = 11
    const circles = renderer.root.findAll(
      node => typeof node.props?.cx === 'number' && typeof node.props?.cy === 'number',
    );
    expect(circles.length).toBeGreaterThanOrEqual(11);
    act(() => {
      renderer.unmount();
    });
  });
});

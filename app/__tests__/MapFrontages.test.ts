import {
  FRONTAGE_RANGES,
  HUTONG_SPOTS,
  MAP_WORLD,
  SOUTH_JUNCTIONS,
} from '../src/data/hutongPreviewData';

const plots = HUTONG_SPOTS.flatMap(spot => {
  const plot = spot.mapNode ?? FRONTAGE_RANGES.find(r => r.id === spot.id);
  return plot ? [{ ...plot, number: spot.houseNumber }] : [];
});

test('51号院中心与南侧丁字路口对齐', () => {
  const junction = SOUTH_JUNCTIONS.find(j => j.way === 59174597)!;
  expect(plots.find(p => p.number === '51号')!.y).toBe(junction.y);
});

test('临街边对齐，体素场景两侧门牌从西向东依次排列且不重叠', () => {
  for (const side of ['north', 'south'] as const) {
    const row = plots.filter(p => p.side === side).sort((a, b) => b.y - a.y);
    expect(row.map(p => parseInt(p.number, 10))).toEqual(
      side === 'north'
        ? [59, 55, 53, 51, 47, 45, 41]
        : [50, 42, 32, 24, 22, 20],
    );
    row.forEach((p, i) => {
      const curb =
        MAP_WORLD.laneX +
        ((side === 'north' ? -1 : 1) * MAP_WORLD.laneWidth) / 2;
      expect(Math.abs(p.x - curb) - p.width / 2).toBe(9);
      if (i)
        expect(row[i - 1].y - p.y).toBeGreaterThan(
          (row[i - 1].height + p.height) / 2 + 4,
        );
      if (side === 'south') {
        for (const j of SOUTH_JUNCTIONS) {
          expect(Math.abs(j.y - p.y)).toBeGreaterThan(
            (p.height + j.width) / 2 + 4,
          );
        }
      }
    });
  }
});

test('区间示意不作为坐标锚点', () => {
  expect(HUTONG_SPOTS.filter(p => p.mapNode)).toHaveLength(8);
  for (const range of FRONTAGE_RANGES) {
    expect(HUTONG_SPOTS.find(p => p.id === range.id)!.mapNode).toBeUndefined();
  }
});

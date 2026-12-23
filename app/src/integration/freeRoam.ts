import { DISPLAY_SPOT_IDS } from '../data/hutongPreviewData';
import type {
  FreeRoamState,
  HutongSpot,
  RoamDirection,
} from '../types/models';
import { isDisplaySpotId } from './mappers';

/** 沿街自由漫游步进指令（允许西↔东前后移动，到达两端停住不循环） */
export type FreeRoamStep = 'west' | 'backward' | 'east' | 'forward';

/** 西→东严格顺序的 verified 10 点 ID（含 47/45/11 号，不含 42 号） */
export const FREE_ROAM_WEST_TO_EAST_IDS: readonly string[] = [
  ...DISPLAY_SPOT_IDS,
];

const WEST_TO_EAST_INDEX = new Map<string, number>(
  DISPLAY_SPOT_IDS.map((id, idx) => [id, idx]),
);

/** 返回某 verified 点位在西→东顺序中的 0-based 下标；非展示点返回 -1 */
export function getWestToEastOrderIndex(spotId: string): number {
  return WEST_TO_EAST_INDEX.get(spotId) ?? -1;
}

/** 过滤为 verified 十点并严格按西→东排序 */
export function sortSpotsWestToEast(
  spots: readonly HutongSpot[],
): HutongSpot[] {
  return spots
    .filter(spot => isDisplaySpotId(spot.id))
    .slice()
    .sort((a, b) => {
      const ia = getWestToEastOrderIndex(a.id);
      const ib = getWestToEastOrderIndex(b.id);
      if (ia !== ib) {
        return ia - ib;
      }
      return a.id.localeCompare(b.id);
    });
}

/** 始终按西→东顺序返回 verified 十点（不允许换向倒排） */
export function orderSpotsForDirection(
  spots: readonly HutongSpot[],
  _direction: RoamDirection = 'west_to_east',
): HutongSpot[] {
  return sortSpotsWestToEast(spots);
}

function buildState(
  orderedIds: string[],
  currentSpotId: string | null,
): FreeRoamState {
  if (orderedIds.length === 0) {
    return {
      mode: 'free_street',
      direction: 'west_to_east',
      orderedSpotIds: [],
      currentSpotId: null,
      currentIndex: -1,
      canStepPrev: false,
      canStepNext: false,
    };
  }
  const resolvedId =
    currentSpotId && orderedIds.includes(currentSpotId)
      ? currentSpotId
      : orderedIds[0];
  const currentIndex = orderedIds.indexOf(resolvedId);
  return {
    mode: 'free_street',
    direction: 'west_to_east',
    orderedSpotIds: orderedIds,
    currentSpotId: resolvedId,
    currentIndex,
    canStepPrev: currentIndex > 0,
    canStepNext: currentIndex >= 0 && currentIndex < orderedIds.length - 1,
  };
}

/** 构建沿街自由前后漫游初始状态（按西→东排布，西口起点 59 号，不含旧路线/选线/成就） */
export function createFreeRoamState(
  spots: readonly HutongSpot[],
  options: {
    direction?: RoamDirection;
    initialSpotId?: string | null;
  } = {},
): FreeRoamState {
  const orderedIds = sortSpotsWestToEast(spots).map(s => s.id);
  const preferredId =
    options.initialSpotId &&
    isDisplaySpotId(options.initialSpotId) &&
    orderedIds.includes(options.initialSpotId)
      ? options.initialSpotId
      : orderedIds[0] ?? null;
  return buildState(orderedIds, preferredId);
}

/**
 * 保留西→东展示顺序（当前仅支持单向基准排布，运行期前后移动见 stepFreeRoamState）。
 */
export function setFreeRoamDirection(
  state: FreeRoamState,
  _direction: RoamDirection,
): FreeRoamState {
  return buildState(state.orderedSpotIds, state.currentSpotId);
}

/**
 * 自由选中 verified 点位（支持前后移动）：
 * - 忽略非展示点位
 */
export function selectFreeRoamSpot(
  state: FreeRoamState,
  spotId: string | null,
): FreeRoamState {
  if (!spotId || !isDisplaySpotId(spotId)) {
    return state;
  }
  const targetIndex = state.orderedSpotIds.indexOf(spotId);
  if (targetIndex < 0) {
    return state;
  }
  if (state.currentSpotId === spotId) {
    return state;
  }
  return buildState(state.orderedSpotIds, spotId);
}

/**
 * 沿街自由前后单步移动：
 * - 支持 'forward' / 'east' 向东，'backward' / 'west' 向西
 * - 到达两端（59号 / 11号）后停住，不越界、不循环
 */
export function stepFreeRoamState(
  state: FreeRoamState,
  step: FreeRoamStep | string,
): FreeRoamState {
  const { orderedSpotIds, currentIndex } = state;
  if (orderedSpotIds.length === 0 || currentIndex < 0) {
    return state;
  }
  let delta = 0;
  if (step === 'forward' || step === 'east') {
    delta = 1;
  } else if (step === 'backward' || step === 'west') {
    delta = -1;
  } else {
    return state;
  }
  const nextIndex = Math.max(
    0,
    Math.min(orderedSpotIds.length - 1, currentIndex + delta),
  );
  if (nextIndex === currentIndex) {
    return state;
  }
  return buildState(orderedSpotIds, orderedSpotIds[nextIndex]);
}

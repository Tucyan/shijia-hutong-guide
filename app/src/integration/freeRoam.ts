import { DISPLAY_SPOT_IDS } from '../data/hutongPreviewData';
import type {
  FreeRoamState,
  HutongSpot,
  RoamDirection,
} from '../types/models';
import { isDisplaySpotId } from './mappers';

export type FreeRoamStep = 'east' | 'west' | 'forward' | 'backward';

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

/** 按指定东西方向返回 verified 十点 */
export function orderSpotsForDirection(
  spots: readonly HutongSpot[],
  direction: RoamDirection,
): HutongSpot[] {
  const westToEast = sortSpotsWestToEast(spots);
  return direction === 'east_to_west'
    ? [...westToEast].reverse()
    : westToEast;
}

function buildState(
  direction: RoamDirection,
  orderedIds: string[],
  currentSpotId: string | null,
): FreeRoamState {
  if (orderedIds.length === 0) {
    return {
      mode: 'free_street',
      direction,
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
    direction,
    orderedSpotIds: orderedIds,
    currentSpotId: resolvedId,
    currentIndex,
    canStepPrev: currentIndex > 0,
    canStepNext: currentIndex >= 0 && currentIndex < orderedIds.length - 1,
  };
}

/** 构建东西双向自由漫游初始状态（默认西→东全十点，不含旧路线/选线/成就） */
export function createFreeRoamState(
  spots: readonly HutongSpot[],
  options: {
    direction?: RoamDirection;
    initialSpotId?: string | null;
  } = {},
): FreeRoamState {
  const direction: RoamDirection = options.direction ?? 'west_to_east';
  const orderedIds = orderSpotsForDirection(spots, direction).map(s => s.id);
  const preferredId =
    options.initialSpotId && isDisplaySpotId(options.initialSpotId)
      ? options.initialSpotId
      : orderedIds[0] ?? null;
  return buildState(direction, orderedIds, preferredId);
}

/** 切换行进方向（保留当前停留的院落锚点，不跳回起点） */
export function setFreeRoamDirection(
  state: FreeRoamState,
  direction: RoamDirection,
): FreeRoamState {
  if (state.direction === direction) {
    return state;
  }
  const reversed = [...state.orderedSpotIds].reverse();
  return buildState(direction, reversed, state.currentSpotId);
}

/** 跳转选中任意 verified 点位（忽略非展示点位） */
export function selectFreeRoamSpot(
  state: FreeRoamState,
  spotId: string | null,
): FreeRoamState {
  if (!spotId || !isDisplaySpotId(spotId)) {
    return state;
  }
  if (!state.orderedSpotIds.includes(spotId)) {
    return state;
  }
  if (state.currentSpotId === spotId) {
    return state;
  }
  return buildState(state.direction, state.orderedSpotIds, spotId);
}

/**
 * 双向沿街单步移动：
 * - 'forward' / 'backward'：沿当前 direction（西→东 或 东→西）前进/后退
 * - 'east' / 'west'：按物理方位始终向东（index 增大）或向西（index 减小）
 * 到东西口边界自动停住（不悄悄回环）
 */
export function stepFreeRoamState(
  state: FreeRoamState,
  step: FreeRoamStep,
): FreeRoamState {
  const { orderedSpotIds, currentIndex, direction } = state;
  if (orderedSpotIds.length === 0 || currentIndex < 0) {
    return state;
  }
  let delta = 0;
  if (step === 'forward') {
    delta = 1;
  } else if (step === 'backward') {
    delta = -1;
  } else if (step === 'east') {
    delta = direction === 'west_to_east' ? 1 : -1;
  } else if (step === 'west') {
    delta = direction === 'west_to_east' ? -1 : 1;
  }
  const nextIndex = Math.max(
    0,
    Math.min(orderedSpotIds.length - 1, currentIndex + delta),
  );
  if (nextIndex === currentIndex) {
    return state;
  }
  return buildState(direction, orderedSpotIds, orderedSpotIds[nextIndex]);
}

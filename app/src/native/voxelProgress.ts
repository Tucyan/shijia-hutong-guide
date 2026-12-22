/**
 * 体素世界纵向里程（0 = 西口，1 = 东口）纯函数工具与桥接协议定义
 * - 与离线体素 HTML 街道中心线 [0, 746] m 严格一一对应，非最近点吸附
 * - 严格单向（西 → 东）单调不倒退
 */
export const VOXEL_STREET_LENGTH_M = 746;

export type VoxelHostCommand =
  | { type: 'setProgress'; progress: number; resetMin?: boolean }
  | { type: 'flushProgress' }
  | { type: 'resetCamera' };

export type VoxelBridgeMessage =
  | { type: 'ready'; progress?: number }
  | { type: 'progress'; progress: number }
  | { type: 'selectPoi'; poiId: string }
  | { type: 'fallback2D'; reason?: string };

export function clampVoxelProgress(value?: number | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 0;
  }
  if (value <= 0) {
    return 0;
  }
  if (value >= 1) {
    return 1;
  }
  return value;
}

export function progressToWorldMeters(progress?: number | null): number {
  return clampVoxelProgress(progress) * VOXEL_STREET_LENGTH_M;
}

export function worldMetersToProgress(meters?: number | null): number {
  if (typeof meters !== 'number' || !Number.isFinite(meters)) {
    return 0;
  }
  return clampVoxelProgress(meters / VOXEL_STREET_LENGTH_M);
}

export function buildVoxelSourceUri(
  baseUri: string,
  startProgress?: number | null,
): string {
  const p = clampVoxelProgress(startProgress);
  const hash = `embedded=1&progress=${p.toFixed(4)}`;
  const cleanBase = baseUri.split('#')[0];
  return `${cleanBase}#${hash}`;
}

export function parseVoxelBridgeMessage(raw: unknown): VoxelBridgeMessage | null {
  try {
    const parsed = (
      typeof raw === 'string' ? JSON.parse(raw) : raw
    ) as Record<string, unknown> | null;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const type = parsed.type;
    if (type === 'ready') {
      const hasProgress =
        typeof parsed.progress === 'number' && Number.isFinite(parsed.progress);
      return hasProgress
        ? { type: 'ready', progress: clampVoxelProgress(parsed.progress as number) }
        : { type: 'ready' };
    }
    if (
      type === 'progress' &&
      typeof parsed.progress === 'number' &&
      Number.isFinite(parsed.progress)
    ) {
      return {
        type: 'progress',
        progress: clampVoxelProgress(parsed.progress),
      };
    }
    if (type === 'selectPoi' && typeof parsed.poiId === 'string') {
      return { type: 'selectPoi', poiId: parsed.poiId };
    }
    if (type === 'fallback2D') {
      return {
        type: 'fallback2D',
        reason: typeof parsed.reason === 'string' ? parsed.reason : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

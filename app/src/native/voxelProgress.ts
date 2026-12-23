/**
 * 体素世界纵向里程（0 = 西口，1 = 东口）纯函数工具与桥接协议定义
 * - 与离线体素 HTML 街道中心线 [0, 746] m 严格一一对应，非最近点吸附
 * - 支持西↔东沿街自由前后移动（0 ~ 1 钳制，两端停住不越界、不循环；ADR-009）
 * - 扩展虚拟拍照（capturePhoto / captureResult）与附近建筑（nearby）安全校验
 */
export const VOXEL_STREET_LENGTH_M = 746;
export const MAX_VOXEL_BRIDGE_MESSAGE_CHARS = 1_600_000;
export const MAX_VOXEL_DATA_URL_CHARS = 1_500_000;
export const MAX_VOXEL_COMMAND_CHARS = 16_384;

const SAFE_IMAGE_DATA_URL_RE =
  /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/;

export type VoxelHostCommand =
  | { type: 'setProgress'; progress: number; resetMin?: boolean }
  | { type: 'flushProgress' }
  | { type: 'resetCamera' }
  | { type: 'capturePhoto'; requestId: number };

export type VoxelBridgeMessage =
  | { type: 'ready'; progress?: number }
  | { type: 'progress'; progress: number }
  | { type: 'heading'; headingDeg: number }
  | { type: 'selectPoi'; poiId: string }
  | { type: 'nearby'; poiId: string | null }
  | {
      type: 'captureResult';
      requestId: number;
      ok: boolean;
      dataUrl: string;
      poiId: string | null;
      reason?: string;
    }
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

export function isValidVoxelDataUrl(
  dataUrl: unknown,
  maxChars = MAX_VOXEL_DATA_URL_CHARS,
): dataUrl is string {
  if (typeof dataUrl !== 'string' || !dataUrl || dataUrl.length > maxChars) {
    return false;
  }
  const match = SAFE_IMAGE_DATA_URL_RE.exec(dataUrl);
  if (!match) {
    return false;
  }
  return match[2].replace(/\s+/g, '').length > 0;
}

export function isAllowedVoxelOriginUrl(url: unknown): boolean {
  if (typeof url !== 'string' || !url) {
    return false;
  }
  return url.startsWith('file:///android_asset/') || url === 'about:blank';
}

export function parseVoxelBridgeMessage(raw: unknown): VoxelBridgeMessage | null {
  try {
    if (typeof raw === 'string') {
      if (!raw || raw.length > MAX_VOXEL_BRIDGE_MESSAGE_CHARS) {
        return null;
      }
    } else if (raw && typeof raw === 'object') {
      const checkSize = JSON.stringify(raw);
      if (!checkSize || checkSize.length > MAX_VOXEL_BRIDGE_MESSAGE_CHARS) {
        return null;
      }
    } else {
      return null;
    }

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
    if (
      type === 'heading' &&
      typeof parsed.headingDeg === 'number' &&
      Number.isFinite(parsed.headingDeg)
    ) {
      const norm = ((((parsed.headingDeg + 180) % 360) + 360) % 360) - 180;
      return {
        type: 'heading',
        headingDeg: norm,
      };
    }
    if (type === 'selectPoi' && typeof parsed.poiId === 'string') {
      return { type: 'selectPoi', poiId: parsed.poiId };
    }
    if (type === 'nearby') {
      if (parsed.poiId === null) {
        return { type: 'nearby', poiId: null };
      }
      if (typeof parsed.poiId === 'string') {
        return { type: 'nearby', poiId: parsed.poiId };
      }
      return null;
    }
    if (type === 'captureResult') {
      if (
        typeof parsed.requestId !== 'number' ||
        !Number.isFinite(parsed.requestId)
      ) {
        return null;
      }
      const ok = Boolean(parsed.ok);
      const rawDataUrl = typeof parsed.dataUrl === 'string' ? parsed.dataUrl : '';
      const validUrl = ok && isValidVoxelDataUrl(rawDataUrl) ? rawDataUrl : '';
      const effectiveOk = ok && validUrl.length > 0;
      const poiId =
        effectiveOk && typeof parsed.poiId === 'string' ? parsed.poiId : null;
      const reason =
        typeof parsed.reason === 'string'
          ? parsed.reason.slice(0, 64)
          : ok && !validUrl
            ? 'invalid-image-payload'
            : undefined;
      return {
        type: 'captureResult',
        requestId: parsed.requestId,
        ok: effectiveOk,
        dataUrl: validUrl,
        poiId,
        reason,
      };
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

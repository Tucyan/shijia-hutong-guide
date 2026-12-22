export interface VoxelPhotoConfig {
  readonly nearbyRadiusM: number;
  readonly nearbyHysteresisM: number;
  readonly maxCaptureDistanceM: number;
  readonly minCoverageRatio: number;
  readonly minCenterHits: number;
  readonly minVisibleShare: number;
  readonly facingAwayDotThreshold: number;
  readonly gridCols: number;
  readonly gridRows: number;
  readonly ndcMarginX: number;
  readonly ndcMarginY: number;
  readonly centerLimit: number;
  readonly maxImageEdgePx: number;
  readonly fallbackImageEdgePx: number;
  readonly jpegQuality: number;
  readonly fallbackJpegQuality: number;
  readonly maxDataUrlChars: number;
  readonly maxBridgeMessageChars: number;
  readonly maxCommandChars: number;
}

export interface VoxelNearbyResult {
  poiId: string | null;
  instanceId: string | null;
  distance: number | null;
}

export interface VoxelSampleRay {
  inCenter: boolean;
  nearestInstanceName: string | null;
  nearestDistance: number;
  targetHits?: Array<{ instanceName: string; distance: number }>;
}

export interface VoxelPhotoEvalResult {
  poiId: string | null;
  instanceId: string | null;
  reason?: string;
  stats: {
    totalRays: number;
    bestCoverage: number;
    bestCenterHits: number;
    bestVisibleShare: number;
    bestDistance: number | null;
    candidates: Array<{
      poiId: string;
      instanceId: string;
      visibleCount: number;
      inRangeCount: number;
      centerHitCount: number;
      occludedCount: number;
      coverageRatio: number;
      inRangeRatio: number;
      visibleShare: number;
      minDistance: number | null;
      passed: boolean;
      failReason: string | null;
    }>;
  };
}

export interface VoxelDataUrlValidation {
  ok: boolean;
  mime?: string;
  approxBytes?: number;
  reason?: string;
}

export const VERIFIED_MODEL_POI_MAP: Readonly<Record<string, string>>;
export const VERIFIED_POI_TO_INSTANCE: Readonly<Record<string, string>>;
export const PHOTO_CONFIG: VoxelPhotoConfig;

export function isVerifiedModelPoiId(poiId: unknown): poiId is string;
export function resolveInstancePoiId(instanceName: unknown): string | null;
export function detectNearbyPoi(
  playerPos: { x: number; y?: number; z: number } | null | undefined,
  frontages: Record<string, readonly [number, number, number] | number[]> | null | undefined,
  prevPoiId?: string | null,
  overrides?: Partial<VoxelPhotoConfig>,
): VoxelNearbyResult;
export function buildSampleGrid(
  overrides?: Partial<VoxelPhotoConfig>,
): Array<{ nx: number; ny: number; inCenter: boolean }>;
export function evaluatePhotoFrame(
  samples: VoxelSampleRay[],
  meta: {
    mode?: string;
    cameraPos?: { x: number; y?: number; z: number };
    cameraForward?: { x: number; y?: number; z: number };
    frontages?: Record<string, readonly [number, number, number] | number[]> | null;
  },
  overrides?: Partial<VoxelPhotoConfig>,
): VoxelPhotoEvalResult;
export function validatePhotoDataUrl(
  dataUrl: unknown,
  maxChars?: number,
): VoxelDataUrlValidation;
export function isValidBridgeMessageSize(raw: unknown, maxChars?: number): boolean;
export function isAllowedBridgeSource(
  originOrUrl: unknown,
  allowList?: string[],
): boolean;
export function captureCanvasDataUrl(
  sourceCanvas: { width: number; height: number; toDataURL(type: string, quality: number): string } | null,
  doc?: { createElement(tag: string): unknown } | null,
  overrides?: Partial<VoxelPhotoConfig>,
): {
  ok: boolean;
  dataUrl?: string;
  width?: number;
  height?: number;
  mime?: string;
  approxBytes?: number;
  reason?: string;
};

export type ScreenOrientationMode = 'portrait' | 'landscape' | 'auto';

export const LANDSCAPE_PROMPT_SUPPRESSED_KEY =
  'voxel_landscape_prompt_suppressed_v1';

const memPrefs = new Map<string, boolean>();

function getStorage(): {
  getItem: (key: string) => string | null;
  setItem: (key: string, val: string) => void;
} | null {
  try {
    const ls = (globalThis as { localStorage?: unknown }).localStorage as
      | {
          getItem?: (k: string) => string | null;
          setItem?: (k: string, v: string) => void;
        }
      | undefined;
    if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') {
      return ls as {
        getItem: (key: string) => string | null;
        setItem: (key: string, val: string) => void;
      };
    }
  } catch {
    // 忽略无 localStorage 环境
  }
  return null;
}

export function isOrientationNativeAvailable(): boolean {
  return false;
}

export async function setScreenOrientation(
  mode: ScreenOrientationMode,
): Promise<boolean> {
  try {
    const scr = (globalThis as {
      screen?: { orientation?: { lock?: (o: string) => Promise<void>; unlock?: () => void } };
    }).screen;
    if (mode === 'auto') {
      scr?.orientation?.unlock?.();
      return true;
    }
    if (scr?.orientation?.lock) {
      await scr.orientation.lock(
        mode === 'landscape' ? 'landscape' : 'portrait',
      );
      return true;
    }
  } catch {
    // 桌面/非全屏浏览器会拒绝方向锁定，静默降级
  }
  return false;
}

export async function getLandscapePromptSuppressed(): Promise<boolean> {
  const ls = getStorage();
  if (ls) {
    try {
      return ls.getItem(LANDSCAPE_PROMPT_SUPPRESSED_KEY) === '1';
    } catch {
      return memPrefs.get(LANDSCAPE_PROMPT_SUPPRESSED_KEY) ?? false;
    }
  }
  return memPrefs.get(LANDSCAPE_PROMPT_SUPPRESSED_KEY) ?? false;
}

export async function setLandscapePromptSuppressed(
  suppressed: boolean,
): Promise<void> {
  memPrefs.set(LANDSCAPE_PROMPT_SUPPRESSED_KEY, suppressed);
  const ls = getStorage();
  if (ls) {
    try {
      ls.setItem(LANDSCAPE_PROMPT_SUPPRESSED_KEY, suppressed ? '1' : '0');
    } catch {
      // 忽略写入异常
    }
  }
}

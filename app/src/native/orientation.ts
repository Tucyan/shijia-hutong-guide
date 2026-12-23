import { NativeModules } from 'react-native';

export type ScreenOrientationMode = 'portrait' | 'landscape' | 'auto';

export const LANDSCAPE_PROMPT_SUPPRESSED_KEY =
  'voxel_landscape_prompt_suppressed_v1';

interface ShijiaOrientationNative {
  setOrientation: (mode: ScreenOrientationMode) => Promise<boolean>;
  getBoolPref: (key: string, defaultValue: boolean) => Promise<boolean>;
  setBoolPref: (key: string, value: boolean) => Promise<boolean>;
}

const nativeOrientation = NativeModules.ShijiaOrientation as
  | ShijiaOrientationNative
  | undefined;

export function isOrientationNativeAvailable(): boolean {
  return Boolean(nativeOrientation?.setOrientation);
}

export async function setScreenOrientation(
  mode: ScreenOrientationMode,
): Promise<boolean> {
  if (!nativeOrientation?.setOrientation) {
    return false;
  }
  try {
    return await nativeOrientation.setOrientation(mode);
  } catch {
    return false;
  }
}

export async function getLandscapePromptSuppressed(): Promise<boolean> {
  if (!nativeOrientation?.getBoolPref) {
    return false;
  }
  try {
    return Boolean(
      await nativeOrientation.getBoolPref(
        LANDSCAPE_PROMPT_SUPPRESSED_KEY,
        false,
      ),
    );
  } catch {
    return false;
  }
}

export async function setLandscapePromptSuppressed(
  suppressed: boolean,
): Promise<void> {
  if (!nativeOrientation?.setBoolPref) {
    return;
  }
  try {
    await nativeOrientation.setBoolPref(
      LANDSCAPE_PROMPT_SUPPRESSED_KEY,
      suppressed,
    );
  } catch {
    // 忽略轻量偏好写入失败，不影响正常漫游
  }
}

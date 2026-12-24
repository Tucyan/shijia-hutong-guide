import type { AudioPlayResult, AudioStateEvent } from './audio';

export const AUDIO_EVENT_NAME = 'shijiaAudioState';

export function isAudioNativeAvailable(): boolean {
  return false;
}

export async function playNarrationAsset(
  _assetPath: string,
  _poiId: string,
): Promise<AudioPlayResult | null> {
  return null;
}

export async function stopNarration(): Promise<void> {
  // Web 预览端不启用原生离线音频
}

export function subscribeAudioState(
  _listener: (event: AudioStateEvent) => void,
): { remove: () => void } | null {
  return null;
}

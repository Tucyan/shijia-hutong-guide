import {
  NativeEventEmitter,
  NativeModules,
  type EmitterSubscription,
} from 'react-native';

export type AudioPlaybackStatus =
  | 'playing'
  | 'stopped'
  | 'completed'
  | 'error';

export interface AudioStateEvent {
  status: AudioPlaybackStatus;
  poiId: string | null;
  assetPath: string | null;
  durationMs: number;
  reason?: string;
}

export interface AudioPlayResult {
  playing: boolean;
  poiId: string;
  assetPath: string;
  durationMs: number;
}

interface ShijiaAudioNative {
  playAsset: (assetPath: string, poiId: string) => Promise<AudioPlayResult>;
  stop: () => Promise<boolean>;
  getStatus: () => Promise<{
    isPlaying: boolean;
    poiId: string | null;
    assetPath: string | null;
    positionMs: number;
    durationMs: number;
  }>;
  addListener: (eventName: string) => void;
  removeListeners: (count: number) => void;
}

const nativeAudio = NativeModules.ShijiaAudio as ShijiaAudioNative | undefined;

export const AUDIO_EVENT_NAME = 'shijiaAudioState';

export function isAudioNativeAvailable(): boolean {
  return Boolean(nativeAudio?.playAsset && nativeAudio?.stop);
}

export async function playNarrationAsset(
  assetPath: string,
  poiId: string,
): Promise<AudioPlayResult | null> {
  if (!nativeAudio?.playAsset) {
    return null;
  }
  return nativeAudio.playAsset(assetPath, poiId);
}

export async function stopNarration(): Promise<void> {
  if (!nativeAudio?.stop) {
    return;
  }
  try {
    await nativeAudio.stop();
  } catch {
    // 忽略停止异常，避免影响页面退出
  }
}

export function subscribeAudioState(
  listener: (event: AudioStateEvent) => void,
): EmitterSubscription | null {
  if (!nativeAudio) {
    return null;
  }
  const emitter = new NativeEventEmitter(nativeAudio);
  return emitter.addListener(AUDIO_EVENT_NAME, listener);
}

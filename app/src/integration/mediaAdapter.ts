import type { View } from 'react-native';
import {
  capturePhoto,
  copyText,
  deleteLocalImage,
  exportCard,
  isMediaNativeAvailable,
  pickFromAlbum,
  saveImageToLocalSandbox,
  type LocalMediaAsset,
} from '../native/media';

export type MediaErrorKind = 'permission_denied' | 'unavailable' | 'unknown';

export class MediaAdapterError extends Error {
  readonly kind: MediaErrorKind;

  constructor(message: string, kind: MediaErrorKind = 'unknown') {
    super(message);
    this.name = 'MediaAdapterError';
    this.kind = kind;
  }
}

/**
 * 统一媒体能力适配接口（解耦原生 ShijiaMedia / Web 回退 / 自动化测试注入）
 * 实际对齐 app/src/native/media.ts（及 media.web.ts）的真实签名：
 * - capturePhoto(): Promise<LocalMediaAsset | null>
 * - pickFromAlbum(): Promise<LocalMediaAsset | null>
 * - saveImageToLocalSandbox(sourceUri, prefix?): Promise<LocalMediaAsset>
 * - deleteLocalImage(uri): Promise<boolean>
 * - copyText(text): Promise<boolean>
 * - exportCard(view, action): Promise<void>
 */
export interface MediaAdapter {
  readonly nativeAvailable: boolean;
  capturePhoto(): Promise<LocalMediaAsset | null>;
  pickFromAlbum(): Promise<LocalMediaAsset | null>;
  saveToSandbox(sourceUri: string, prefix?: string): Promise<LocalMediaAsset>;
  deleteFromSandbox(uri: string): Promise<boolean>;
  copyText(text: string): Promise<boolean>;
  exportCard(view: View | null, action: 'share' | 'save'): Promise<void>;
}

function classifyMediaError(err: unknown, fallbackMessage: string): MediaAdapterError {
  if (err instanceof MediaAdapterError) {
    return err;
  }
  const msg =
    err instanceof Error && err.message.trim()
      ? err.message.trim()
      : fallbackMessage;
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';

  if (
    /PERMISSION|DENIED|权限/.test(code) ||
    /permission|denied|权限被拒绝|未获得/.test(msg)
  ) {
    return new MediaAdapterError(msg, 'permission_denied');
  }
  if (
    /UNAVAILABLE|NO_ACTIVITY|不支持/.test(code) ||
    /没有可用|不支持|暂不支持|NO_ACTIVITY/.test(msg)
  ) {
    return new MediaAdapterError(msg, 'unavailable');
  }
  return new MediaAdapterError(msg, 'unknown');
}

/**
 * 默认媒体适配器：直接委托 ../native/media（Android 走 ShijiaMedia，Web 走 media.web.ts）
 * - 绝不伪造照片 URI
 * - 用户取消返回 null
 * - 权限拒绝 / 无相机 / Web 不支持均抛出带说明的 MediaAdapterError
 */
export function createDefaultMediaAdapter(): MediaAdapter {
  return {
    get nativeAvailable(): boolean {
      return isMediaNativeAvailable();
    },
    async capturePhoto(): Promise<LocalMediaAsset | null> {
      try {
        return await capturePhoto();
      } catch (err) {
        throw classifyMediaError(err, '拍照失败，请改用相册选图或无图打卡');
      }
    },
    async pickFromAlbum(): Promise<LocalMediaAsset | null> {
      try {
        return await pickFromAlbum();
      } catch (err) {
        throw classifyMediaError(err, '相册选图失败，请稍后重试或无图打卡');
      }
    },
    async saveToSandbox(
      sourceUri: string,
      prefix = 'photo',
    ): Promise<LocalMediaAsset> {
      try {
        return await saveImageToLocalSandbox(sourceUri, prefix);
      } catch (err) {
        throw classifyMediaError(err, '保存图片至本地目录失败');
      }
    },
    async deleteFromSandbox(uri: string): Promise<boolean> {
      try {
        return await deleteLocalImage(uri);
      } catch {
        return false;
      }
    },
    async copyText(text: string): Promise<boolean> {
      try {
        return await copyText(text);
      } catch {
        return false;
      }
    },
    async exportCard(view: View | null, action: 'share' | 'save'): Promise<void> {
      try {
        await exportCard(view, action);
      } catch (err) {
        throw classifyMediaError(
          err,
          action === 'save' ? '保存图片到相册失败' : '分享图片失败',
        );
      }
    },
  };
}

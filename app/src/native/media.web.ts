import type { View } from 'react-native';

export interface LocalMediaAsset {
  uri: string;
  filePath?: string;
  mimeType: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
}

export function isMediaNativeAvailable(): boolean {
  return false;
}

export async function capturePhoto(): Promise<LocalMediaAsset | null> {
  throw new Error('Web 预览不支持真实相机拍照，请在 Android 端或模拟器测试');
}

interface MinimalInputEl {
  type: string;
  accept: string;
  files: ArrayLike<{ type?: string; size: number }> | null;
  onchange: (() => void) | null;
  oncancel: (() => void) | null;
  click(): void;
}

interface MinimalTextAreaEl {
  value: string;
  style: { position: string; opacity: string };
  select(): void;
}

interface MinimalDom {
  createElement(tag: string): unknown;
  body?: { appendChild(el: unknown): void; removeChild(el: unknown): void };
  execCommand?(cmd: string): boolean;
}

export async function pickFromAlbum(): Promise<LocalMediaAsset | null> {
  const doc = (globalThis as { document?: MinimalDom }).document;
  if (!doc || typeof doc.createElement !== 'function') {
    return null;
  }
  return new Promise<LocalMediaAsset | null>((resolve, reject) => {
    const input = doc.createElement('input') as MinimalInputEl;
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }
      const ReaderCtor = (
        globalThis as {
          FileReader?: new () => {
            result: string | ArrayBuffer | null;
            onload: (() => void) | null;
            onerror: (() => void) | null;
            readAsDataURL(blob: unknown): void;
          };
        }
      ).FileReader;
      if (!ReaderCtor) {
        reject(new Error('当前环境不支持读取图片'));
        return;
      }
      const reader = new ReaderCtor();
      reader.onload = () => {
        if (typeof reader.result !== 'string') {
          reject(new Error('读取浏览器图片失败'));
          return;
        }
        resolve({
          uri: reader.result,
          mimeType: file.type || 'image/jpeg',
          sizeBytes: file.size,
        });
      };
      reader.onerror = () => reject(new Error('读取浏览器图片失败'));
      reader.readAsDataURL(file);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function pickPhoto(
  source: 'camera' | 'album',
): Promise<string | null> {
  const asset = source === 'camera' ? await capturePhoto() : await pickFromAlbum();
  return asset?.uri ?? null;
}

export async function saveImageToLocalSandbox(
  sourceUri: string,
  _prefix = 'photo',
): Promise<LocalMediaAsset> {
  if (!sourceUri.trim()) {
    throw new Error('图片 URI 不能为空');
  }
  return {
    uri: sourceUri,
    mimeType: 'image/jpeg',
  };
}

export async function saveDataUrlToLocalSandbox(
  dataUrl: string,
  _prefix = 'voxel',
): Promise<LocalMediaAsset> {
  if (!dataUrl || typeof dataUrl !== 'string') {
    throw new Error('虚拟拍照图像数据为空');
  }
  if (dataUrl.length > 1_500_000) {
    throw new Error('虚拟拍照图像数据超出安全上限');
  }
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,/.exec(dataUrl);
  if (!match) {
    throw new Error('不支持的虚拟拍照图像格式');
  }
  const mimeType = `image/${match[1] === 'jpg' ? 'jpeg' : match[1]}`;
  return {
    uri: dataUrl,
    mimeType,
  };
}

export async function deleteLocalImage(_uri: string): Promise<boolean> {
  return false;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    const nav = (
      globalThis as {
        navigator?: { clipboard?: { writeText?(value: string): Promise<void> } };
      }
    ).navigator;
    if (nav?.clipboard?.writeText) {
      await nav.clipboard.writeText(text);
      return true;
    }
    const doc = (globalThis as { document?: MinimalDom }).document;
    if (!doc?.body || !doc.execCommand) {
      return false;
    }
    const area = doc.createElement('textarea') as MinimalTextAreaEl;
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    doc.body.appendChild(area);
    area.select();
    const ok = doc.execCommand('copy');
    doc.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export async function exportCard(
  view: View | null,
  action: 'share' | 'save',
): Promise<void> {
  if (!view) {
    throw new Error('待导出的卡片视图尚未挂载');
  }
  const label = action === 'save' ? '保存相册' : '系统分享';
  throw new Error(
    `Web 预览暂不支持导出 PNG 并${label}，请在 Android 端或模拟器中实测`,
  );
}

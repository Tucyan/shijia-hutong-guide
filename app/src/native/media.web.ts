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

interface MinimalCanvasEl {
  width: number;
  height: number;
  getContext(type: '2d'): {
    drawImage(img: unknown, x: number, y: number, w: number, h: number): void;
  } | null;
  toDataURL(mime: string, quality?: number): string;
}

interface MinimalImageEl {
  naturalWidth: number;
  naturalHeight: number;
  width: number;
  height: number;
  onload: (() => void) | null;
  onerror: (() => void) | null;
  src: string;
}

function readBlobAsDataUrl(blob: unknown): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const ReaderCtor = (
      globalThis as {
        FileReader?: new () => {
          result: string | ArrayBuffer | null;
          onload: (() => void) | null;
          onerror: (() => void) | null;
          readAsDataURL(value: unknown): void;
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
      resolve(reader.result);
    };
    reader.onerror = () => reject(new Error('读取浏览器图片失败'));
    reader.readAsDataURL(blob);
  });
}

/**
 * 浏览器端对超大图片做等比缩放压缩，避免持久化时占用过多存储空间。
 * 若运行环境不支持 Image/Canvas（如单测或受限容器）或压缩失败，安全回退原图 data URL。
 */
async function compressDataUrlIfPossible(
  dataUrl: string,
  mimeType: string,
  sizeBytes: number,
): Promise<{ uri: string; mimeType: string }> {
  const MAX_EDGE = 1280;
  const COMPRESS_THRESHOLD_BYTES = 350_000;
  const doc = (globalThis as { document?: MinimalDom }).document;
  const ImageCtor = (globalThis as { Image?: new () => MinimalImageEl }).Image;
  if (
    sizeBytes <= COMPRESS_THRESHOLD_BYTES ||
    !doc?.createElement ||
    !ImageCtor
  ) {
    return { uri: dataUrl, mimeType };
  }
  try {
    const img = await new Promise<MinimalImageEl>((resolve, reject) => {
      const el = new ImageCtor();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('image decode failed'));
      el.src = dataUrl;
    });
    const rawW = img.naturalWidth || img.width;
    const rawH = img.naturalHeight || img.height;
    if (!rawW || !rawH) {
      return { uri: dataUrl, mimeType };
    }
    const scale = Math.min(1, MAX_EDGE / Math.max(rawW, rawH));
    const targetW = Math.max(1, Math.round(rawW * scale));
    const targetH = Math.max(1, Math.round(rawH * scale));
    const canvas = doc.createElement('canvas') as MinimalCanvasEl | null;
    if (!canvas || typeof canvas.getContext !== 'function') {
      return { uri: dataUrl, mimeType };
    }
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { uri: dataUrl, mimeType };
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const outMime = mimeType === 'image/png' && sizeBytes < 800_000 ? 'image/png' : 'image/jpeg';
    const compressed = canvas.toDataURL(outMime, 0.82);
    if (
      typeof compressed === 'string' &&
      compressed.startsWith('data:image/') &&
      compressed.length < dataUrl.length
    ) {
      return { uri: compressed, mimeType: outMime };
    }
  } catch {
    // 回退原图 data URL
  }
  return { uri: dataUrl, mimeType };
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
      const rawMime = file.type || 'image/jpeg';
      readBlobAsDataUrl(file)
        .then(dataUrl => compressDataUrlIfPossible(dataUrl, rawMime, file.size))
        .then(result => {
          resolve({
            uri: result.uri,
            mimeType: result.mimeType,
            sizeBytes: file.size,
          });
        })
        .catch(err => reject(err));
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
  const trimmed = sourceUri.trim();
  if (!trimmed) {
    throw new Error('图片 URI 不能为空');
  }
  if (/^blob:/i.test(trimmed)) {
    const fetchFn = (
      globalThis as {
        fetch?: (url: string) => Promise<{
          ok: boolean;
          blob(): Promise<{ type?: string; size?: number }>;
        }>;
      }
    ).fetch;
    if (typeof fetchFn !== 'function') {
      throw new Error('无法将临时 blob 图片转为持久数据，请重新选择图片');
    }
    const resp = await fetchFn(trimmed);
    if (!resp.ok) {
      throw new Error('读取临时图片失败，请重新选择图片');
    }
    const blob = await resp.blob();
    const rawMime = blob.type || 'image/jpeg';
    const dataUrl = await readBlobAsDataUrl(blob);
    const compressed = await compressDataUrlIfPossible(
      dataUrl,
      rawMime,
      typeof blob.size === 'number' ? blob.size : dataUrl.length,
    );
    return {
      uri: compressed.uri,
      mimeType: compressed.mimeType,
      sizeBytes: blob.size,
    };
  }
  const mimeMatch = /^data:(image\/[a-z0-9.+-]+);/i.exec(trimmed);
  return {
    uri: trimmed,
    mimeType: mimeMatch ? mimeMatch[1].toLowerCase() : 'image/jpeg',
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

export async function sharePhoto(_uri: string, _watermarked: boolean): Promise<void> {
  throw new Error('请在 Android 应用中分享照片');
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

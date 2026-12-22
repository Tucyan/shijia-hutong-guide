import {
  NativeModules,
  Platform,
  findNodeHandle,
  type View,
} from 'react-native';

export interface LocalMediaAsset {
  uri: string;
  filePath?: string;
  mimeType: string;
  sizeBytes?: number;
  width?: number;
  height?: number;
}

export interface ExportCardResult {
  uri: string;
  filePath?: string;
  width?: number;
  height?: number;
  action: 'share' | 'save';
}

interface NativeShijiaMedia {
  sharePhoto(uri: string, watermarked: boolean): Promise<void>;
  capturePhoto(): Promise<LocalMediaAsset | null>;
  pickFromAlbum(): Promise<LocalMediaAsset | null>;
  saveToSandbox(sourceUri: string, prefix: string | null): Promise<LocalMediaAsset>;
  saveBase64ImageToSandbox(
    dataUrl: string,
    prefix: string | null,
  ): Promise<LocalMediaAsset>;
  deleteFromSandbox(uri: string): Promise<boolean>;
  copyText(text: string): Promise<boolean>;
  captureAndExportView(
    viewTag: number,
    action: 'share' | 'save',
    fileName: string | null,
  ): Promise<ExportCardResult>;
}

const nativeMedia = NativeModules.ShijiaMedia as NativeShijiaMedia | undefined;

export async function sharePhoto(uri: string, watermarked: boolean): Promise<void> {
  if (!isMediaNativeAvailable() || !nativeMedia?.sharePhoto) {
    throw new Error('请在最新版 Android 应用中分享照片');
  }
  await nativeMedia.sharePhoto(uri, watermarked);
}

export function isMediaNativeAvailable(): boolean {
  return Platform.OS === 'android' && Boolean(nativeMedia);
}

/**
 * 调用系统相机拍照，并将成片复制至 App 私有沙盒（filesDir/user-photos/）。
 * 用户取消返回 null；权限拒绝或无相机时抛出带说明的 Error。
 */
export async function capturePhoto(): Promise<LocalMediaAsset | null> {
  if (!isMediaNativeAvailable() || !nativeMedia) {
    throw new Error('当前环境不支持原生拍照，请在 Android 端或模拟器运行');
  }
  return nativeMedia.capturePhoto();
}

/**
 * 打开系统相册/文件选择器选取图片，并复制至 App 私有沙盒。
 * 用户取消返回 null。
 */
export async function pickFromAlbum(): Promise<LocalMediaAsset | null> {
  if (!isMediaNativeAvailable() || !nativeMedia) {
    throw new Error('当前环境不支持原生相册选择，请在 Android 端或模拟器运行');
  }
  return nativeMedia.pickFromAlbum();
}

/**
 * 将任意 content:// 或 file:// 图片复制持久化到 App 私有沙盒目录。
 */
export async function saveImageToLocalSandbox(
  sourceUri: string,
  prefix = 'photo',
): Promise<LocalMediaAsset> {
  if (!sourceUri.trim()) {
    throw new Error('图片 URI 不能为空');
  }
  if (!isMediaNativeAvailable() || !nativeMedia) {
    throw new Error('当前环境不支持本地沙盒文件复制，请在 Android 端运行');
  }
  return nativeMedia.saveToSandbox(sourceUri, prefix);
}

/**
 * 将 WebGL 虚拟拍照产生的 Base64 Data URL 持久化保存至 App 私有沙盒（filesDir/user-photos/）。
 * 严格校验 MIME 与大小上限，返回持久 file:// URI。
 */
export async function saveDataUrlToLocalSandbox(
  dataUrl: string,
  prefix = 'voxel',
): Promise<LocalMediaAsset> {
  if (!dataUrl || typeof dataUrl !== 'string') {
    throw new Error('虚拟拍照图像数据为空');
  }
  if (dataUrl.length > 1_500_000) {
    throw new Error('虚拟拍照图像数据超出安全上限');
  }
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/.test(dataUrl)) {
    throw new Error('不支持的虚拟拍照图像格式');
  }
  if (!isMediaNativeAvailable() || !nativeMedia) {
    throw new Error('当前环境不支持本地沙盒写入，请在 Android 端运行');
  }
  return nativeMedia.saveBase64ImageToSandbox(dataUrl, prefix);
}

/**
 * 安全删除 App 私有沙盒（user-photos/）内的图片文件，禁止越界删除。
 */
export async function deleteLocalImage(uri: string): Promise<boolean> {
  if (!isMediaNativeAvailable() || !nativeMedia) {
    return false;
  }
  return nativeMedia.deleteFromSandbox(uri);
}

/**
 * 复制文本到系统剪贴板。
 */
export async function copyText(text: string): Promise<boolean> {
  if (isMediaNativeAvailable() && nativeMedia) {
    return nativeMedia.copyText(text);
  }
  return false;
}

/**
 * 便捷入口：按来源拍照或从相册选图并保存至本地私有沙盒，返回 file:// URI（取消返回 null）。
 */
export async function pickPhoto(
  source: 'camera' | 'album',
): Promise<string | null> {
  const asset = source === 'camera' ? await capturePhoto() : await pickFromAlbum();
  return asset?.uri ?? null;
}

/**
 * 将卡片 View 渲染为 PNG 并保存到相册或呼出 Android 系统分享面板。
 * 供后续手记导出页 / 图鉴长图导出页直接接入。
 */
export async function exportCard(
  view: View | null,
  action: 'share' | 'save',
): Promise<void> {
  if (!view) {
    throw new Error('待导出的卡片视图尚未挂载');
  }
  if (!isMediaNativeAvailable() || !nativeMedia) {
    throw new Error('当前环境不支持卡片导出分享，请在 Android 端或模拟器运行');
  }
  const viewTag = findNodeHandle(view);
  if (viewTag == null || viewTag < 0) {
    throw new Error('无法获取卡片视图原生句柄，请稍后重试');
  }
  const stamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .slice(0, 19);
  await nativeMedia.captureAndExportView(
    viewTag,
    action,
    `shijia-card-${stamp}.png`,
  );
}

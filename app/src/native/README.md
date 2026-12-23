# 原生能力、数据层与离线体素接入说明（`app/src/native`）

> 零新增第三方 npm / Maven 原生依赖：所有 Android 原生能力由项目内 Kotlin 包 `ShijiaNativePackage` 提供，Web 预览通过 `.web.ts` / `.web.tsx` 自动隔离，**不侵入 Android 工程**。

## 1. 模块清单与职责

| 模块 | Android 实现 | Web 回退 | 用途 |
|---|---|---|---|
| `src/db` (`DataRepository`) | `ShijiaSqlite`（真实 `SQLiteDatabase`，8 表，`PRAGMA foreign_keys = ON`） | `WebFallbackDataStore`（直接解析 `seed.sql` + `localStorage`） | 非破坏初始化、verified 十点查询/搜索、收藏/短笔记、打卡盖章、手记 CRUD |
| `src/native/media.ts` | `ShijiaMedia`（`CAMERA` + `FileProvider` + `ACTION_GET_CONTENT` + `MediaStore` + `ClipboardManager`） | `media.web.ts`（`clipboard`、`file input` 选图，导出提示仅 Android） | 真实拍照、相册选图、私有沙盒复制/删除、文本复制、`exportCard(view, action)` |
| `src/native/VoxelView.tsx` | `ShijiaVoxelWebView`（离线 `file:///android_asset/web3d/index.html#embedded=1&progress=...`） | `VoxelView.web.tsx`（Vite `?url` 加载同一份 HTML 至 `iframe`，仅失败时降级 `VoxelFallback2D`） | 全街离线体素 3D 沙盘（西↔东自由前后移动、`startProgress`/`onProgress`/`heading`/`onNearbyChange`/`capturePhoto`、横屏适配及失败降级） |
| `src/native/orientation.ts` | `ShijiaOrientationModule`（`requestedOrientation` + `SharedPreferences("shijia_ui_prefs")`） | `orientation.web.ts`（`localStorage` 偏好持久化，方向切换为空操作） | 体素世界横/竖屏方向控制及「不再弹出横屏提示」偏好读写 |

## 2. 快速接入示例（供集成轮使用）

### 2.1 初始化与查询（默认仅返回 `verified` 十点）

```ts
import { getDataRepository, VERIFIED_DISPLAY_POI_IDS } from '../db';

const repo = getDataRepository();
await repo.init(); // 幂等、非破坏式 upsert，不清空用户收藏/打卡/手记

// 10 个已核验图鉴与交互点位
const displayPois = await repo.listPois({ q: '博物馆' });
// 路线默认仅返回 verified 站点；传 { includeUnverified: true } 可读取全部调研候选
const routes = await repo.listRoutes();
// 地图底图如需参照全部 15 条候选
const all15 = await repo.listPois({ includeUnverified: true });

// 持久化收藏 / 打卡 / 手记
await repo.setFavorite('H01-P011', true);
await repo.recordStamp({
  poiId: 'H01-P011',
  photoUri: localPhoto?.uri ?? null,
  stampColor: 'vermilion',
  caption: '声音展厅',
});
const entry = await repo.saveJournalEntry({
  title: '秋日漫步',
  body: '从西口走到 24 号博物馆。',
  routeId: 'R02',
  poiIds: ['H01-P011', 'H01-P013'],
  photos: localPhoto ? [{ poiId: 'H01-P011', photoUri: localPhoto.uri }] : [],
  stickers: ['ginkgo', 'seal'],
});
```

- 调研表 `verified` 十点：`H01-P001`、`P002`、`P003`、`P004`、`P006`、`P007`、`P011`、`P012`、`P013`、`P014`。
- `range_pending` 点位在 SQLite 中 `lat / lng / x_from_west_m / y_from_west_m` 严格保持 `NULL`。
- 录音文件尚未录制：`audio_kind = 'recorded_audio'`、`audio_path = NULL`，UI 须默认降级展示 `audioScript`。

### 2.2 拍照、相册、沙盒与卡片导出分享

```ts
import {
  capturePhoto,
  pickFromAlbum,
  pickPhoto,
  copyText,
  exportCard,
  deleteLocalImage,
} from '../native/media';

const photo = await capturePhoto(); // 用户取消返回 null；已复制至 filesDir/user-photos/
const picked = await pickFromAlbum();
const uriOnly = await pickPhoto('album'); // 便捷封装：'camera' | 'album' -> Promise<string | null>
await copyText('分享文案');

// 传入待截图的 React Native View ref（ref.current）
await exportCard(cardViewRef.current, 'save');  // Android 10+ 写入 Pictures/ShijiaHutong
await exportCard(cardViewRef.current, 'share'); // 写入 cacheDir/exports 并呼出系统分享面板
```

- `AndroidManifest.xml` 已配置 `CAMERA`、`WRITE_EXTERNAL_STORAGE`（`maxSdkVersion="28"`）、`<queries>` 与 `FileProvider`（`res/xml/file_paths.xml`）。
- `deleteLocalImage(uri)` 会校验 canonical path，仅允许删除 App 私有 `user-photos/` 目录内的文件。

### 2.3 全街离线体素 3D 视图（`VoxelView`）

```tsx
import { VoxelView } from '../native/VoxelView';

<VoxelView
  spotId="H01-P011"
  onClose={() => setVoxelOpen(false)}
/>
```

- 原生 WebView 仅允许加载 `file:///android_asset/` 本地资产，外网请求会被 `shouldInterceptRequest` 直接拒绝（`403 Offline Only`）。
- 自动在 `onLoadError`、WebGL 异常（`fallback2D`）、渲染进程崩溃或 8 秒加载超时时切换至 `VoxelFallback2D`，常驻「示意沙盘 · 非测绘复原」。
- 传入的 `spotId` 与 WebView 回传的 `selectPoi` 均经 `isVerifiedDisplayPoiId` 白名单校验。
- 体素离线资产来源：由仓库根 `dist-web3d/index.html` 复制到 `app/android/app/src/main/assets/web3d/index.html`。

## 3. 已知边界与缺口

- 课程正式验收基线为 `Pixel_9a` 模拟器（无随包录音文件；另按用户指令在 `Xiaomi 23117RK66C` 实机装机试用）。
- `captureAndExportView` 使用 `View.draw(Canvas)`，不包含原生 `WebView` / `SurfaceView` 的 GPU 合成纹理；卡片导出页使用 RN 视图与 `react-native-svg` 可完整导出。
- 若后续需要更换或重生成离线体素包，请在仓库根重建 `dist-web3d/index.html` 后同步覆盖 `app/android/app/src/main/assets/web3d/index.html`。
- 手记贴纸偏好暂存于 Android `SharedPreferences` / Web `localStorage` 以保持 SQLite 物理表严格为设计稿规定的 8 张表；2026-12-23 起编辑页与导出页已暂隐贴纸 UI，待后续放到导出预览页自由粘贴。

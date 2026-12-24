# 原生能力、数据层与离线体素接入说明（`app/src/native`）

> 零新增第三方 npm / Maven 原生依赖：所有 Android 原生能力由项目内 Kotlin 包 `ShijiaNativePackage` 提供，Web 预览通过 `.web.ts` / `.web.tsx` 自动隔离，**不侵入 Android 工程**。

## 1. 模块清单与职责

| 模块 | Android 实现 | Web 回退 | 用途 |
|---|---|---|---|
| `src/db` (`DataRepository`) | `ShijiaSqlite`（真实 `SQLiteDatabase`，8 表，`PRAGMA foreign_keys = ON`） | `WebFallbackDataStore`（直接解析 `seed.sql` + `localStorage`） | 非破坏初始化、verified **13 点**查询/搜索、概览 `R03`、收藏/短笔记、多图相册与打卡盖章、手记 CRUD |
| `src/native/media.ts` | `ShijiaMedia`（`CAMERA` + `FileProvider` + `ACTION_GET_CONTENT` + `MediaStore` + `ClipboardManager`） | `media.web.ts`（`clipboard`、`file input` 选图，导出提示仅 Android） | 真实拍照、相册选图、私有沙盒复制/删除、文本复制、`exportCard(view, action)` |
| `src/native/VoxelView.tsx` | `ShijiaVoxelWebView`（离线 `file:///android_asset/web3d/index.html#embedded=1&progress=...`） | `VoxelView.web.tsx`（Vite `?url` 加载同一份 HTML 至 `iframe`，仅失败时降级 `VoxelFallback2D`） | 全街离线体素 3D 沙盘（西↔东自由前后移动、`startProgress`/`onProgress`/`heading`/`onNearbyChange`/`capturePhoto`、横屏适配及失败降级） |
| `src/native/orientation.ts` | `ShijiaOrientationModule`（`requestedOrientation` + `SharedPreferences("shijia_ui_prefs")`） | `orientation.web.ts`（`localStorage` 偏好持久化，方向切换为空操作） | 体素世界横/竖屏方向控制及「不再弹出横屏提示」偏好读写 |
| `src/native/audio.ts` | `ShijiaAudioModule`（`MediaPlayer` + `AudioFocusRequest`，读取 `assets/audio/h01-pXXX.m4a`） | `audio.web.ts`（返回不可用，不播音频） | [ADR-010](../../../docs/01-research/adr-010-offline-ai-narration.md) 随包离线 AI 语音讲解播放、停止与状态事件订阅（绝不调用系统 TTS） |

## 2. 快速接入示例（供集成轮使用）

### 2.1 初始化与查询（默认仅返回 `verified` 13 点）

```ts
import { getDataRepository, VERIFIED_DISPLAY_POI_IDS } from '../db';

const repo = getDataRepository();
await repo.init(); // 幂等、非破坏式 upsert，不清空用户收藏/打卡/手记

// 13 个已核验图鉴与交互点位
const displayPois = await repo.listPois({ q: '博物馆' });
// 路线默认仅返回 verified 站点；传 { includeUnverified: true } 可读取全部调研候选
const routes = await repo.listRoutes();
// 如需查询全部 18 条调研候选
const all18 = await repo.listPois({ includeUnverified: true });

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

- 调研表 `verified` **13 点**（按体素西→东）：`H01-P001`、`P002`、`P003`、`P004`、`P006`、`P007`、`P011`、`P016`、`P012`、`P013`、`P017`、`P014`、`P018`（不含 `P009` 42 号）；全库保留 18 条候选。
- **10 处** `range_pending` 点位在 SQLite 中 `lat / lng / x_from_west_m / y_from_west_m` 严格保持 `NULL`。
- **离线 AI 语音讲解（[ADR-010](../../../docs/01-research/adr-010-offline-ai-narration.md)）**：13 处核验点位写入 `audio_kind = 'recorded_audio'`、`audio_path = 'audio/h01-pXXX.m4a'`、`audio_duration_sec` 与 `audio_credit = 'AI 语音合成（Edge TTS · zh-CN-XiaoxiaoNeural）'`（5 条未核验候选保持 `NULL`）；通过 `ShijiaAudioModule` 离线零解压播放（`build.gradle` 配置 `noCompress 'm4a'`），异常降级可读文字讲解稿，绝不调用系统 TTS。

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
- 体素离线资产位置：`app/android/app/src/main/assets/web3d/index.html`（`1,397,405` B，含 13 点 `VERIFIED_POIS`、`speed-pad`、`headingDeg` 与 `_photoCore` 桥接）。**切勿直接用仓库根桌面预览构建产物 `dist-web3d/index.html` 覆盖该文件**，详见 [静态资产管理](../../../docs/06-summary-defense/static-assets.md) 与 [会话 018](../../../docs/04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)。

## 3. 已知边界与缺口

- 课程正式验收基线为 `Pixel_9a` 模拟器（`x86_64` 13 点与 ADR-010 语音全量回归待执行；另按用户指令在 `Xiaomi 23117RK66C` 实机试用过 `c6467dd`、`eb70299` 与 `298f683`，`fec659e` 音频新包 `24,648,163` B 尚未记录实机或模拟器运行验收）。
- `captureAndExportView` 使用 `View.draw(Canvas)`，不包含原生 `WebView` / `SurfaceView` 的 GPU 合成纹理；卡片导出页使用 RN 视图与 `react-native-svg` 可完整导出。
- 若后续需要更新街景至离线体素包，须将新街景模块合并入安卓专用模板并保留 `VERIFIED_POIS`、`speed-pad`、`headingDeg` 与 `_photoCore` 等桥接逻辑，再跑通 `app/__tests__/VoxelView.test.tsx`。
- 手记贴纸偏好暂存于 Android `SharedPreferences` / Web `localStorage` 以保持 SQLite 物理表严格为设计稿规定的 8 张表；2026-12-23 起编辑页与导出页已暂隐贴纸 UI，待后续放到导出预览页自由粘贴。

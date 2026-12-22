# 《史家胡同 · 漫游志》React Native 客户端（`app/`）

> **当前状态（2026-12-22）**：核心代码、原生 Kotlin 模块、8 表 SQLite 种子数据与五页面界面均**已编码**，待在安卓模拟器（`Pixel_9a`）完成运行、离线、导出与 APK 构建实测。课程阶段**无真机、无随包录音文件**，云端同步等上线期能力本期不扩张。

## 1. 产品范围与设计要点

- **目标平台**：`React Native 0.81.6` + `TypeScript`（Android 优先，Offline-First 本地 SQLite）。
- **视觉风格**：轻治愈**小游戏风**（宣纸米白、瓦青、朱漆红、秋金与胡桃描边）。
- **五个核心页面**：
  1. **主页**（`src/screens/FormalHomeScreen.tsx`）：全屏俯视 2.5D 建筑矢量地图（保留 15 条 `HUTONG_SPOTS` 供底图参照）、胡同概览、搜索、路线切换与「进入漫游」入口。
  2. **图鉴**（`src/screens/AtlasScreen.tsx`）：仅展示调研表 `fact_status='verified'` 的 **10 处点位**（`P001/002/003/004/006/007/011/012/013/014`），每个点位配备独立矢量图标（`SpotEmblemIcon`）；实拍图位采用**无字纯色矩形占位**（`SpotPhotoPlaceholder`，点击可 `1×/1.5×/2×` 放大预览），支持拍照/相册电子打卡（标「App 原创 · 非官方实体章」）与长图导出。
  3. **手记**（`src/screens/JournalScreen.tsx`）：图文手记增删改查、关联已核验点位与路线、心情标签、贴纸与本地照片预览。
  4. **漫游中**（`src/screens/RoamScreen.tsx`）：离线体素 3D 沙盘（`VoxelView`，常驻「示意沙盘 · 非测绘复原」，异常或超时自动降级至 `VoxelFallback2D`）、西→东路线引导与可读文字讲解稿（**本期不做录音播放**，界面不展示音频按钮）。
  5. **手记导出页**（`src/screens/JournalExportScreen.tsx`）：2 套 `3:4` 社交传播模板（「京城报刊特刊」「拍立得手账碎片」）、一键复制文案、保存相册与调用安卓系统分享面板。

## 2. 目录结构

- `src/data/hutongPreviewData.ts`：保留 15 条 `HUTONG_SPOTS` 供地图参照；导出 `DISPLAY_SPOTS: HutongSpot[]` 与 `isDisplaySpot(id: string): boolean` 过滤出已核验的 10 点，路线逐段距离/耗时未实测留空。
- `src/db/`：`schema.sql`（8 张物理表）、`seed.sql`（幂等非破坏式导入，7 处 `range_pending` 坐标为 `NULL`，`audio_path` 为 `NULL`）、`repository.ts`（`DataRepository` 参数化查询与事务保护）。
- `src/native/` + `android/.../ShijiaNativePackage.kt`：零新增第三方原生依赖的 Kotlin 封装——
  - `ShijiaSqliteModule.kt`：真实本地 `SQLiteDatabase`（`PRAGMA foreign_keys = ON`）
  - `ShijiaMediaModule.kt`：拍照、相册选图、私有沙盒、`ClipboardManager`、`captureAndExportView` 保存/分享
  - `ShijiaVoxelWebViewManager.kt`：离线 `file:///android_asset/web3d/index.html`（拦截外网请求返回 403）与 `VoxelFallback2D` 降级
  - `.web.ts` / `.web.tsx`：Web 浏览器预览回退实现，不侵入 Android 工程。
- `src/integration/`：`AppDataProvider` 与数据/媒体适配器，统一管理初始化重试、持久化与 10 点白名单过滤。
- `__tests__/`：包含 `App.test.tsx`、`AppIntegration.test.tsx`、`DataLayer.test.ts`、`GuideDisplayAndUI.test.tsx`、`Journal.test.tsx`、`MapFrontages.test.ts` 共 6 份 Jest 测试文件。

## 3. 常用命令

```sh
# 安装依赖
npm install

# 桌面浏览器 UI 预览（仅调样式/交互，不替代安卓模拟器验收）
npm run web

# 网页端类型检查与构建
npm run typecheck:web
npm run build:web

# 启动 Metro 与安卓模拟器（仅使用 AVD Pixel_9a，无真机）
npm start
npm run android

# 单元测试与代码检查
npm test
npm run lint
```

## 4. 已知边界与待验证项

- **已编码、待模拟器验收**：安卓模拟器（`Pixel_9a`）冷启动、飞行模式全离线运行、SQLite 跨重启持久化、相机/相册权限拒绝降级、导出图片与系统分享、`VoxelView` 渲染帧率与降级切换、APK 打包与体积记录。
- **本期不做 / 暂缺**：随包录音文件与音频播放按钮、授权实拍照片（统一以纯色矩形占位）、路线逐段步行距离与耗时实测、云端内容同步与第三方社交 SDK。

更多项目说明与设计文档见仓库根 [docs/README.md](../docs/README.md) 与 [src/native/README.md](src/native/README.md)。

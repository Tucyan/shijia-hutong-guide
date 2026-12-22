# 《史家胡同 · 漫游志》React Native 客户端（`app/`）

> **当前状态（2026-12-22）**：核心代码、原生 Kotlin 模块、8 表 SQLite 种子数据与五页面界面正在按最新需求口径收口（[ADR-006](../docs/01-research/adr-006-free-roam-cancel-routes-filters.md)：**取消推荐路线、路线章与路线筛选，改为仅西向东单向沿街漫游——东段资料不全待后续，不允许换向倒退或循环；图鉴原地展开/收起故事无需打卡，全局小游戏风**）。重启前已在安卓模拟器（`Pixel_9a`）验证 **Release 飞行模式首页（但为旧 UI）**；最新版界面、旧筛选/路线/双向控件清理及全流程实测待完成。课程阶段**无真机、无随包录音文件**，云端同步等上线期能力本期不扩张。

## 1. 产品范围与设计要点

- **目标平台**：`React Native 0.81.6` + `TypeScript`（Android 优先，Offline-First 本地 SQLite）。
- **视觉风格**：全局轻治愈**小游戏风**（宣纸米白、瓦青、朱漆红、秋金与胡桃描边）。
- **五个核心页面**：
  1. **主页**（`src/screens/FormalHomeScreen.tsx`）：全屏俯视 2.5D 建筑矢量地图（保留 15 条 `HUTONG_SPOTS` 供底图参照）、胡同概览、搜索与「进入漫游」入口（取消推荐路线切换栏，点选已核验院落查看介绍）。
  2. **图鉴**（`src/screens/AtlasScreen.tsx`）：仅展示调研表 `fact_status='verified'` 的 **10 处点位**（`P001/002/003/004/006/007/011/012/013/014`，**含 47、45、11 号，不含 42 号**），每个点位各独立设计矢量图标（`SpotEmblemIcon`）；**取消路线章与路线/状态/分类筛选**；点开地点后**无需打卡即可原地展开/收起完整故事**；实拍图位采用**无字纯色矩形占位**（`SpotPhotoPlaceholder`，点击可 `1×/1.5×/2×` 放大预览），保留可选拍照/相册电子打卡（标「App 原创 · 非官方实体章」）与长图导出。
  3. **手记**（`src/screens/JournalScreen.tsx`）：图文手记增删改查、关联已核验点位、心情标签、贴纸与本地照片预览（底层 `route_id` 兼容可空，界面不强调路线绑定）。
  4. **漫游中**（`src/screens/RoamScreen.tsx`）：离线体素 3D 沙盘（`VoxelView`，常驻「示意沙盘 · 非测绘复原」，异常或超时自动降级至 `VoxelFallback2D`）、**仅西向东单向沿街漫游**（`src/integration/freeRoam.ts`，按用户最终决定调整中：**东段资料不全待后续，不允许换向倒退或循环，取消推荐路线与选线面板**）与可读文字讲解稿（**本期不做录音播放**，界面不展示音频按钮）。
  5. **手记导出页**（`src/screens/JournalExportScreen.tsx`）：2 套 `3:4` 社交传播模板（「京城报刊特刊」「拍立得手账碎片」）、一键复制文案、保存相册与调用安卓系统分享面板。

> **课程原始要求说明**：课程指导书原始要求含「1–2 条推荐游览路线」，本项目产品口径已明确取消推荐路线、路线章与路线筛选，改为仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环；详见 [ADR-006](../docs/01-research/adr-006-free-roam-cancel-routes-filters.md)），**不得将单向沿街漫游记为已验收的推荐路线**。

## 2. 目录结构

- `src/data/hutongPreviewData.ts`：保留 15 条 `HUTONG_SPOTS` 供地图参照及原有类型/路线字段兼容；导出 `DISPLAY_SPOTS: HutongSpot[]` 与 `isDisplaySpot(id: string): boolean` 严格过滤出已核验 10 点（含 47/45/11，不含 42），逐段距离/耗时未实测留空。
- `src/integration/freeRoam.ts`：沿街漫游纯函数逻辑（当前文件待按最新口径收敛为**仅西向东单向沿街漫游，不允许换向倒退或循环**，东段资料不全待后续补全，覆盖已核验 10 点）。
- `src/db/`：`schema.sql`（8 张物理表）、`seed.sql`（幂等非破坏式导入，7 处 `range_pending` 坐标为 `NULL`，`audio_path` 为 `NULL`）、`repository.ts`（`DataRepository` 参数化查询与事务保护）。
- `src/native/` + `android/.../ShijiaNativePackage.kt`：零新增第三方原生依赖的 Kotlin 封装——
  - `ShijiaSqliteModule.kt`：真实本地 `SQLiteDatabase`（`PRAGMA foreign_keys = ON`）
  - `ShijiaMediaModule.kt`：拍照、相册选图、私有沙盒、`ClipboardManager`、`captureAndExportView` 保存/分享
  - `ShijiaVoxelWebViewManager.kt`：离线 `file:///android_asset/web3d/index.html`（拦截外网请求返回 403）与 `VoxelFallback2D` 降级
  - `.web.ts` / `.web.tsx`：Web 浏览器预览回退实现，不侵入 Android 工程。
- `src/integration/`：`AppDataProvider` 与数据/媒体适配器，统一管理初始化重试、持久化与 10 点白名单过滤。
- `__tests__/`：目前包含 `App.test.tsx`、`AppIntegration.test.tsx`、`DataLayer.test.ts`、`FreeRoamMap.test.tsx`、`GuideDisplayAndUI.test.tsx`、`Journal.test.tsx`、`MapFrontages.test.ts` 等 Jest 测试文件（运行请用 `--runInBand` 避免并行耗内存）。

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

- **已验证（旧版）与待验证项**：重启前已在安卓模拟器（`Pixel_9a`）验证 **Release 飞行模式首页（但为旧 UI）**；最新版尚待收口旧筛选/推荐路线/双向换向控件，并待在模拟器完成冷启动、飞行模式全流程、SQLite 跨重启持久化、相机/相册权限拒绝降级、导出图片与系统分享、`VoxelView` 渲染帧率与降级切换、Jest（`--runInBand`）及最新版 APK 构建与体积记录。
- **本期不做 / 暂缺 / 课程偏离**：推荐路线、路线章与路线筛选（已取消，改为**仅西向东单向沿街漫游——东段资料不全待后续，不允许换向倒退或循环**，偏离课程原始推荐路线要求须在答辩中说明）、随包录音文件与音频播放按钮、授权实拍照片（统一以纯色矩形占位）、逐段步行距离与耗时实测、云端内容同步与第三方社交 SDK。

更多项目说明与设计文档见仓库根 [docs/README.md](../docs/README.md) 与 [src/native/README.md](src/native/README.md)。

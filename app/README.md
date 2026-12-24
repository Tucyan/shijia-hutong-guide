# 《史家胡同 · 漫游志》React Native 客户端（`app/`）

> **当前状态（2026-12-24）**：核心代码、**5 个项目内 Kotlin 模块**（含 `ShijiaAudioModule` 离线 AI 语音讲解，[ADR-010](../docs/01-research/adr-010-offline-ai-narration.md)）、8 表 SQLite 种子数据与五页面 `#FCFBF7` 通透白底界面已按 **13 处对外展示 / 18 条候选**（含 `47/45/33/27/11/13`，不含 `42`）、概览 `R03` 六站推荐（[ADR-008](../docs/01-research/adr-008-overview-walk.md)）与**西↔东沿街自由前后移动**（[ADR-009](../docs/01-research/adr-009-bidirectional-free-roam.md)，部分替代 [ADR-006](../docs/01-research/adr-006-free-roam-cancel-routes-filters.md) 原单向限制）完成编码；`src/assets/images/` 含 **29 个离线 WebP**（`2,211.8 KB`，含 10 处建筑徽章与空相册取景框、10 处故事主图 + 1 张待补充底图、5 款贴纸、启动/朱文方印，及 1 个已取消引用的 `gate_autumn.webp` 残留），另已接入院门与橘猫自适应桌面图标（`H01-M012`）。本地最新产物为 `2026-12-24 15:41` 构建的 `arm64-v8a` Release APK（**`24,648,163` B**，SHA-256 `81BD2533...`，含 29 WebP + 13 M4A + `1,397,405` B `web3d/index.html`，不入 Git，**尚未记录实机或模拟器运行验收**）；此前 `298f683`（`19,776,788` B）已通过 `tsc --noEmit`、全量 Jest **`15/15` / `112/112`** 与 `Xiaomi 23117RK66C` 截图验收。课程正式 `x86_64` 安卓模拟器（`Pixel_9a`）13 点全量回归待执行。

## 1. 产品范围与设计要点

- **目标平台**：`React Native 0.81.6` + `TypeScript`（Android 优先，Offline-First 本地 SQLite）。
- **视觉风格**：全局轻治愈**小游戏风** + **`#FCFBF7` / `#FFFFFF` 通透白底层次**（`PaperTextureOverlay` 不透明度 `0.08`）。
- **五个核心页面**：
  1. **主页**（`src/screens/FormalHomeScreen.tsx`）：全屏俯视 2.5D 建筑矢量地图（仅展示 13 处可交互核验院落，已移除 `50/41/42/32` 占位门牌与单点「示意」角标/虚线；初始相机避让摇杆完整露出 `59` 号）、真全屏胡同概览（含 `R03` 西向东六站推荐）、全屏搜索与「进入漫游」入口。
  2. **图鉴**（`src/screens/AtlasScreen.tsx`）：仅展示调研表 `fact_status='verified'` 的 **13 处点位**（按体素模型位置西→东：`59→55→53→51→47→45→24→33→22→20→27→11→13`，**含 `47/45/33/27/11/13` 号，不含 `42` 号**），`10/13` 已接入 AI 水彩建筑徽章与空相册取景框插画（`20/27/13` 暂留独立 SVG），**无路线章与筛选条**；网格去缩略图，点进真全屏详情无需打卡即可同时阅读「介绍 + 故事」（263–320 字/处），「参观贴士」弹窗收起提示与礼仪；主图与看图器采用 `contain` 无裁切并支持双指捏合 1×–4× 缩放、拖拽与双击切换；支持多图相册、首图打卡与删空撤章（[ADR-007](../docs/01-research/adr-007-atlas-photos-sharing.md)）。
  3. **手记**（`src/screens/JournalScreen.tsx`）：真全屏极简自由流编辑页（标题与正文非必填、保留「记录日期」勾选框、合并自由 `#` 标签栏，贴纸暂隐延后至导出预览），支持增删改查、关联核验点位与本地照片（留空时使用地点主图插画，无插画时显示待补充底图）。
  4. **漫游中**（`src/screens/RoamScreen.tsx`）：按角色当前世界纵向位置直入离线体素 3D 沙盘（`VoxelView`，常驻「示意沙盘 · 非测绘复原」，仅加载失败或 8 秒超时自动降级至 13 点 `VoxelFallback2D`）；支持**西↔东沿街自由前后移动**（两端停住不越界、不循环，东段资料不全待后续）、横屏体验切换、实时方向罗盘、`pointerdown` 多指隔离加速、直达手记/图鉴/拍照打卡（必须命中目标建筑）；45 号垂花门临街版仅在体素世界内备注艺术加工示意。面向附近建筑时支持「播放讲解 ↔ 停止讲解」，已按 [ADR-010](../docs/01-research/adr-010-offline-ai-narration.md) 接入 13 处离线随包 AI 语音 M4A（绝不调用系统 TTS，异常降级文字讲解稿）。
  5. **手记导出页**（`src/screens/JournalExportScreen.tsx`）：2 套 `3:4` 社交传播模板（「京城报刊特刊」「拍立得手账碎片」，`1080×1440` PNG）、复制配文、保存相册、系统分享及「只分享照片」原图/水印副本。

## 2. 目录结构

- `src/data/hutongPreviewData.ts`：保留 **18 条** `HUTONG_SPOTS` 候选供参照；导出 `DISPLAY_SPOTS` 与 `DISPLAY_SPOT_IDS` 严格限定为已核验 **13 点**（`P001/002/003/004/006/007/011/016/012/013/017/014/018`），逐段距离/耗时未实测留空。
- `src/integration/freeRoam.ts`：沿街自由漫游纯函数逻辑（支持西↔东前后步进、两端停住不越界不循环）。
- `src/db/`：`schema.sql`（8 张物理表）、`seed.sql` 与 `sqlAssets.ts`（逐字一致、幂等非破坏式更新，10 处 `range_pending` 坐标为 `NULL`，13 处核验点位配置 `audio/h01-pXXX.m4a` 与 AI 署名、其余 5 条候选 `audio_path` 为 `NULL`）、`repository.ts`（参数化查询与事务保护）。
- `src/native/` + `android/.../ShijiaNativePackage.kt`：零新增第三方原生依赖的 **5 个 Kotlin 模块**——
  - `ShijiaSqliteModule.kt`：真实本地 `SQLiteDatabase`（`PRAGMA foreign_keys = ON`）
  - `ShijiaMediaModule.kt`：拍照、相册选图、私有沙盒、`ClipboardManager`、`captureAndExportView` 保存/分享
  - `ShijiaVoxelWebViewManager.kt`：离线 `file:///android_asset/web3d/index.html`（拦截外网请求返回 403）与 `VoxelFallback2D` 降级
  - `ShijiaOrientationModule.kt`：体素页横竖屏方向控制与提示偏好持久化
  - `ShijiaAudioModule.kt`：基于原生 `MediaPlayer` + `AudioFocusRequest` 零解压播放随包 `audio/h01-pXXX.m4a`（[ADR-010](../docs/01-research/adr-010-offline-ai-narration.md)，`noCompress 'm4a'`）
  - `.web.ts` / `.web.tsx`：Web 浏览器预览回退实现，不侵入 Android 工程。
- `src/integration/`：`AppDataProvider` 与数据/媒体适配器，统一管理初始化重试、持久化、13 点白名单过滤与概览 `R03` 六站读取。
- `__tests__/`：共 **15 份** Jest 测试文件（最近已记录全量跑通为 `298f683` 基线 `15/15`、`112/112`；`fec659e` 音频变更后的全量回归待复核，运行请用 `--runInBand`）。

> **离线体素资源防覆盖提醒**：切勿用仓库根桌面预览构建产物 `dist-web3d/index.html` 直接覆盖 `android/app/src/main/assets/web3d/index.html`（后者包含安卓专用 `VERIFIED_POIS`、`speed-pad`、`headingDeg` 与 `_photoCore` 桥接）。详情见 [静态资产管理](../docs/06-summary-defense/static-assets.md)。

## 3. 常用命令

```sh
# 桌面浏览器 UI 预览（仅调样式/交互，不替代安卓模拟器验收）
npm run web

# 网页端类型检查与构建
npm run typecheck:web
npm run build:web

# 启动 Metro 与安卓模拟器（正式验收基线 AVD Pixel_9a）
npm start
npm run android

# 单元测试（建议串行）与类型检查
npx tsc --noEmit
node node_modules/jest/bin/jest.js --runInBand
```

## 4. 已知边界与待验证项

- **历史已验与待回归项**：旧 10 点基线（`725452f`、`91b950b`→`1a8e6f6`）已在 4 GB `Pixel_9a` 飞行模式通过 `IT-01~04` 与旧库覆盖升级（截图已归档至 `docs/04-process/tests/archive/`）；新版 13 点需另编 `x86_64` 包并在 `Pixel_9a` 补齐全量回归与性能指标。
- `user_marks.note` 短笔记无独立 UI（`BUG-005`）；`BUG-007` 留存跟踪。

更多项目说明与设计文档见仓库根 [docs/README.md](../docs/README.md) 与 [src/native/README.md](src/native/README.md)。

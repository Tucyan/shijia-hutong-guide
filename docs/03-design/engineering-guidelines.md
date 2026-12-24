# 工程实施约定（RN Android）

适用于 Day 2 起的开发。按 [ADR-003](../01-research/adr-003-react-native-android.md) 与 [设计稿](design-spec.md) 实施；以下为开发约定，实际结果见测试记录。

## 1. 环境与构建约定

- **Android 本机环境**：Day 2 开工先确认 `ANDROID_HOME`（`%LOCALAPPDATA%\Android\Sdk`）、`PATH`（`platform-tools`/`emulator`）与 `JAVA_HOME`（OpenJDK 17）；显式锁定 `ndkVersion = "27.1.12297006"`，避开异常残留目录 `27.1.12297006.broken-codex`。
- **国内镜像与重试上限**：npm、Gradle/Maven 优先配置可信国内镜像并提交锁文件（`package-lock.json`）。单条下载或编译命令重试不超过 3 次，阻塞超 30 分钟升级记录至 [问题台账](../04-process/bugs.md)。
- **干净仓库规则**：禁止提交 `node_modules/`、`android/app/build/`、`.gradle/`、`*.apk`/`*.aab`、签名 `*.keystore`/`*.jks`（严禁密钥入库！）、运行时 `*.db` 与用户拍摄照片样本。

## 2. 契约、SQLite 与数据安全

- `FUNC-CORE-01~04`：TypeScript 开启 `strict: true`；统一 `DataRepository` 接口与 DTO，隔离 SQLite 实现以便 V1.x 接入云端同步 API。所有 SQL 查询采用参数化绑定并转义通配符。
- **8 表一致性与非破坏式导入**：每次打开 SQLite 连接强制执行 `PRAGMA foreign_keys = ON`。`user_marks` 与 `stamp_records` 外键使用 `ON DELETE RESTRICT`；`seed.sql` 重复执行或 App 版本升级时采用**事务内非破坏式 upsert（仅更新字典字段，绝不 `DROP/REPLACE` 被用户表引用的 `pois`）**，并用已有收藏、打卡照与手记验证升级/重启后数据完整。
- **数据诚实字段**：保留 `fact_status` / `access_status` / `coord_status`、`last_verified_date`、`source_ids_json`、`audio_kind`、`image_kind`。`range_pending` 点位经纬度严格保持 `NULL`，不可用全街日期冒充单点日期。

## 3. 原生能力、隐私与降级规范

- **语音播报（`FUNC-AUDIO-01` · 已按 [ADR-010](../01-research/adr-010-offline-ai-narration.md) 落地，部分替代 [ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md) 2026-12-22 续记）**：13 处核验点位已预合成随包单声道 AAC/M4A（`app/android/app/src/main/assets/audio/h01-pXXX.m4a`，`Edge TTS · zh-CN-XiaoxiaoNeural`，语速 `-6%`，共 `3.03 MB` / `505.8s`，`build.gradle` 配置 `noCompress 'm4a'`），通过 `ShijiaAudioModule`（`MediaPlayer` + `AudioFocusRequest`）零解压离线播放；`seed.sql` 如实标注 `audio_credit`，仍**绝不调用系统 TTS** 并保留 `audio_script` 文字讲解稿兜底（`schema.sql` `DEFAULT` 仍为 `'tts_script'`，见 `BUG-002`）。
- **图鉴数据集、概览推荐与自由漫游（[ADR-008](../01-research/adr-008-overview-walk.md) + [ADR-009](../01-research/adr-009-bidirectional-free-roam.md)）**：`app/src/data/hutongPreviewData.ts` 保留 18 条 `HUTONG_SPOTS` 候选供参照，并导出 `DISPLAY_SPOTS: HutongSpot[]` 与 `isDisplaySpot(id: string): boolean` 严格限定为调研表 `verified` 的 **13 处点位**（`P001/002/003/004/006/007/011/016/012/013/017/014/018`，**含 47/45/33/27/11/13 号，不含 42 号**）；`app/src/integration/freeRoam.ts` 与体素容器均支持**西↔东沿街自由前后移动（东段资料不全待后续，两端停住不越界、不循环）**。UI 概览提供 `R03` 西向东六站推荐，不设路线章与筛选；图鉴网格去图、`10/13` 点位接入离线 AI 水彩徽章/空相册框与故事主图（`20/27/13` 留 SVG 与待补充底图），点进真全屏详情直读「介绍 + 故事」无需打卡，主图与看图器采用 `contain` 无裁切并支持双指捏合 1×–4× 缩放。
- **体素资产与原生模块**：项目内原生能力通过 Kotlin 包 `ShijiaNativePackage` 提供 **5 个模块**（`ShijiaSqliteModule` / `ShijiaMediaModule` / `ShijiaVoxelWebViewManager` / `ShijiaOrientationModule` / `ShijiaAudioModule`），零新增第三方 Maven/npm 原生依赖。首页点击「进入漫游」按角色当前世界纵向位置换算 `startProgress`（`0` 西口、`1` 东口）**直接全屏进入** `VoxelView`（离线 `file:///android_asset/web3d/index.html`，`1,397,405` B，13 点白名单 + 最新东段街景，拦截外网返回 403），支持 `onProgress`/`onNearbyChange`/`captureRequest`/`onCapture`/`isLandscape`/`onToggleOrientation`，仅在加载失败/WebGL 异常/8 秒超时时自动降级至 `VoxelFallback2D`（13 点）；退出漫游恢复进入前的首页角色位置与地图视野，并自动停止离线讲解音频。
  > **防覆盖警示（见 [静态资产管理](../06-summary-defense/static-assets.md)）**：切勿直接用桌面预览构建产物 `dist-web3d/index.html`（缺 `VERIFIED_POIS`、`speed-pad`、`headingDeg` 与 `_photoCore`）覆盖 `app/android/app/src/main/assets/web3d/index.html`！更新街景须合并保留安卓交互桥接并跑通 `VoxelView.test.tsx`。
- **拍照、相册与导出（`FUNC-STAMP-01` / `FUNC-JOURNAL-01`）**：通过 `ShijiaMedia` 动态调用 `CAMERA` / `FileProvider` / `ACTION_GET_CONTENT` / `MediaStore` / `ClipboardManager` 实现拍照、相册选图、私有沙盒保存、复制文案与 `captureAndExportView` 保存/系统分享。拍照前展示活态社区与未成年人隐私提醒，照片仅存本地沙盒。
- **安卓验证边界与测试范围**：课程正式测试与演示**仅使用模拟器（AVD `Pixel_9a`）**作为验收基线（另按用户指令在 `Xiaomi 23117RK66C` 实机试用过 `c6467dd`、`eb70299` 与 `298f683`，不替代模拟器验收；`fec659e` 音频新包 `24,648,163` B 尚未记录运行验收）；Web 预览仅用于 UI 调优，不能替代模拟器验收。**测试范围遵循分层原则**（见[阶段检查](../04-process/quality-gates.md)）：局部功能修改与调整只跑相关局部测试（目标单测 + 涉及页面的局部复核 + 必要时 `tsc --noEmit`），仅在跨模块/底层改动、体素全局桥接重建、封版/发版/正式答辩前验收、用户要求或发现回归迹象时才跑全量测试。
- **UI 与无障碍**：**5 个核心页面（主页 / 图鉴 / 手记 / 漫游中 / 手记导出页）** 全局共用轻治愈小游戏风 `#FCFBF7` / `#FFFFFF` 通透白底主题变量，状态同时用文字表达；检查常见竖屏（360×800~412×915）及体素横屏、空态、加载、错误重试与图片单次兜底。
- **UI 浏览器预览（不侵入安卓工程）**：`app/` 提供独立 `vite.config.ts` / `index.html` / `src/main.web.tsx`（`react-native-web` + `vite` 仅放 `devDependencies`），通过 `npm run web` 热更新预览共用 `src/` 组件与 `react-native-svg` 资产。**Web 预览仅用于调 UI/交互，不能替代 `Pixel_9a` 模拟器验收**。
- **阶段检查**：未实施的扩展明确标明，按 [验收清单](../04-process/quality-gates.md) 留证，不以静态草图或降级演示代替运行态验收。

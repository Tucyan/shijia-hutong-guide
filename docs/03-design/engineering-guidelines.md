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

- **语音播报（`FUNC-AUDIO-01` · 本期已裁剪不做，[ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md) 2026-12-22 续记）**：当前无录音素材且无真机环境，本期**取消录音文件播放与界面音频按钮**，保留 `audio_script` 文字讲解稿可读；`seed.sql` 兼容保留 `audio_kind='recorded_audio'`、`audio_path=NULL`（`schema.sql` `DEFAULT` 仍为 `'tts_script'`，暂不改动）。
- **图鉴数据集、单向漫游与实拍占位（[ADR-006](../01-research/adr-006-free-roam-cancel-routes-filters.md)）**：`app/src/data/hutongPreviewData.ts` 保留 15 条 `HUTONG_SPOTS` 供地图参照及原有类型/路线兼容，并导出 `DISPLAY_SPOTS: HutongSpot[]` 与 `isDisplaySpot(id: string): boolean` 严格限定为调研表 `verified` 的 10 处点位（`P001/002/003/004/006/007/011/012/013/014`，**含 47/45/11 号，不含 42 号**）；`app/src/integration/freeRoam.ts` 待按最终口径收敛为**仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）**。UI 层面概览提供一条推荐走法，不设路线章与筛选；图鉴每点各独立设计矢量图标（`SpotEmblemIcon`）、支持**原地展开/收起故事无需打卡**，实拍图位统一采用无字纯色矩形（`SpotPhotoPlaceholder`，点击放大预览）。
- **体素资产与原生模块**：项目内原生能力通过 Kotlin 包 `ShijiaNativePackage` 提供（`ShijiaSqliteModule` / `ShijiaMediaModule` / `ShijiaVoxelWebViewManager`），零新增第三方 Maven/npm 原生依赖。首页点击「进入漫游」按角色实际活动范围换算 `startProgress`（`0` 西口、`1` 东口）**直接全屏进入** `VoxelView`（离线 `file:///android_asset/web3d/index.html`，拦截外网返回 403），向东游览，**不固定西口、不吸附最近点、不经过 2.5D 选站页**；支持可选 `onProgress?: (progress: number) => void`，仅在加载失败/WebGL 异常/8 秒超时时自动降级至 `VoxelFallback2D`；退出漫游须恢复进入前的首页角色位置与地图视野。
- **拍照、相册与导出（`FUNC-STAMP-01` / `FUNC-JOURNAL-01`）**：通过 `ShijiaMedia` 动态调用 `CAMERA` / `FileProvider` / `ACTION_GET_CONTENT` / `MediaStore` / `ClipboardManager` 实现拍照、相册选图、私有沙盒保存、复制文案与 `captureAndExportView` 保存/系统分享。拍照前展示活态社区与未成年人隐私提醒，照片仅存本地沙盒。
- **安卓验证边界**：无真机，课程期安卓验证与演示**仅使用模拟器（AVD `Pixel_9a`）**；Web 预览仅用于 UI 调优，不能替代模拟器验收。
- **UI 与无障碍**：**5 个核心页面（主页 / 图鉴 / 手记 / 漫游中 / 手记导出页）** 全局共用轻治愈小游戏风宣纸米白/青灰砖瓦/朱漆门红主题变量，状态同时用文字表达；检查常见竖屏（360×800~412×915）、空态、加载、错误重试与图片单次兜底。
- **UI 浏览器预览（不侵入安卓工程）**：`app/` 提供独立 `vite.config.ts` / `index.html` / `src/main.web.tsx`（`react-native-web` + `vite` 仅放 `devDependencies`，不改动 `android/`、`metro.config.js`、`babel.config.js` 或 `index.js`），通过 `npm run web` 热更新预览共用 `src/` 组件与 `react-native-svg` 资产。**Web 预览仅用于调 UI/交互，不能替代安卓真机或 `Pixel_9a` 模拟器验收**（SQLite、相机、`view-shot`、录音播报 `FUNC-AUDIO-01`、WebGL 3D `IT-09` 均以安卓实测为准）。
- **阶段检查**：未实施的扩展明确标明，按 [验收清单](../04-process/quality-gates.md) 留证，不以静态草图或降级演示代替运行态验收。

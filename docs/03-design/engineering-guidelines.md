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

- **语音播报（`FUNC-AUDIO-01` · 额外功能 P1/P2，[ADR-005](../01-research/adr-005-five-pages-persona-recorded-audio.md)）**：非 P0 阻塞项，**计划改为采用随包本地录音文件（`audio_kind='recorded_audio'`，推荐 `.m4a` / `.mp3`）实现**，替代原系统 TTS 主方案；介绍弹层与漫游中页面默认保留可读文字讲稿（`audio_script`）。须控制音频体积与授权（`audio_credit`），且**必须在安卓真机实测**（重点核查打包路径/URI、音频解码格式、音频焦点与媒体音量）；未录制或播放失败时友好降级为高亮文字讲稿卡片。注：现有 `app/src/db/schema.sql` 已允许 `'recorded_audio'`，`DEFAULT` 仍为 `'tts_script'`，后续接入 `seed.sql` 时须显式写入 `'recorded_audio'` 并评估同步迁移 `DEFAULT`。
- **体素资产（推荐）**：按 [ADR-004](../01-research/adr-004-voxel-assets.md) 和[资产契约](voxel-assets.md)分离源模型、场景与运行资源。构建前检查 ID、引用、数值和发布范围，构建后核对清单与离线依赖。禁止直接复制实验页作为产品入口。
- **体素 3D Spike（`FUNC-VOXEL-01`）**：Day 2 严格限 **30 分钟**验证离线 WebView + Three.js 方案（帧率、触控、内存、无白屏）。不达标或 WebGL 报错时自动启用 **2.5D 等距体素矢量降级视图**，不得拖慢 P0 交付。
- **拍照、相册与导出（`FUNC-STAMP-01` / `FUNC-JOURNAL-01`）**：按需动态申请 Android 相机与媒体权限（适配 Android 13+ 分区媒体权限），拒绝权限时引导至设置或相册兜底；拍照前展示活态社区与未成年人隐私提醒；照片复制入 App 私有沙盒，不自动联网上传。
- **UI 与无障碍**：**5 个核心页面（主页 / 图鉴 / 手记 / 漫游中 / 手记导出页）** 共用宣纸米白/青灰砖瓦/朱漆门红主题变量，状态同时用文字表达；检查常见竖屏（360×800~412×915）、空态、加载、错误重试与图片单次兜底。
- **UI 浏览器预览（不侵入安卓工程）**：`app/` 提供独立 `vite.config.ts` / `index.html` / `src/main.web.tsx`（`react-native-web` + `vite` 仅放 `devDependencies`，不改动 `android/`、`metro.config.js`、`babel.config.js` 或 `index.js`），通过 `npm run web` 热更新预览共用 `src/` 组件与 `react-native-svg` 资产。**Web 预览仅用于调 UI/交互，不能替代安卓真机或 `Pixel_9a` 模拟器验收**（SQLite、相机、`view-shot`、录音播报 `FUNC-AUDIO-01`、WebGL 3D `IT-09` 均以安卓实测为准）。
- **阶段检查**：未实施的扩展明确标明，按 [验收清单](../04-process/quality-gates.md) 留证，不以静态草图或降级演示代替运行态验收。

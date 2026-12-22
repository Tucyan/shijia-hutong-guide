# 007 · Day 2：RN 安卓主工程初始化、正式首页 SVG 资产、RN-Web 预览与设计归档

- **归属阶段**：**Day 2**（`2026-12-21 21:20` → `2026-12-22 12:38`）
- **基线提交**：`d7be0b6`（`main` 分支）
- **并发/未触碰工作区改动说明**：`src/web3d/main.js`、`src/web3d/west.js`、`src/web3d/kindergarten.js`、`dist-web3d/index.html`、`scripts/plate_index.py`、`scripts/preview-test.cjs`、`scripts/render-plates.cjs` 为另行进行的体素修改，本会话严格保留未改动、未提交。
- **关联需求**：`REQ-TECH-01`、`FUNC-CORE-01`~`03`、`FUNC-UX-01`~`03`、`FUNC-STAMP-01`、`PROC-02`、`ADR-003`

## 1. 已完成工作

1. **RN Android 主工程初始化（`app/`）**
   - 采用 Bare React Native CLI `0.81.6` + `react 19.1.4` + `TypeScript ^5.8.3`（`strict: true`），包名 `com.shijiahutong.guide`。
   - 配置阿里云 Maven 镜像（`app/android/settings.gradle`、`app/android/build.gradle`），显式锁定有效 NDK `27.1.12297006`（避开异常目录 `27.1.12297006.broken-codex`）。
   - 补全 `app/.gitignore` 与根 `.gitignore`（排除 `node_modules/`、`build/`、`.gradle/`、`dist-web/`、`*.keystore`、`*.apk`、`*.aab`、`*.db`）。
   - 写入并校验 `app/src/db/schema.sql`（8 张物理表 + 2 索引 + CHECK 约束 + `ON DELETE RESTRICT`，经 Android SDK `sqlite3.exe 3.50.6` 内存实测通过）。
2. **正式首页定稿与 6 项采用 SVG 资产入库**
   - 按用户手绘草图 [formal-home-sketch.jpg](../../03-design/formal-home-sketch.jpg) 定稿竖屏小游戏风全屏俯视 2.5D 建筑矢量地图首页（上东下西、左北右南，[formal-home-hifi-map.jpg](../../03-design/formal-home-hifi-map.jpg)、[formal-home-hifi-popup.jpg](../../03-design/formal-home-hifi-popup.jpg)）。
   - 按用户明确选型，将 **6 项正式采用 SVG** 写入 `app/src/assets/svg/` 并封装为共用组件 `app/src/components/icons/FormalHomeAssets.tsx`（详见 [formal-home-assets.md](../../03-design/formal-home-assets.md)）：图鉴（彩绘标准版）、手记（彩绘标准版）、北京记忆（朱文印 + 白文印）、进入漫游立体主按钮（常态 + 按压态）。
3. **不侵入安卓工程的 `react-native-web` + Vite 预览**
   - 仅将 `react-native-web`、`react-dom`、`vite`、`@vitejs/plugin-react`、`@types/react-dom` 加入 `devDependencies`（Android 构建零侵入）；`react-native-svg` 加入 `dependencies`（双端共用）。
   - 新增 `app/vite.config.ts`、`app/index.html`、`app/src/main.web.tsx`、`app/tsconfig.web.json` 与 `npm run web` / `build:web` / `typecheck:web`。
   - 编写共用正式首页 `app/src/screens/FormalHomeScreen.tsx`（含 2.5D 矢量地图、方向罗盘、三段式院落卡片、故事绘本弹窗+灰字免责声明、图鉴白文印弹窗）。
4. **文档同步与旧稿归档**
   - 将不再采用的草图/旧原型/选型页移至 `docs/03-design/archive/` 并建立 [归档说明](../../03-design/archive/README.md)（`day1-prototype.*` 使用 `git mv` 保留历史）。
   - 同步更新 `AGENTS.md`、`docs/README.md`、`docs/00-course-requirements.md`、`docs/03-design/design-spec.md`、`docs/03-design/engineering-guidelines.md`。

## 2. 遗留与下一步

- 补齐 `app/src/db/seed.sql`、SQLite 驱动与 `DataRepository`；
- 接入 `dist-web3d` 体素沙盘 WebView 桥接、手账贴纸工坊与拍照打卡；
- 配置本机永久 `ANDROID_HOME`/`PATH` 后在 `Pixel_9a` 或真机执行 `assembleDebug`、`IT-09`（3D）及 `IT-08`（TTS 额外功能）实测。

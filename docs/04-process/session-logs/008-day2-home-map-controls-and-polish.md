# 008 · Day 2：正式首页细长地图、摇杆/缩放/小地图联动与视觉精修

- **归属阶段**：**Day 2**（`2026-12-22 13:03–14:26`）
- **基线提交**：`e921f81`（承接 [007](007-day2-formal-home-rnweb-and-archive.md)；`76601a9` 与 `e921f81` 已落地文档归档与 RN `0.81.6` 工程）
- **本会话关联提交（App 主线，未自动推送远端）**：
  - `75e6543`：`fix(app): 修复 Vite 开发模式预构建 .web.js 解析`
  - `ca150ed`：`style(app): 放大首页图鉴与手记按钮并去除外框保留进度条 FUNC-UX-01`
  - `c67d6e2`：`feat(app): 实现细长全街地图、限位摇杆与玩家圆点、缩放及小地图 FUNC-CORE-03 FUNC-UX-01`
  - `ba200ac`：`fix(app): 锁定位置圆点居中道路并放宽左右视角限位 FUNC-CORE-03 FUNC-UX-01`
  - `f1cadb3`：`feat(app): 新增直拖画布、双指/滚轮缩放与右手单手拇指布局 FUNC-CORE-03 FUNC-UX-01`
  - `36b9a08`：`style(app): 恢复对称美观布局并实现院落弹窗就近无遮挡定位 FUNC-UX-01`
  - `3972d82`：`style(app): 上移并内收底部摇杆、缩放与回位按钮避开圆角边缘 FUNC-UX-01`
  - `1a661d5`：`style(app): 整体上移左右两侧摇杆与缩放回位控件组 FUNC-UX-01`
- **并发/非本会话提交与改动说明**：区间内另有多条并发体素提交（`6981519`、`bf10e73`、`223d1b1`、`50256c5`、`0e17e0e`、`4cdf061`、`74b9142`、`07440e4`、`f8b3c8c`），当前工作区另有未提交的 `dist-web3d/index.html`、`src/web3d/main.js`、`src/web3d/middle.js`，本会话均严格保留未改动、未提交。
- **关联需求**：`FUNC-CORE-01`~`03`、`FUNC-UX-01`、`FUNC-UX-03`、`PROC-02`、`ADR-003`

## 1. 本次目标

1. 启动并跑通 `app/` 的 `react-native-web` + Vite 实时开发预览（`http://localhost:5173/`）；
2. 将正式首页底图升级为符合史家胡同真实纵横比的**细长全街 2.5D 矢量地图**（仅展示局部视野，8 处 OSM 锚点院落落位）；
3. 完成摇杆、自己位置圆点、限位缩放、全街小地图范围框、直接拖动/双指捏合/滚轮缩放及就近无遮挡院落弹窗；
4. 按用户实时预览反馈多轮微调 HUD 视觉与对称留白。

## 2. 已完成工作与关键演进

1. **修复 Vite 开发模式预构建问题（`75e6543`）**
   - `app/vite.config.ts` 新增 `optimizeDeps.esbuildOptions.resolveExtensions`（`.web.*` 优先），解决 `react-native-safe-area-context` 在 dev 预构建时误引原生 `codegenNativeComponent` 的报错；`npm run web` 正常常驻于 `http://localhost:5173/`。
2. **细长全街 2.5D 地图 + 交互控制（`c67d6e2` → `f1cadb3`）**
   - `app/src/data/hutongPreviewData.ts` 扩展 `MAP_WORLD`（`540 × 1960`，下西东四南大街 → 上东朝阳门南小街，约 `746 m`），补齐全部 **8 处 OSM 锚点**（`59 史家小学`、`55`、`53 好园`、`51`、`42号`、`24 博物馆`、`22 文创`、`20 人艺大院`）。
   - `app/src/components/HutongVectorMap.tsx` 修复 `styles.viewport` 在 `react-native-web 0.22.0` 下高度塌陷导致主地图空白的问题（改为 `flex: 1` + 显式 `width/height: 100%` + `<Svg>` 数值宽高），修正 `好园` 首屏微裁切与 `55号` 相叠；新增单指/鼠标直拖（`> 5px` 区分点选与拖动）、双指以中点为锚点捏合缩放及 Web 滚轮锚点缩放（`Platform.OS === 'web'` 隔离，不影响 Android）。
   - `app/src/components/MapControls.tsx` 实现限位虚拟摇杆（`PanResponder`，松手回弹）、限位 `+ / −` 缩放按钮（`0.85× ~ 2.4×`）及细长全街小地图（`48 × 152`，实时显示蓝点与朱红预览框，`东/西` 移出边框防压字，点击跳转对应街段）。
   - `app/index.html` 将手机框高度改为 `min(820px, calc(100dvh - 54px))` 并增加 `user-select: none`，防止拖出摇杆环外时误选页面文字。
3. **关键决策纠偏与视觉精修（`ca150ed`、`ba200ac`、`36b9a08`、`3972d82`、`1a661d5`）**
   - **位置圆点与视角**：代表自己的蓝色位置圆点 `X` 严格锁定在主巷中线 `MAP_WORLD.laneX`（`270`），上下推摇杆仅沿道路正中行走；放宽视角左右与上下缓冲边距（`PAN_MARGIN_X = 160`、`PAN_MARGIN_Y = 80`），小地图红框同步裁切在边框内。
   - **HUD 按钮定稿**：左上 `图鉴` / `手记` 改为无外框放大竖排（`图鉴` `58px` 图标 + **仅保留同宽进度条、去掉 `5/15`** + `图鉴` 文字；`手记` `52px` 图标 + `手记` 文字）。
   - **平衡美观与就近弹窗**：试过右侧单手拇指竖栏后，按用户要求回调为**顶部左右对称 + 中央通透 + 底部错落对称**；取消底部固定院落弹窗，改为 `computeSmartPopupPlacement` 实时跟随目标院落坐标并自动避让 HUD（`图鉴`/`手记`/`红印`/`小地图`）与院落本体，卡片标题允许两行自然换行（`59号 · 史家胡同小学二年级部` 无截断）；弹窗打开时自动隐藏 `罗盘` 与 `⌖` 回位按钮。
   - **底部边缘留白**：将底边基准提升至 `bottomPad = Math.max(insets.bottom, 34)`、左右收至 `22px`，并将左右两组控件（`罗盘 + 摇杆` 与 `⌖ + +/−`）整体再上移至 `bottomPad + 44`，与居中 `进入漫游 >`（`bottomPad + 4`）形成舒展弧线并远离手机圆角边缘。

## 3. 验证结果

- **类型检查与构建（每轮改动均复测）**：`npx tsc --noEmit`（RN 端）退出码 `0`、`npm run typecheck:web` 退出码 `0`、`npm run build:web` 零警告通过（最新 `dist-web/assets/index-DZtk1rnW.js`，`367.45 kB` / gzip `115.70 kB`）。
- **内置浏览器实测（`http://localhost:5173/`）**：
  - 全街细长地图、蓝色位置圆点、小地图蓝点与红框同步联动均正常；
  - 摇杆上下走动（蓝点锁死道路正中）、左右自由平移视角、单指/鼠标直拖、滚轮锚点缩放、`⌖` 一键回位、点击 `史家小学` / `42号` 就近无遮挡弹窗及 `×` 关闭恢复均实测通过；
  - 最新一轮（`1a661d5`）确认左右两组控件水平齐平且远离圆角边缘、居中 `进入漫游 >` 形成均衡错落感；
  - **已知控制台/观察项**：`react-native-svg` 在 dev 模式下仍有 7 条 React DOM 属性警告（`onResponder*`、`transform-origin`），无功能异常；默认首屏下 `进入漫游 >` 下沿略压底图「西口 · 东四南大街」上半字样；RN-Web 原生 `Modal` 在桌面浏览器中默认铺满窗口。

## 4. 遗留问题与下次会话入口

1. **视觉微调（可选）**：若需完全露出首屏底部「西口 · 东四南大街」，可微调地图初始 `camY` 或底图西口文字位置；桌面预览可按需将 `Modal` 改为手机框内居中浮层。
2. **核心工程主线（下一步优先级最高）**：
   - 落地 `app/src/db/seed.sql`、SQLite 驱动与 `DataRepository`（非破坏式 upsert）；
   - 将 `app/` 中 `图鉴` 扩展为完整 15 处（当前预览数组含 12 处，与 `TOTAL_DISPLAY_COUNT = 15` 对齐）并补齐 `50 / 32 / 8` 号文案；
   - 实现 `手记`（明信片贴纸工坊 + `ViewShot` 导出）与 `进入漫游`（嵌入 `dist-web3d` 离线体素沙盘 `WebView` + `VoxelBridge` 双向通信）；
   - 在 `Pixel_9a` 或安卓真机完成 `assembleDebug`、`IT-09`（3D）及 `IT-08`（TTS 额外功能）实测。
3. **远端同步**：`main` 分支本地提交尚未推送至 `origin/main`（推送前须 `gh auth status` 核验账号 `Tucyan` 并获用户确认）。

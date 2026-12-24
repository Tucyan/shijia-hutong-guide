> **归档说明（2026-12-24）**：2026-12-22 Web 端旧版 10 点联调快照（已归档）。后续 13 点扩容、全屏视图与白底提亮见 [会话 015–018](../../session-logs/README.md)。

# Web 端功能联调与初审记录（2026-12-22）

> 测试目标：`http://127.0.0.1:5187`（React Native Web 预览 + 离线体素 3D `web3d/index.html`），使用本机 Microsoft Edge + Playwright（`deviceScaleFactor: 1`, `isMobile: true`, `hasTouch: true`）进行实操联调与重叠检测。本轮未启动安卓模拟器，未关闭 `5187/5188`。

## 1. 修复项

1. **体素 HUD 布局与避让（[RoamScreen.tsx](../../../../app/src/screens/RoamScreen.tsx)）**
   - 将原底部居中的 `图鉴 / 手记 / 拍照`（旧截图中遮挡左下摇杆与右下「向东前行 →」）移至**右侧中部紧凑小游戏悬浮工具区**（无左右彩条，外层 `pointerEvents="box-none"` 不挡手势）。
   - 将附近建筑交互卡（`voxel-nearby-card`）与东端提示移至**顶部居中天空留白区**，远离底部摇杆、`向东前行 →` 及右中工具栏。
   - 将底层拍照未命中错误码（`no_target` / `facing_away` / `too_far` / `occluded` 等）映射为可读中文提示。
2. **Web 系统返回与控制台报错修复（[App.tsx](../../../../app/App.tsx)、[FormalHomeAssets.tsx](../../../../app/src/components/icons/FormalHomeAssets.tsx)、[index.html](../../../../app/index.html)）**
   - Web 端跳过 `BackHandler.addEventListener`（消除 3 条 Web 端报错），改为共用返回优先级处理 + `history.pushState` / `popstate` 同步，确保浏览器系统返回同样先关弹层/叠加页、退出漫游时仅同步东西位置。
   - 体素页全局 Toast（`录音待提供` / `已点亮…`）上移至 `top: 158` 天空区，避免遮挡摇杆。
   - 使用 `roamStartProgressRef` 避免退出回调闭包陈旧。
   - `FormalHomeAssets.tsx` 将 `<G rotation={-38} origin="44, 36">` 改为 `<G transform="rotate(-38 44 36)">`，消除 DOM `transform-origin` 报错。
   - `app/index.html` 增加内联 SVG favicon，消除 `/favicon.ico` 404 报错。
3. **测试夹具修复（[AppIntegration.test.tsx](../../../../app/__tests__/AppIntegration.test.tsx)）**
   - 为 `react-native-safe-area-context` mock 补全 `SafeAreaInsetsContext`，修复 `VoxelFloatingControls` 在集成单测中触发 `VoxelErrorBoundary` 降级的问题。

## 2. Edge 手机端实测结果

- **几何零重叠（`390×844` 及紧凑屏 `360×640`）**：通过。右中工具栏（`图鉴` / `手记` / `拍照`）与顶部附近卡片均不遮挡左下摇杆与右下「向东前行 →」；`录音待提供` Toast 位于 `top: 158`，不遮挡摇杆。
- **无 HUD 拍照与背对/未命中拒绝**：通过。预览成片为纯净 3D 街景（无 HUD），未命中显示中文原因「画面未命中已核验建筑，请对准建筑正脸重试」且禁用「确认打卡」，「写入手记」与「重拍」可用；转向 59 号正面后命中 `已命中：59号 · 小学`（`H01-P001`），确认打卡成功并弹出 `已点亮 59号 · 学堂印（街景拍照）`；成片可成功写入手记并在列表中显示真实缩略图。
- **附近介绍与讲解预留**：通过。到达 59 号（`p=0.102`）弹出 `59号 · 小学` 卡片，点击「播放讲解」提示 `录音待提供`，点击「介绍」展示预留讲解按钮与拍照验证说明（无音频播放与 TTS）。
- **图鉴（体素内直达）**：通过。含 `47/45/11` 号、不含 `42` 号；点开 47 号可原地展开/收起故事（无需打卡）；显示「回街景拍照打卡」，不可绕过拍照验证。
- **两次非建筑位置往返地图（含系统返回）**：通过。
  - 初始首页小地图 `cy = 117.18` → 进入漫游 `#embedded=1&progress=0.0738`（对应 `x≈55.0m`）。
  - 移至非建筑位置 `p1 = 0.130` → UI 关闭返回首页 `cy = 110.51` → 再次进入 `#embedded=1&progress=0.1300`（未吸附建筑、未重置）。
  - 移至非建筑位置 `p2 = 0.315` → 浏览器系统返回（`page.goBack()`）回到首页 `cy = 88.56`（角色准确落于 47 号与 45 号之间）→ 第三次进入 `#embedded=1&progress=0.3150`。
- **2D / 3D 位置对齐核对**：10 个核验点与 42 号参考门牌西→东顺序一致；7 个 OSM 参考点及 47/45 号示意点与 3D `frontages` 偏差在 `1.0–12.5m` 区间内（属非等比例示意街段正常框宽差），11 号东段示意点保持在 20 号以东（2D 示意 `583.4m` vs 3D `548.0m`）。
- **页面异常**：`pageErrors = []`。仅剩非阻断的 React 19 + `react-native-web` `PanResponder` 属性告警，以及 Vite dev 模式下向 `web3d/index.html` 注入 `@vite/client` / `@react-refresh` 被其离线严格 CSP 拦截的提示（生产构建 `dist-web` 及 Android 原生 WebView 不受影响）。

## 3. 自动化校验

- Jest 全量（`--runInBand`）：**10/10 suites passed，73/73 tests passed**（10.8s）
- TypeScript：`tsc -p tsconfig.web.json --noEmit` 与 `tsc --noEmit` **均通过（exit 0）**
- Web 构建：`vite build` **通过（1.39s，产物 `app/dist-web/`）**

## 4. 实测截图证据位置（未入库）

- `evidence-v2/`（`01-home.png`、`02-roam-initial.png`、`05-capture-hit.png`、`06-journal-saved.png`、`07-atlas-in-place-story.png`）
- `evidence-v3/`（`03-capture-miss-chinese.png`、`04b-play-guide-toast.png`、`08a-home-return-1.png`、`08b-home-return-2-sysback.png`、`09-roam-360x640-nearby.png`、`report.json`）
- 说明：本地临时目录 `C:/Users/ALmerb/.gemini/antigravity-cli/brain/69b40eb2-d0de-413e-a368-306707155993/scratch/`。
- **未验证项**：Android 模拟器与真机本轮未启动/未执行（按任务要求）；无头 Edge 在 `deviceScaleFactor: 2` 下存在 iframe 视口按 1/DPR 缩放的 Chromium 模拟已知限制，本轮采用 `deviceScaleFactor: 1` 完成 Web 预览实测。

# 016 · Day 3 · 横屏体素手感与布局精调、首页中线对齐及文档冲突巡检

- **时间**：2026-12-23 `15:29–15:43`（UTC+8）
- **基线 → 结束 Commit**：`967b37b` → `c6467dd`（另含本次文档同步与日志提交）
- **阶段**：Day 3（横屏体素交互打磨、首页控件对齐与全仓关键文档一致性清理；课程正式测试基线仍以安卓模拟器为准，实机安装试用系按用户指令执行）
- **关联编号**：`FUNC-VOXEL-01`、`FUNC-UX-04`、`PROC-02`（同步涉及 `ADR-008`、`ADR-009`）

## 本次目标

1. 优化横屏体素 3D 交互体验：放大并内移左下摇杆与右下「加速 / 向东前行 →」、修复滑摇杆时点击加速无反应、将「图鉴 / 手记」移至与返回键同一行。
2. 首页右侧定位与缩放控件组上移至与左下摇杆同一水平中线。
3. 横屏体素「拍照」按钮上移并居中于顶部「← 图鉴 手记」与左下放大摇杆之间。
4. 全面排查并修复关键文档中的冲突项与过时表述，新增会话日志并提交推送。

## 已完成工作与 Commit 区间

| Commit | 摘要与主要改动 |
|---|---|
| `57d71e5` | 修复 `web3d/index.html` 中 `@media(max-height:520px)` 位于基础规则之前导致横屏 `#east-pad` 样式被覆盖的问题；横屏摇杆调至 `118×118`（芯 `52`）、`left:max(64px, env+32px)`、`bottom:22px`；右侧「加速 / 向东前行 →」调至 `min-width:128px/150px`、`font-size:15.5px/16px`、`right:max(56px, env+32px)`、`bottom:96px/26px`；`#speed-pad` 改为 `onpointerdown` 即时切换（保留键盘 `e.detail===0`）并对镜头拖拽（`_lookPid`）、摇杆（`_stickPid`）、东行（`_eastPid`）隔离 `pointerId`；`RoamScreen.tsx` 横屏将「图鉴 / 手记」移至顶部左侧与 `←` 同行等高（竖屏不变避免与免责声明重叠）；补充 `LandscapeExperience.test.tsx` 与 `VoxelView.test.tsx` 用例 |
| `c6467dd` | `FormalHomeScreen.tsx` 将右侧定位/缩放控件组上移并与左下摇杆垂直中线对齐（容器高 `152` 防止安卓端点击区裁切，同步更新卡片避让矩形）；`RoamScreen.tsx` 移除横屏左侧栏两个占位，使「拍照」自然上移并居中于顶部工具与左下摇杆之间 |
| 本次提交 | 修复 8 份文档中的冲突与过时表述，归档会话日志 `016` 并更新索引 |

## 文档冲突与过时项清理清单

| 文档 | 发现的问题 | 修复处理 |
|---|---|---|
| `AGENTS.md` | 缺少横屏体验、`pointerdown` 多指加速、顶行「图鉴/手记」/居中「拍照」及首页右控对齐；仍写「`b2998b0` 尚未重打安卓 APK」 | 同步最新产品与交互口径、更新基线至 `039f1d0..c6467dd`，区分实机试用与待补模拟器验收 |
| `docs/00-course-requirements.md` | `FUNC-VOXEL-01` 仍为旧文案（「待新 APK 验收」、缺横屏与多指加速口径） | 补齐横屏、多指加速与 `c6467dd` 实机试用状态（仍标待模拟器验收） |
| `docs/03-design/design-spec.md` | 仍写「全局竖屏」与 `039f1d0` 横屏体验冲突；ASCII 图与 `4.3`/`4.4` 缺横屏布局、原生分页 `ScrollView` 与首页右控对齐；**出现重复编号 `4.`** | 修正为「默认竖屏、体素漫游页支持横屏切换」，更新 ASCII 与条款并重编为 `4. / 5. / 6.` |
| `docs/03-design/voxel-assets.md` | 仍写 `onNearbyChange`/`captureRequest`/`onCapture` 为「待底层交付接线」；缺横屏与多指交互说明 | 改为已接线状态，补齐 `isLandscape`/`onToggleOrientation` 与 `039f1d0..c6467dd` 交互契约 |
| `app/src/native/README.md` | 模块清单漏登 `src/native/orientation.ts`（`ShijiaOrientationModule` / `orientation.web.ts`） | 补齐方向与偏好模块条目并同步 `VoxelView` 说明 |
| `docs/04-process/bugs.md` | `BUG-001` 仍写旧的「单向沿街漫游」原因；`BUG-003`（Jest `Access is denied`）仍标「待本地终端验证」；`BUG-004` 仍标「待底层 props 与上层收口」 | 分别修正为 `ADR-008/009` 现状、`已解决（环境）` 与 `代码已收口（待模拟器复核）` |
| `docs/04-process/tests/system-test-day4.md` | `ST-02` 仍写「尚未重打安卓 APK」 | 改为「待模拟器执行（另已在 `Xiaomi 23117RK66C` 完成 `039f1d0→c6467dd` 实机试用，不替代模拟器验收）」 |
| `docs/02-plan/harness-handoff.md` | 顶部仅声明「第三批尚未执行」，易与当前进度混淆 | 保留计划原文并追加进度注记，指向 `AGENTS.md` 与会话 `014–016` |

## 验证结果

- **自动化检查**：
  - `57d71e5` 全量 Jest：**`15/15` 套件、`113/113` 用例通过**（`10.402 s`）；双套 `tsc --noEmit` 与 `web3d/index.html` 两段内联脚本 `node --check` 均为 `0`。
  - `c6467dd`（先跑完首页修改后的全量 `15/15`、`113/113` 后，调整横屏「拍照」居中）补跑 `LandscapeExperience.test.tsx` 与 `VoxelRoamInteraction.test.tsx`：**`2/2` 套件、`9/9` 用例通过**；双套 `tsc --noEmit` 均退出 `0`。
- **Android 离线构建与实机验证（`Xiaomi 23117RK66C` / `f0a9da3d` / Android 16 API 36）**：
  - `57d71e5` APK：`18,736,110` 字节，SHA-256 `BFFC1339CD62A6645D29F6CBD40E449E8A8246C0E9067A89A0C3B28A5BA47A1A`，安装 `Success`；实测顶部 `←` / `图鉴` / `手记` 均对齐于 `y=159..306`，`加速` 点击即时切换为「加速中」（`[2555,938][3006,1106]` vs `向东前行` `[2478,1169][3006,1351]`，间隔 `63px`）。
  - `c6467dd` APK：`18,736,002` 字节，SHA-256 `FA7D4D235C36E170456AE40ABDEF7EFF2C491B5B0FEEE40A8128281EF2F0DAEE`，安装 `Success`，冷启动 `835 ms`；实测首页摇杆 `[70,2297][462,2689]`（中线 `2493.0px`）与右侧定位/缩放组 `[1265,2259][1405,2722]`（中线 `2490.5px`）偏差仅 `2.5px`；横屏「拍照」`[138,527][320,709]` 距顶部工具 `221px`、距下方放大摇杆约 `241px`。
- **推送核验**：`gh auth status` 确认为 `Tucyan`，已将 `57d71e5`、`c6467dd` 推送至 `origin/main`（本次文档提交随后一并推送）。仓库外截图与 APK 未纳入 Git。

## 遗留问题与下个会话入口

- **待用户顺手实测**：`adb shell input` 仅能模拟单指触控；双指「左手滑摇杆 + 右手点加速」已在代码层完成 `pointerdown` + `pointerId` 隔离修复，仍待用户在真机实际手势复核手感。
- **既有未决项**：
  - HyperOS 上 `SpotStoryModal` 刚打开后的第 1 次快速横滑偶发未接管（详见会话 `015`）。
  - `BUG-005`（短笔记无 UI）、`BUG-007`（WebFallback 校验与事务边界）、`AtlasScreen` 底部「拍照点亮印章」始终指向 `nextPendingSpot`。
  - 课程正式**安卓模拟器**验收（`IT-09`、`ST-02`、`ST-04a`、`ST-07`）仍待补齐，以及非体素窄屏（`360×800`）检查、用户手册、`≤10` 页 A4 正式文档包与答辩幻灯片。

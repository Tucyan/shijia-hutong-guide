# 015 · Day 3 · PR #1 合入、交互打磨、体素横屏体验与实机验收截图

- **时间**：2026-12-23 `14:17–15:26`（UTC+8）
- **基线 → 结束 Commit**：`51f9a46` → `8596ed4`（另含本次日志提交）
- **阶段**：Day 3（持续完善安卓移动端体验与实机验证；课程正式测试基线仍以安卓模拟器为准，实机安装试用系按用户指令执行）
- **关联编号**：`FUNC-UX-04`、`FUNC-STAMP-01`、`EXT-01`、`PROC-02`（同步涉及 `ADR-006`、`ADR-009`）

## 本次目标

1. 审核并先修后合 `codex/day3-data-qa`（PR #1），清理废案原型 `experiments/west-walk/`。
2. 修复首页进入图鉴/手记后地图位置重置问题，优化故事弹层横向滑动翻页并精简手记编辑流。
3. 落地首页与体素世界新一轮交互调整（查看图鉴直达、左上独立罗盘、摇杆对齐、双指缩放去卡顿、移除手动 `2.5D` 按钮、增加 `加速` 开关、实时罗盘、仅面向建筑弹出提示）并同步设计文档口径。
4. 为体素 3D 世界增加横屏体验切换与默认「横屏体验更佳」弹窗（支持勾选「不再弹出此提示」）。
5. 推送远端、重打离线 `arm64-v8a` Release APK 安装至 `Xiaomi 23117RK66C`，实机复核并补齐覆盖全部未查看更新的截图；发现真机问题即修复重装验证。

## 已完成工作与 Commit 区间

| Commit | 时间（+0800） | 摘要与主要改动 |
|---|---|---|
| `6d3c834` | `14:17:00` | 修复 `RoamScreen` 2.5D 降级窄屏底栏 `actionRow` 排版，移出 `onProgress` 在 React state updater 中的副作用，同步 `ADR-009` 注释与 `system-test-day4.md`、`adr-006`、`session-logs/README.md` |
| `7dfaad4` | `14:17:32` | 创建并合并 PR #1（`Tucyan/shijia-hutong-guide#1`，含 `BUG-006` 旧库迁移修复、`ADR-009` 双向自由漫游与 `6d3c834` 审查修复） |
| `19356c7` | `14:20:24` | 彻底删除废案 `experiments/west-walk/`（`index.html`、`README.md`），更新接力文档 `docs/02-plan/harness-handoff.md`（保留历史日志 `010`/`013`/`014` 不动） |
| `f9817b1` | `14:41:13` | 修复离开首页进入图鉴或手记返回后地图位置与视角重置（`app/App.tsx`、`FormalHomeScreen.tsx`，新增 `HomeSnapshotPersistence.test.tsx`） |
| `f431fad` | `14:41:13` | 初版为 `SpotStoryModal.tsx` 增加左右滑动翻页（`PanResponder` + `Animated.Value`，新增 `SpotStoryModal.test.tsx`；后于 `8596ed4` 经实机发现问题后重构） |
| `31e9f28` | `14:44:29` | 精简手记编辑流：标题与正文改为选填、保留「记录日期」勾选框（默认勾选）、合并为自由 `#` 标签栏（6 个推荐标签 + 连打/拆分去重）、暂隐编辑器与导出页贴纸（`journalHelpers.ts`、`JournalScreen.tsx`、`JournalExportScreen.tsx`、`Journal.test.tsx`）；以 `__meta:no_title__` / `__meta:hide_date__` 哨兵零 schema 破坏兼容 |
| `de9aadf` | `15:03:03` | 首页已打卡卡片与非体素已打卡故事弹层改为「查看图鉴」直达对应地点；首页罗盘独立悬浮于左上「图鉴/手记」下方（不延长底板）；摇杆对齐目标位置并放大（`112dp`）；`HutongVectorMap.tsx` 固定 SVG 尺寸并使用 GPU `transform` + `rAF` 合并修复双指缩放卡顿 |
| `2cbcf56` | `15:03:04` | 体素 `web3d/index.html` 对齐摇杆位置与尺寸、新增 `#speed-pad` 加速开关（步行 `×2.5`、东行 `×2`）、`_emitNearby` 增加面向建筑校验（进入约 `±50°` / 维持约 `±60°`）、新增 `_emitHeading` 实时方向消息；原生 HUD 移除手动 `2.5D` 按钮（仅加载失败自动降级），罗盘随镜头实时旋转并显示八方位 |
| `2c5214c` | `15:03:04` | 同步 `AGENTS.md`、`docs/00-course-requirements.md`、`design-spec.md`、`voxel-assets.md`、`integration-test-day3.md`、`system-test-day4.md`、`app/src/native/README.md` 口径 |
| `039f1d0` | `15:07:55` | 新增原生方向与偏好模块 `ShijiaOrientationModule.kt` 及 TS/Web 适配（`orientation.ts` / `orientation.web.ts`）；`RoamScreen` 默认弹出「横屏体验更佳」（含「不再弹出此提示」勾选框，退出自动恢复竖屏）；`VoxelFloatingControls` 增加「横屏/竖屏」切换；`web3d/index.html` 新增 `@media(max-height:520px)` 横屏 HUD 自适应布局；新增 `LandscapeExperience.test.tsx` |
| `8596ed4` | `15:16:40` | 实机问题修复：将 `SpotStoryModal.tsx` 从 `PanResponder` 替换为原生水平分页 `ScrollView`（并将正文、参观提示与拍照礼仪统一纳入可划页区域以扩大手势命中范围），同步重写 `SpotStoryModal.test.tsx`；将 `web3d/index.html` 横屏 `#speed-pad` `bottom` 从 `66px` 调至 `78px` 消除与 `#east-pad` 贴边 |

## 关键决策与实机纠偏

- **故事弹层横滑重构（`f431fad` → `8596ed4`）**：`PanResponder` + 嵌套 `ScrollView` 在 `Xiaomi 23117RK66C`（Android 16 / RN 0.81 Fabric `Modal`）实测无法响应横滑。改用原生水平分页 `ScrollView`（`horizontal`、`pagingEnabled`、`nestedScrollEnabled`、`directionalLockEnabled`）后，实机左滑翻页、末页不越界、右滑回首页及点击圆点/按钮同步均已通过。
- **横屏按钮间距修正（`039f1d0` → `8596ed4`）**：实机截图中 `加速中` 下边沿贴到 `向东前行 →` 上边沿；将横屏 `#speed-pad` 调整至 `bottom:78px` 后，实测 `uiautomator` 边界留有 `35px` 间距（`[2856,1039][3125,1169]` vs `[2744,1204][3132,1358]`）。
- **手记零破坏兼容（`31e9f28`）**：保持 8 张 SQLite 物理表结构不变，未选标题/隐藏日期通过 `mood_tags_json` 元数据哨兵记录，数据库兜底标题 `'无题手记'` 在界面与分享文案中隐藏。
- **截图管道纠偏**：PowerShell 5.1 下 `adb exec-out screencap -p > file.png` 会因文本编码破坏 PNG 文件头；后续全部改用 `adb shell screencap -p /sdcard/*.png` + `adb pull` 并清理手机 `/sdcard` 临时文件。
- **边界声明**：本轮测试截图与 APK 均存放于仓库外（会话产物目录 / Gradle 构建目录），未提交入库；已推送至 `origin/main`（账号 `Tucyan`）。

## 验证结果

- **自动化检查（`8596ed4`）**：
  - `npm --prefix app test -- --watchAll=false --runInBand`：**`15/15` 测试套件、`112/112` 用例通过**（`11.365 s`）。（注：`039f1d0` 时为 `113/113`，`8596ed4` 重写 `SpotStoryModal.test.tsx` 精简为 5 个原生分页用例后为 `112/112`。）
  - `tsc --noEmit` 与 `tsc -p tsconfig.web.json --noEmit`：均退出 `0`。
  - `web3d/index.html` 两段内联 `<script>` `node --check`：`script 0: exit=0`、`script 1: exit=0`。
  - `gh auth status`：确认为 `Tucyan` 并成功推送 `039f1d0..8596ed4 main -> main`。
- **Android 构建与实机安装（`Xiaomi 23117RK66C` / `f0a9da3d` / Android 16 API 36）**：
  - `039f1d0` 离线 `arm64-v8a` Release APK：`18,736,078` 字节，SHA-256 `9149E5119B8E63A7539720499DA1D93826DF02CCC354CB8A22C40AF35094F569`，安装 `Success`。
  - `8596ed4` 离线 `arm64-v8a` Release APK：`18,734,766` 字节，SHA-256 `F877871A29751ABE33A04C97E654FDE1B6BFF7AEB92DF80DAE7A69F7C1824405`（`BUILD SUCCESSFUL in 28s`），覆盖安装 `Success`，冷启动 `480 ms`。
- **实机截图复核（12 张均已在仓库外产物目录逐张目视核验，不含入库）**：
  - 首页左上独立罗盘与放大上移摇杆、45 号已打卡卡「查看图鉴」、故事第 1 页「查看图鉴」、故事第 2 页横滑翻页（`story-page-dot-1 selected=true` / 「读完返回」）、直达 45 号图鉴、返回首页完整保留 `0.8×` 缩放与人物位置、极简手记顶部与 `#` 标签区（`#秋日胡同 ×`）。
  - 竖屏进入体素默认「横屏体验更佳」弹窗（无 `2.5D` 按钮）、切换横屏 `3200×1440`、`加速中` 间距 `35px` 且面向 59 号小学（罗盘实时转至「西北」）弹出「`● 59号 小学 | 介绍 | 播放讲解`」、转向街心（罗盘实时回到「东」）弹窗自动收起。

## 遗留问题与下个会话入口

- **实机观察（待评估是否跟进）**：在 `Xiaomi 23117RK66C`（HyperOS / Android 16）上，`SpotStoryModal` 弹窗刚打开后的第 1 次快速横向滑动偶发未接管（尤其从右边缘 `x=1200` 附近起手），紧接着再次滑动即双向稳定响应；暂怀疑与 `Modal` fade 动画或 `scrollEnabled` 状态切换时序有关，后续可按需排查优化。
- **既有未决项**：
  - `BUG-005`（`user_marks.note` 短笔记无 UI 入口）、`BUG-007`（WebFallback `saveJournalEntry` 校验与 `deleteJournalEntry` 事务边界）状态不变。
  - `AtlasScreen` 底部「拍照点亮印章」按钮仍指向 `nextPendingSpot`（未随已打开详情切换，未擅自改动）。
  - 课程正式验收基线仍需在安卓模拟器补齐（含 `b2998b0..8596ed4` 新改动），体素验收与性能专项仍按既有策略管理。
  - 待推进非体素页面窄屏（`360×800`）、长文本与返回键检查，以及用户手册、`≤10` 页 A4 正式报告与答辩幻灯片。
- **下次会话提醒**：接手先检查 `git status` 与最新 `main`（`8596ed4` + 本记录提交），读取本日志及 `docs/02-plan/harness-handoff.md`。

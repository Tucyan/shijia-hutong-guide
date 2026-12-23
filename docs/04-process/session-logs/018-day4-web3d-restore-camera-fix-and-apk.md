# 会话记录 018 · Day 4 · 首页相机避让、53 号文案清理、离线体素包恢复与 Release APK 重打包

## 基本元信息

- **日期与时段**：2026-12-23 `19:20–19:57`（UTC+8，含上段收尾与本轮构建归档）
- **阶段**：Day 4（收口修复与离线重打包）
- **基线 Commit → 结束 Commit**：`8173642` → 本记录提交
- **关联需求与决策**：`FUNC-CORE-02`、`FUNC-VOXEL-01`、`FUNC-UX-03`、`ADR-009`

## 本次目标

1. 通过**仅调整首页初始地图相机坐标（不移动、不缩放摇杆）**解决左下角摇杆略微遮挡「59 史家小学」文字的问题。
2. 清理 53 号 `audioScript` 结尾重复的准入提醒。
3. 修复此前体素建模合并覆盖嵌入式壳文件导致的 `app/android/app/src/main/assets/web3d/index.html` 退化与 `VoxelView.test.tsx` 断言失败，保留最新东段街景模型与 13 处白名单。
4. 同步 `docs/01-research/poi-data-sheet.md` 及 Day 4/Day 5 交付文档中的过时待办说明。
5. 运行 `npx tsc --noEmit`、全量 Jest 回归，并重新构建离线 `arm64-v8a` Release APK。

## 已完成工作与产出清单

1. **首页初始相机避让（不动摇杆）**
   - 修改 `app/src/screens/FormalHomeScreen.tsx`：初始垂直构图由 `Math.max(height * 0.65, ...)` 调整为 `Math.max(height * 0.54, ...)`，下边界 clamp 由 `height - bottomPad - 144` 调整为 `height - bottomPad - 228`。摇杆位置与尺寸保持原样不动。
   - Web 预览截图（`390×844` `2x`）复核确认：「59 史家小学」图标与全部文字均已完全上移至摇杆上方，无文字遮挡。
2. **53 号 `audioScript` 去重清理**
   - 移除 `app/src/data/hutongPreviewData.ts`、`app/src/db/seed.sql` 中 `H01-P003`（53 号）`audioScript` 结尾重复的 `非住客准入未确认，请在街边观看。`（参观提示仍完整保留在「参观贴士」弹窗中），并用 LF + `JSON.stringify` 重建 `app/src/db/sqlAssets.ts`。
3. **恢复嵌入式离线体素包 `app/android/app/src/main/assets/web3d/index.html`（`1,397,405` 字节）**
   - 排查确认 `e1e59f0..be2694a` 体素建模提交覆盖了 `57d71e5` 的嵌入式安卓壳（丢失 `body.embedded`、`#east-pad`、`#speed-pad`、天穹、`headingDeg`、`_photoCore`、`VERIFIED_POIS` 与桥接消息）。
   - 合并 `57d71e5` 嵌入式壳/多指 `pointerdown` 加速/罗盘/拍照桥接 + `HEAD` 最新 `DATA` 与 `src/web3d/*.js` 模型（含 33/27/13 号东段街景）+ 13 处 `VERIFIED_POIS` 白名单重建离线包。
   - 无头 Chrome WebGL 烟测（`844×390`，`progress=0.755`）：`boxes 214021`、`errors: 0`，正常发出 `progress` / `heading` / `nearby` / `ready` 桥接消息，画面确认绿门 `史家13號`、红门灯笼、天穹、银杏与横屏「加速 / 向东前行 →」按钮。
4. **文档同步与 `poi-data-sheet.md` 补齐**
   - `docs/01-research/poi-data-sheet.md` 已同步为 **18 候选 / 13 已核验 / 10 `range_pending`**（含 `P016/P017/P018`、`S001–S056` 及体素基准口径）。
   - 同步清理 `AGENTS.md`、`docs/00-course-requirements.md`、`docs/04-process/daily-reports/day4.md`、`docs/05-manual/user-manual.md`、`docs/06-summary-defense/{project-summary.md,formal-doc-pack.html,defense-slides.html,defense-outline-and-script.md}` 中关于摇杆遮文字、53 号讲稿尾句、`VoxelView.test.tsx` CSS 断言、采集表未同步及未重打包的过时描述，补录新版 APK 元信息。
5. **重新构建离线 `arm64-v8a` Release APK**
   - 命令：`.\gradlew.bat assembleRelease --offline -PreactNativeArchitectures=arm64-v8a`（JDK 17，本地 Android SDK）。
   - 结果：`BUILD SUCCESSFUL in 1m 20s`（151 tasks: 16 executed, 135 up-to-date），产物 `app/android/app/build/outputs/apk/release/app-release.apk`（**不入 Git**）。
   - 元信息：**`18,796,022` 字节**（`2026-12-23 19:55:46`），SHA-256 `DB4FEFABB3C8735285F0F5C0A7EC4CABDBBEE36CB21A5595A76122A72AA056CB`。

## 验证结果

- `npx tsc --noEmit`：退出码 `0`。
- 全量 Jest（`npx jest --ci --silent`）：**`15/15` 套件、`112/112` 用例全部通过**（`14.131 s`，含此前失败的 `VoxelView.test.tsx` 与 `DataLayer.test.ts`）。
- Web 构建（`npm run build:web`）：构建成功（`2.00s`），已重截首页与 53 号故事全屏预览图复核。
- Android 离线 Release 构建：退出码 `0`，包内资产已核对（`assets/web3d/index.html` `1,397,405` B，压缩后 `296,767` B，含 `speed-pad`/`east-pad`/`H01-P018`/`north-mural`/`dongdan-north`；`assets/index.android.bundle` `1,494,412` B）。
- `formal-doc-pack.html` PDF 分页复核：Chrome `--print-to-pdf` 实测 **`PDF_PAGES=10`**（`1,197,946` 字节，符合 `≤10` 页 A4 要求）。

## 遗留问题与下个会话入口

1. 当前已重打的是 **`arm64-v8a` 离线 Release APK**（与历史 `c6467dd` 同规格，供 `arm64` 实机/环境使用）；若在 `x86_64` 安卓模拟器 `Pixel_9a` 上执行课程正式全量回归，需额外运行 `-PreactNativeArchitectures=x86_64` 构建对应架构包。
2. 课程正式**安卓模拟器全量回归验收**（`IT-05a/05b/06/09`、`ST-02`/`ST-04a`/`ST-07`、窄屏 `360×800` 及性能实测）与答辩前备份演示录屏仍待执行。
3. 既有低优/未决项保留：`BUG-005`（短笔记无 UI）、`BUG-007`（Web 回退边界校验）、`AtlasScreen` 底部「拍照点亮印章」指向 `nextPendingSpot`、HyperOS 故事页旧观察及 2 GB 低内存稳定性待查。
4. 全部 `.workbuddy/` 未追踪目录、运行 `.db` 与 APK 二进制按规范保持未提交。

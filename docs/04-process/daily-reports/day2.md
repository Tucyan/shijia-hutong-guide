# Day 2 阶段进度报告（更新至 2026-12-22 晚）

- **关联检查项**：`PROC-01`、`DAY2`
- **当日状态**：**核心模块已编码；重启前已验证模拟器 `Pixel_9a` 的 Release 飞行模式首页（但为旧 UI）；最新单向口径待收口与重测**

## 1. 今日已完成（已编码 / 已更新文档）

- [x] **五页面全局小游戏风界面与最新单向需求收敛**（[ADR-005](../../01-research/adr-005-five-pages-persona-recorded-audio.md) + [ADR-006](../../01-research/adr-006-free-roam-cancel-routes-filters.md)）：主页 / 图鉴 / 手记 / 漫游中 / 手记导出页；**明确取消推荐路线、路线章和路线筛选，改为仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环），图鉴原地展开/收起故事无需打卡**（保留原始课程 `FUNC-CORE-03` 要求与偏离风险说明，不将单向沿街漫游记为已验收推荐路线）。
- [x] **核验 10 点数据过滤与视觉规范**：`hutongPreviewData.ts` 保留 15 条 `HUTONG_SPOTS` 供地图参照，导出 `DISPLAY_SPOTS` 与 `isDisplaySpot(id)` 严格限定 `verified` 10 点（`P001/002/003/004/006/007/011/012/013/014`，**含 47/45/11，不含 42**）；`SpotEmblemIcon` 提供 10 个独立设计矢量图标；`SpotPhotoPlaceholder` 实现无字纯色矩形占位与点击放大预览；`freeRoam.ts` 已存在前序逻辑，待按最终单向（禁止换向倒退或循环）口径收口。
- [x] **本地数据层与原生 Android 模块（已编码，零新增第三方 Maven 依赖）**：`schema.sql`（8 表）、`seed.sql`（幂等非破坏导入，`range_pending` 为 `NULL`，`audio_path` 为 `NULL`）、`DataRepository`、`AppDataProvider`，以及 Kotlin 原生包 `ShijiaSqliteModule` / `ShijiaMediaModule` / `ShijiaVoxelWebViewManager`（加载离线 `assets/web3d/index.html` 并拦截外网，异常/8s 超时自动降级 `VoxelFallback2D`）和 Web 回退实现。
- [x] **重启前模拟器旧版验证记录**：重启前已在安卓模拟器（`Pixel_9a`）验证 **Release 飞行模式首页可显示（但为旧 UI）**；最新版界面与全流程待测。
- [x] **测试代码已编写**：`app/__tests__/` 已含 `App.test.tsx`、`AppIntegration.test.tsx`、`DataLayer.test.ts`、`FreeRoamMap.test.tsx`、`GuideDisplayAndUI.test.tsx`、`Journal.test.tsx`、`MapFrontages.test.ts` 等 Jest 测试文件。
- [x] **文档、正式文档包与答辩材料已更新**：同步 `AGENTS.md`、`app/README.md`、导航、需求矩阵、调研缺口、设计说明书、风险预案、测试计划、用户手册、项目总结与答辩提纲；更新离线可打印 [≤10 页正式文档包](../../06-summary-defense/formal-doc-pack.html) 与 [9 页离线答辩幻灯片](../../06-summary-defense/archive/3feb58b/defense-slides.html)。

## 2. 本期不做与明确边界

- **推荐路线、路线章与路线筛选取消**：改为**仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）**（`FUNC-CORE-03` 偏离风险已单独留档于 `ADR-006` 与 `R-REQ-01`）。
- **录音不做**：取消本期录音文件录制与播放器按钮，仅保留文字讲解稿可读。
- **安卓仅模拟器**：当前无真机，测试与演示仅使用 AVD `Pixel_9a`。
- **实拍占位**：实拍图位仅用纯色矩形，不接入未完整授权的实拍照片。
- **路线与云端**：路线逐段步行距离与耗时无实测（存 `NULL`）；云端同步 API、微信 SDK 与商店合规等留在上线期，本期不扩张。

## 3. 待验证项与问题（不计为已完成验收）

- [ ] 本轮文档收尾按约束不跑构建、不跑浏览器、不改代码；待在正常终端串行执行 Jest（`--runInBand`）与 `typecheck:web`、`lint`。
- [ ] 安卓模拟器（`Pixel_9a`）**最新版**冷启动、APK 打包、飞行模式全流程、SQLite 跨重启持久化、相册/导出分享与体素 3D 渲染/2.5D 降级实测（重启前仅验证旧 UI Release 飞行模式首页）。
- [ ] 后续代码清理 `BUG-004`（移除旧筛选条、旧推荐路线控件与双向换向/倒退逻辑，严格实现仅西向东单向沿街漫游）。
- [ ] `BUG-001`（见 [bugs.md](../bugs.md)）：历史 `seed.sql` 与 `hutongPreviewData.ts` 的 `R01/R02` 站点差异仅留档备查，不进入当前 UI。
- [ ] 待后续在可打印环境导出 `formal-doc-pack.html` 并复核最终 A4 分页 ≤10 页。

## 4. 关联审查与台账

- 审查记录：[审查日志](../reviews/README.md)（含 `REV-001` 初审、`REV-002` 文档同步与重启恢复记录）
- 问题台账：[bugs.md](../bugs.md)（`BUG-001`~`BUG-004`）
- 风险预案：[risk-and-contingency.md](../risk-and-contingency.md)

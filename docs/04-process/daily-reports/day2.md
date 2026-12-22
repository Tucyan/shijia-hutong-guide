# Day 2 阶段进度报告（更新至 2026-12-22 晚）

- **关联检查项**：`PROC-01`、`DAY2`
- **当日状态**：**已编码完成核心模块，待安卓模拟器（`Pixel_9a`）与 Jest 实测验收**

## 1. 今日已完成（已编码 / 已更新文档）

- [x] **五页面小游戏风界面与范围收敛**（[ADR-005](../../01-research/adr-005-five-pages-persona-recorded-audio.md) 及其 2026-12-22 续记）：主页 / 图鉴 / 手记 / 漫游中 / 手记导出页。
- [x] **核验 10 点数据过滤与视觉规范**：`hutongPreviewData.ts` 保留 15 条 `HUTONG_SPOTS` 供地图参照，导出 `DISPLAY_SPOTS` 与 `isDisplaySpot(id)` 严格限定 `verified` 10 点（`P001/002/003/004/006/007/011/012/013/014`）；`SpotEmblemIcon` 提供 10 个独立矢量图标；`SpotPhotoPlaceholder` 实现无字纯色矩形占位与点击放大预览。
- [x] **本地数据层与原生 Android 模块（已编码，零新增第三方 Maven 依赖）**：`schema.sql`（8 表）、`seed.sql`（幂等非破坏导入，`range_pending` 为 `NULL`，`audio_path` 为 `NULL`）、`DataRepository`、`AppDataProvider`，以及 Kotlin 原生包 `ShijiaSqliteModule` / `ShijiaMediaModule` / `ShijiaVoxelWebViewManager`（加载离线 `assets/web3d/index.html` 并拦截外网，异常/8s 超时自动降级 `VoxelFallback2D`）和 Web 回退实现。
- [x] **测试代码已编写**：`app/__tests__/` 共 6 份 Jest 测试文件（`App.test.tsx`、`AppIntegration.test.tsx`、`DataLayer.test.ts`、`GuideDisplayAndUI.test.tsx`、`Journal.test.tsx`、`MapFrontages.test.ts`）。
- [x] **文档、正式文档包与答辩材料已更新**：同步 `AGENTS.md`、`app/README.md`、导航、需求矩阵、调研缺口、设计说明书、风险预案、测试计划、用户手册、项目总结与答辩提纲；新增离线可打印 [≤10 页正式文档包](../../06-summary-defense/formal-doc-pack.html) 与 [9 页离线答辩幻灯片](../../06-summary-defense/defense-slides.html)。

## 2. 本期不做与明确边界

- **录音不做**：取消本期录音文件录制与播放器按钮，仅保留文字讲解稿可读。
- **安卓仅模拟器**：当前无真机，测试与演示仅使用 AVD `Pixel_9a`。
- **实拍占位**：实拍图位仅用纯色矩形，不接入未完整授权的实拍照片。
- **路线与云端**：路线逐段步行距离与耗时无实测（存 `NULL`）；云端同步 API、微信 SDK 与商店合规等留在上线期，本期不扩张。

## 3. 待验证项与问题（不计为已完成验收）

- [ ] 本次文档汇总环境下运行 `npm --prefix app test` 遇 `Access is denied.`，待在正常终端执行 6 份 Jest 测试与 `typecheck:web`、`lint`。
- [ ] 安卓模拟器（`Pixel_9a`）冷启动、APK 打包、飞行模式离线流程、SQLite 跨重启持久化、相册/导出分享与体素 3D 渲染/2.5D 降级实测。
- [ ] `BUG-001`（见 [bugs.md](../bugs.md)）：`seed.sql` 与 `hutongPreviewData.ts` 的 `R01/R02` 站点列表存在差异，待统一。
- [ ] 打印导出 `formal-doc-pack.html` 并确认实际 A4 分页 ≤10 页。

## 4. 关联审查与台账

- 审查记录：[审查日志](../reviews/README.md)（含 `REV-001` 初审）
- 问题台账：[bugs.md](../bugs.md)（`BUG-001`）
- 风险预案：[risk-and-contingency.md](../risk-and-contingency.md)

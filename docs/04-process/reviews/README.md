# 代码审查记录索引（对应 Day 2–4）

> 目的：支撑评分项 `SCORE-02`（代码质量与架构 25%）。每次阶段合并或里程碑提交后记录一条简明审查结论。

| 审查编号 | 日期 | 范围 / Commit 区间 | 审查重点 | 结论与整改项 |
|---|---|---|---|---|
| `REV-001` | 2026-12-22 | `app/src/`、`app/android/`、`app/__tests__/`、`docs/`（静态初审，只读代码、仅改文档） | 核验 10 点过滤一致性、纯色矩形占位、无音频按钮、原生模块 Offline-First 隔离、SQLite 8 表约束与文档同步 | **通过（附待办）**：① `hutongPreviewData.ts` 保留 15 条 `HUTONG_SPOTS` 并导出 `DISPLAY_SPOTS` / `isDisplaySpot`，`SpotEmblemIcon` 确有 10 个独立图标分支，`SpotPhotoPlaceholder` 为无字纯色矩形可缩放；② `seed.sql` 符合 `range_pending=NULL`、`audio_path=NULL` 与非破坏 upsert；③ 原生 `ShijiaVoxelWebViewManager` 拦截外网并支持 `VoxelFallback2D` 自动降级；④ 发现 `BUG-001`（`seed.sql` 与 `hutongPreviewData.ts` 路线站点不一致）与 `BUG-002`（`schema.sql` `audio_kind` 默认值残留 `'tts_script'`）；⑤ Jest 未在本环境跑通（`BUG-003`），安卓模拟器与 APK 均待实测 |
| `REV-002` | 2026-12-22 | `AGENTS.md`、`app/README.md`、`docs/`（重启恢复收尾，未改代码、未构建、未开浏览器） | 按用户最终要求同步 `ADR-006` 及全量现行文档为「仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环），不提供推荐路线、路线章和路线筛选」，保留历史与课程 `FUNC-CORE-03` 偏离说明，如实记录重启前旧 UI 验证状态 | **文档收尾完成（历史快照，后续已演进至 `ADR-008`/`ADR-009` 与 13 点）**：① 当时已同步 `ADR-006` 与现行文档；② 如实记录旧 UI Release 飞行模式首页状态；③ 后续 Day 3–4 迁移审查、扩点、离线包恢复与文档整理见 [会话 014–018](../session-logs/README.md) 与 [分工与 AI 使用](../../06-summary-defense/team-and-ai.md) |

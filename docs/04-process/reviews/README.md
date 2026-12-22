# 代码审查记录索引（对应 Day 2–4）

> 目的：支撑评分项 `SCORE-02`（代码质量与架构 25%）。每次阶段合并或里程碑提交后记录一条简明审查结论。

| 审查编号 | 日期 | 范围 / Commit 区间 | 审查重点 | 结论与整改项 |
|---|---|---|---|---|
| `REV-001` | 2026-12-22 | `app/src/`、`app/android/`、`app/__tests__/`、`docs/`（静态初审，只读代码、仅改文档） | 核验 10 点过滤一致性、纯色矩形占位、无音频按钮、原生模块 Offline-First 隔离、SQLite 8 表约束与文档同步 | **通过（附待办）**：① `hutongPreviewData.ts` 保留 15 条 `HUTONG_SPOTS` 并导出 `DISPLAY_SPOTS` / `isDisplaySpot`，`SpotEmblemIcon` 确有 10 个独立图标分支，`SpotPhotoPlaceholder` 为无字纯色矩形可缩放；② `seed.sql` 符合 `range_pending=NULL`、`audio_path=NULL` 与非破坏 upsert；③ 原生 `ShijiaVoxelWebViewManager` 拦截外网并支持 `VoxelFallback2D` 自动降级；④ 发现 `BUG-001`（`seed.sql` 与 `hutongPreviewData.ts` 路线站点不一致）与 `BUG-002`（`schema.sql` `audio_kind` 默认值残留 `'tts_script'`）；⑤ Jest 未在本环境跑通（`BUG-003`），安卓模拟器与 APK 均待实测 |

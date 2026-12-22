# 009 · Day 2：确立五页面架构、目标用户画像与录音文件语音播报方案

- **归属阶段**：**Day 2**（`2026-12-22 14:25+`）
- **基线提交**：`c1735cc`（`main` 分支；编辑期间并行提交 `7d4c421`、`c1735cc` 保留未动，会话日志顺延为 `009`）
- **关联需求**：`REQ-BG-01`、`FUNC-CORE-01`~`04`、`FUNC-UX-01`~`04`、`FUNC-AUDIO-01`、`FUNC-VOXEL-01`、`FUNC-JOURNAL-01`、`FUNC-STAMP-01`、`EXT-05`、`PROC-02`、`ADR-005`

## 1. 本次目标

按用户 2026-12-22 最新决策更新全仓文档、归档旧基线并消除口径冲突：
1. 确立 **5 个核心页面**：**主页、图鉴、手记、漫游中、手记导出页**；
2. 记录**目标用户画像**：对胡同感兴趣或可能对胡同感兴趣的人；核心目的为**辅助游览、提供情绪价值和社交价值**（辅助游览体现于介绍与语音播报、打卡图鉴、手记工具、模板一键导出可分享图片）；
3. **语音播报**计划改为采用**录音文件**实现（替代原 Android 系统 TTS 主方案，保留文字讲解稿兜底与真机实测要求）。

## 2. 已完成工作与产出

1. **新增决策记录与旧基线归档**：
   - 新增 [ADR-005](../../01-research/adr-005-five-pages-persona-recorded-audio.md)，明确替代范围及对 `app/src/db/schema.sql` `audio_kind` 默认值的后续对齐提示；
   - 新增归档 [day1-5tab-persona-tts-baseline.md](../../03-design/archive/day1-5tab-persona-tts-baseline.md) 并在 [archive/README.md](../../03-design/archive/README.md) 登记（保留原底部 5-Tab 线框、四类细分画像 `U1–U4` 及 TTS 优先方案供追溯）。
2. **同步更新全仓现行文档，清理冲突**：
   - 总入口与矩阵：`AGENTS.md`、`docs/README.md`、`docs/00-course-requirements.md`；
   - 调研与决策：`adr-001`（变更记录追加）、`adr-003`（头部标明被 `ADR-005` 部分替代）、`hutong-summary-half-page.md`、`tech-comparison.md`；
   - 计划与设计：`project-plan.md`、`requirements-and-priority.md`、`task-allocation.md`、`design-spec.md`、`engineering-guidelines.md`、`formal-home-sketch.md`；
   - 流程、测试模板、手册与答辩：`collaboration.md`、`quality-gates.md`、`risk-and-contingency.md`、`standups/day2~4.md`、`daily-reports/day2~4.md`、`tests/integration-test-day3.md`、`tests/system-test-day4.md`、`user-manual.md`、`defense-outline-and-script.md`、`project-summary.md`、`session-logs/README.md`。
3. **保留历史快照未改写**：`standups/day1.md`、`daily-reports/day1.md`、`session-logs/001~008` 原文保持不变；未修改 `app/` 源码与 `app/src/db/schema.sql`。

## 3. 核验与遗留

- 已核对：本次仅变更文档；录音文件未录制/未授权，严格标注为规划态；`app/src/db/schema.sql` 中 `audio_kind` 枚举已支持 `'recorded_audio'`（`DEFAULT` 仍为 `'tts_script'`，留待接入 `seed.sql` 时同步）。
- 下一步：补齐 `seed.sql`、`DataRepository`、主页内胡同概览/搜索/路线入口，规划录音文件资产与授权记录，推进其余 4 个页面与体素 3D 集成，并在安卓真机/模拟器完成实测。

# 北京胡同旅游导览课程设计 · AGENTS 索引与协作规范

> 本文件仅记录**整体目标、核心规范与 `docs/` 索引摘要**，详细材料与追溯记录统一存放于 `docs/`。

## 整体目标（摘要）

- 五天集中实训（每日下午 **`13:00–16:45`**，共 18.75 小时；Day 5 **`14:30–15:30`** 正式答辩），完成一套北京具体胡同数字化文化导览系统，解决“信息分散、导览体验单一、文化挖掘不足”痛点。
- 核心必做：胡同概览、POI 列表与详情（Day 3 ≥8、Day 4 ≥10）、1–2 条推荐路线、基础搜索；正式文档合计 **≤10 页 A4**。总评（百分制）：平时 25 + 验收答辩 50 + 设计报告 25（详见 [课程要求矩阵](docs/00-course-requirements.md) 与 [成绩评定标准](docs/00-source/grading-criteria.md)）。
- **当前阶段（2026-12-21）**：**小组（机器人学院 软件2401B，3 人：冯子轩[组长]/王瑔涛/王子熙）、选题与技术栈已确认** —— **史家胡同（`H01`）**（[ADR-001](docs/01-research/adr-001-topic-and-stack.md)）+ **前后端分离 `React + TypeScript + Vite + Node.js API + SQLite`（方案 B）**（[ADR-002](docs/01-research/adr-002-react-ts-node-sqlite.md)）。Day 1 文档基线齐备，**尚未创建产品工程代码，待用户授权后启动 Day 2 开发。**

## 核心规范与决策权限

- **决策状态**：选项严格标为「候选」「推荐」或「已确认」；重大变更须新增 ADR 并保留原决策及替代关系，阶段变化时同步本节、文档导航与矩阵。
- **调研与事实核验**：按 [调研规范](docs/01-research/research-guidelines.md) 与 [统一模板](docs/01-research/candidate-template.md) 留证，多智能体并行时每个候选独立成文。**严禁虚构** POI、历史、门牌、坐标、授权、实地走访、团队活动或测试结果；未知/冲突内容显式标注疑点。
- **范围与数据库追溯**：优先保障 4 项核心必做功能，进度紧张先裁剪 P2/P1 扩展；SQLite 以纯文本 `schema.sql` + `seed.sql` 为单一事实源（避免二进制 `.db` 污染 diff），后端保持极简、零外部 CDN/地图 API Key。
- **文档与追溯**：所有变更以矩阵编号（`REQ-*`、`FUNC-*`、`EXT-*`、`PROC-*`、`DOC-*`）追溯并同步调研、风险、测试条目；规划文件用代码格式标出，已有文件优先用相对链接；模板/预案不得充当实测结果。交付前检查链接、表格、评分合计、跨文档一致性与改动范围。
- **Git 及时提交**：遵循 `类型(范围): 摘要`（如 `docs(plan): 更新下午排期`）。**每完成一个原子且有意义的步骤即刻 commit，严禁攒大堆改动不保存**，同时满足每日至少 2 次有效提交（`PROC-02`）；禁止伪造历史。
- **命令、下载与 GitHub**：耗时命令、长下载或权限不足最多重试 3 次，下载（含 npm）优先可信国内镜像；推送 GitHub 前须用 `gh auth status` 确认当前 CLI 账号为 `Tucyan`。

## `docs/` 目录索引与摘要

| 路径 | 一行摘要 |
|---|---|
| [docs/README.md](docs/README.md) | 文档总导航与当前阶段声明 |
| [docs/00-source/course-guide-5day-pm.md](docs/00-source/course-guide-5day-pm.md) | 指导书原文转录（9 页，下午 `13:00–16:45` 版） |
| [docs/00-source/grading-criteria.md](docs/00-source/grading-criteria.md) | 《成绩评定标准》原文转录（平时 25 / 答辩 50 / 报告 25） |
| [docs/00-course-requirements.md](docs/00-course-requirements.md) | 全量要求追溯矩阵、两套评分口径、每日交付与 10 页预算 |
| [docs/01-research/README.md](docs/01-research/README.md) | 调研工作流程与候选界定规则 |
| [docs/01-research/research-guidelines.md](docs/01-research/research-guidelines.md) | A/B/C 来源分级、禁止项、冲突与隐私规范 |
| [docs/01-research/candidate-template.md](docs/01-research/candidate-template.md) | 候选胡同统一调研模板 |
| [docs/01-research/topic-comparison.md](docs/01-research/topic-comparison.md) | 首轮 7 条候选胡同六项评分（史家 93 分居首）与误传纠偏 |
| [docs/01-research/scoring-rubric.md](docs/01-research/scoring-rubric.md) | 七项复核评分表与数据可行性单列规则（独立于首轮） |
| [docs/01-research/tech-comparison.md](docs/01-research/tech-comparison.md) | 指导书 3 组合及 Web+SQLite 方案 A/B 对比（方案 B 已确认） |
| [docs/01-research/adr-001-topic-and-stack.md](docs/01-research/adr-001-topic-and-stack.md) | ADR-001：史家胡同（已确认）；原纯静态推荐已由 ADR-002 替代 |
| [docs/01-research/adr-002-react-ts-node-sqlite.md](docs/01-research/adr-002-react-ts-node-sqlite.md) | ADR-002：已确认方案 B（React + TS + Vite + Node API + SQLite） |
| [docs/01-research/hutong-summary-half-page.md](docs/01-research/hutong-summary-half-page.md) | Day 1 交付物 1：史家胡同半页纸调研摘要 |
| [docs/01-research/poi-data-sheet.md](docs/01-research/poi-data-sheet.md) | 7.1 胡同数据采集表：史家胡同 15 个 POI（OSM 坐标与冲突台账） |
| [docs/01-research/source-register.md](docs/01-research/source-register.md) | 资料与 Wikimedia Commons 图片来源/许可待核登记表 |
| `docs/01-research/candidates/H01`~`H07` | 7 条候选胡同各自独立调研档案（详见 [文档导航](docs/README.md)） |
| [docs/02-plan/project-plan.md](docs/02-plan/project-plan.md) | `DOC-01` 项目计划书（预算 2 页 A4，已同步方案 B） |
| [docs/02-plan/requirements-and-priority.md](docs/02-plan/requirements-and-priority.md) | Day 1 交付物 2：P0/P1/P2 功能优先级与非功能需求 |
| [docs/02-plan/task-allocation.md](docs/02-plan/task-allocation.md) | Day 1 交付物 5：1–3 人角色与五天 `13:00–16:45` 任务表 |
| [docs/03-design/design-spec.md](docs/03-design/design-spec.md) | `DOC-02` 设计说明书（预算 4 页 A4：架构图、SQLite 4 表 DDL、API、5 原型） |
| `docs/04-process/standups/day{1..5}.md` | `PROC-03` 每日站会记录（`13:00`，Day 1 已填，Day 2–5 模板） |
| `docs/04-process/daily-reports/day{1..5}.md` | `PROC-01` 每日 `16:45` 前进度报告（Day 1 已填，Day 2–5 模板） |
| [docs/04-process/risk-and-contingency.md](docs/04-process/risk-and-contingency.md) | 风险登记（含全栈/SQLite 风险）、备用方案与应急机制 |
| [docs/04-process/bugs.md](docs/04-process/bugs.md) | Bug 与问题追踪台账 |
| [docs/04-process/reviews/README.md](docs/04-process/reviews/README.md) | Day 2–4 代码审查记录索引 |
| `docs/04-process/tests/` | Day 3 API/集成测试模板与 Day 4 系统测试模板 |
| [docs/05-manual/user-manual.md](docs/05-manual/user-manual.md) | `DOC-03` 用户手册草稿（预算 2 页 A4：启动脚本、礼仪、FAQ） |
| [docs/06-summary-defense/project-summary.md](docs/06-summary-defense/project-summary.md) | `DOC-04` 项目总结模板（预算 2 页 A4） |
| [docs/06-summary-defense/defense-outline-and-script.md](docs/06-summary-defense/defense-outline-and-script.md) | 9 页答辩 PPT 大纲、10 分钟演示节奏与 5 分钟 Q&A 预案 |

# 北京胡同旅游导览课程设计 · AGENTS 索引与协作规范

> 从这里确认阶段和任务边界，按下表读取相关规范。完整文件索引见[文档导航](docs/README.md)。

## 整体目标（摘要）

- 五天集中实训（每日下午 **`13:00–16:45`**，共 18.75 小时；Day 5 **`14:30–15:30`** 正式答辩），完成一套北京具体胡同数字化文化导览系统，解决“信息分散、导览体验单一、文化挖掘不足”痛点。
- 核心必做：胡同概览、POI 列表与详情（Day 3 ≥8、Day 4 ≥10）、1–2 条推荐路线、基础搜索；正式文档合计 **≤10 页 A4**。总评（百分制）：平时 25 + 验收答辩 50 + 设计报告 25（详见 [课程要求矩阵](docs/00-course-requirements.md) 与 [成绩评定标准](docs/00-source/grading-criteria.md)）。
- **当前阶段（2026-12-21）**：**小组（机器人学院 软件2401B，3 人：冯子轩[组长]/王瑔涛/王子熙）、选题与技术栈已确认** —— **史家胡同（`H01`）**（[ADR-001](docs/01-research/adr-001-topic-and-stack.md)）+ **前后端分离 `React + TypeScript + Vite + Node.js API + SQLite`（方案 B）**（[ADR-002](docs/01-research/adr-002-react-ts-node-sqlite.md)）。Day 1 文档基线齐备，正在核对来源、冲突和信息缺口。**尚未创建产品工程代码，待用户授权后启动 Day 2 开发。**

## 按任务读取上下文

开始前检查工作区和[需求矩阵](docs/00-course-requirements.md)中的对应编号。按任务读取下列材料，跨模块变更查[权威来源与同步范围](docs/04-process/collaboration.md)。

| 任务 | 规则与工作入口 |
|---|---|
| 史实核验与纠错 | [核验规范](docs/01-research/research-guidelines.md) → [来源登记](docs/01-research/source-register.md) → [POI 表](docs/01-research/poi-data-sheet.md) → [H01 档案](docs/01-research/candidates/H01-shijia.md) |
| 新候选与图片 | [调研流程](docs/01-research/README.md) · [候选模板](docs/01-research/candidate-template.md) · [图片规范](docs/01-research/asset-guidelines.md) |
| 统计、入库或路线 | [POI 验收口径](docs/01-research/data-quality.md) · [坐标与步行路线](docs/01-research/geospatial-guidelines.md) |
| 排期与开发 | [三人分工](docs/02-plan/task-allocation.md) · [优先级](docs/02-plan/requirements-and-priority.md) · [设计契约](docs/03-design/design-spec.md) · [工程约定](docs/03-design/engineering-guidelines.md) |
| 并行协作、测试与交付 | [交接与追溯](docs/04-process/collaboration.md) · [阶段检查](docs/04-process/quality-gates.md) · [风险预案](docs/04-process/risk-and-contingency.md) · [会话记录](docs/04-process/session-logs/README.md) |

## 全局约束

- **决策**：选项标为「候选」「推荐」或「已确认」。重大变更新增 ADR，保留历史和替代关系。阶段变化同步本文件、文档导航和矩阵。
- **真实性**：严禁虚构 POI、历史、门牌、坐标、授权、走访、团队活动或测试结果。未知或冲突显式标注，禁止将争议当作确定事实传播到标题、搜索或路线。候选数不能代替完整验收数。
- **范围**：先保障四项核心功能，进度紧张先裁剪 P2 再裁剪 P1。后端保持精简，无外部 CDN 或地图 API Key 依赖。以纯文本 `schema.sql` 和 `seed.sql` 复建 SQLite，禁止提交运行数据库。
- **追溯**：所有变更关联矩阵编号，同步受影响的调研、风险、设计及测试。已有文件用相对链接，规划路径用代码格式。按阶段检查清单核对交付物，模板和预案不得作为实测结果。
- **协作与提交**：并行时每个候选独立成文，共享文件指定汇总人。保留其他工作，只提交本次改动。每完成一个有意义的原子步骤立即按 `类型(范围): 摘要` 提交。每日不少于 2 次有效提交（`PROC-02`），禁止人为拆分凑数或伪造历史。
- **命令与下载**：耗时命令、长下载或权限不足的命令最多尝试 3 次。仅在超时原因明确且能解决时继续，否则交由用户执行，除非用户另有指示。下载（含 npm）优先可信国内镜像。
- **GitHub**：推送前用 `gh auth status` 确认当前 GitHub CLI 账号为 `Tucyan`，使用该账号推送。

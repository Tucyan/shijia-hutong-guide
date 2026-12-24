# 北京胡同旅游导览 · 文档导航

> **当前阶段 · Day 5 准备（2026-12-24）**　已完成 **13 处对外展示 / 18 条候选**扩点（按体素西→东：`59→55→53→51→47→45→24→33→22→20→27→11→13`，不含 42 号）、故事扩充（263–320 字/处）、全屏视图升级与 `#FCFBF7` 通透白底优化、嵌入式离线体素包恢复（`1,397,405` B）、`arm64-v8a` Release APK 重打包（`18,796,022` B）、工程图集与 **10 页 PPT 逐页内容稿**。`tsc --noEmit` 退出 `0`、全量 Jest **`15/15` 套件 / `112/112` 用例通过**。**待完成**：课程正式 `x86_64` 安卓模拟器 13 点全量回归、`formal-doc-pack.html` 实测导出核页（≤10 页 A4）、最终 PPT 制作、备份录屏与正式答辩（`14:30–15:30`）。

- **已确认选题**：北京市东城区 · **史家胡同（`H01`）**（[ADR-001](01-research/adr-001-topic-and-stack.md)）
- **已确认定位与技术栈**：面向部署上线的安卓移动 App · **`React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期云端同步预留，本期不扩张）**（[ADR-003](01-research/adr-003-react-native-android.md)，替代 [ADR-002](01-research/adr-002-react-ts-node-sqlite.md)）
- **已确认页面、画像与范围**：**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**五页面（全局小游戏风 + `#FCFBF7` / `#FFFFFF` 通透白底）；面向**对胡同感兴趣或可能对胡同感兴趣的人**（辅助游览 + 情绪价值 + 社交价值）；**概览提供一条西向东六站推荐走法（`R03`），不设路线章与筛选**（[ADR-008](01-research/adr-008-overview-walk.md)）；**重新开放西↔东沿街自由前后移动（东段资料不全待后续，两端停住不越界、不循环）**（[ADR-009](01-research/adr-009-bidirectional-free-roam.md)，部分替代 [ADR-006](01-research/adr-006-free-roam-cancel-routes-filters.md) 原单向限制）；**地点相册首图打卡、删空撤章、体素打卡必须命中目标建筑**（[ADR-007](01-research/adr-007-atlas-photos-sharing.md)）；**录音与 TTS 本期不做**（保留文字讲解稿，体素内面向建筑仅预留按钮提示「录音待提供」），图鉴仅展示核验 **13 点**（含 `47/45/33/27/11/13`，不含 `42`），网格去图、全屏详情直读介绍与故事无需打卡，空相册用纯色矩形占位，课程正式验收仅使用安卓模拟器（[ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md) 及续记）
- **实训排期**：每日下午 **`13:00–16:45`**（Day 5 `14:30–15:30` 正式答辩）

| 要做的事 | 文档入口 |
|---|---|
| 查看整体目标、规范与总索引 | [AGENTS.md](../AGENTS.md) · [RN 客户端说明](../app/README.md) · [原生模块说明](../app/src/native/README.md) |
| 查阅课程原始依据文档 | [指导书（9 页下午版）](00-source/course-guide-5day-pm.md) · [成绩评定标准（25/50/25）](00-source/grading-criteria.md) |
| 核对课程要求、评分权重与页数预算 | [课程要求与追溯矩阵](00-course-requirements.md) |
| 查看选题对比与 ADR 决策 | [7 胡同对比](01-research/topic-comparison.md) · [七项复核评分](01-research/scoring-rubric.md) · [技术对比](01-research/tech-comparison.md) · [ADR-001](01-research/adr-001-topic-and-stack.md) · [ADR-002（已替代）](01-research/adr-002-react-ts-node-sqlite.md) · [ADR-003（技术栈现行）](01-research/adr-003-react-native-android.md) · [ADR-004（体素资产）](01-research/adr-004-voxel-assets.md) · [ADR-005（五页/画像/录音）](01-research/adr-005-five-pages-persona-recorded-audio.md) · [ADR-006（原单向/取消筛选）](01-research/adr-006-free-roam-cancel-routes-filters.md) · [ADR-007（相册与分享）](01-research/adr-007-atlas-photos-sharing.md) · [ADR-008（概览六站推荐）](01-research/adr-008-overview-walk.md) · [ADR-009（自由前后移动）](01-research/adr-009-bidirectional-free-roam.md) |
| 查阅调研流程、规范与模板 | [调研流程](01-research/README.md) · [核验规范](01-research/research-guidelines.md) · [候选模板](01-research/candidate-template.md) · [分享模板调研（小红书胡同风格）](01-research/share-template-xhs-research.md) |
| 复核数据、路线与图片 | [POI 计数与入库](01-research/data-quality.md) · [坐标与路线](01-research/geospatial-guidelines.md) · [图片与授权](01-research/asset-guidelines.md) · [参考铭牌图登记](01-research/assets/README.md) |
| 查阅各候选独立档案 | [H01 史家](01-research/candidates/H01-shijia.md) · [H02 杨梅竹](01-research/candidates/H02-yangmeizhuxiejie.md) · [H03 南锣](01-research/candidates/H03-nanluoguxiang.md) · [H04 砖塔](01-research/candidates/H04-zhuanta.md) · [H05 什刹海](01-research/candidates/H05-shichahai.md) · [H06 五道营](01-research/candidates/H06-wudaoying.md) · [H07 烟袋斜街](01-research/candidates/H07-yandaixiejie.md) |
| 查阅史家胡同摘要、POI 与来源表 | [半页摘要](01-research/hutong-summary-half-page.md) · [POI 采集表（18 候选/13 核验）](01-research/poi-data-sheet.md) · [来源登记（S001–S056）](01-research/source-register.md) |
| 查阅计划书、需求优先级、分工与计划归档 | [项目计划书 (DOC-01)](02-plan/project-plan.md) · [功能优先级](02-plan/requirements-and-priority.md) · [任务分配表](02-plan/task-allocation.md) · [计划归档（Day 3 接力）](02-plan/archive/README.md) |
| 管理体素模型与场景 | [体素资产契约](03-design/voxel-assets.md) · [实拍参考图包](01-research/voxel-refs/README.md) · [胡同秋色实验](../experiments/voxel-hutong/index.html)（独立 WebGL 2，不作安卓验收） |
| 查阅设计说明书、正式 SVG 资产与设计归档 | [设计说明书 (DOC-02)](03-design/design-spec.md) · [采用 SVG 资产清单](03-design/formal-home-assets.md) · [Day 2 首页定稿参考](03-design/formal-home-hifi-map.jpg) · [弹窗态](03-design/formal-home-hifi-popup.jpg) · [手绘草图说明](03-design/formal-home-sketch.md) · [设计归档（含旧原型/旧截图/Day 2 体素报告）](03-design/archive/README.md) |
| 实施与验收（内部规范） | [工程约定](03-design/engineering-guidelines.md) · [协作与变更追溯](04-process/collaboration.md) · [阶段检查](04-process/quality-gates.md) · [作业与报告写作规范](04-process/submission-writing-guidelines.md) |
| 查阅每日站会记录（`13:00`） | [Day 1](04-process/standups/day1.md) · [Day 2](04-process/standups/day2.md) · [Day 3](04-process/standups/day3.md) · [Day 4（模板注记）](04-process/standups/day4.md) · [Day 5](04-process/standups/day5.md) |
| 查阅每日进度报告（`16:45` 前） | [Day 1](04-process/daily-reports/day1.md) · [Day 2](04-process/daily-reports/day2.md) · [Day 3](04-process/daily-reports/day3.md) · [Day 4](04-process/daily-reports/day4.md) · [Day 5](04-process/daily-reports/day5.md) |
| 评估风险、审查、Bug 与测试 | [风险预案](04-process/risk-and-contingency.md) · [问题台账](04-process/bugs.md) · [审查记录](04-process/reviews/README.md) · [Day 3 集成测试（旧 10 点基线）](04-process/tests/integration-test-day3.md) · [Day 4 系统测试](04-process/tests/system-test-day4.md) · [测试与旧截图归档](04-process/tests/archive/README.md) · [会话记录（001–018）](04-process/session-logs/README.md) |
| 软件工程答辩备查 | [分工与 AI 使用](06-summary-defense/team-and-ai.md) · [工程图集与数据字典（8 张 SVG）](06-summary-defense/engineering.md) · [静态资产管理](06-summary-defense/static-assets.md) · [文档及全部提交索引](06-summary-defense/evidence-index.md) |
| 查阅用户手册、正式文档包与答辩材料 | [用户手册 (DOC-03)](05-manual/user-manual.md) · [项目总结 (DOC-04)](06-summary-defense/project-summary.md) · [10 页 PPT 逐页内容稿](06-summary-defense/ppt-content.md) · [新版答辩提纲](06-summary-defense/defense-outline-and-script.md) · [正式文档包（≤10 页 A4 可打印 HTML）](06-summary-defense/formal-doc-pack.html) · [旧版答辩材料（归档）](06-summary-defense/archive/3feb58b/defense-slides.html) |

> 正式提交包 `DOC-01`~`DOC-04` 合计预算 **10 页 A4**（上限 10 页）；`docs/00-source/`、`docs/01-research/`、`docs/04-process/` 与各 `archive/` 目录为依据与内部追溯档案。

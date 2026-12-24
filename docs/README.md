# 北京胡同旅游导览 · 文档导航

[跨工具交接计划](02-plan/harness-handoff.md) · 从第三批数据库完整性、旧库迁移与异常恢复接手。

[ADR-007 · 地点相册与分享分工](01-research/adr-007-atlas-photos-sharing.md) 记录了候选入口和已否决方案；[照片分享模板调研（小红书胡同风格）](01-research/share-template-xhs-research.md) 保存了 2026-12-23 视觉版式参考与待确认优化建议。

**当前阶段 · Day 3（2026-12-23）**　[四项核心集成自测](04-process/tests/integration-test-day3.md)已在 4 GB Pixel_9a 飞行模式通过，覆盖概览、十处图鉴与详情、一条六站推荐走法和双入口搜索。体素验收和性能专项暂停。详见[系统测试记录](04-process/tests/system-test-day4.md)。

- **已确认选题**：北京市东城区 · **史家胡同（`H01`）**（[ADR-001](01-research/adr-001-topic-and-stack.md)）
- **已确认定位与技术栈**：面向部署上线的安卓移动 App · **`React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期云端同步预留，本期不扩张）**（[ADR-003](01-research/adr-003-react-native-android.md)，替代 [ADR-002](01-research/adr-002-react-ts-node-sqlite.md)）
- **已确认页面、画像与范围**：**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**五页面（全局小游戏风）；面向**对胡同感兴趣或可能对胡同感兴趣的人**（辅助游览 + 情绪价值 + 社交价值）；**概览提供一条推荐走法，不设路线章与筛选，改为仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）**（[ADR-006](01-research/adr-006-free-roam-cancel-routes-filters.md)，保留课程原始路线要求与偏离风险）；**录音本期不做**（仅保留文字讲解稿，界面无音频按钮），图鉴仅展示核验 10 点（含 47、45、11，不含 42）且原地展开/收起故事无需打卡，实拍仅用纯色矩形占位，安卓仅模拟器（[ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md) 及其 2026-12-22 续记）
- **实训排期**：每日下午 **`13:00–16:45`**（Day 5 `14:30–15:30` 正式答辩）

| 要做的事 | 文档入口 |
|---|---|
| 查看整体目标、规范与总索引 | [AGENTS.md](../AGENTS.md) |
| 查阅课程原始依据文档 | [指导书（9 页下午版）](00-source/course-guide-5day-pm.md) · [成绩评定标准（25/50/25）](00-source/grading-criteria.md) |
| 核对课程要求、评分权重与页数预算 | [课程要求与追溯矩阵](00-course-requirements.md) |
| 查看选题对比与 ADR 决策 | [7 胡同对比](01-research/topic-comparison.md) · [七项复核评分](01-research/scoring-rubric.md) · [技术对比](01-research/tech-comparison.md) · [ADR-001](01-research/adr-001-topic-and-stack.md) · [ADR-002（已替代）](01-research/adr-002-react-ts-node-sqlite.md) · [ADR-003（技术栈现行）](01-research/adr-003-react-native-android.md) · [ADR-005（五页/画像/录音）](01-research/adr-005-five-pages-persona-recorded-audio.md) · [ADR-006（单向西向东漫游/取消路线筛选）](01-research/adr-006-free-roam-cancel-routes-filters.md) |
| 查阅调研流程、规范与模板 | [调研流程](01-research/README.md) · [核验规范](01-research/research-guidelines.md) · [候选模板](01-research/candidate-template.md) |
| 复核数据、路线与图片 | [POI 计数与入库](01-research/data-quality.md) · [坐标与路线](01-research/geospatial-guidelines.md) · [图片与授权](01-research/asset-guidelines.md) |
| 查阅各候选独立档案 | [H01 史家](01-research/candidates/H01-shijia.md) · [H02 杨梅竹](01-research/candidates/H02-yangmeizhuxiejie.md) · [H03 南锣](01-research/candidates/H03-nanluoguxiang.md) · [H04 砖塔](01-research/candidates/H04-zhuanta.md) · [H05 什刹海](01-research/candidates/H05-shichahai.md) · [H06 五道营](01-research/candidates/H06-wudaoying.md) · [H07 烟袋斜街](01-research/candidates/H07-yandaixiejie.md) |
| 查阅史家胡同摘要、POI 与来源表 | [半页摘要](01-research/hutong-summary-half-page.md) · [POI 采集表](01-research/poi-data-sheet.md) · [来源登记](01-research/source-register.md) |
| 查阅计划书、需求优先级与任务分工 | [项目计划书 (DOC-01)](02-plan/project-plan.md) · [功能优先级](02-plan/requirements-and-priority.md) · [任务分配表](02-plan/task-allocation.md) |
| 管理体素模型与场景 | [ADR-004（推荐）](01-research/adr-004-voxel-assets.md) · [体素资产契约](03-design/voxel-assets.md) · [实拍参考图包](01-research/voxel-refs/README.md) · [胡同秋色实验](../experiments/voxel-hutong/index.html)（独立 WebGL 2，未接入 App） |
| 查阅正式首页定稿、正式 SVG 资产与设计归档 | [设计说明书 (DOC-02)](03-design/design-spec.md) · [正式首页定稿图](03-design/formal-home-hifi-map.jpg) · [弹窗态](03-design/formal-home-hifi-popup.jpg) · [采用 SVG 资产清单](03-design/formal-home-assets.md) · [手绘草图](03-design/formal-home-sketch.md) · [设计归档](03-design/archive/README.md) |
| 实施与验收（内部规范） | [工程约定](03-design/engineering-guidelines.md) · [协作与变更追溯](04-process/collaboration.md) · [阶段检查](04-process/quality-gates.md) · [作业与报告写作规范](04-process/submission-writing-guidelines.md) |
| 查阅每日站会记录（`13:00`） | [Day 1](04-process/standups/day1.md) · [Day 2](04-process/standups/day2.md) · [Day 3](04-process/standups/day3.md) · [Day 4](04-process/standups/day4.md) · [Day 5](04-process/standups/day5.md) |
| 查阅每日进度报告（`16:45` 前） | [Day 1](04-process/daily-reports/day1.md) · [Day 2](04-process/daily-reports/day2.md) · [Day 3](04-process/daily-reports/day3.md) · [Day 4](04-process/daily-reports/day4.md) · [Day 5](04-process/daily-reports/day5.md) |
| 评估风险、审查、Bug 与测试 | [风险预案](04-process/risk-and-contingency.md) · [问题台账](04-process/bugs.md) · [审查记录](04-process/reviews/README.md) · [Day 3 集成测试](04-process/tests/integration-test-day3.md) · [Day 4 系统测试](04-process/tests/system-test-day4.md) · [会话记录](04-process/session-logs/README.md) |
| 软件工程答辩备查 | [分工与 AI](06-summary-defense/team-and-ai.md) · [工程图与数据字典](06-summary-defense/engineering.md) · [静态资产管理](06-summary-defense/static-assets.md) · [文档及提交索引](06-summary-defense/evidence-index.md) |
| 查阅用户手册、正式文档包与答辩提纲 | [用户手册 (DOC-03)](05-manual/user-manual.md) · [项目总结 (DOC-04)](06-summary-defense/project-summary.md) · [10 页 PPT 逐页内容与配图](06-summary-defense/ppt-content.md) · [新版答辩提纲与演示脚本](06-summary-defense/defense-outline-and-script.md) · [正式文档包（≤10页 A4 可打印 HTML）](06-summary-defense/formal-doc-pack.html) · [旧版幻灯片（归档）](06-summary-defense/archive/3feb58b/defense-slides.html) |

> 正式提交包 `DOC-01`~`DOC-04` 合计预算 **10 页 A4**（上限 10 页）；`docs/00-source/`、`docs/01-research/` 与 `docs/04-process/` 为依据与内部追溯档案。

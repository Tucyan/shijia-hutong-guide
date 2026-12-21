# 课程要求与全流程追溯矩阵

**当前阶段：Day 1 需求与设计收尾（选题与技术栈已确认，来源与冲突持续核验，尚未创建产品工程代码）。**

- 选题：**史家胡同（`H01`）** 已确认（[ADR-001](01-research/adr-001-topic-and-stack.md)）；
- 技术栈：**前后端分离 `React + TypeScript + Vite + Node.js API + SQLite`（方案 B）** 已确认（[ADR-002](01-research/adr-002-react-ts-node-sqlite.md)）。  
- 原始依据（已转录入库）：[指导书（五天集中实训 · 下午 13:00–16:45 版，9 页）](00-source/course-guide-5day-pm.md) 与 [成绩评定标准（1 页）](00-source/grading-criteria.md)。返回 [文档导航](README.md)。

- **MUST** 表示课程要求；**SHOULD** 表示项目质量目标或建议做法；**COULD** 表示可选增强或候选方案。
- 进度依次使用「未开始、调研中、待确认、已确认、实施中、已验证」，特殊情况使用「阻塞、延期、已裁剪」并说明原因。
- 已有产物用相对链接，规划路径用代码格式。标记「已确认」需有确认依据，标记「已验证」需附实际记录。

## 1. 项目基础与原则

| 编号 | 层级与要求 | 依据或规划产物 | 状态 |
|---|---|---|---|
| `REQ-BG-01` | MUST 针对北京胡同旅游信息分散、导览体验单一、文化挖掘不足提出数字化解决方案 | [候选调研](01-research/README.md)、[项目计划稿](02-plan/project-plan.md) | 已确认 |
| `REQ-DATA-01` | MUST 选择北京一条具体胡同（原候选含南锣鼓巷、什刹海、烟袋斜街、五道营、杨梅竹斜街、史家胡同、砖塔胡同等） | [首轮对比](01-research/topic-comparison.md)、[ADR-001](01-research/adr-001-topic-and-stack.md) | **已确认（史家胡同）** |
| `REQ-TEAM-01` | MUST 每组 1–3 人，按实际成员分工 | [分工表](02-plan/task-allocation.md)（机器人学院 软件2401B：冯子轩[组长]/王瑔涛/王子熙） | **已确认（3 人）** |
| `REQ-CORE-01` | MUST 五天完成从调研到演示全过程（每日下午 `13:00–16:45`，共 18.75 小时） | 第 3 节、每日进度报告 | 实施中（Day 1） |
| `REQ-CORE-02` | MUST 优先完成核心功能，简化扩展 | [优先级表](02-plan/requirements-and-priority.md) | 已确认原则 |
| `REQ-CORE-03` | MUST 每日迭代，响应变化 | 站会、进度报告与 `git log` | 实施中 |
| `REQ-CORE-04` | MUST 精简文档，突出重点 | 第 4 节页数预算 | 实施中 |
| `REQ-TECH-01` | COULD 指导书推荐组合 1/2/3，数据存储优先 SQLite 或 JSON（`7.3` 完整方案：SQLite） | [技术对比](01-research/tech-comparison.md)、[ADR-002](01-research/adr-002-react-ts-node-sqlite.md) | **已确认（方案 B：React+TS+Node+SQLite）** |

## 2. 功能范围（指导书第 4 节）

### 2.1 核心必做功能（4 项均需完成，占指导书过程评分 40%）

| 编号 | MUST 课程要求 | SHOULD 项目目标 | COULD 可选增强 | 规划验证 | 状态 |
|---|---|---|---|---|---|
| `FUNC-CORE-01` | 展示胡同基本信息 | 名称、区位、长度、历史沿革、交通、特色、礼仪与导览入口 | 统计摘要 | Day 2 基础版，`IT-01` | 未开始 |
| `FUNC-CORE-02` | POI 列表与详情（≥8 个完整 POI；Day 4 ≥10 个） | 15 个候选已入[采集表](01-research/poi-data-sheet.md)（实拍仅 2 处，Day 2 并行补绘 SVG 示意图达标；见[完整 POI 标准](01-research/data-quality.md)） | 考据纠偏与声景标签 | `IT-02`、`ST-03` | 调研中（缺示意图） |
| `FUNC-CORE-03` | 1–2 条完整游览路线，路线点关联 POI | 2 条主题路线已修正为西→东单向无折返；微花园走 `route_stops.tip` | SVG 地图联动、上下站指引 | `IT-03`、`ST-02` | 调研中（逐段待测距） |
| `FUNC-CORE-04` | 按名称搜索 POI | 后端 SQL/LIKE 或即时过滤、无结果提示、清空重置 | 别名/门牌/人物搜索 | `IT-04`、`ST-01` | 未开始 |

### 2.2 基础交互

| 编号 | MUST 课程要求 | SHOULD 项目目标 | COULD 可选增强 | 规划验证 | 状态 |
|---|---|---|---|---|---|
| `FUNC-UX-01` | 界面间导航 | 5 个核心视图可往返，有基础指引 | 路由高亮与返回 | `IT-06` | 未开始 |
| `FUNC-UX-02` | 图片查看 | 列表缩略图、详情图与 SVG 兜底占位 | `<dialog>` 放大灯箱 | `IT-05a`、`IT-05b` | 未开始 |
| `FUNC-UX-03` | 文字内容展示 | 简介清晰易读，历史背景层次明确 | 文化标签、礼仪贴士 | `IT-02` | 未开始 |
| `FUNC-UX-04` | 基本错误处理 | API 异常/断网提示、无图占位、空搜索反馈 | 只读快照降级 | `IT-04`、`IT-05b`、`ST-04a/b/c` | 未开始 |

### 2.3 扩展功能（指导书 4.3：选做 1–2 项）

| 编号 | 候选功能 | 方案 B 下的实现思路 | 状态 |
|---|---|---|---|
| `EXT-01` | 收藏或标记 | SQLite `user_marks` 表持久化（收藏、已探访、短笔记） | 推荐（待实施） |
| `EXT-02` | 简单 AR 展示 | 依赖摄像头与 HTTPS，投影风险高 | 已裁剪（不纳入） |
| `EXT-03` | 离线模式 | 前端静态资源缓存 + 最近一次 API 只读快照降级 | 推荐（待实施） |
| `EXT-04` | 多语言切换 | 文案与考据双语校对翻倍 | 已裁剪（不纳入） |
| `EXT-05` | 社交分享 | Web Share API 依赖 HTTPS | 候选（P2 可裁剪：复制摘要） |

按[阶段检查清单](04-process/quality-gates.md)留证。验证模板见 [Day 3 集成测试](04-process/tests/integration-test-day3.md) 和 [Day 4 系统测试](04-process/tests/system-test-day4.md)（尚未执行）。

## 3. 五天安排与交付物（下午 `13:00–16:45`，共 225 分钟/天）

依据 [指导书（9 页下午场版）](00-source/course-guide-5day-pm.md)：Day 5 **14:30–15:30** 正式答辩（10 分钟演示 + 5 分钟问答），`15:30–16:15` 提交最终文档，`16:15–16:45` 答辩后总结与收尾。

| 天数 | 阶段与交付要求 | 依据或规划路径 | 状态 |
|---|---|---|---|
| **Day 1** | 半页胡同调研摘要、核心功能优先级、系统架构简图、5 个核心界面原型、详细任务分配 | [调研目录](01-research/README.md)、[计划目录](02-plan/project-plan.md)、[设计说明书](03-design/design-spec.md)、[五屏 HTML 草图](03-design/day1-prototype.html)、[Day 1 日报](04-process/daily-reports/day1.md) | 交付物草稿齐备（选题与技术栈已确认） |
| **Day 2** | 可运行前后端框架、SQLite `schema.sql`/`seed.sql` + API 数据访问层、基础概览、含初始提交的 Git 仓库 | `client/`、`server/`（待建）；Git 仓库已建立 | 未开始 |
| **Day 3** | 完整 POI 详情、基础路线、简单搜索与导航、简要集成测试报告 | [集成测试模板](04-process/tests/integration-test-day3.md) | 未开始 |
| **Day 4** | 完整系统（POI ≥10，规划 1–2 项扩展）、部署包与启动脚本、用户手册、系统测试报告 | `release/`、`DOC-03`、[系统测试模板](04-process/tests/system-test-day4.md) | 未开始 |
| **Day 5** | 完整源码、≤10 页 A4 正式文档包、8–10 页答辩 PPT、项目总结报告 | 全仓、`docs/06-summary-defense/` | 未开始 |

## 4. 正式文档与页数预算（指导书第 5 节）

MUST 总页数 **≤10 页 A4**，统一格式、规范命名、图文并茂、重点突出。

| 编号 | 正式文档与内容 | MUST 页数 | SHOULD 预算 | 源文件 |
|---|---|---|---|---|
| `DOC-01` | 项目计划书（选题理由、核心功能、技术选型） | 1–2 | 2 | [project-plan.md](02-plan/project-plan.md) |
| `DOC-02` | 设计说明书（架构、SQLite 数据结构、界面原型） | 2–4 | 4 | [design-spec.md](03-design/design-spec.md) |
| `DOC-03` | 用户手册（启动/访问、主要功能、常见问题） | 1–2 | 2 | [user-manual.md](05-manual/user-manual.md) |
| `DOC-04` | 项目总结（完成情况、技术难点、协作体会） | 1–2 | 2 | [project-summary.md](06-summary-defense/project-summary.md) |
| `DOC-SPEC-01` | 正式文档总页数 | **≤10 页 A4** | **10 页（达标）** | 提交前实测导出分页 |

## 5. 评分标准、总评组成与日常检查

> 说明：以下两套权重分别源自两份原始课程文档，**并列保留、不强行换算**，如课程组另有细则再同步修订。

### 5.1 总评成绩组成（依据 [《成绩评定标准》](00-source/grading-criteria.md)，百分制）

| 考核部分 | 满分 | 占比 | 对应支撑产物 |
|---|---|---|---|
| **平时成绩** | 25 分 | 25% | 每日站会、每日 `16:45` 前进度报告、高频 Git 提交记录 |
| **验收答辩成绩** | 50 分 | 50% | 可稳定运行的前后端系统、Live 演示、8–10 页 PPT、5 分钟问答 |
| **设计报告成绩** | 25 分 | 25% | `DOC-01`~`DOC-04` 正式文档包（≤10 页 A4）与可追溯过程材料 |

### 5.2 指导书第 6 节细项比例与每日检查（依据 [指导书](00-source/course-guide-5day-pm.md)）

| 编号 | 课程评分或过程要求 | 项目措施与证据位置 |
|---|---|---|
| `SCORE-01` | 核心功能完成度 40% | 四项核心功能及测试结果，见第 2 节 |
| `SCORE-02` | 代码质量与架构 25% | 前后端与数据分层清晰（React+TS / REST API / SQLite），保留[审查记录](04-process/reviews/README.md) |
| `SCORE-03` | 团队协作与进度 20% | 每日站会、进度报告与 `git log --stat` |
| `SCORE-04` | 演示与文档 15% | 第 3、4 节交付物；演示脚本与断网只读快照备用方案 |
| `PROC-01` | MUST 每天 **`16:45` 前**提交进度报告 | `docs/04-process/daily-reports/day{1..5}.md` |
| `PROC-02` | MUST 每天至少 2 次 Git 提交 | 每完成原子步骤即刻 commit，用 `git log --stat` 复核 |
| `PROC-03` | MUST 每天 **`13:00–13:30`** 全员站会（Day 3/4 为 `13:00–13:20`） | `docs/04-process/standups/day{1..5}.md` |
| `DATA-SHEET-01` | MUST 采集名称、类型、位置或坐标、简介、图片 URL | [POI 采集表](01-research/poi-data-sheet.md)、[来源登记表](01-research/source-register.md)、[图片规范](01-research/asset-guidelines.md) |
| `RISK-01` | MUST 具备技术备用、进度调整、协作升级方案 | [风险预案](04-process/risk-and-contingency.md) |

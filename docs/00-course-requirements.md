# 课程要求与全流程追溯矩阵

> 来源：《软件工程课程设计》指导书（五天集中实训版，共 7 页）。  
> 用途：确保每一条课程要求、交付物、评分项和过程检查点均可追溯到具体文档、代码与 Git 提交记录。

## 1. 项目基础与原则要求

| 编号 | 课程要求（原文要点） | 对应产物 / 规范位置 | 当前状态 |
|---|---|---|---|
| `REQ-BG-01` | 针对北京胡同旅游“信息分散、导览体验单一、文化挖掘不足”提供数字化解决方案 | `docs/02-plan/project-plan.md`、`docs/01-research/` | 进行中（调研中） |
| `REQ-DATA-01` | 选择北京一条具体胡同作为研究对象和数据基础（如南锣鼓巷、什刹海胡同区、烟袋斜街、五道营胡同、杨梅竹斜街、史家胡同、砖塔胡同或其他特色胡同） | `docs/01-research/topic-comparison.md`、`docs/01-research/adr-001-topic-and-stack.md` | 进行中（8路调研中） |
| `REQ-TEAM-01` | 分组：1–3 人 | `docs/02-plan/task-allocation.md`（按 1–3 人弹性角色定义） | 待定选题后落盘 |
| `REQ-CORE-01` | 时间紧迫：5 天完成从调研到演示全过程 | `docs/04-process/daily-reports/`、`docs/02-plan/task-allocation.md` | 进行中（Day 1） |
| `REQ-CORE-02` | 聚焦核心：优先实现核心功能，简化扩展功能 | `docs/02-plan/requirements-and-priority.md` | 待定选题后落盘 |
| `REQ-CORE-03` | 敏捷开发：采用每日迭代，快速响应变化 | `docs/04-process/standups/`、`git log` | 进行中 |
| `REQ-CORE-04` | 精简文档：文档以实用为主，突出重点 | `docs/02-plan/`、`03-design/`、`05-manual/`、`06-summary-defense/` | 进行中 |
| `REQ-TECH-01` | 推荐组合：1) 微信小程序+云开发；2) Java Swing+SQLite；3) HTML+JS+本地存储；数据库优先 SQLite 或 JSON 文件 | `docs/01-research/adr-001-topic-and-stack.md` | 进行中（技术调研中） |

## 2. 功能范围追溯（指导书第 4 节）

### 4.1 核心必做功能（必须 100% 完成，占评分 40%）

| 编号 | 功能 | 最低要求 | 规划实现位置（Day 2–4） | 验收标准 | 状态 |
|---|---|---|---|---|---|
| `FUNC-CORE-01` | 胡同概览页面 | 展示胡同基本信息 | Day 2 基础版 → Day 4 美化 | 完整呈现名称、区位、长度、历史沿革、交通、特色与导览入口 | 待实现 |
| `FUNC-CORE-02` | POI 列表与详情 | ≥8 个完整信息；Day 4 扩至 ≥10 个 | Day 2 列表 + Day 3 详情 + Day 4 扩充 | 至少 10 个经核验的真实 POI，含名称、类型、位置/门牌/坐标、简介、图片 | 待数据采集 |
| `FUNC-CORE-03` | 推荐路线展示 | 1–2 条完整游览路线，路线点关联 POI | Day 3 基础版 → Day 4 美化 | 2 条主题路线，站点可点击跳转对应 POI 详情并展示步行顺序/距离/时长 | 待数据采集 |
| `FUNC-CORE-04` | 基础搜索功能 | 按名称搜索 POI | Day 3 简单实现 → Day 4 增强 | 支持按名称（及可选别名/类型）即时过滤、空结果友好提示与清空重置 | 待实现 |

### 4.2 基础交互功能

| 编号 | 功能 | 规划验收标准 | 状态 |
|---|---|---|---|
| `FUNC-UX-01` | 界面间导航 | 5 个核心视图无缝切换，支持返回、面包屑或底栏/顶栏导航与基础指引 | 待实现 |
| `FUNC-UX-02` | 图片查看 | 卡片缩略图 + 详情图查看（支持放大/灯箱与图片加载失败兜底） | 待实现 |
| `FUNC-UX-03` | 文字内容展示 | 清晰排版、结构化文化标签、历史背景与游览贴士 | 待实现 |
| `FUNC-UX-04` | 基本错误处理 | 数据加载失败提示、图片缺省占位、空搜索态、存储异常捕获 | 待实现 |

### 4.3 扩展功能（选做 1–2 项即可）

| 编号 | 候选扩展 | 选型状态 | 备注 |
|---|---|---|---|
| `EXT-01` | 收藏/标记功能 | 待 ADR 确认 | 结合本地存储实现最稳妥 |
| `EXT-02` | 简单 AR 展示 | 候选评估中 | 依赖摄像头权限与环境，风险较高 |
| `EXT-03` | 离线模式 | 待 ADR 确认 | 可演示性强，答辩零网络依赖 |
| `EXT-04` | 多语言切换 | 候选评估中 | 需同步校对中英文案，可作为亮点评估 |
| `EXT-05` | 社交分享 | 候选评估中 | 静态分享卡片/复制链接 |

## 3. 五天时间安排与每日交付物（指导书第 2–3 节）

工作时间：每日上午 `8:00–11:45`（225 分钟）；Day 5 下午 `13:30–16:30` 正式答辩（10 分钟演示 + 5 分钟问答）。

| 天数 | 阶段主题 | 必交交付物清单 | 对应仓库路径 | 状态 |
|---|---|---|---|---|
| **Day 1** | 需求分析与设计日 | 1. 胡同调研摘要（半页纸）<br>2. 核心功能列表（优先级排序）<br>3. 系统架构简图<br>4. 界面原型草图（5 个核心界面）<br>5. 详细任务分配表 | `docs/01-research/`<br>`docs/02-plan/`<br>`docs/03-design/`<br>`docs/04-process/standups/day1.md`<br>`docs/04-process/daily-reports/day1.md` | 进行中 |
| **Day 2** | 开发启动与基础框架日 | 1. 可运行的基础框架<br>2. 数据库/数据结构实现（胡同/POI/路线）<br>3. 胡同概览模块（基础版）<br>4. Git 仓库（含初始提交） | `src/`（待建）、`data/`（待建）<br>`docs/04-process/standups/day2.md`<br>`docs/04-process/daily-reports/day2.md`<br>`docs/04-process/reviews/` | 已建 Git，其余待启动 |
| **Day 3** | 核心功能实现日 | 1. POI 详情模块（完整）<br>2. 路线展示模块（基础）<br>3. 搜索功能（简单实现）<br>4. 集成测试报告（简要） | `src/`（待建）<br>`docs/04-process/tests/integration-test-day3.md`<br>`docs/04-process/standups/day3.md`<br>`docs/04-process/daily-reports/day3.md` | 未开始 |
| **Day 4** | 功能完善与系统集成日 | 1. 功能完整的可运行系统（POI≥10、1–2扩展）<br>2. 系统安装包/部署包<br>3. 简要用户手册<br>4. 测试报告（流程/性能/兼容） | `src/`、`release/`<br>`docs/05-manual/user-manual.md`<br>`docs/04-process/tests/system-test-day4.md`<br>`docs/04-process/standups/day4.md`<br>`docs/04-process/daily-reports/day4.md` | 未开始 |
| **Day 5** | 验收准备与答辩日 | 1. 最终项目源码（完整版）<br>2. 最终项目文档包（≤10页A4）<br>3. 答辩 PPT（8–10 页）<br>4. 项目总结报告 | 全仓、`docs/06-summary-defense/`<br>`docs/04-process/standups/day5.md`<br>`docs/04-process/daily-reports/day5.md` | 未开始 |

## 4. 精简正式文档清单与页数预算（指导书第 5 节）

提交规范：总页数 **不超过 10 页 A4 纸**，图文并茂，重点突出，统一格式，命名规范。

| 编号 | 正式文档 | 要求页数 | 规划预算 | 仓库源文件 |
|---|---|---|---|---|
| `DOC-01` | 项目计划书（胡同选择理由、核心功能列表、技术选型说明） | 1–2 页 A4 | 2 页 | `docs/02-plan/project-plan.md` |
| `DOC-02` | 设计说明书（系统架构简图、数据库/数据结构、核心界面原型） | 2–4 页 A4 | 4 页 | `docs/03-design/design-spec.md` |
| `DOC-03` | 用户手册（安装/访问方法、主要功能说明、常见问题） | 1–2 页 A4 | 2 页 | `docs/05-manual/user-manual.md` |
| `DOC-04` | 项目总结（完成情况、技术难点、团队协作体会） | 1–2 页 A4 | 2 页 | `docs/06-summary-defense/project-summary.md` |
| **合计** | `DOC-SPEC-01` 总页数上限 | **≤ 10 页 A4** | **10 页（达标）** | 导出提交版时复核分页 |

> 注：`docs/01-research/` 与 `docs/04-process/` 为内部过程追溯档案，不计入最终打印/导出的 10 页精简文档正文；正式提交包只汇总上述 4 份精简文档（≤10 页）。

## 5. 评分标准与每日检查机制（指导书第 6、8、9 节）

| 编号 | 维度 / 机制 | 比例 / 要求 | 保障措施与证据位置 |
|---|---|---|---|
| `SCORE-01` | 核心功能完成度 | 40% | 4 个核心功能完整稳定运行；测试用例覆盖 `docs/04-process/tests/` |
| `SCORE-02` | 代码质量与架构 | 25% | 模块分层清晰（数据/服务/视图），规范化审查记录 `docs/04-process/reviews/` |
| `SCORE-03` | 团队协作与进度 | 20% | 每日站会、每日进度报告、高频规范 Git 提交 |
| `SCORE-04` | 演示与文档 | 15% | 演示脚本、8–10 页答辩 PPT 大纲、≤10 页正式文档包、零网络故障离线演示 |
| `PROC-01` | 每日进度报告 | 每天 11:45 前提交 | `docs/04-process/daily-reports/day{1..5}.md` |
| `PROC-02` | Git 提交记录 | 每天至少 2 次（本项目要求每个原子步骤即刻提交） | `git log --stat` |
| `PROC-03` | 每日站会记录 | 每天 8:00–8:30 全员参加 | `docs/04-process/standups/day{1..5}.md` |
| `DATA-SHEET-01` | 7.1 胡同数据快速采集表 | 必填字段：POI 名称、类型、位置/坐标、简介、图片 URL | `docs/01-research/poi-data-sheet.md` |
| `RISK-01` | 9.1–9.3 应急与降级方案 | 技术备用方案、进度重分配/功能裁剪、协作升级机制 | `docs/04-process/risk-and-contingency.md` |

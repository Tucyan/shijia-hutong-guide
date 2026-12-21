# Day 1 进度报告（2026-12-21 · `16:45` 前提交）

- **阶段**：Day 1（需求分析与设计日 · 下午 `13:00–16:45`）
- **关联检查项**：`PROC-01`、`DAY1`
- **当前状态**：**小组（3 人：冯子轩[组长]、王瑔涛、王子熙）、选题（史家胡同）与技术栈（方案 B：`React + TypeScript + Vite + Node.js API + SQLite`）均已确认**；Day 1 五项交付物文档与过程体系全部落盘；尚未创建产品工程代码。

## 1. 当日 5 项交付物核对

- [x] **1. 胡同调研摘要（半页纸）**：[hutong-summary-half-page.md](../../01-research/hutong-summary-half-page.md)
- [x] **2. 核心功能列表（优先级排序）**：[requirements-and-priority.md](../../02-plan/requirements-and-priority.md)
- [x] **3. 系统架构简图（含 SQLite 4 张核心表 + 1 张扩展表 DDL & REST API 契约）**：[design-spec.md](../../03-design/design-spec.md)
- [x] **4. 界面原型草图**：[五屏 HTML 交互原型](../../03-design/day1-prototype.html) · [设计说明](../../03-design/design-spec.md)
  - 原型检查（`1f7ba1c`）：Chrome 离线环境，1280 和 390 像素宽度下五屏均无整页水平溢出。验证筛选、收藏、探访、笔记、灯箱关闭、路线切换、地图跳转、下一站和旧门牌搜索。桌面打印输出 5 页。检查仅覆盖草图，不代替 Day 3/4 产品验收。
- [x] **5. 详细任务分配表（下午 `13:00–16:45` 排期）**：[task-allocation.md](../../02-plan/task-allocation.md)

## 2. 当日重要决策与产出

- **决策确认**：更新 [ADR-001](../../01-research/adr-001-topic-and-stack.md)（确认史家胡同，保留原纯静态推荐记录）并新增 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)（确认方案 B 全栈架构）。
- **原始依据归档**：转录 9 页下午场版 [指导书](../../00-source/course-guide-5day-pm.md) 与 1 页 [成绩评定标准](../../00-source/grading-criteria.md)（平时 25 + 验收答辩 50 + 设计报告 25 = 100 分）。
- **调研与数据**：完成两波 14 路并行调研，录入 15 个带核验状态与冲突说明的史家胡同 POI（其中 8 个含 OSM `WGS-84` 实测坐标）。
- **Git 提交**：已按原子步骤完成多笔提交（`a8d40d0` → `d034625` 及本次同步更新提交，详见 `git log --oneline`），远超每日 ≥2 次要求。

## 3. 风险、冲突与下一步

- **多轮 Review 与交叉核验闭环**：已吸收第一、二轮只读 Review 与外部交叉核验成果——① [source-register.md](../../01-research/source-register.md) 登记 **38 条冻结编号来源**（37 条含可定位直链，`S029` 待补原页），并补齐 `b88259b` 旧编号迁移映射、区分原始机构权威度与载体属性、拆分 `S031`–`S038`；② 修复路线 B 折返（`45→41→24→22→20→11`）并以 `route_stops.tip` 承载微花园解说；③ SQLite 口径统一为「4 核心 + 1 扩展 = 5 张物理表」，加装坐标/JSON/非负/日期联合 `CHECK` 约束并统一 `fact_status`/`access_status`/`coord_status`；④ 诚实盘点：候选 `15`、`fact_status=verified` **`10`**、`partial` **`4`**、`conflict` **`1`**（`P010` 32号），已登记实拍素材 **`2`** 个 POI、SVG 示意图 **`0`** 个、**产品完整验收 POI：未验收**（待 Day 2 绘示意图并在运行态逐条验收）。
- **仍需线下查档空白**：《东城区地名志》旧 23→47 / 旧 42–43→今 42 对照、1915 警方档案原件、2005 东四南第三批与 2019 第一批历史建筑市政府批复文号、李维汉入住年月、IFLA 2020 官方获奖页。
- **下一步**：待用户授权启动 Day 2 开发后，搭建 `client/` 与 `server/` 骨架并实现 `schema.sql`/`seed.sql`。

# Day 1 进度报告（2026-12-21 · `16:45` 前提交）

- **阶段**：Day 1（需求分析与设计日 · 下午 `13:00–16:45`）
- **关联检查项**：`PROC-01`、`DAY1`
- **当前状态**：**小组（3 人：冯子轩[组长]、王瑔涛、王子熙）、选题（史家胡同）与技术栈（方案 B：`React + TypeScript + Vite + Node.js API + SQLite`）均已确认**；Day 1 五项交付物文档与过程体系全部落盘；尚未创建产品工程代码。

## 1. 当日 5 项交付物核对

- [x] **1. 胡同调研摘要（半页纸）**：[hutong-summary-half-page.md](../../01-research/hutong-summary-half-page.md)
- [x] **2. 核心功能列表（优先级排序）**：[requirements-and-priority.md](../../02-plan/requirements-and-priority.md)
- [x] **3. 系统架构简图（含 SQLite 4 张核心表 + 1 张扩展表 DDL & REST API 契约）**：[design-spec.md](../../03-design/design-spec.md)
- [x] **4. 界面原型草图（5 个核心界面线框）**：[design-spec.md](../../03-design/design-spec.md)
- [x] **5. 详细任务分配表（下午 `13:00–16:45` 排期）**：[task-allocation.md](../../02-plan/task-allocation.md)

## 2. 当日重要决策与产出

- **决策确认**：更新 [ADR-001](../../01-research/adr-001-topic-and-stack.md)（确认史家胡同，保留原纯静态推荐记录）并新增 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)（确认方案 B 全栈架构）。
- **原始依据归档**：转录 9 页下午场版 [指导书](../../00-source/course-guide-5day-pm.md) 与 1 页 [成绩评定标准](../../00-source/grading-criteria.md)（平时 25 + 验收答辩 50 + 设计报告 25 = 100 分）。
- **调研与数据**：完成两波 14 路并行调研，录入 15 个带核验状态与冲突说明的史家胡同 POI（其中 8 个含 OSM `WGS-84` 实测坐标）。
- **Git 提交**：已按原子步骤完成多笔提交（`a8d40d0` → `d034625` 及本次同步更新提交，详见 `git log --oneline`），远超每日 ≥2 次要求。

## 3. 风险、冲突与下一步

- **风险与二轮核验**：已完成 3 路冲突专项核验 + Wikimedia Commons/OSM API 直查（**9 份 Commons 文件全部核实真实存在及 `CC BY-SA 4.0` / `Public domain` 协议**；`200+` 厘清为捐赠居民/合作方、声音为 `70+/约74种`；2022-03-01 保护名录元代仅 2 处；2017 中国人居环境范例奖；47/32 号傅作义与荣毅仁冲突及 24 号午休/个人预约冲突保留待官方档案/公众号确认）。详见 [H01 史家胡同记录](../../01-research/candidates/H01-shijia.md) 与 [风险预案](../risk-and-contingency.md)。
- **下一步**：待用户授权启动 Day 2 开发后，搭建 `client/` 与 `server/` 骨架并实现 `schema.sql`/`seed.sql`。

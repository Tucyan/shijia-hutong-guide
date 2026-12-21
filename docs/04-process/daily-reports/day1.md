# Day 1 进度报告（2026-12-21 · `16:45` 前提交）

- **阶段**：Day 1（需求分析与设计日 · 下午 `13:00–16:45`）
- **关联检查项**：`PROC-01`、`DAY1`
- **当前状态**：**小组（3 人：冯子轩[组长]、王瑔涛、王子熙）、选题（史家胡同）已确认；整体定位与技术栈已由初版方案 B 修订为面向部署上线的 `React Native + TypeScript` 安卓移动 App（[ADR-003](../../01-research/adr-003-react-native-android.md)，详见第 4 节）**；Day 1 五项交付物文档与过程体系全部落盘；尚未创建产品工程代码。

## 1. 当日 5 项交付物核对

- [x] **1. 胡同调研摘要（半页纸）**：[hutong-summary-half-page.md](../../01-research/hutong-summary-half-page.md)
- [x] **2. 核心功能列表（优先级排序）**：[requirements-and-priority.md](../../02-plan/requirements-and-priority.md)
- [x] **3. 系统架构简图（已升级为 RN 离线架构 + 8 张 SQLite 物理表；初版为 5 表 REST API）**：[design-spec.md](../../03-design/design-spec.md)
- [x] **4. 界面原型草图**：[五屏 HTML 交互原型](../../03-design/day1-prototype.html) · [设计说明](../../03-design/design-spec.md)
  - 原型检查（`1f7ba1c`）：Chrome 离线环境，1280 和 390 像素宽度下五屏均无整页水平溢出。验证筛选、收藏、探访、笔记、灯箱关闭、路线切换、地图跳转、下一站和旧门牌搜索。桌面打印输出 5 页。检查仅覆盖草图，不代替 Day 3/4 产品验收。
- [x] **5. 详细任务分配表（下午 `13:00–16:45` 排期）**：[task-allocation.md](../../02-plan/task-allocation.md)

## 2. 当日重要决策与产出

- **决策确认**：更新 [ADR-001](../../01-research/adr-001-topic-and-stack.md)（确认史家胡同，保留原纯静态推荐记录）并新增 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)（确认方案 B 全栈架构）。
- **原始依据归档**：转录 9 页下午场版 [指导书](../../00-source/course-guide-5day-pm.md) 与 1 页 [成绩评定标准](../../00-source/grading-criteria.md)（平时 25 + 验收答辩 50 + 设计报告 25 = 100 分）。
- **调研与数据**：完成两波 14 路并行调研，录入 15 个带核验状态与冲突说明的史家胡同 POI（其中 8 个含 OSM `WGS-84` 节点或面中心坐标）。
- **Git 提交**：已按原子步骤完成多笔提交（`a8d40d0` → `d034625` 及本次同步更新提交，详见 `git log --oneline`），远超每日 ≥2 次要求。

## 3. 风险、冲突与下一步

- **多轮 Review 与交叉核验闭环**：已吸收第一、二轮只读 Review 与外部交叉核验成果——① [source-register.md](../../01-research/source-register.md) 登记 **38 条冻结编号来源**（37 条含可定位直链，`S029` 待补原页），并补齐 `b88259b` 旧编号迁移映射、区分原始机构权威度与载体属性、拆分 `S031`–`S038`；② 修复路线 B 折返（`45→41→24→22→20→11`）并以 `route_stops.tip` 承载微花园解说；③ SQLite 口径统一为「4 核心 + 1 扩展 = 5 张物理表」，加装坐标/JSON/非负/日期联合 `CHECK` 约束并统一 `fact_status`/`access_status`/`coord_status`；④ 诚实盘点：候选 `15`、`fact_status=verified` **`10`**、`partial` **`4`**、`conflict` **`1`**（`P010` 32号），已登记实拍素材 **`2`** 个 POI、SVG 示意图 **`0`** 个、**产品完整验收 POI：未验收**（待 Day 2 绘示意图并在运行态逐条验收）。
- **仍需线下查档空白**：《东城区地名志》旧 23→47 / 旧 42–43→今 42 对照、1915 警方档案原件、2005 东四南第三批与 2019 第一批历史建筑市政府批复文号、李维汉入住年月、IFLA 2020 官方获奖页。
- **下一步**：待用户授权启动 Day 2 开发后，配置 `ANDROID_HOME`/镜像、搭建 RN Android 骨架、完成 30 分钟体素 3D Spike 并落地 8 表 SQLite（语音播放已降级为额外功能，须真机实测）。

## 4. 同日修订补充（2026-12-21 `15:51–16:15` · 定位修正与技术栈升级为 RN 安卓项目）

- **重大决策**：新增 [ADR-003](../../01-research/adr-003-react-native-android.md)（替代 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)），将产品定位升级为**计划最终部署上线、主要服务于安卓移动设备**的沉浸式胡同数字文化漫游 App（《史家胡同 · 漫游志》），技术栈更正为 **`React Native + TypeScript`（Android 优先，Offline-First）**。
- **五大功能重设**：俯视简约地图导览（含推荐路线）、地点介绍/历史考据与语音讲解、体素胡同 3D 游览（示意沙盘）、漫游手记记录与潮流社交模板导出（小红书/朋友圈传播向）、电子拍照打卡盖章册（可导出）。
- **同步产出**：
  - [设计说明书](../../03-design/design-spec.md)：升级为 Offline-First 移动架构 + **8 张物理表 SQLite DDL**（4 核心 + 4 扩展，`ON DELETE RESTRICT` 防误删）并经 Python `sqlite3` `:memory:` 正反例实测通过；
  - [移动端五屏交互草图](../../03-design/day1-prototype.html)：升级为 5-Tab 手机画框离线原型（零外链，JS 经 `node --check` 零报错），含 WGS-84 平面图、Web Speech 讲解演示、Canvas 等距体素示意、3 套潮流海报模板与拍照盖章模拟；
  - 同步更新计划书、优先级、三人排期、追溯矩阵、风险预案、测试模板、用户手册与答辩大纲；
  - 本机环境实测确认：已装 Android Studio、SDK（`android-35/36/37.0`）、NDK `27.1.12297006`（另存 `broken-codex` 残留）与 AVD `Pixel_9a`；缺口为 `ANDROID_HOME` 未配置及 `adb`/`gradle` 未入 `PATH`。
- **详细记录**：见 [会话 002](../session-logs/002-day1-rn-android-repositioning.md)。
- **同日 `16:01` 追加调整**：按用户指令将**语音播放（`FUNC-AUDIO-01`）归类为额外功能（`P1/P2`，非 P0 阻塞）**，明确记录过往项目“模拟器正常播放、安卓真机无法播放”的兼容风险与真机验收红线，并同步追加至 [会话 001 第七节](../session-logs/001-day1-research-baseline-and-review.md)。

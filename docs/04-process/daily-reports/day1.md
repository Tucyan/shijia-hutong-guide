# Day 1 进度报告（2026-12-21 · `16:45` 前收口定稿）

- **阶段**：Day 1（需求分析、定位修正与设计收尾 · 下午 `13:00–16:45`）
- **关联检查项**：`PROC-01`、`PROC-02`、`PROC-03`、`DAY1`
- **当前状态**：**小组（3 人：冯子轩[组长]、王瑔涛、王子熙）、选题（史家胡同 `H01`）与定位技术栈（面向部署上线的 `React Native + TypeScript` 安卓移动 App，[ADR-003](../../01-research/adr-003-react-native-android.md)）已确认**；Day 1 五项交付物文档、四类用户画像与核心需求、五屏低保真线框及导出总览图 PNG 均已落盘；尚未创建产品工程代码，待授权启动 Day 2。

## 1. 当日 5 项交付物核对（最终现行口径）

- [x] **1. 胡同调研摘要（半页纸）**：[hutong-summary-half-page.md](../../01-research/hutong-summary-half-page.md)（已补齐四类游客画像、标明语音播放为额外功能且非 P0 阻塞）
- [x] **2. 核心功能列表（4 类目标用户画像 + 优先级排序）**：[requirements-and-priority.md](../../02-plan/requirements-and-priority.md)（含 U1–U4 画像映射核心需求与两阶段交付分层）
- [x] **3. 系统架构简图与数据库设计（RN Offline-First + 8 张 SQLite 物理表）**：[design-spec.md](../../03-design/design-spec.md)（[ADR-003](../../01-research/adr-003-react-native-android.md)；体素资产分层推荐见 [ADR-004](../../01-research/adr-004-voxel-assets.md)）
- [x] **4. 界面原型草图（5 个核心移动端界面 · 低保真线框 + 导出图片）**：[五屏低保真线框 HTML（已归档）](../../03-design/archive/day1-prototype.html) · [导出总览图 PNG（已归档）](../../03-design/archive/day1-prototype-wireframe.png)（`3200×3800 px`，`1,493,079` bytes）
  - **本版实测说明**：纯 HTML/CSS 零外链，仅用结构框与说明文字表达五屏布局、交互与合规边界；经无头 Chrome（`1600×1900` @2x）导出 PNG 并人工复看图像，无底边裁切、无文字重叠、页脚与六格边框完整。仅作 Day 1 低保真线框草图，不代替 Day 2–4 Android 运行态与真机验收。
  - _历史注记_：早先旧版 Web 原型提交 `1f7ba1c` 的浏览器检查及 `c9d85de` 彩版手机原型均已由本版简洁线框取代。
- [x] **5. 详细任务分配表（下午 `13:00–16:45` 排期）**：[task-allocation.md](../../02-plan/task-allocation.md)（`18:12` 已按组内决定互换两位组员分工：**王子熙**任 `R2` RN 安卓主程、**王瑔涛**任 `R3` UI 模板/测试/文档）

## 2. 当日阶段演进与重要决策

- **初版基线阶段（`13:00–15:30` · 历史记录，部分已被下方修订替代）**：
  - 确认史家胡同选题（[ADR-001](../../01-research/adr-001-topic-and-stack.md)）；初版曾暂定方案 B Web 全栈（[ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)，5 张 SQLite 物理表），现已归档保留作比选历史。
  - 转录 9 页下午场版 [指导书](../../00-source/course-guide-5day-pm.md) 与 1 页 [成绩评定标准](../../00-source/grading-criteria.md)（平时 25 + 验收答辩 50 + 设计报告 25 = 100 分）。
  - 完成两波 14 路并行调研与多轮 Review：冻结 `H01-S001`–`S038` 来源（37 条含可定位直链，`S029` 待补原页），补齐 `b88259b` 迁移映射并拆分 `S031`–`S038`；录入 15 个候选 POI（`fact_status=verified` **10**、`partial` **4**、`conflict` **1**[`P010` 32 号]；8 个 OSM 节点或面中心坐标[`osm_node=2`、`osm_centroid=6`]，7 个 `range_pending` 库内 `NULL`）；已登记实拍素材 **2** 个 POI（`P001`、`P011`），原创 SVG 示意图 **0** 个（Day 2 绘），**产品完整验收 POI：未验收**。
- **定位修正与技术栈升级（`15:51–16:04` · 现行有效）**：
  - 新增 [ADR-003](../../01-research/adr-003-react-native-android.md)（替代 ADR-002），升级为面向部署上线的 **`React Native + TypeScript`（Android 优先，Offline-First）** 移动 App（《史家胡同 · 漫游志》），重设五大模块与 **8 张 SQLite 物理表**（4 核心 + 4 扩展，`ON DELETE RESTRICT`；内存 SQLite DDL 正反例验证见 [会话 002](../session-logs/002-day1-rn-android-repositioning.md)）。
  - `16:01` 按用户指令将**语音播放（`FUNC-AUDIO-01`）归类为额外功能（`P1/P2`，非 P0 阻塞）**，记录“模拟器可播、真机不可播”风险与真机必测要求，保留默认文字讲解稿。
  - 本机环境实测：已装 Android Studio、SDK（`android-35/36/37.0`）、NDK `27.1.12297006`（另存 `broken-codex` 残留）与 AVD `Pixel_9a`；缺口为 `ANDROID_HOME`/`ANDROID_SDK_ROOT` 未设、`adb`/`gradle` 未入 `PATH`、无真机连接。
- **体素实验与资产契约（`16:10–16:18`）**：
  - 提交独立单文件实验 [experiments/voxel-hutong/index.html](../../../experiments/voxel-hutong/index.html)（`9c447bc`，不作安卓验收或绑定特定 POI）；新增 [ADR-004（推荐）](../../01-research/adr-004-voxel-assets.md) 与 [体素资产契约](../../03-design/voxel-assets.md)（`2109930`），明确源模型 JSON / 场景 JSON 与 SQLite `pois.voxel_asset_id` 分离管理。
- **Day 1 收口与开源仓库准备（`16:28–`）**：
  - 补齐 4 类目标用户画像与核心需求、清理日报及摘要口径矛盾、将五屏原型重绘为简洁低保真线框并导出总览 PNG；
  - 补强 `.gitignore`（排除 RN/Android 构建产物、APK/AAB、keystore、运行 `.db` 与用户拍照样本）；
  - 记录详见 [会话 004](../session-logs/004-day1-closeout-wireframe-and-github.md)。
- **Git 提交与协作**：收口提交前当日已有 **32 笔**本地提交（`a8d40d0` → `2109930`），远超 `PROC-02` 每日 ≥2 次要求；收口提交后按用户指令创建 GitHub 公开仓库（账号 `Tucyan`）并推送 `main`。

## 3. 遗留空白、风险与下一步

- **仍需线下查档空白**：`H01-S029`（2005 东四南第三批批复文号与《京师五城坊巷胡同集》原页）、《东城区地名志》旧 23→47 / 旧 42–43→今 42 对照、1915 警方档案原件、2019 第一批历史建筑市政府批复文号、李维汉入住年月、IFLA 2020 官方获奖页。
- **已知阻塞与风险**：Day 2–5 仅余 15 小时涵盖 RN 环境、8 表 SQLite 与 5 大模块（详见 [风险预案](../risk-and-contingency.md)）；`FUNC-AUDIO-01` 仅真机实测可标通过；体素 3D 须在 Day 2 完成 30 分钟 Spike，不达标即切 2.5D 降级。
- **下一步（待用户授权启动 Day 2）**：配置 `ANDROID_HOME`/`PATH`/国内镜像，锁定 `ndkVersion = "27.1.12297006"`，确认脚手架（Expo Prebuild vs Bare RN CLI）并跑通 `Pixel_9a`，并行绘制原创 SVG 门楼插画与落地 8 表 SQLite。

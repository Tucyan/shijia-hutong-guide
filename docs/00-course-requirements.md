# 课程要求与全流程追溯矩阵

**当前阶段：Day 2 进行中（最新需求口径见 [ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md) + [ADR-006](01-research/adr-006-free-roam-cancel-routes-filters.md)：全局小游戏风 UI、**取消推荐路线/路线章/路线筛选**并改为**仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）**、**点「进入漫游」从首页角色当前世界纵向位置直接进入体素 3D 世界向东游览（不固定西口、不吸附最近点、不经过 2.5D 选站页；仅加载失败降级 2.5D；退出恢复角色与地图视野）**、图鉴与交互仅限 `verified` 10 点（**含 47/45/11 号，不含 42 号**）且各配独立图标、图鉴支持**原地展开/收起故事无需打卡**、地点相册为空时用纯色矩形占位、**本期不做录音**、**安卓仅用模拟器**；原始课程推荐路线要求与偏离风险已保留。重启前已在模拟器验证 **Release 飞行模式首页（但为旧 UI）**，最新版处于**待验**状态）。**

- 选题：**史家胡同（`H01`）** 已确认（[ADR-001](01-research/adr-001-topic-and-stack.md)）；
- 产品定位与技术栈：**面向部署上线的安卓移动 App · `React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期云端同步 API 预留，本期不扩张）** 已确认（[ADR-003](01-research/adr-003-react-native-android.md)，替代 [ADR-002](01-research/adr-002-react-ts-node-sqlite.md)）；
- 页面架构、用户画像与当前裁剪：**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**五页面（全局小游戏风）；面向**对胡同感兴趣或可能对胡同感兴趣的人**（辅助游览 + 情绪价值 + 社交价值）；**取消推荐路线、路线章与路线筛选，改为仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）**（[ADR-006](01-research/adr-006-free-roam-cancel-routes-filters.md)，保留课程原始 `FUNC-CORE-03` 要求与风险，**不得将单向沿街漫游记为已验收推荐路线**）；**录音播报本期不做**（保留文字讲解稿与数据库字段，无音频按钮），图鉴仅展示核验 10 点（含 47/45/11，不含 42）且原地展开/收起故事无需打卡，无真机仅用模拟器（[ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md) 及其 2026-12-22 续记）。
- 原始依据（已转录入库）：[指导书（五天集中实训 · 下午 13:00–16:45 版，9 页）](00-source/course-guide-5day-pm.md) 与 [成绩评定标准（1 页）](00-source/grading-criteria.md)。返回 [文档导航](README.md)。

- **MUST** 表示课程要求；**SHOULD** 表示项目质量目标或建议做法；**COULD** 表示可选增强或候选方案。
- 进度依次使用「未开始、调研中、待确认、已确认、实施中、已验证」，特殊情况使用「阻塞、延期、已裁剪」并说明原因。
- 已有产物用相对链接，规划路径用代码格式。标记「已确认」需有确认依据，标记「已验证」需附实际记录。

## 1. 项目基础与原则

| 编号 | 层级与要求 | 依据或规划产物 | 状态 |
|---|---|---|---|
| `REQ-BG-01` | MUST 针对北京胡同旅游信息分散、导览体验单一、文化挖掘不足提出数字化解决方案 | [调研目录](01-research/README.md)、[项目计划书](02-plan/project-plan.md)、[ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md)（辅助游览 + 情绪价值 + 社交价值） | 已确认 |
| `REQ-DATA-01` | MUST 选择北京一条具体胡同 | [首轮对比](01-research/topic-comparison.md)、[ADR-001](01-research/adr-001-topic-and-stack.md) | **已确认（史家胡同）** |
| `REQ-TEAM-01` | MUST 每组 1–3 人，按实际成员分工 | [分工表](02-plan/task-allocation.md)（机器人学院 软件2401B：冯子轩[组长]/王瑔涛/王子熙） | **已确认（3 人）** |
| `REQ-CORE-01` | MUST 五天完成从调研到演示全过程（每日下午 `13:00–16:45`，共 18.75 小时） | 第 3 节、每日进度报告 | 实施中（Day 1） |
| `REQ-CORE-02` | MUST 优先完成核心功能，简化扩展 | [优先级表](02-plan/requirements-and-priority.md)（两阶段交付：MVP vs 上线期） | 已确认原则 |
| `REQ-CORE-03` | MUST 每日迭代，响应变化 | 站会、进度报告与 `git log` | 实施中 |
| `REQ-CORE-04` | MUST 精简文档，突出重点 | 第 4 节页数预算 | 实施中 |
| `REQ-TECH-01` | COULD 指导书推荐组合 1/2/3，数据存储优先 SQLite（`7.3` 完整方案） | [技术对比](01-research/tech-comparison.md)、[ADR-003](01-research/adr-003-react-native-android.md) | **已确认（RN + TS Android + 本地 SQLite）** |

## 2. 功能范围（课程 `4.1`–`4.3` + 五页面架构映射）

### 2.1 课程核心必做功能（4 项均需完成，对应指导书过程评分 40%）

| 编号 | MUST 课程要求 | 五页面对应位置与目标 | 规划验证 | 状态 |
|---|---|---|---|---|
| `FUNC-CORE-01` | 展示胡同基本信息 | **主页**内轻 HUD「胡同概览」弹窗（区位、726m、起源、交通、24 号馆规则与礼仪） | Day 2 基础，`IT-01` | 已编码（待模拟器验） |
| `FUNC-CORE-02` | POI 列表与详情（≥8 个完整 POI；Day 4 ≥10 个） | **图鉴**承载 `verified` 10 点（`P001/002/003/004/006/007/011/012/013/014`，**含 47/45/11 号，不含 42 号**）及每点独立设计图标；**图鉴原地展开/收起故事，无需打卡**；**主页 / 图鉴 / 漫游中**均可查看详情（保留 15 条 `HUTONG_SPOTS` 供地图参照）；地点相册为空时显示纯色矩形 | `IT-02`、`ST-03` | 已编码（待模拟器验；实拍缺） |
| `FUNC-CORE-03` | **1–2 条完整游览路线，路线点关联 POI**（原始课程要求保留） | **已偏离（见 [ADR-006](01-research/adr-006-free-roam-cancel-routes-filters.md)）**：产品已明确**取消推荐路线、路线章和路线筛选**，改为**仅西向东单向沿街漫游（东段资料不全待后续，不允许换向倒退或循环）**，关联已核验 10 点，距离/耗时无实测留 `NULL`。底层 `routes`/`route_stops` 表兼容保留，但 **UI 不再提供推荐路线切换**。**严禁将单向沿街漫游记为已验收推荐路线** | `IT-03`（按单向沿街漫游复核）、`ST-02` | **已偏离/待答辩说明（`R-REQ-01` 风险）** |
| `FUNC-CORE-04` | 按名称搜索 POI | **主页 / 图鉴**轻量搜索入口与面板，参数化 SQLite `LIKE` 查询（转义通配符），仅检索 `verified` 10 点（不含分类/状态/路线筛选条）、支持空态与清空 | `IT-04`、`ST-01` | 已编码（并行清筛选中；待模拟器验） |

### 2.2 基础交互与新增移动端特色模块

| 编号 | 层级与要求 | 对应页面与关键标准 | 规划验证 | 状态 |
|---|---|---|---|---|
| `FUNC-UX-01` | MUST 界面间导航 | **5 个核心页面**（**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**）+ 页内弹层/模态往返及 Android 返回键处理（替代原底部 5-Tab，见 [ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md)） | `IT-06` | 已编码（待模拟器验） |
| `FUNC-UX-02` | MUST 图片查看 | 图鉴实拍图位采用**纯色矩形占位**（点击可 `1×/1.5×/2×` 放大预览），10 点独立矢量图标；手记/打卡支持本地照片预览（拍照/相册沙盒副本） | `IT-05a`、`IT-05b` | 已编码（待模拟器验；实拍待补） |
| `FUNC-UX-03` | MUST 文字内容展示 | 全局轻治愈小游戏风、京味宣纸高对比度排版、开放与礼仪/隐私提醒；对外展示隐藏内部待核标签，争议条目底注免责声明 | `IT-02` | 已编码（待模拟器验） |
| `FUNC-UX-04` | MUST 基本错误处理 | `AppDataProvider` 初始化失败重试、权限拒绝降级、SQLite 异常恢复、3D WebView 异常/8s 超时自动降级 2.5D、空搜索/空手记态、`VoxelErrorBoundary` | `IT-04`、`IT-05b`、`ST-04a/b/c` | 已编码（待模拟器验） |
| `FUNC-AUDIO-01` | COULD/额外功能（P1/P2） | 语音播报（原计划录音文件实现）：**本期不做录音与 TTS**（无录音素材、无真机测试条件）。普通页面无音频按钮；体素内附近有模型建筑详情中按用户最终指令**仅预留「播放讲解」按钮，点击提示「录音待提供」，绝不播放音频或调用 TTS**；`seed.sql` 保留 `audio_kind='recorded_audio'`、`audio_path=NULL` 与可读 `audio_script` 文字讲解稿 | `IT-08`（预留提示验证/不播放） | **已裁剪（不做录音/TTS，体素仅预留提示）** |
| `FUNC-VOXEL-01` | P1 体素胡同 3D 游览 | **漫游中**页：点击「进入漫游」从首页角色当前世界纵向位置按实际活动范围换算 `startProgress`（`0` 西口、`1` 东口）**直接进入**离线 `ShijiaVoxelWebView`（`assets/web3d/index.html`）向东游览（**两边只同步东西位置，来回切换保存，不吸附建筑、不固定西口、不经过 2.5D 选站页**）；仅加载/渲染失败或 8s 超时时降级 `VoxelFallback2D` 等距 SVG；**体素内必须可直达手记、图鉴、打卡（返回保留位置，同一份 SQLite 进度）；附近有模型建筑可点查看介绍与「播放讲解」（只预留提示「录音待提供」，不播放或 TTS）；体素中点拍照预览真实成片、可写入手记、仅命中目标方可确认打卡，且体素内图鉴/详情等所有打卡入口不可绕过拍照验证（普通地图保留原功能）**；HUD 游戏化简洁、不挡手势、无左右彩条提示；支持 `onProgress`/`onNearbyChange`/`captureRequest`/`onCapture`，拦截外网请求（`403`），标「示意沙盘 · 非测绘复原」，白名单校验 `verified` 10 点 | [资产契约](03-design/voxel-assets.md)、`IT-09` | 底层 `34142c7` 已支持单向与 `startProgress`/`onProgress`；待补充 `onNearbyChange`/`captureRequest`/`onCapture` 及上层接线与模拟器验 |
| `FUNC-JOURNAL-01` | P1 漫游手记与模板一键导出 | **手记**页图文记录 CRUD（SQLite 持久化 + 拍照/相册选图 + 贴纸，不强制关联路线）+ **手记导出页** 2 套社交模板（报刊特刊/拍立得 `3:4`）+ 复制文案 + `ShijiaMedia.captureAndExportView` 保存相册/系统分享 | `ST-06` | 已编码（待模拟器验） |
| `FUNC-STAMP-01` | P1 电子拍照打卡图鉴（可选纪念） | **图鉴**页仅展示核验 10 点（含 47/45/11，不含 42）各独立图标与原创矢量印章（**取消路线章与筛选条，支持原地展开/收起故事无需打卡**；标「App 原创 · 非官方实体章」）+ 可选拍照/相册打卡（`ShijiaMedia`）+ 隐私提示 + 长图导出；地点多图增删、排序与首图封面；打卡至少保留一张照片，删空撤章，体素另须命中目标 | `ST-07`、`ST-07a` | 待模拟器验 |

### 2.3 扩展功能（指导书 `4.3` 对应处置）

| 编号 | 候选功能 | RN Android 下的处置 | 状态 |
|---|---|---|---|
| `EXT-01` | 收藏或标记 | `user_marks` 收藏/短笔记 + 升级联动 `stamp_records` 打卡图鉴 | 推荐（P1） |
| `EXT-02` | 简单 AR 展示 | 室内答辩不可控，由离线体素胡同 3D 游览替代 | 已裁剪（不纳入） |
| `EXT-03` | 离线模式 | 升级为全局架构：**100% Offline-First 本地 SQLite + 随包资源**（飞行模式完整可用） | 已确认架构原则 |
| `EXT-04` | 多语言切换 | 文案与考据双语校对翻倍 | 已裁剪（不纳入） |
| `EXT-05` | 社交分享 | 单张照片分享归入手记，保留集章海报与系统分享。打卡纪念照已记录，足迹长图与明信片为候选。实景体素对照、九宫格均否决，见 [ADR-007](01-research/adr-007-atlas-photos-sharing.md) | 纪念照待实现 |
| `EXT-06` | 上线期云端同步与合规 | V1.1+ 只读内容/音频 CDN 同步 API、GPS 软定位、签名 AAB 与商店合规上架 | 规划（上线期 P2） |

## 3. 五天安排与交付物（下午 `13:00–16:45`，共 225 分钟/天）

依据 [指导书（9 页下午场版）](00-source/course-guide-5day-pm.md)：Day 5 **14:30–15:30** 正式答辩（10 分钟演示 + 5 分钟问答），`15:30–16:15` 提交最终文档，`16:15–16:45` 答辩后总结与收尾。

| 天数 | 阶段与交付要求 | 依据或规划路径 | 状态 |
|---|---|---|---|
| **Day 1** | 调研摘要、初版 4 类用户画像（已归档）、ADR-003/004、优先级、8 表架构、5 屏低保真线框及 PNG 导出、任务分配 | [调研](01-research/README.md)、[计划](02-plan/project-plan.md)、[设计](03-design/design-spec.md)、[五屏线框 HTML（归档）](03-design/archive/day1-prototype.html)、[线框 PNG（归档）](03-design/archive/day1-prototype-wireframe.png)、[Day 1 日报](04-process/daily-reports/day1.md) | 已收口 |
| **Day 2** | `app/` RN `0.81.6` 工程、8 表 `schema.sql`/`seed.sql`/`DataRepository`、原生 SQLite/媒体/离线体素 WebView 模块、`AppDataProvider`、五页面小游戏风 UI（10 点图鉴+独立图标+纯色矩形实拍占位）、离线 HTML 幻灯片与 ≤10 页可打印文档包、Jest 测试文件；重启前已在模拟器验证 **Release 飞行模式首页（但为旧 UI）**，最新版待测 | `app/`（已编码）、[正式资产清单](03-design/formal-home-assets.md)、[离线幻灯片](06-summary-defense/defense-slides.html)、[正式文档包](06-summary-defense/formal-doc-pack.html) | 实施中（旧版首页已验，最新版待测） |
| **Day 3** | 安卓模拟器跑通 `IT-01~IT-09`（`IT-03` 按仅西向东单向沿街漫游核对并保留 `FUNC-CORE-03` 偏离说明，`IT-08` 录音不做标不适用）、核验 10 个 `verified` 点位（含 47/45/11，不含 42）原地展开故事与 2.5D/3D 切换、修复问题并填集成测试报告 | [集成测试报告模板](04-process/tests/integration-test-day3.md) | 待执行 |
| **Day 4** | 安卓模拟器完成 `ST-01~ST-07` 系统测试（飞行模式、权限拒绝、持久化、导出与分享）、APK 打包记录、用户手册定稿 | APK（不入 Git）、`DOC-03`、[系统测试报告模板](04-process/tests/system-test-day4.md) | 待执行 |
| **Day 5** | 最终源码、≤10 页 A4 正式文档包导出核页、9 页离线答辩幻灯片彩排、项目总结回填与正式答辩（`14:30–15:30`） | 全仓、`docs/06-summary-defense/` | 模板/离线 HTML 已备，待实测回填 |

## 4. 正式文档与页数预算（指导书第 5 节）

| 编号 | 正式文档与内容 | MUST 页数 | SHOULD 预算 | 源文件 |
|---|---|---|---|---|
| `DOC-01` | 项目计划书（定位、画像、选题、五页面、RN 选型） | 1–2 | 2 | [project-plan.md](02-plan/project-plan.md) |
| `DOC-02` | 设计说明书（RN 离线架构、8 表 SQLite、5 页面设计） | 2–4 | 4 | [design-spec.md](03-design/design-spec.md) |
| `DOC-03` | 用户手册（APK 安装、五大功能、隐私礼仪与 FAQ） | 1–2 | 2 | [user-manual.md](05-manual/user-manual.md) |
| `DOC-04` | 项目总结（完成情况、技术难点、协作体会与上线路线） | 1–2 | 2 | [project-summary.md](06-summary-defense/project-summary.md) |
| `DOC-SPEC-01` | 正式文档总页数 | **≤10 页 A4** | **10 页（达标）** | 提交前实测导出分页 |

## 5. 评分标准、总评组成与日常检查

> 说明：以下两套权重分别源自两份原始课程文档，**并列保留、不强行换算**。

### 5.1 总评成绩组成（依据 [《成绩评定标准》](00-source/grading-criteria.md)，百分制）

| 考核部分 | 满分 | 占比 | 对应支撑产物 |
|---|---|---|---|
| **平时成绩** | 25 分 | 25% | 每日站会、每日 `16:45` 前进度报告、高频 Git 提交记录 |
| **验收答辩成绩** | 50 分 | 50% | 可稳定运行的 Android APK（真机/模拟器 Live 演示 + 备份录屏）、8–10 页 PPT、5 分钟问答 |
| **设计报告成绩** | 25 分 | 25% | `DOC-01`~`DOC-04` 正式文档包（≤10 页 A4）与可追溯过程材料 |

### 5.2 指导书第 6 节细项比例与每日检查（依据 [指导书](00-source/course-guide-5day-pm.md)）

| 编号 | 课程评分或过程要求 | 项目措施与证据位置 |
|---|---|---|
| `SCORE-01` | 核心功能完成度 40% | 四项核心必做 + 五页面功能验收记录，见第 2 节 |
| `SCORE-02` | 代码质量与架构 25% | RN UI / Services / `DataRepository` / 8 表 SQLite 分层清晰，保留[审查记录](04-process/reviews/README.md) |
| `SCORE-03` | 团队协作与进度 20% | 每日站会、进度报告与 `git log --stat` |
| `SCORE-04` | 演示与文档 15% | 离线优先 APK + 投屏备份 + ≤10 页文档包 |
| `PROC-01` | MUST 每天 **`16:45` 前**提交进度报告 | `docs/04-process/daily-reports/day{1..5}.md` |
| `PROC-02` | MUST 每天至少 2 次 Git 提交 | 每完成原子步骤即刻 commit，用 `git log --stat` 复核 |
| `PROC-03` | MUST 每天 **`13:00–13:30`** 全员站会（Day 3/4 为 `13:00–13:20`） | `docs/04-process/standups/day{1..5}.md` |
| `DATA-SHEET-01` | MUST 采集名称、类型、位置或坐标、简介、图片 URL | [POI 采集表](01-research/poi-data-sheet.md)、[来源登记表](01-research/source-register.md)、[图片规范](01-research/asset-guidelines.md) |
| `RISK-01` | MUST 具备技术备用、进度调整、协作升级方案 | [风险预案](04-process/risk-and-contingency.md) |

# 课程要求与全流程追溯矩阵

**当前阶段：Day 2 进行中（五页面架构、用户画像与录音播报方案已确认 [ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md)；`app/` Bare RN `0.81.6` 工程、8 表 `schema.sql`、正式首页原型与 RN-Web 预览已初始化；待完成 `seed.sql`、`DataRepository`、录音文件资产及安卓真机/模拟器验收）。**

- 选题：**史家胡同（`H01`）** 已确认（[ADR-001](01-research/adr-001-topic-and-stack.md)）；
- 产品定位与技术栈：**面向部署上线的安卓移动 App · `React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期云端同步 API 预留）** 已确认（[ADR-003](01-research/adr-003-react-native-android.md)，替代 [ADR-002](01-research/adr-002-react-ts-node-sqlite.md)）；
- 页面架构、用户画像与语音方案：**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**五页面；面向**对胡同感兴趣或可能对胡同感兴趣的人**（辅助游览 + 情绪价值 + 社交价值）；语音播报计划改为采用**录音文件**实现（[ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md)）。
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
| `FUNC-CORE-01` | 展示胡同基本信息 | **主页**内轻 HUD「胡同概览」弹窗/折叠卡（区位、726m、起源、交通、24 号馆规则与礼仪） | Day 2 基础，`IT-01` | 未开始 |
| `FUNC-CORE-02` | POI 列表与详情（≥8 个完整 POI；Day 4 ≥10 个） | **图鉴**承载完整 POI 列表与状态，**主页 / 图鉴 / 漫游中**点击院落弹出介绍与详情（15 候选已采集；Day 2–3 补齐 SVG 示意图） | `IT-02`、`ST-03` | 调研中（缺示意图） |
| `FUNC-CORE-03` | 1–2 条完整游览路线，路线点关联 POI | **主页**俯视 2.5D 矢量地图 + **漫游中**页面承接 R01/R02 西→东单向路线（微花园走 `route_stops.tip`） | `IT-03`、`ST-02` | 调研中（逐段待测距） |
| `FUNC-CORE-04` | 按名称搜索 POI | **主页 / 图鉴**轻量搜索入口与面板，参数化 SQLite `LIKE` 查询、空态与清空重置 | `IT-04`、`ST-01` | 未开始 |

### 2.2 基础交互与新增移动端特色模块

| 编号 | 层级与要求 | 对应页面与关键标准 | 规划验证 | 状态 |
|---|---|---|---|---|
| `FUNC-UX-01` | MUST 界面间导航 | **5 个核心页面**（**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**）+ 页内弹层/模态（院落介绍、胡同概览、搜索、拍照确认、灯箱）往返流畅（替代原底部 5-Tab，见 [ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md)） | `IT-06` | 主页预览中（其余 4 页待建） |
| `FUNC-UX-02` | MUST 图片查看 | 缩略图、详情全屏灯箱与 SVG 单次兜底、手记/打卡本地照片预览 | `IT-05a`、`IT-05b` | 未开始 |
| `FUNC-UX-03` | MUST 文字内容展示 | 京味高对比度排版、开放与礼仪/隐私提醒；对外展示隐藏内部待核标签 | `IT-02` | 未开始 |
| `FUNC-UX-04` | MUST 基本错误处理 | 权限拒绝降级、SQLite 异常恢复、3D WebGL 降级、音频缺失降级文字稿、空搜索/空手记态 | `IT-04`、`IT-05b`、`ST-04a/b/c` | 未开始 |
| `FUNC-AUDIO-01` | COULD/额外功能（P1/P2） | 语音播报（**计划改为采用录音文件 `recorded_audio` 实现**，替代原 Android 系统 TTS 主方案；保留 `audio_script` 文字讲解稿作字幕/兜底；非 P0 阻塞，须真机实测编码/路径/音频焦点） | `IT-08`（真机必测）、`ST-04a` | 规划中（音频未录制） |
| `FUNC-VOXEL-01` | P1 体素胡同 3D 游览 | **漫游中**页离线 WebView + Three.js 轻量化廊道（按 8 个 OSM 节点或面中心相对落位，标「示意沙盘 · 非测绘复原」；支持 2.5D 降级） | [资产契约](03-design/voxel-assets.md)、Day 2 Spike、`IT-09` | [全街离线预览](../DELIVERY_REPORT.md)已完成桌面抽测，App 未集成 |
| `FUNC-JOURNAL-01` | P1 漫游手记与模板一键导出 | **手记**页图文记录 CRUD + **手记导出页** 2 套社交模板率先落地（报刊特刊/拍立得 `3:4`）+ 复制文案 + 一键 ViewShot 导出可分享图片 | `ST-06` | 未开始 |
| `FUNC-STAMP-01` | P1 电子拍照打卡图鉴 | **图鉴**页原创矢量印章（标「非官方实体章」）+ 拍照/相册打卡 + 隐私提示 + 动效入库 + 长图导出 | `ST-07` | 未开始 |

### 2.3 扩展功能（指导书 `4.3` 对应处置）

| 编号 | 候选功能 | RN Android 下的处置 | 状态 |
|---|---|---|---|
| `EXT-01` | 收藏或标记 | `user_marks` 收藏/短笔记 + 升级联动 `stamp_records` 打卡图鉴 | 推荐（P1） |
| `EXT-02` | 简单 AR 展示 | 室内答辩不可控，由离线体素胡同 3D 游览替代 | 已裁剪（不纳入） |
| `EXT-03` | 离线模式 | 升级为全局架构：**100% Offline-First 本地 SQLite + 随包资源**（飞行模式完整可用） | 已确认架构原则 |
| `EXT-04` | 多语言切换 | 文案与考据双语校对翻倍 | 已裁剪（不纳入） |
| `EXT-05` | 社交分享 | 升级为**手记导出页**与图鉴高清海报导出 + Android Share Sheet（微信 SDK/二维码留上线期） | 推荐（P1/P2） |
| `EXT-06` | 上线期云端同步与合规 | V1.1+ 只读内容/音频 CDN 同步 API、GPS 软定位、签名 AAB 与商店合规上架 | 规划（上线期 P2） |

## 3. 五天安排与交付物（下午 `13:00–16:45`，共 225 分钟/天）

依据 [指导书（9 页下午场版）](00-source/course-guide-5day-pm.md)：Day 5 **14:30–15:30** 正式答辩（10 分钟演示 + 5 分钟问答），`15:30–16:15` 提交最终文档，`16:15–16:45` 答辩后总结与收尾。

| 天数 | 阶段与交付要求 | 依据或规划路径 | 状态 |
|---|---|---|---|
| **Day 1** | 调研摘要、初版 4 类用户画像（已归档）、ADR-003/004、优先级、8 表架构、5 屏低保真线框及 PNG 导出、任务分配 | [调研](01-research/README.md)、[计划](02-plan/project-plan.md)、[设计](03-design/design-spec.md)、[五屏线框 HTML（归档）](03-design/archive/day1-prototype.html)、[线框 PNG（归档）](03-design/archive/day1-prototype-wireframe.png)、[Day 1 日报](04-process/daily-reports/day1.md) | 已收口 |
| **Day 2** | 配置 Android SDK/镜像、RN 工程骨架、8 表 `schema.sql` 校验、正式首页与 SVG 资产、RN-Web 预览、体素全街离线预览、[ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md) 五页面/画像/录音方案确立；待跑 `Pixel_9a`、`seed.sql` 与 30min 3D/音频 Spike | `app/`（已初始化）、[正式资产清单](03-design/formal-home-assets.md)、[全街体素预览](../DELIVERY_REPORT.md) | 实施中 |
| **Day 3** | 完整 POI 介绍详情（≥8）+ 录音文件播报（视素材与真机实测）、主页/漫游中路线与搜索、轻量化 3D（或 2.5D 降级）、图鉴页骨架、集成测试报告 | [集成测试模板](04-process/tests/integration-test-day3.md) | 未开始 |
| **Day 4** | POI ≥10、图鉴拍照打卡+导出、手记工具+手记导出页（2 套潮流模板一键导出分享）、APK 打包验证、用户手册、系统测试报告 | APK（不入 Git）、`DOC-03`、[系统测试模板](04-process/tests/system-test-day4.md) | 未开始 |
| **Day 5** | 完整源码、≤10 页 A4 正式文档包、8–10 页答辩 PPT、项目总结报告 | 全仓、`docs/06-summary-defense/` | 未开始 |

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

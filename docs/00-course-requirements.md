# 课程要求与全流程追溯矩阵

**当前阶段 · Day 5 准备（2026-12-24）**　已完成 **13 处对外展示 / 18 条候选**扩点（按体素模型位置西→东：`59→55→53→51→47→45→24→33→22→20→27→11→13`，不含 42 号；[采集表](01-research/poi-data-sheet.md)已同步）、13 处故事扩充（263–320 字/处）、图鉴网格去图与全屏视图升级、「参观贴士」弹窗、去除地图占位门牌与单点「示意」角标/虚线、全局 `#FCFBF7` / `#FFFFFF` 通透白底优化、**首页初始相机避让摇杆（不动摇杆）**、**53 号 `audioScript` 尾句清理**、**嵌入式离线体素包 `assets/web3d/index.html` 恢复（`1,397,405` B，保留最新东段街景与 13 处白名单）**、**29 个离线 AI 水彩 WebP（`2,211.8 KB`，含 10 处建筑徽章与空相册取景框、10 处故事主图 + 1 张待补充底图、5 款贴纸、启动/朱文方印，及 1 个已取消引用的 `gate_autumn.webp` 残留）**、**院门与橘猫 Android 自适应桌面图标（`H01-M012`）**、**[ADR-010](01-research/adr-010-offline-ai-narration.md) 离线随包 AI 语音讲解（13 个 M4A / `3.03 MB` / `505.8s`，`ShijiaAudioModule` 第 5 个 Kotlin 模块）**以及 **答辩材料编排（[工程图集](06-summary-defense/engineering.md)、[静态资产管理](06-summary-defense/static-assets.md)、[分工与 AI](06-summary-defense/team-and-ai.md)、[10 页 PPT 逐页内容稿](06-summary-defense/ppt-content.md)）**。`2026-12-24 15:41` 本地已生成最新 **`arm64-v8a` Release APK（`24,648,163` B，SHA-256 `81BD25335CDB7983F80F37F9F2F3D49B4A6023F781C53C12976FEDE2F783BE41`，二进制不入 Git，尚未记录实机或模拟器运行验收）**；此前 `298f683`（`19,776,788` B）已通过 `npx tsc --noEmit`、全量 Jest **`15/15` 套件 / `112/112` 用例** 与 `Xiaomi 23117RK66C` 截图验收。**课程正式 `x86_64` 安卓模拟器全量回归验收（含语音播放、新主图与图标）、`formal-doc-pack.html` 导出核页、最终 PPT 制作、备份演示录屏与 Day 5 现场答辩仍待完成。** 历史基线：[四项核心集成自测](04-process/tests/integration-test-day3.md)已在旧 10 点 4 GB `Pixel_9a` 飞行模式通过（截图已归档至 `04-process/tests/archive/`）；详见[系统测试记录](04-process/tests/system-test-day4.md)、[会话 017](04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md)、[018](04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)、[019](04-process/session-logs/019-day5-ai-assets-and-device-qa.md) 与 [020](04-process/session-logs/020-day5-heroes-icon-audio-and-doc-audit.md)。

- 选题：**史家胡同（`H01`）** 已确认（[ADR-001](01-research/adr-001-topic-and-stack.md)）；
- 产品定位与技术栈：**面向部署上线的安卓移动 App · `React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期云端同步 API 预留，本期不扩张）** 已确认（[ADR-003](01-research/adr-003-react-native-android.md)，替代 [ADR-002](01-research/adr-002-react-ts-node-sqlite.md)）；
- 页面架构、用户画像与当前裁剪：**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**五页面（全局小游戏风 + `#FCFBF7` / `#FFFFFF` 通透白底）；面向**对胡同感兴趣或可能对胡同感兴趣的人**（辅助游览 + 情绪价值 + 社交价值）；**概览提供一条推荐走法，不设路线章与筛选，按 [ADR-009](01-research/adr-009-bidirectional-free-roam.md) 重新开放西↔东沿街自由前后移动（东段资料不全待后续，两端停住不越界、不循环；部分替代 [ADR-006](01-research/adr-006-free-roam-cancel-routes-filters.md) 原单向限制）**（保留课程原始 `FUNC-CORE-03` 要求与风险，**不得将自由沿街漫游记为已验收推荐路线**）；**离线随包 AI 语音讲解已按 [ADR-010](01-research/adr-010-offline-ai-narration.md) 落地**（13 处核验点位 `Edge TTS · zh-CN-XiaoxiaoNeural` 合成 M4A，`ShijiaAudioModule` 原生播放，保留文字讲解稿与 AI 署名，绝不调用系统 TTS）；图鉴仅展示核验 **13 点**（`59→55→53→51→47→45→24→33→22→20→27→11→13`，含 47/45/33/27/11/13，不含 42；**暂以体素模型地图位置为准，无 OSM 实测坐标保持 `range_pending`、`lat/lng = NULL`**），网格去图、点进全屏详情阅读「介绍 + 故事」（263–320 字/处）无需打卡；课程正式验收基线为安卓模拟器（另曾按用户指令在 `Xiaomi 23117RK66C` 实机装机试用 `c6467dd`、`eb70299` 与 `298f683`，见 [ADR-005](01-research/adr-005-five-pages-persona-recorded-audio.md)）。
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
| `REQ-CORE-01` | MUST 五天完成从调研到演示全过程（每日下午 `13:00–16:45`，共 18.75 小时） | 第 3 节、每日进度报告 | 实施中（Day 4） |
| `REQ-CORE-02` | MUST 优先完成核心功能，简化扩展 | [优先级表](02-plan/requirements-and-priority.md)（两阶段交付：MVP vs 上线期） | 已确认原则 |
| `REQ-CORE-03` | MUST 每日迭代，响应变化 | 站会、进度报告与 `git log` | 实施中 |
| `REQ-CORE-04` | MUST 精简文档，突出重点 | 第 4 节页数预算 | 实施中 |
| `REQ-TECH-01` | COULD 指导书推荐组合 1/2/3，数据存储优先 SQLite（`7.3` 完整方案） | [技术对比](01-research/tech-comparison.md)、[ADR-003](01-research/adr-003-react-native-android.md) | **已确认（RN + TS Android + 本地 SQLite）** |

## 2. 功能范围（课程 `4.1`–`4.3` + 五页面架构映射）

### 2.1 课程核心必做功能（4 项均需完成，对应指导书过程评分 40%）

| 编号 | MUST 课程要求 | 五页面对应位置与目标 | 规划验证 | 状态 |
|---|---|---|---|---|
| `FUNC-CORE-01` | 展示胡同基本信息 | **主页**内「胡同概览」**全屏页**（区位、726m、起源、交通、24 号馆规则与礼仪） | Day 2 基础，`IT-01` | 旧版通过 IT-01；全屏新版待新 APK 模拟器回归 |
| `FUNC-CORE-02` | POI 列表与详情（≥8 个完整 POI；Day 4 ≥10 个） | **图鉴**承载 `verified` **13 点**（`P001/002/003/004/006/007/011/016/012/013/017/014/018`，按体素模型位置西→东：`59→55→53→51→47→45→24→33→22→20→27→11→13`，**含 47/45/33/27/11/13 号，不含 42 号**；18 条候选留库，33/27/13 等 10 处无 OSM 坐标保持 `range_pending`、`lat/lng = NULL`；史实红线与孤证隔离不变；故事扩充至 **263–320 字/处**）及每点独立设计矢量图标；地图已去掉非展示占位门牌（`50/41/42/32`）与单点「示意」角标/虚线；**图鉴网格去缩略图，点进全屏详情同时展示「介绍 + 故事」无需打卡**，「参观贴士」弹窗收起提示与礼仪；地点相册为空时详情页显示纯色矩形 | `IT-02`、`ST-03` | 旧 10 点通过 IT-02；13 点与全屏新版 Web 已验，待新 APK 模拟器回归（实拍仍用占位） |
| `FUNC-CORE-03` | **1–2 条完整游览路线，路线点关联 POI** | [ADR-008](01-research/adr-008-overview-walk.md) · 主页 → 概览（全屏） → 推荐走法。R03 西向东六站，逐站打开介绍，未实测距离和耗时留空 | `IT-03` | 旧版通过 IT-03，六站均能返回；新版全屏概览待模拟器回归 |
| `FUNC-CORE-04` | 按名称搜索 POI | **主页 / 图鉴**轻量搜索入口与**全屏搜索页**，参数化 SQLite `LIKE` 查询（转义通配符），仅检索 `verified` **13 点**（不含分类/状态/路线筛选条，已移除结果「相对示意」标签）、支持空态与清空 | `IT-04`、`ST-01` | 旧 10 点通过 IT-04；13 点与全屏新版待新 APK 模拟器回归 |

### 2.2 基础交互与新增移动端特色模块

| 编号 | 层级与要求 | 对应页面与关键标准 | 规划验证 | 状态 |
|---|---|---|---|---|
| `FUNC-UX-01` | MUST 界面间导航 | **5 个核心页面**（**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**）+ **全屏视图**（图鉴详情、概览、搜索、故事、手记编辑）+ 简洁弹窗（参观贴士、隐私、删除确认）及 Android 返回键处理 | `IT-06` | 已编码（Web 预览已验，待新 APK 模拟器验） |
| `FUNC-UX-02` | MUST 图片查看 | 图鉴网格不显示缩略图，点进全屏详情后查看；主图与看图器统一 **`contain` 无裁切**，支持**双指捏合缩放（1×–4×）、单指拖拽平移、双击切换 1×/2× 与独立缩放工具条**；空相册为纯色矩形占位，**13 点**独立矢量图标；手记/打卡支持本地照片预览（拍照/相册沙盒副本） | `IT-05a`、`IT-05b` | 已编码（Web 预览已验，待新 APK 模拟器验；实拍待补） |
| `FUNC-UX-03` | MUST 文字内容展示 | 全局轻治愈小游戏风 + **`#FCFBF7` / `#FFFFFF` 通透白底层次**（`PaperTextureOverlay` 不透明度 `0.08`）、高对比度排版、参观贴士弹窗收起提示与礼仪；移除单点「示意」角标/虚线与占位门牌；13 处故事扩充至 **263–320 字/处**，严守史实红线与孤证隔离 | `IT-02` | 已编码（Web `390×844` `2x` 对比截图已复核，待新 APK 模拟器验） |
| `FUNC-UX-04` | MUST 基本错误处理 | `AppDataProvider` 初始化失败重试、权限拒绝降级、SQLite 异常恢复、3D WebView 异常/8s 超时自动降级 2.5D、空搜索/空手记态、`VoxelErrorBoundary` | `IT-04`、`IT-05b`、`ST-04a/b/c` | `IT-04`、`IT-07`、`ST-04c`（单测）与 `ST-04b`（Android 17 相机拒绝）已通过；3D 降级与旧版权限待验 |
| `FUNC-AUDIO-01` | COULD/额外功能（P1/P2） | **离线随包 AI 语音讲解（[ADR-010](01-research/adr-010-offline-ai-narration.md)）**：13 处核验点位由 `Edge TTS · zh-CN-XiaoxiaoNeural`（语速 `-6%`）预合成单声道 AAC/M4A（`app/android/app/src/main/assets/audio/h01-pXXX.m4a`，总计 **505.8s / `3,176,829` B ≈ `3.03 MB`**，`noCompress 'm4a'`），由第 5 个原生 Kotlin 模块 `ShijiaAudioModule`（`MediaPlayer` + `AudioFocusRequest`）零解压离线播放；`App.tsx` 同步驱动漫游附近卡片与体素内详情弹层「播放讲解 ↔ 停止讲解」，退出自动停止，失败降级提示查看文字讲解稿；`seed.sql` 标注 `audio_credit = 'AI 语音合成（Edge TTS · zh-CN-XiaoxiaoNeural）'`，绝不调用系统 TTS | `IT-08`（离线播放/停止/音频焦点与异常兜底） | **已编码打包（待安卓实机/模拟器实测）** |
| `FUNC-VOXEL-01` | P1 体素胡同 3D 游览 | **漫游中**页：点击「进入漫游」从首页角色当前世界纵向位置按实际活动范围换算 `startProgress`（`0` 西口、`1` 东口）**直接进入**离线 `ShijiaVoxelWebView`（`assets/web3d/index.html`）西↔东自由前后漫游（**两边同步东西位置，来回切换保存，不吸附建筑、不固定西口、不经过 2.5D 选站页；支持横屏体验切换，默认弹窗提示「横屏体验更佳」且可勾选不再弹出，退出恢复竖屏**）；**已移除右上角手动 `2.5D` 切换按钮，仅加载/渲染失败或 8s 超时时自动降级 `VoxelFallback2D` 等距 SVG（已扩至 13 点）**；**右上角罗盘实时指示镜头方向，摇杆位置/大小与首页同步并在横屏放大内移，右侧「加速 / 向东前行 →」放大内移且加速按钮使用 `pointerdown` 多指隔离切换；体素内必须可直达手记、图鉴、打卡（返回保留位置，同一份 SQLite 进度；横屏时「图鉴/手记」移至与返回键同行、「拍照」居中于左栏）；仅面向附近有模型建筑时显示介绍与「播放讲解 ↔ 停止讲解」（ADR-010 离线 AI 语音 M4A，绝不调用系统 TTS）；体素中点拍照预览真实成片、可写入手记、仅命中目标方可确认打卡，且体素内图鉴/详情等所有打卡入口不可绕过拍照验证（普通地图保留原功能）**；HUD 游戏化简洁、不挡手势、无左右彩条提示；支持 `onProgress`/`heading`/`onNearbyChange`/`captureRequest`/`onCapture`，拦截外网请求（`403`），标「示意沙盘 · 非测绘复原」，白名单已扩至 `verified` **13 点**（含 `33/27/13`）；45 号垂花门临街版仅体素内备注艺术加工 | [资产契约](03-design/voxel-assets.md)、`IT-09` | 已恢复嵌入式离线包（`1,397,405` B，无头 Chrome WebGL 与 `VoxelView.test.tsx` 通过）并打入最新 `arm64-v8a` Release APK（`24,648,163` B）；**`x86_64` 模拟器全量验收待完成** |
| `FUNC-JOURNAL-01` | P1 漫游手记与模板一键导出 | **手记**页极简图文记录 CRUD（SQLite 持久化 + 拍照/相册选图；**新建/编辑已升级为全屏页**，保留删除确认弹窗；标题与正文均为非必填，保留「记录日期」勾选框与自由 `#` 标签栏，无猜词匹配；贴纸本期暂隐延后至导出预览自由贴，不强制关联路线；已提亮为通透白底）+ **手记导出页** 2 套社交模板（报刊特刊/拍立得 `3:4`）+ 复制文案 + `ShijiaMedia.captureAndExportView` 保存相册/系统分享 | `ST-06` | 已编码（Web 预览已验；**待新 APK 复测**） |
| `FUNC-STAMP-01` | P1 电子拍照打卡图鉴（可选纪念） | **图鉴**页仅展示核验 **13 点**（含 47/45/33/27/11/13，不含 42）各独立图标与原创矢量印章（**取消路线章与筛选条，网格去缩略图，点进全屏详情阅读介绍与故事无需打卡，支持 `contain` 无裁切捏合缩放与参观贴士弹窗**；标「App 原创 · 非官方实体章」）+ 可选拍照/相册打卡（`ShijiaMedia`）+ 隐私提示 + 长图导出；地点多图增删、排序与首图封面；打卡至少保留一张照片，删空撤章，体素另须命中目标 | `ST-07`、`ST-07a` | 旧 10 点普通相册、迁移单测及 `91b950b`→`1a8e6f6` 覆盖升级已通过；**13 点新版、长图与体素待新 APK 验收** |

### 2.3 扩展功能（指导书 `4.3` 对应处置）

| 编号 | 候选功能 | RN Android 下的处置 | 状态 |
|---|---|---|---|
| `EXT-01` | 收藏或标记 | `user_marks` 收藏/短笔记 + 升级联动 `stamp_records` 打卡图鉴 | 推荐（P1） |
| `EXT-02` | 简单 AR 展示 | 室内答辩不可控，由离线体素胡同 3D 游览替代 | 已裁剪（不纳入） |
| `EXT-03` | 离线模式 | 升级为全局架构：**100% Offline-First 本地 SQLite + 随包资源**（飞行模式完整可用） | 已确认架构原则 |
| `EXT-04` | 多语言切换 | 文案与考据双语校对翻倍 | 已裁剪（不纳入） |
| `EXT-05` | 社交分享 | 单张照片分享归入手记，保留集章海报与系统分享。打卡纪念照已接入图鉴大图，足迹长图与明信片为候选。实景体素对照、九宫格均否决，见 [ADR-007](01-research/adr-007-atlas-photos-sharing.md) | 安卓模拟器已保存纪念照并调起分享面板 |
| `EXT-06` | 上线期云端同步与合规 | V1.1+ 只读内容/音频 CDN 同步 API、GPS 软定位、签名 AAB 与商店合规上架 | 规划（上线期 P2） |

## 3. 五天安排与交付物（下午 `13:00–16:45`，共 225 分钟/天）

依据 [指导书（9 页下午场版）](00-source/course-guide-5day-pm.md)：Day 5 **14:30–15:30** 正式答辩（10 分钟演示 + 5 分钟问答），`15:30–16:15` 提交最终文档，`16:15–16:45` 答辩后总结与收尾。

| 天数 | 阶段与交付要求 | 依据或规划路径 | 状态 |
|---|---|---|---|
| **Day 1** | 调研摘要、初版 4 类用户画像（已归档）、ADR-003/004、优先级、8 表架构、5 屏低保真线框及 PNG 导出、任务分配 | [调研](01-research/README.md)、[计划](02-plan/project-plan.md)、[设计](03-design/design-spec.md)、[五屏线框 HTML（归档）](03-design/archive/day1-prototype.html)、[线框 PNG（归档）](03-design/archive/day1-prototype-wireframe.png)、[Day 1 日报](04-process/daily-reports/day1.md) | 已收口 |
| **Day 2** | `app/` RN `0.81.6` 工程、8 表 `schema.sql`/`seed.sql`/`DataRepository`、原生 SQLite/媒体/离线体素 WebView 模块、`AppDataProvider`、五页面小游戏风 UI（10 点图鉴+独立图标+纯色矩形实拍占位）、离线 HTML 幻灯片与 ≤10 页可打印文档包、Jest 测试文件；重启前已在模拟器验证 **Release 飞行模式首页（但为旧 UI）**，最新版待测 | `app/`（已编码）、[正式资产清单](03-design/formal-home-assets.md)、[旧版离线幻灯片](06-summary-defense/archive/3feb58b/defense-slides.html)、[正式文档包](06-summary-defense/formal-doc-pack.html) | 实施中（旧版首页已验，最新版待测） |
| **Day 3** | 安卓模拟器跑通 `IT-01~IT-09`（`IT-03` 逐站核对 R03 的六个详情并返回，`IT-08` 录音不做标不适用）、核验 10 个 `verified` 点位（含 47/45/11，不含 42）原地展开故事与 2.5D/3D 切换、修复问题并填集成测试报告 | [集成测试报告](04-process/tests/integration-test-day3.md) | `IT-01~04` 及 `IT-07`（数据层）已通过，体素暂停 |
| **Day 4** | 扩点至 **13 展示 / 18 候选**（暂以体素模型位置为准）、故事扩充、全屏视图升级、无裁切缩放、通透白底提亮、首页相机避让摇杆、53 号讲稿清理、恢复嵌入式体素包并重打 `arm64-v8a` Release APK、安卓模拟器完成 `ST-01~ST-07` 系统测试、用户手册口径同步 | APK（不入 Git）、`DOC-03`、[系统测试报告](04-process/tests/system-test-day4.md)、[会话 017](04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md)、[会话 018](04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md) | 实施中（13 点/全屏/白底/体素包/`arm64-v8a` APK 与全量 Jest `15/15` 已验；**`x86_64` 模拟器全量回归待完成**） |
| **Day 5** | 最终源码、`formal-doc-pack.html` 实测导出 **≤10 页 A4** 核页、按[新版提纲](06-summary-defense/defense-outline-and-script.md)与[10 页 PPT 内容稿](06-summary-defense/ppt-content.md)制作幻灯片并彩排、项目总结回填与正式答辩（`14:30–15:30`）；另已完成 29 个离线 WebP、自适应桌面图标与 [ADR-010](01-research/adr-010-offline-ai-narration.md) 离线 AI 语音接入 | 全仓、`docs/06-summary-defense/` | **准备中**（提纲、工程图集、静态资产说明、10 页 PPT 文案稿及本地 `24,648,163` B APK 已就绪；新包运行验收、最终 PPT、实测导出核页、备份录屏与现场答辩待完成） |

## 4. 正式文档与页数预算（指导书第 5 节）

| 编号 | 正式文档与内容 | MUST 页数 | SHOULD 预算 | 源文件 |
|---|---|---|---|---|
| `DOC-01` | 项目计划书（定位、画像、选题、五页面、RN 选型） | 1–2 | 2 | [project-plan.md](02-plan/project-plan.md) |
| `DOC-02` | 设计说明书（RN 离线架构、8 表 SQLite、5 页面设计） | 2–4 | 4 | [design-spec.md](03-design/design-spec.md) |
| `DOC-03` | 用户手册（APK 安装、五大功能、隐私礼仪与 FAQ） | 1–2 | 2 | [user-manual.md](05-manual/user-manual.md) |
| `DOC-04` | 项目总结（完成情况、技术难点、协作体会与上线路线） | 1–2 | 2 | [project-summary.md](06-summary-defense/project-summary.md) |
| `DOC-SPEC-01` | 正式文档总页数 | **≤10 页 A4** | **10 页（预算）** | **待实测导出核页**（`formal-doc-pack.html`） |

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

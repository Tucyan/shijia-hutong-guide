# 北京胡同旅游导览课程设计 · AGENTS 索引与协作规范

> [ADR-007 · 地点相册与分享分工](docs/01-research/adr-007-atlas-photos-sharing.md) 更新图鉴规则。每地点可存多张照片，按序首图作封面，空相册显示纯色占位。普通图鉴首图打卡，体素打卡必须命中建筑。删除最后一张照片撤章。

> 从这里确认阶段和任务边界，按下表读取相关规范。完整文件索引见[文档导航](docs/README.md)。

## 整体目标（摘要）

- 五天集中实训（每日下午 **`13:00–16:45`**，共 18.75 小时；Day 5 **`14:30–15:30`** 正式答辩），完成一套北京具体胡同数字化文化导览系统，解决“信息分散、导览体验单一、文化挖掘不足”痛点。
- **产品整体定位（[ADR-003](docs/01-research/adr-003-react-native-android.md) + [ADR-005](docs/01-research/adr-005-five-pages-persona-recorded-audio.md) + [ADR-006](docs/01-research/adr-006-free-roam-cancel-routes-filters.md) + [ADR-009](docs/01-research/adr-009-bidirectional-free-roam.md)）**：面向**最终部署上线、主要服务于安卓移动设备**的沉浸式胡同数字文化漫游 App（《史家胡同 · 漫游志》），全局采用轻治愈**小游戏风**视觉与交互。**目标用户画像**：对胡同感兴趣或可能对胡同感兴趣的人；**核心目的**：辅助游览并提供情绪价值与社交价值。规划 **5 个页面**（**主页 / 图鉴 / 手记 / 漫游中 / 手记导出页**）；[ADR-008](docs/01-research/adr-008-overview-walk.md) 确认概览提供一条西向东六站推荐，不设路线章和路线筛选；[ADR-009](docs/01-research/adr-009-bidirectional-free-roam.md) 确认**重新开放西↔东沿街自由前后移动（东段资料不全待后续，到达两端停住不越界、不循环）**，部分替代 ADR-006 的单向限制；**点「进入漫游」从首页角色当前世界纵向位置直接进入体素 3D 世界游览（两边同步东西位置，支持前后自由移动，来回切换保存，不吸附建筑、不固定西口、不经过 2.5D 选站页；已移除右上角手动 `2.5D` 切换按钮，仅加载失败自动降级 2.5D，降级视图支持前后切站；支持横屏体验切换且进入默认弹窗提示「横屏体验更佳」并可勾选不再弹出，非漫游页锁竖屏）**；**体素内必须可直达打开手记、图鉴、打卡（返回保留位置，同一份 SQLite 进度；横屏时「图鉴/手记」移至与返回键同行、「拍照」居中于左栏），右上角罗盘实时指示镜头方向，摇杆与首页对齐并在横屏放大内移，右侧「加速 / 向东前行 →」放大内移且加速按钮采用 `pointerdown` 多指隔离响应，仅面向有模型建筑时显示介绍与「播放讲解」（只预留按钮，点击提示「录音待提供」，绝不播放音频或 TTS）；体素中点拍照预览真实成片、可写入手记、仅命中目标方可确认打卡，且体素内图鉴/详情等所有打卡入口不可绕过拍照验证（普通地图保留原功能）；HUD 游戏化简洁、不可挡手势、无左右彩条提示**；**手记采用极简自由流（2026-12-23 更新）**：标题与正文均为非必填，保留「记录日期」勾选框（默认勾选、取消即隐藏日期），标签合并为统一自由 `#` 标签栏（少量推荐 + `#` 确认/拆分，无猜词匹配），贴纸功能本期暂隐延后至导出预览自由粘贴；**首页/故事交互**：进图鉴或手记返回保留首页地图位置与视角，首页已打卡卡与故事弹层均提供「查看图鉴」直达对应地点，故事弹层支持原生水平分页左右滑动翻页，首页罗盘独立悬浮于左上「图鉴/手记」下方不延长底板，首页右侧定位/缩放按钮组与摇杆同一水平中线；图鉴、搜索与交互仅展示已核验的 **13 处点位**（`P001/002/003/004/006/007/011/016/012/013/017/014/018`，**含 47、45、33、27、11、13 号，不含 42 号**，每点各独立设计矢量图标，保留 18 条 `HUTONG_SPOTS` 供地图参照；**因本项目暂不涉及实际地图，点位相对位置与西→东街序统一以体素模型地图位置为准，无 OSM 坐标者仍保持 `range_pending` 且不伪造经纬度**），**图鉴支持原地展开/收起故事，无需打卡**；实拍图位采用纯色矩形占位，**本期不做录音播放**（保留文字讲解稿，全局无音频播放与 TTS），课程正式测试与演示**仅使用安卓模拟器**基线（另按用户指令在 `Xiaomi 23117RK66C` 实机装机试用）。
- 课程核心底线（原始要求保留，见 [ADR-006](docs/01-research/adr-006-free-roam-cancel-routes-filters.md)、[ADR-008](docs/01-research/adr-008-overview-walk.md) 及 [ADR-009](docs/01-research/adr-009-bidirectional-free-roam.md)）：胡同概览、POI 列表与详情（Day 3 ≥8、Day 4 ≥10，当前已核验 13 点 / 18 候选）、1–2 条推荐路线（**概览六站推荐已在模拟器逐站验证，自由漫游独立验收**）、基础搜索；正式文档合计 **≤10 页 A4**。总评（百分制）：平时 25 + 验收答辩 50 + 设计报告 25（详见 [课程要求矩阵](docs/00-course-requirements.md) 与 [成绩评定标准](docs/00-source/grading-criteria.md)）。
- **当前阶段（2026-12-23 · Day 4）**：**小组（机器人学院 软件2401B，3 人：冯子轩[组长]/王瑔涛/王子熙）、选题、技术栈、五页面、13 处展示点位与直接入体素自由前后漫游及体素内直达/拍照校验口径已确认** —— **史家胡同（`H01`）**（[ADR-001](docs/01-research/adr-001-topic-and-stack.md)）+ **`React Native + TypeScript`（Android 优先，Offline-First 本地 SQLite + 上线期云端同步 API 预留，本期不扩张）**（[ADR-003](docs/01-research/adr-003-react-native-android.md)，替代 [ADR-002](docs/01-research/adr-002-react-ts-node-sqlite.md)）+ **五页面 / 用户画像**（[ADR-005](docs/01-research/adr-005-five-pages-persona-recorded-audio.md)，含不做录音、仅模拟器）+ **概览六站推荐/无路线章与筛选、西↔东沿街自由前后移动（两边同步东西位置、来回保存不吸附建筑、直入体素、体素内直达手记/图鉴/打卡且拍照校验不可绕过、附近建筑预留「播放讲解」提示录音待提供、HUD 无左右彩条且不挡手势）、图鉴原地展开故事无需打卡、全局小游戏风**（[ADR-006](docs/01-research/adr-006-free-roam-cancel-routes-filters.md) + [ADR-009](docs/01-research/adr-009-bidirectional-free-roam.md)）。**已提交基线**：`ba83bc2`（8 表 `schema.sql` / `seed.sql` / `DataRepository` + `DataLayer.test.ts`）、`a0088da`（原生 Kotlin 模块）、`34142c7`（体素 3D + `startProgress`/`onProgress`）、`7dfaad4`（PR #1：`BUG-006` 迁移修复与 `ADR-009`）、`039f1d0`–`c6467dd`（横屏体验、故事原生横滑、多指 `pointerdown` 加速、首页中线对齐）、`37a92de`–`8173642`（13 展示 / 18 候选扩点、体素位置基准、故事扩充、全屏视图升级、无裁切缩放、去占位/单点「示意」、通透白底提亮及 Day 5 文档同步）；本轮已恢复嵌入式 `assets/web3d/index.html`（`1,397,405` B，13 点白名单 + 最新东段街景）、上移首页初始相机避让摇杆（不动摇杆）、清理 53 号讲稿尾句、同步 `poi-data-sheet.md` 并重打 `arm64-v8a` Release APK（`18,796,022` B，SHA-256 `DB4FEFABB3C8735285F0F5C0A7EC4CABDBBEE36CB21A5595A76122A72AA056CB`）。**已知验证与待办**：`npx tsc --noEmit` 退出 `0`、全量 Jest **`15/15` 套件 / `112/112` 用例通过**；4 GB Pixel_9a 飞行模式下四项核心自测通过（[集成测试报告](docs/04-process/tests/integration-test-day3.md)），相册/分享/旧库升级（`91b950b`→`1a8e6f6`）见[系统测试](docs/04-process/tests/system-test-day4.md)；详见[会话 017](docs/04-process/session-logs/017-day4-poi-expand-fullscreen-and-bright-ui.md) 与 [018](docs/04-process/session-logs/018-day4-web3d-restore-camera-fix-and-apk.md)。课程正式 **`x86_64` 安卓模拟器全量回归验收**与备份录屏待 Day 5 前补齐；`BUG-005`（短笔记无 UI）与 `BUG-007` 留存跟踪。实测距离、授权实拍和云端能力未开展。

## 按任务读取上下文

开始前检查工作区和[需求矩阵](docs/00-course-requirements.md)中的对应编号。按任务读取下列材料，跨模块变更查[权威来源与同步范围](docs/04-process/collaboration.md)。

| 任务 | 规则与工作入口 |
|---|---|
| 史实核验与纠错 | [核验规范](docs/01-research/research-guidelines.md) → [来源登记](docs/01-research/source-register.md) → [POI 表](docs/01-research/poi-data-sheet.md) → [H01 档案](docs/01-research/candidates/H01-shijia.md) |
| 新候选与图片 | [调研流程](docs/01-research/README.md) · [候选模板](docs/01-research/candidate-template.md) · [图片规范](docs/01-research/asset-guidelines.md) |
| 统计、入库或路线 | [POI 验收口径](docs/01-research/data-quality.md) · [坐标与步行路线](docs/01-research/geospatial-guidelines.md) |
| 决策、排期与开发 | [ADR-003](docs/01-research/adr-003-react-native-android.md) · [ADR-005（五页/画像/录音）](docs/01-research/adr-005-five-pages-persona-recorded-audio.md) · [ADR-006（取消路线筛选/原单向基线）](docs/01-research/adr-006-free-roam-cancel-routes-filters.md) · [ADR-009（重开自由前后移动）](docs/01-research/adr-009-bidirectional-free-roam.md) · [技术对比](docs/01-research/tech-comparison.md) · [三人分工](docs/02-plan/task-allocation.md) · [优先级](docs/02-plan/requirements-and-priority.md) · [设计契约](docs/03-design/design-spec.md) · [工程约定](docs/03-design/engineering-guidelines.md) |
| 体素建模、复用与离线打包 | [ADR-004（推荐）](docs/01-research/adr-004-voxel-assets.md) · [资产契约](docs/03-design/voxel-assets.md) · [单文件实验](experiments/voxel-hutong/index.html)（不作安卓验收） |
| 并行协作、测试与交付 | [交接与追溯](docs/04-process/collaboration.md) · [阶段检查](docs/04-process/quality-gates.md) · [作业与报告写作规范](docs/04-process/submission-writing-guidelines.md) · [风险预案](docs/04-process/risk-and-contingency.md) · [会话记录](docs/04-process/session-logs/README.md) |

## 全局约束

- **决策**：选项标为「候选」「推荐」或「已确认」。重大变更新增 ADR，保留历史和替代关系。阶段变化同步本文件、文档导航和矩阵。
- **真实性**：严禁虚构 POI、历史、门牌、坐标、授权、走访、团队活动、官方印章、真实二维码或测试结果。未知或冲突显式标注，禁止将争议当作确定事实传播到标题、搜索、语音或路线。候选数不能代替完整验收数。体素 3D 须标「示意沙盘 · 非测绘复原」，电子印章须标「App 原创 · 非官方实体章」。
- **范围**：先保障四项课程核心功能与离线可用 APK，进度紧张按 `P2 → P1` 顺序裁剪。MVP 保持 Offline-First、无外部 CDN 或地图 API Key 依赖；云端同步与微信 SDK 等留待 V1.x 上线期。以纯文本 `schema.sql` 和 `seed.sql` 复建 SQLite（8 张物理表，非破坏式 upsert），禁止提交运行 `.db`、APK/AAB、keystore 与用户拍照样本。
- **追溯**：所有变更关联矩阵编号，同步受影响的调研、风险、设计及测试。已有文件用相对链接，规划路径用代码格式。按阶段检查清单核对交付物，模板和草图不得作为实测结果。
- **协作与提交**：并行时每个候选独立成文，共享文件指定汇总人。保留其他工作，只提交本次改动。每完成一个有意义的原子步骤立即按 `类型(范围): 摘要` 提交。每日不少于 2 次有效提交（`PROC-02`），禁止人为拆分凑数或伪造历史。
- **命令与下载**：耗时命令、长下载或权限不足的命令最多尝试 3 次。仅在超时原因明确且能解决时继续，否则交由用户执行，除非用户另有指示。下载（含 npm、Gradle）优先可信国内镜像。
- **GitHub**：推送前用 `gh auth status` 确认当前 GitHub CLI 账号为 `Tucyan`，使用该账号推送。

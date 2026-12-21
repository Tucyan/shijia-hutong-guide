# 会话 001 · Day 1 调研定题、文档基线与交叉核验整改

- **日期与时段**：`2026-12-21 13:20–14:41`（东八区，Day 1 下午 `13:00–16:45` 实训场次）
- **所属阶段**：Day 1（需求分析与设计日 · 收尾基线，**尚未创建产品工程代码**）
- **仓库分支与基线**：`main`（根提交 `a8d40d0` → 会话结束前代码/文档基线 `203bee9`，本记录随新增提交落库）
- **关联需求**：`REQ-BG-01`、`REQ-DATA-01`、`REQ-TEAM-01`、`REQ-TECH-01`、`REQ-CORE-01`~`04`、`DAY1`、`PROC-01`~`03`、`DATA-SHEET-01`、`DOC-01`~`04`、`DOC-SPEC-01`、`RISK-01`

---

## 一、本次会话目标

1. 在空白目录初始化 Git 仓库、`AGENTS.md`（精简索引与规范）及可追溯全过程文档体系。
2. 并行调用多智能体调研指导书列出的 7 条候选胡同与技术栈，推荐并协助用户确认最终选题与技术栈。
3. 转录用户补充的 9 页下午场版《指导书》与 1 页《成绩评定标准》，核对并同步全仓排期与评分口径。
4. 记录确认后的 3 人小组信息，开展史家胡同二轮冲突核验，并消化吸收外部只读 Review 与交叉核验报告。

## 二、已完成工作与核心产出

### 1. 仓库初始化与两波并行调研（14 路调研 + API 直查）
- 完成 `git init -b main`、`.gitignore` 与 [课程要求追溯矩阵](../../00-course-requirements.md) 初稿。
- **第一波（8 路 `research` 子智能体）**：覆盖南锣鼓巷、什刹海、烟袋斜街、五道营、杨梅竹斜街、史家胡同、砖塔胡同及技术栈/离线地图方案；其中什刹海、烟袋斜街、五道营 3 个子智能体出现重定向链接重复或思考滞留，已中止并由主控直查补齐核心事实。
- **产出横向比选**：[7 胡同对比](../../01-research/topic-comparison.md)（史家胡同 **93/100** 居首，杨梅竹斜街 83 分次优）、[技术对比](../../01-research/tech-comparison.md) 及 7 份独立候选档案 `docs/01-research/candidates/H01`~`H07`。
- **第二波（6 路 `research` 子智能体）**：深挖史家胡同 OSM `WGS-84` 地理坐标、POI Batch A/B、起源保护与社区更新、Wikimedia Commons 媒体、访客实用信息与用户画像。

### 2. 原始课程文档转录与口径对齐
- 并行调用 2 个写权限子智能体，忠实转录用户提供的原始附件至：
  - [course-guide-5day-pm.md](../../00-source/course-guide-5day-pm.md)（9 页下午 `13:00–16:45` 版）
  - [grading-criteria.md](../../00-source/grading-criteria.md)（平时 25 + 验收答辩 50 + 设计报告 25 = 100 分）
- 全仓同步替换旧版上午排期（`8:00–11:45` / `11:45` / `13:30–16:30` → `13:00–16:45` / `16:45` / Day 5 `14:30–15:30` 正式答辩），并在追溯矩阵并列保留两套评分口径。

### 3. 三项核心决策确认（状态：`已确认`）
- **小组信息**（`REQ-TEAM-01`）：机器人学院 · 软件2401B · 3 人 —— 冯子轩（组长，`2024250361010`）、王瑔涛（`2024250361666`）、王子熙（`2024250361052`）；R2/R3 分工标为「暂拟，组内可微调」。
- **胡同选题**（`REQ-DATA-01`）：北京市东城区 **史家胡同（`H01`）**（[ADR-001](../../01-research/adr-001-topic-and-stack.md)）。
- **技术栈**（`REQ-TECH-01`）：**方案 B —— 前后端分离 `React + TypeScript + Vite + Node.js API + SQLite`**（新增 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)，并在 ADR-001 保留原纯静态 Web 推荐记录及替代关系）。

### 4. 冲突交叉核验与首轮 Review 整改
- 通过 **Wikimedia Commons API** 直接验证 9 份文件全部存在及确切协议（3 张 `CC BY-SA 4.0` + 6 张 `Public domain` 肖像），通过 **OSM API v0.6** 核查 1,450 个元素确认缺失 7 处门牌节点及 1 处南侧支巷口公厕 `node/11035606848`。
- 并行开展 3 路冲突专项核验，随后消化吸收 **GPT 只读 Review（`b88259b`）** 与 **外部智能体交叉核验表（`CF-01`~`CF-12`）**：
  - 将 [source-register.md](../../01-research/source-register.md) 重构为 **30 条单源证据链**（`29/30` 含规范直链）；
  - 修复路线 B 折返（改为严格西→东 **`45→41→24→22→20→11`**），微花园不建伪 POI、改由 `route_stops.tip` 承载；
  - 统一 [design-spec.md](../../03-design/design-spec.md) SQLite 口径为 **4 张核心表 + 1 张扩展表 = 5 张物理表**，拆出 `fact_status` / `access_status` / `coord_status` 三维度并补齐 `last_verified_date` 与 `image_kind`；
  - 诚实盘点完整 POI 当前仅 **2 个**（`P001`、`P011`），将原创 SVG 门楼示意图提前至 Day 2 并行绘制；
  - 更新关键史实：荣毅仁 **1978 年迁入 47 号**（推翻 1995 说）、傅作义旧 23→47 主链与 32 号冲突并列、24 号馆现行无午休/个人免预约/2023 年底起由朝阳门街道+北京住总集团运营、清华考据否定 1909–1911 史家胡同考场（硬冲突并列）、55 号统一用内务部街 44 号、11 号第一批历史建筑共 429 处第 22 处（二/三批无其他史家胡同门牌）、2017 人居奖 `建城〔2017〕224号`；
  - 拦截 2 处外部核验小误差：未采纳 `32 号` 误落 `26 号` 以东的内插经度（7 处 `range_pending` 均保持库内 `NULL`）；复算 Haversine 确认灯市口 A 口至西口直线 `93.5m` / 至博物馆 `427.7m`，与外部 `~180m` 口径差异已并列注明；
  - 升级 [Day 3 集成测试](../../04-process/tests/integration-test-day3.md)（`IT-05a/b`）与 [Day 4 系统测试](../../04-process/tests/system-test-day4.md)（`ST-03` 扩充、`ST-04a/b/c`）。

## 三、关联 Git 提交记录（共 17 笔，按时间顺序）

> 注：`32012cf`、`9937e03`、`6135fba` 三笔为并发/外部协作对规范与入口文档的细化提交，一并保留在主线历史中。

| Commit | 说明 |
|---|---|
| `a8d40d0` | `chore: init git repo, course requirements matrix, and QA templates` |
| `3345f1f` | `docs(research): compare 7 hutongs, select Shijia Hutong, record ADR-001` |
| `25c1f0c` | `docs(research): add 7 candidate records, tech comparison, and Shijia data` |
| `ce56f67` | `docs(plan,design): add plan, priority, design spec, manual, and defense docs` |
| `378badd` | `docs(process): init AGENTS index, nav, matrix sync, and daily logs` |
| `d034625` | `docs(source): add verbatim course guide (PM edition) and grading criteria` |
| `9ad98a5` | `docs(adr): confirm Shijia Hutong and adopt React+TS+Node+SQLite (ADR-002)` |
| `4de0ada` | `docs(design,plan): align plan, SQLite DDL/API spec, manual, and defense to PM schedule` |
| `a9e4092` | `docs(process): sync AGENTS, nav, matrix (25/50/25), and PM daily logs` |
| `0080480` | `docs(team): record confirmed 3-member group info and roles` |
| `b88259b` | `docs(research): verify Shijia conflicts, APIs, and Commons licenses` |
| `32012cf` | `docs(research): 分离证据核验、点位验收、图片与步行路线规范`（并发规范细化） |
| `9937e03` | `docs(process): 明确工程协作与阶段验收并统一 SQLite 表数`（并发规范细化） |
| `6135fba` | `docs(context): 按任务组织上下文入口并关联验收规范`（并发规范细化） |
| `8445f73` | `docs(research): rebuild 30-item source chain and apply cross-verification` |
| `ca8c4cf` | `docs(design,plan): align 5-table SQLite DDL, Route B order, and phasing` |
| `203bee9` | `docs(tests,process): split IT-05/ST-04 tests and sync Day 1 report and defense` |

## 四、实际验证结果

- **Markdown 相对链接**：`51` 份 `.md` 文件检查通过，断链 **`0`**。
- **SQLite DDL 内存实跑**：`design-spec.md` SQL 块通过 Python `sqlite3` `:memory:` 执行，成功创建 5 张表（`hutongs`, `pois`, `route_stops`, `routes`, `user_marks`），`pois` 新增字段校验通过。
- **数据与逻辑一致性**：`15/15` 个 POI ID 双表对齐；`poi-data-sheet.md` 引用的 `26` 个 `S`-ID 全部存在于 `source-register.md`；路线 B `[45, 41, 24, 22, 20, 11]` 严格西→东无折返。
- **排期与预算**：旧版上午时间残留 **`0`**；`DOC-01`~`DOC-04` 预算合计 `10 页 A4`；两套评分合计各为 `100`。
- **工作区**：提交 `203bee9` 后 `git status` 干净；本会话结束前补入本 `session-logs/` 记录。

## 五、遗留事项与下一会话（Day 2）入口

### 1. Day 1 外部/待确认事项
- `16:45` 前将 [Day 1 进度报告](../daily-reports/day1.md) 按老师要求完成外部提交；确认 5 个界面原型是否需补纸质手绘拍照版。
- 组内确认王瑔涛（暂拟 `R2` 全栈）与王子熙（暂拟 `R3` 测试与文档）具体分工。

### 2. 仍需线下查档或实地核验的空白（不阻塞 Day 2 启动）
- 《东城区地名志》旧 23→47 / 旧 42–43→今 42 对照表；1915 警方档案原件；
- 2005 东四南第三批历史文化街区与 2019 第一批历史建筑市政府批复文号（`S029` 补直链）；
- 李维汉在 55 号（或 53 号）入住年月；22 号文创社 2024–2026 官方营业时间；
- IFLA AAPME 2020 官网获奖页及微花园总数；东罗圈胡同 `359m` vs OSM `249.1m` 口径；
- 7 处 `range_pending` 门牌实测坐标、南侧公厕免费/无障碍字段、灯市口站 A 口步行实距与实时公交线路。

### 3. 下个会话推荐起步动作（需用户授权启动编码）
1. 按 [task-allocation.md](../../02-plan/task-allocation.md) 与 [engineering-guidelines.md](../../03-design/engineering-guidelines.md) 搭建 `client/`（React + TS + Vite）与 `server/`（Node + TS）骨架，npm 依赖走国内镜像并提交 `package-lock.json`。
2. 优先验证免 C++ 编译的 SQLite 驱动，落地 `schema.sql` + `seed.sql`（15 个 POI、两条西→东路线、`route_stops.tip` 微花园解说）并运行自动化外键与搜索测试。
3. **并行绘制首批原创 SVG 门楼示意图**（显式标「示意图 · 非建筑实拍」），尽快补足 `≥8` 个完整 POI。

---

## 六、追加勘误与续记（`2026-12-21 14:51–14:56` · 第二轮 Review 整改）

> 遵循会话日志**历史快照不可静默改写**原则，上方第 1–5 节保留 `14:41` 当时快照；以下记录同会话内完成的第二轮只读 Review（`6135fba → ab1bde7`）整改结果。

1. **勘误与修复清单**：
   - **`P0-05`（旧来源 ID 重排问题）**：在 [source-register.md](../../01-research/source-register.md) 补充 `b88259b → 8445f73+` 全量 21 项历史迁移映射，并永久冻结 `H01-S001`~`H01-S038`。
   - **`P0-06`（完整 POI 误算）**：修正原快照中“当前完整 POI = 2”的错误表述——工程尚未创建，**产品完整验收 POI = `未验收`**（已登记实拍素材 `2` 个 POI、已完成 SVG 示意图 `0` 个）；同时将 `fact_status=verified` 理顺为 **`10`**、`partial` **`4`**、`conflict` **`1`**（`P010` 32号）。
   - **`P0-07`（双状态歧义）**：明确“必要事实决定单一 `fact_status`，非必要历史关联争议隔离至 `correction_note`”；`P001` 标题移除争议项“游美学务处考场”，`P006` 单一标 `verified`（荣毅仁 1978 迁入，傅作义争议隔离至 `correction_note`）。
   - **`P0-08`（复合来源拆分）**：新增冻结 ID `S031`–`S038` 拆解 `S017`/`S025`/`S026`/`S028`/`S030`，补齐 `P005 → S037` 双向关联；并将 24 号馆“2025–2026 现行规则”收紧为“最近可查公开规则（发布日未标，核验日 `2026-12-21`）”，同时在登记表中区分**原始机构权威度**与**访问载体属性**。
   - **`P1-01`（旧字段残留）**：[data-quality.md](../../01-research/data-quality.md) 与 [requirements-and-priority.md](../../02-plan/requirements-and-priority.md) 同步替换为 `fact_status` / `access_status` / `coord_status` + `last_verified_date`。
   - **`P1-02`（SQLite 联合约束）**：[design-spec.md](../../03-design/design-spec.md) 新增 `coord_status` 与 `lat/lng/x/y` 联合空值与范围约束、`stop_order > 0`、路线距离/时长非负、`json_valid(...) = 1` 及 `GLOB` 日期格式约束，并通过正反例内存 SQLite 测试。
   - **`P1-03` & `P1-04`（测试覆盖与矛盾）**：[integration-test-day3.md](../tests/integration-test-day3.md) 恢复 `IT-02` 逐条检查至少 8 个完整 POI；`IT-05b` 限定为本地图片文件缺失/路径错误/加载失败（不再写“断网”，消除与 `ST-04a` 矛盾）。
   - **日志职责边界**：更新 [session-logs/README.md](README.md) 补充 7 类文档职责表与快照原则。
2. **本轮续记关联提交**：以本节落库后 `git log -n 4 --oneline` 为准（接续 `ab1bde7` 之后）。

---

## 七、追加勘误与续记（`2026-12-21 16:01` · 定位升级关联与语音播放归为额外功能）

> 遵循会话日志**历史快照不可静默改写**原则，上方第 1–6 节完整保留当时快照；本节追加记录同日后续的两项重要变更，便于从本记录起步查阅全局脉络。

1. **产品定位与技术栈已升级（详录见 [会话 002](002-day1-rn-android-repositioning.md)）**：
   - 同日 `15:51` 用户修正整体定位为**面向最终部署上线、主要服务于安卓移动设备**的沉浸式胡同数字文化漫游 App（《史家胡同 · 漫游志》），技术栈由方案 B Web 应用更正为 **`React Native + TypeScript`（Android 优先，Offline-First）**，新增 [ADR-003](../../01-research/adr-003-react-native-android.md)（替代 [ADR-002](../../01-research/adr-002-react-ts-node-sqlite.md)），并重设五大模块、8 表 SQLite DDL（`d6c88dc` → `811b042`）与移动端五屏离线原型。
2. **语音播放功能降级为「额外功能」（用户 `16:01` 明确指令）**：
   - **归类调整**：将 **语音播放 / 讲解（`FUNC-AUDIO-01`）** 从原计划 `P0` 调整为 **额外功能（`P1/P2` 可选扩展，非课程核心必做阻塞项）**；景点详情页默认以可靠可读的文字讲解稿（`audio_script`）作为 `P0` 基础体验，语音播报/播放仅在其余核心闭环完成后按余力推进并可随时裁剪。
   - **历史踩坑风险（真机 vs 模拟器差异）**：用户明确提示**过往项目曾出现“模拟器上可正常播放，但安卓真机无法播放”**的问题。因此已将其纳入 [风险预案](../risk-and-contingency.md)（`R-TECH-05`）、[工程约定](../../03-design/engineering-guidelines.md) 与 Day 3/4 测试模板：
     - **验收红线**：仅在模拟器通过**不得**将语音播放标为「已验证」，必须在**安卓真机**完成实测；
     - **重点排查方向**（待 Day 2/4 实测验证）：Android 11+ TTS `<queries>` 意图可见性声明、厂商定制 ROM 缺少或未启用中文 TTS 引擎、音频焦点/媒体音量/静音渠道、本地音频编码与文件 URI 权限差异；
     - **兜底机制**：真机探测失败或未安装语音包时，静默/友好提示并自动降级为高亮可读文字讲稿，不崩溃、不影响 `P0` 答辩。
3. **本节关联提交**：接续 `811b042` 之后，以本轮 `docs(process,plan): ...` 提交为准。

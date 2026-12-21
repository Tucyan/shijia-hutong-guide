# 技术方案横向对比（`REQ-TECH-01`）

- **当前状态**：用户已确认采用 **方案 B：`React + TypeScript + Vite + Node.js API + SQLite`**（见 [ADR-002](adr-002-react-ts-node-sqlite.md)）；原推荐「纯静态 HTML5 + CSS3 + JS + JSON + `localStorage`」保留作对比历史（见 [ADR-001](adr-001-topic-and-stack.md)）。
- **本机环境实测**（2026-12-21）：`Node v24.11.1`、`npm 11.6.2`、`Python 3.11.9`、`OpenJDK 17.0.17+10-LTS`（未安装 WiX Toolset，未发现微信开发者工具）。

## 1. 指导书推荐组合对比（首轮基线）

| 维度 | 组合 1：微信小程序 + 云开发 | 组合 2：Java Swing + SQLite | 组合 3：纯静态 HTML5 + CSS3 + JS + JSON |
|---|---|---|---|
| 五天工期与上手成本 | 高（需开发者工具、AppID、扫码、4 文件样板） | 中–高（布局与美观迭代慢，需处理 HiDPI/JDBC） | 低（标准 Web 三件套，零依赖） |
| 演示环境门槛 | 需微信/开发者工具，预览码易过期 | 评委机可能缺 JDK 17；本机缺 WiX 无法打 `.exe`/`.msi` | 极低（任意浏览器 5 秒打开） |
| 数据维护与 Diff | 云数据库不便于 Git diff | 二进制 `.db` 需额外 `.sql` 种子 | 佳（JSON 纯文本） |
| 外部依赖与离线风险 | 高（云资源需联网；试用有配额限制） | 低（本地 SQLite，但需管理 native DLL JAR） | 极低（零依赖、可 `file://` 双开） |
| 自动化测试 | 弱–中 | 强（JUnit，需配置构建/依赖） | 强（Node 24 内置 `node:test`） |

## 2. Web + SQLite 进阶方案对比（第二轮决策）

围绕指导书 `7.3`「完整方案：SQLite 数据库」及工程化要求，对两种 Web 架构进行了补充评估：

| 维度 | 方案 A：`React + TS + Vite + sql.js`（WASM SQLite） | **方案 B：`React + TS + Vite + Node.js API + SQLite`（已确认）** |
|---|---|---|
| 是否为真实 SQLite | 是（浏览器 WASM 内存库） | **是（服务端直连本地 `.db` 文件，真实持久化读写）** |
| 分层架构与答辩完整度 | 中（无后端，偏前端演示） | **强（标准前后端分离 + REST API + SQLite）** |
| 收藏/笔记写操作 | 需导出二进制存入 IndexedDB / `localStorage` | **自然（直接通过 API `INSERT/UPDATE/DELETE` 写入 `.db`）** |
| 启动与部署门槛 | 低（静态构建 + `start.bat`） | 中（需启动 Node 服务 + 前端静态产物，提供 `start.bat`/`start.ps1` 一键运行） |
| `file://` 双击直开 | 不可用 | 不可用（需本机 HTTP 服务；通过离线快照降级容错） |
| 5 天工期风险 | 低 | 中–高（控制手段：后端极简、无登录/ORM、Day 2 跑通联调与建库） |

## 3. 地图、图片与扩展功能策略（延续 ADR-001）

- **地图方案**：不采用高德/百度 JS API（需实名密钥/配额且断网空白），不批量抓取 OSM 公共瓦片（OSMF 政策禁止）。统一采用基于 OSM `WGS-84` 坐标线性投影的**自研内联 SVG 比例导览图**。
- **图片策略**：逐页核验许可后本地化的 Wikimedia Commons CC/PD 图片 + **原创统一风格本地 SVG 门楼插画兜底**（`onerror` 单次防死循环替换），并在规划的 `client/public/assets/images/CREDITS.md` 逐项署名。
- **扩展功能（4.3，状态：推荐）**：
  - `EXT-01` 收藏 / 已探访打卡 / 短笔记：直接落入 SQLite `user_marks` 表；
  - `EXT-03` 离线 / 断网容错模式：前端静态缓存 + 最近一次 API 数据只读快照兜底（防止现场演示时服务或网络抖动导致白屏）。

## 4. 关键工程坑点与应对

- **二进制 `.db` 不可 Diff**：以纯文本 `schema.sql` + `seed.sql` 为单一事实源，脚本自动建库。
- **npm 下载与原生编译**：优先国内镜像并提交 `package-lock.json`；Day 2 选择免 C++ 编译的 SQLite 驱动方案，避免 Windows `node-gyp` 故障。
- **无外部字体/CDN**：避免断网教室卡住首屏。
- **遗留待核**：Day 2 确认具体 HTTP 框架（如原生 `node:http` vs Express）与 SQLite 驱动（Node v24 内置 `node:sqlite` 实验稳定性验证 vs 替代库）；正式文档导出 PDF/Word 分页工具链待演练。
